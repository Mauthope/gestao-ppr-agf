"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { AGF_SEED_STATE, FONTES_PADRAO_AGF } from "@/data/agfSeedData";
import {
  calcularHorasApontamento,
  calcularLiderGeral,
  calcularLiderQualidade,
  calcularSetorLider,
  LABELS_TIPO_APONTAMENTO,
  parseHoraParaMinutos,
  resolverTipoApontamento,
} from "@/services/pprCalculator";
import { formatBRL } from "@/lib/utils";
import type {
  ApontamentoFormularioHoras,
  AvaliacaoQualidadeSetor,
  ConfigLiderGeral,
  ConfigLiderQualidade,
  FechamentoMensal,
  FonteMeta,
  FuncionarioSetor,
  ModoLancamentoHoras,
  PPRDatabaseState,
  ResultadoLiderGeral,
  ResultadoLiderQualidade,
  ResultadoSetorLider,
  ResumoLiderFechamento,
  SetorLider,
  TipoApontamentoHoras,
  ValorFonteSetor,
} from "@/types/ppr";

const STORAGE_KEY = "gestao_ppr_agf_state_v4";
const emptySubscribe = () => () => {};

function rebalancearPesosFontes(
  fontes: FonteMeta[],
  alvoTotalPct = 20
): FonteMeta[] {
  if (fontes.length === 0) return fontes;
  const somaAtual = fontes.reduce(
    (acc, f) => acc + Math.max(0, Number(f.penalidadePct) || 0),
    0
  );

  let pesos: number[];
  if (somaAtual <= 0) {
    const igual = Number((alvoTotalPct / fontes.length).toFixed(1));
    pesos = fontes.map(() => igual);
  } else {
    pesos = fontes.map((f) =>
      Number(
        (
          ((Math.max(0, Number(f.penalidadePct) || 0) / somaAtual) *
            alvoTotalPct)
        ).toFixed(1)
      )
    );
  }

  // Ajusta décimo residual no maior indicador para fechar exatamente em alvoTotalPct
  const somaArred = Number(pesos.reduce((a, b) => a + b, 0).toFixed(1));
  const diff = Number((alvoTotalPct - somaArred).toFixed(1));
  if (diff !== 0) {
    let idxMaior = 0;
    pesos.forEach((p, i) => {
      if (p > pesos[idxMaior]) idxMaior = i;
    });
    pesos[idxMaior] = Number(Math.max(0, pesos[idxMaior] + diff).toFixed(1));
  }

  return fontes.map((f, idx) => ({
    ...f,
    penalidadePct: pesos[idx],
  }));
}

function normalizarEstadoRestaurado(
  raw: Partial<PPRDatabaseState>
): PPRDatabaseState {
  const diasUteis = Math.max(1, Math.min(31, Number(raw.diasUteisMes) || 22));
  const horasDia = Math.max(1, Math.min(24, Number(raw.horasPadraoDia) || 8));
  const horasNormaisFunc = Math.max(
    1,
    Number(raw.horasNormaisPorFuncionarioMes) || diasUteis * horasDia
  );

  // Normaliza fontes (incluindo eventual JSON legado)
  const fontesBrutas =
    raw.fontes && raw.fontes.length > 0 ? raw.fontes : FONTES_PADRAO_AGF;
  const fontesNormalizadas: FonteMeta[] = fontesBrutas
    .filter((f) => f.origemDados !== "formulario_he" || !f.fixa)
    .map((f) => ({
      id: f.id,
      nome: f.nome,
      unidade: f.unidade ?? "%",
      direcao: f.direcao ?? "menor",
      metaAlvo:
        typeof f.metaAlvo === "number"
          ? f.metaAlvo
          : typeof f.metaBonus === "number"
            ? f.metaBonus
            : 0,
      penalidadePct:
        typeof f.penalidadePct === "number"
          ? f.penalidadePct
          : typeof f.bonusPct === "number"
            ? f.bonusPct
            : 4,
      origemDados: f.origemDados ?? "manual",
      fixa: f.fixa,
    }));

  const apontamentos = (raw.apontamentos ?? []).map((ap) => {
    const tipo = resolverTipoApontamento(ap);
    let horaInicio = ap.horaInicio;
    let chegadaReal = ap.chegadaReal;

    if (tipo === "hora_extra" && chegadaReal) {
      const mIni = parseHoraParaMinutos(horaInicio);
      const mCheg = parseHoraParaMinutos(chegadaReal);
      if (mIni !== null && mCheg !== null && mCheg > mIni) {
        horaInicio = chegadaReal;
      }
      chegadaReal = undefined;
    }

    return {
      ...ap,
      horaInicio,
      tipo,
      chegadaReal,
    };
  });

  const setores = (raw.setores ?? AGF_SEED_STATE.setores).map((s) => ({
    ...s,
    usarProducaoFabrica: s.usarProducaoFabrica ?? true,
    usarHorasExtrasManuais: s.usarHorasExtrasManuais ?? false,
    horasExtrasManuaisMes: s.horasExtrasManuaisMes ?? 0,
    faltasExtrasSemNome: s.faltasExtrasSemNome ?? 0,
    valoresFontes: s.valoresFontes ?? [],
  }));

  const lqRaw = (raw.liderQualidade ??
    AGF_SEED_STATE.liderQualidade) as Partial<ConfigLiderQualidade>;
  const liderQualidade: ConfigLiderQualidade = {
    ...AGF_SEED_STATE.liderQualidade,
    ...lqRaw,
    penalidadeProducaoPct: lqRaw.penalidadeProducaoPct ?? 5,
    penalidadeReclamacaoPct: lqRaw.penalidadeReclamacaoPct ?? 5,
    penalidadeAuditoriasPct: lqRaw.penalidadeAuditoriasPct ?? 5,
    penalidadeAssiduidadePct: lqRaw.penalidadeAssiduidadePct ?? 5,
  };

  return {
    ...AGF_SEED_STATE,
    ...raw,
    metaPortasMes: Math.max(1, Number(raw.metaPortasMes) || 1800),
    portasProduzidasMes: Math.max(0, Number(raw.portasProduzidasMes ?? 1850)),
    diasUteisMes: diasUteis,
    horasPadraoDia: horasDia,
    horasNormaisPorFuncionarioMes: horasNormaisFunc,
    contarSaidaEmAtrasos: raw.contarSaidaEmAtrasos ?? true,
    pesoEficienciaPrincipalPct: 80,
    orcamentoIndicadoresPct: 20,
    fontes:
      fontesNormalizadas.length > 0 ? fontesNormalizadas : FONTES_PADRAO_AGF,
    setores,
    liderQualidade,
    apontamentos,
  };
}

export type FiltroSituacaoHoras =
  | "todas"
  | "horas_extras"
  | "horas_faltas"
  | "atestados"
  | TipoApontamentoHoras;

export interface NovoApontamentoInput {
  competencia?: string;
  data: string;
  setorId: string;
  funcionarioId?: string;
  funcionarioNome: string;
  tipo?: TipoApontamentoHoras;
  modoLancamento?: ModoLancamentoHoras;
  autorizacaoLider: string;
  horaInicio: string;
  horaTermino: string;
  quantidadeDias?: number;
  horasPorDia?: number;
  horasInformadas?: number;
  lanche: boolean;
  observacao?: string;
}

interface PPRContextValue {
  state: PPRDatabaseState;
  hydrated: boolean;
  resultadosSetores: ResultadoSetorLider[];
  resultadoQualidade: ResultadoLiderQualidade;
  resultadoGeral: ResultadoLiderGeral;
  totalFolhaMes: number;
  somaPesosIndicadoresPct: number;
  fechamento100Ok: boolean;
  setCompetenciaAtual: (competencia: string) => void;
  setMetaPortasMes: (meta: number) => void;
  setPortasProduzidasMes: (portas: number) => void;
  setDiasUteisMes: (dias: number) => void;
  setHorasPadraoDia: (horas: number) => void;
  setHorasNormaisPorFuncionarioMes: (horas: number) => void;
  setContarSaidaEmAtrasos: (contar: boolean) => void;
  balancearIndicadoresPara20Pct: () => void;
  balancearIndicadoresQualidadePara20Pct: () => void;
  adicionarSetor: (
    nome: string,
    liderNome: string,
    qtdEquipe?: number
  ) => string;
  atualizarSetor: (setorId: string, patch: Partial<SetorLider>) => void;
  atualizarAvaliacaoQualidadeSetor: (
    setorId: string,
    patch: Partial<AvaliacaoQualidadeSetor>
  ) => void;
  atualizarLiderQualidade: (patch: Partial<ConfigLiderQualidade>) => void;
  atualizarLiderGeral: (patch: Partial<ConfigLiderGeral>) => void;
  removerSetor: (setorId: string) => void;
  adicionarFuncionario: (
    setorId: string,
    nome: string,
    horasNormaisMes?: number
  ) => string;
  atualizarFuncionario: (
    funcionarioId: string,
    patch: Partial<FuncionarioSetor>
  ) => void;
  removerFuncionario: (funcionarioId: string) => void;
  adicionarApontamentos: (items: NovoApontamentoInput[]) => void;
  atualizarApontamento: (
    id: string,
    patch: Partial<ApontamentoFormularioHoras>
  ) => void;
  removerApontamento: (id: string) => void;
  atualizarValorFonteSetor: (
    setorId: string,
    fonteId: string,
    patch: Partial<ValorFonteSetor>
  ) => void;
  adicionarFonte: (
    fonte: Omit<FonteMeta, "id">,
    rebalancearAuto?: boolean
  ) => void;
  atualizarFonte: (fonteId: string, patch: Partial<FonteMeta>) => void;
  removerFonte: (fonteId: string, rebalancearAuto?: boolean) => void;
  atualizarFaixaProducao: (
    tabela: "setor" | "geral",
    eficiencia: number,
    premio: number
  ) => void;
  fecharMesAtual: () => FechamentoMensal;
  exportarCSV: () => void;
  exportarConsolidadoDetalhadoCSV: () => void;
  exportarRelatorioHorasCSV: (opcoes: {
    filtroSetor: string;
    filtroSituacao: FiltroSituacaoHoras;
    busca?: string;
  }) => void;
  exportarJSON: () => void;
  restaurarDadosIniciais: () => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
}

const PPRContext = createContext<PPRContextValue | null>(null);

export function PPRProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PPRDatabaseState>(AGF_SEED_STATE);
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const hasRestoredRef = useRef(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PPRDatabaseState>;
          if (
            parsed?.setores?.length &&
            parsed?.liderQualidade &&
            parsed?.liderGeral
          ) {
            hasRestoredRef.current = true;
            setState(normalizarEstadoRestaurado(parsed));
            return;
          }
        }
      } catch {
        // fallback para seed AGF
      }
      hasRestoredRef.current = true;
    });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!hydrated || !hasRestoredRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore quota errors
    }
  }, [state, hydrated]);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, 3200);
  };

  const resultadosSetores = useMemo(
    () => state.setores.map((setor) => calcularSetorLider(setor, state)),
    [state]
  );

  const resultadoQualidade = useMemo(
    () => calcularLiderQualidade(state, resultadosSetores),
    [state, resultadosSetores]
  );

  const resultadoGeral = useMemo(
    () => calcularLiderGeral(state, resultadosSetores),
    [state, resultadosSetores]
  );

  const totalFolhaMes = useMemo(() => {
    const somaSetores = resultadosSetores.reduce(
      (acc, r) => acc + r.premioFinal,
      0
    );
    return Number(
      (
        somaSetores +
        resultadoQualidade.premioFinal +
        resultadoGeral.premioFinal
      ).toFixed(2)
    );
  }, [resultadosSetores, resultadoQualidade, resultadoGeral]);

  const somaPesosIndicadoresPct = useMemo(() => {
    return Number(
      state.fontes
        .reduce((acc, f) => acc + Math.max(0, Number(f.penalidadePct) || 0), 0)
        .toFixed(1)
    );
  }, [state.fontes]);

  const fechamento100Ok =
    Math.abs(
      state.pesoEficienciaPrincipalPct + somaPesosIndicadoresPct - 100
    ) < 0.05;

  const setCompetenciaAtual = (competenciaAtual: string) => {
    setState((prev) => ({ ...prev, competenciaAtual }));
  };

  const setMetaPortasMes = (meta: number) => {
    setState((prev) => ({
      ...prev,
      metaPortasMes: Math.max(1, Math.round(Number(meta) || 1)),
    }));
  };

  const setPortasProduzidasMes = (portas: number) => {
    setState((prev) => ({
      ...prev,
      portasProduzidasMes: Math.max(0, Number(portas) || 0),
    }));
  };

  const setDiasUteisMes = (dias: number) => {
    setState((prev) => {
      const novoDias = Math.max(1, Math.min(31, Math.round(dias) || 22));
      const eraPadrao =
        Math.abs(
          prev.horasNormaisPorFuncionarioMes -
            prev.diasUteisMes * prev.horasPadraoDia
        ) < 0.1;
      return {
        ...prev,
        diasUteisMes: novoDias,
        horasNormaisPorFuncionarioMes: eraPadrao
          ? Number((novoDias * prev.horasPadraoDia).toFixed(1))
          : prev.horasNormaisPorFuncionarioMes,
      };
    });
  };

  const setHorasPadraoDia = (horas: number) => {
    setState((prev) => {
      const novoHoras = Math.max(1, Math.min(24, Number(horas) || 8));
      const eraPadrao =
        Math.abs(
          prev.horasNormaisPorFuncionarioMes -
            prev.diasUteisMes * prev.horasPadraoDia
        ) < 0.1;
      return {
        ...prev,
        horasPadraoDia: novoHoras,
        horasNormaisPorFuncionarioMes: eraPadrao
          ? Number((prev.diasUteisMes * novoHoras).toFixed(1))
          : prev.horasNormaisPorFuncionarioMes,
      };
    });
  };

  const setHorasNormaisPorFuncionarioMes = (horas: number) => {
    setState((prev) => ({
      ...prev,
      horasNormaisPorFuncionarioMes: Math.max(1, Number(horas) || 176),
    }));
  };

  const setContarSaidaEmAtrasos = (contarSaidaEmAtrasos: boolean) => {
    setState((prev) => ({ ...prev, contarSaidaEmAtrasos }));
  };

  const balancearIndicadoresPara20Pct = () => {
    setState((prev) => ({
      ...prev,
      fontes: rebalancearPesosFontes(prev.fontes, prev.orcamentoIndicadoresPct),
    }));
    showToast("Pesos ajustados para fechar exatamente 80% + 20% = 100%.");
  };

  const balancearIndicadoresQualidadePara20Pct = () => {
    setState((prev) => {
      const lq = prev.liderQualidade;
      const atuais = [
        Math.max(0, lq.penalidadeProducaoPct),
        Math.max(0, lq.penalidadeReclamacaoPct),
        Math.max(0, lq.penalidadeAuditoriasPct),
        Math.max(0, lq.penalidadeAssiduidadePct),
      ];
      const soma = atuais.reduce((a, b) => a + b, 0);
      const alvo = prev.orcamentoIndicadoresPct || 20;
      const novos =
        soma <= 0
          ? [5, 5, 5, 5]
          : atuais.map((v) => Number(((v / soma) * alvo).toFixed(1)));
      const diff = Number(
        (alvo - novos.reduce((a, b) => a + b, 0)).toFixed(1)
      );
      if (diff !== 0) novos[0] = Number((novos[0] + diff).toFixed(1));
      return {
        ...prev,
        liderQualidade: {
          ...lq,
          penalidadeProducaoPct: novos[0],
          penalidadeReclamacaoPct: novos[1],
          penalidadeAuditoriasPct: novos[2],
          penalidadeAssiduidadePct: novos[3],
        },
      };
    });
    showToast("Indicadores da Qualidade ajustados para fechar em 20% (100%).");
  };

  const adicionarSetor = (
    nome: string,
    liderNome: string,
    qtdEquipe = 10
  ): string => {
    const id = `setor_${Date.now()}`;
    const novo: SetorLider = {
      id,
      nome: nome.trim(),
      liderNome: liderNome.trim() || "Líder",
      qtdEquipe: Math.max(1, qtdEquipe),
      usarProducaoFabrica: true,
      usarHorasExtrasManuais: false,
      horasExtrasManuaisMes: 0,
      faltasExtrasSemNome: 0,
      avaliacaoQualidade: {
        retrabalhoPct: 2.0,
        gestaoQuadrosPts: 92,
        organizacao5sPts: 92,
      },
      valoresFontes: state.fontes.map((f) => ({
        fonteId: f.id,
        valorManual: f.metaAlvo,
        usarAutomatico: f.origemDados !== "manual",
      })),
    };
    setState((prev) => ({ ...prev, setores: [...prev.setores, novo] }));
    showToast(`Setor "${novo.nome}" adicionado.`);
    return id;
  };

  const atualizarSetor = (setorId: string, patch: Partial<SetorLider>) => {
    setState((prev) => ({
      ...prev,
      setores: prev.setores.map((s) =>
        s.id === setorId ? { ...s, ...patch } : s
      ),
    }));
  };

  const atualizarAvaliacaoQualidadeSetor = (
    setorId: string,
    patch: Partial<AvaliacaoQualidadeSetor>
  ) => {
    setState((prev) => ({
      ...prev,
      setores: prev.setores.map((s) =>
        s.id === setorId
          ? {
              ...s,
              avaliacaoQualidade: { ...s.avaliacaoQualidade, ...patch },
            }
          : s
      ),
    }));
  };

  const atualizarLiderQualidade = (patch: Partial<ConfigLiderQualidade>) => {
    setState((prev) => ({
      ...prev,
      liderQualidade: { ...prev.liderQualidade, ...patch },
    }));
  };

  const atualizarLiderGeral = (patch: Partial<ConfigLiderGeral>) => {
    setState((prev) => ({
      ...prev,
      liderGeral: { ...prev.liderGeral, ...patch },
    }));
  };

  const removerSetor = (setorId: string) => {
    setState((prev) => ({
      ...prev,
      setores: prev.setores.filter((s) => s.id !== setorId),
      funcionarios: prev.funcionarios.filter((f) => f.setorId !== setorId),
      apontamentos: prev.apontamentos.filter((a) => a.setorId !== setorId),
    }));
    showToast("Setor removido.");
  };

  const adicionarFuncionario = (
    setorId: string,
    nome: string,
    horasNormaisMes?: number
  ): string => {
    const id = `func_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const novo: FuncionarioSetor = {
      id,
      setorId,
      nome: nome.trim(),
      horasNormaisMes: horasNormaisMes ?? state.horasNormaisPorFuncionarioMes,
      horasDescontoManual: 0,
      teveFaltaInjustificada: false,
    };
    setState((prev) => ({
      ...prev,
      funcionarios: [...prev.funcionarios, novo],
    }));
    return id;
  };

  const atualizarFuncionario = (
    funcionarioId: string,
    patch: Partial<FuncionarioSetor>
  ) => {
    setState((prev) => ({
      ...prev,
      funcionarios: prev.funcionarios.map((f) =>
        f.id === funcionarioId ? { ...f, ...patch } : f
      ),
    }));
  };

  const removerFuncionario = (funcionarioId: string) => {
    setState((prev) => ({
      ...prev,
      funcionarios: prev.funcionarios.filter((f) => f.id !== funcionarioId),
    }));
  };

  const adicionarApontamentos = (items: NovoApontamentoInput[]) => {
    if (items.length === 0) return;

    setState((prev) => {
      const nextFuncionarios = [...prev.funcionarios];
      const nextApontamentos: ApontamentoFormularioHoras[] = [];
      const norm = (s: string) => s.trim().toLowerCase();

      items.forEach((item, idx) => {
        const nomeLimpo = item.funcionarioNome.trim();
        if (!nomeLimpo) return;

        let funcMatch = nextFuncionarios.find(
          (f) =>
            f.setorId === item.setorId &&
            (f.id === item.funcionarioId || norm(f.nome) === norm(nomeLimpo))
        );

        if (!funcMatch) {
          funcMatch = {
            id: `func_${Date.now()}_${idx}_${Math.random()
              .toString(36)
              .slice(2, 5)}`,
            setorId: item.setorId,
            nome: nomeLimpo,
            horasNormaisMes: prev.horasNormaisPorFuncionarioMes,
            horasDescontoManual: 0,
            teveFaltaInjustificada: false,
          };
          nextFuncionarios.push(funcMatch);
        }

        nextApontamentos.push({
          id: `ap_${Date.now()}_${idx}_${Math.random()
            .toString(36)
            .slice(2, 5)}`,
          competencia: item.competencia || prev.competenciaAtual,
          data: item.data,
          setorId: item.setorId,
          funcionarioId: funcMatch.id,
          funcionarioNome: funcMatch.nome,
          tipo: item.tipo ?? "hora_extra",
          modoLancamento: item.modoLancamento ?? "horario",
          autorizacaoLider: item.autorizacaoLider,
          horaInicio: item.horaInicio,
          horaTermino: item.horaTermino,
          quantidadeDias: item.quantidadeDias,
          horasPorDia: item.horasPorDia,
          horasInformadas: item.horasInformadas,
          lanche: item.lanche,
          observacao: item.observacao?.trim() || undefined,
        });
      });

      return {
        ...prev,
        funcionarios: nextFuncionarios,
        apontamentos: [...nextApontamentos, ...prev.apontamentos],
      };
    });

    showToast(
      items.length === 1
        ? "Registro salvo no diário."
        : `${items.length} registros salvos no diário.`
    );
  };

  const atualizarApontamento = (
    id: string,
    patch: Partial<ApontamentoFormularioHoras>
  ) => {
    setState((prev) => ({
      ...prev,
      apontamentos: prev.apontamentos.map((a) =>
        a.id === id ? { ...a, ...patch } : a
      ),
    }));
  };

  const removerApontamento = (id: string) => {
    setState((prev) => ({
      ...prev,
      apontamentos: prev.apontamentos.filter((a) => a.id !== id),
    }));
  };

  const atualizarValorFonteSetor = (
    setorId: string,
    fonteId: string,
    patch: Partial<ValorFonteSetor>
  ) => {
    setState((prev) => ({
      ...prev,
      setores: prev.setores.map((setor) => {
        if (setor.id !== setorId) return setor;
        const exists = setor.valoresFontes.some((vf) => vf.fonteId === fonteId);
        const valoresFontes = exists
          ? setor.valoresFontes.map((vf) =>
              vf.fonteId === fonteId ? { ...vf, ...patch } : vf
            )
          : [
              ...setor.valoresFontes,
              {
                fonteId,
                valorManual: 0,
                usarAutomatico: false,
                ...patch,
              },
            ];
        return { ...setor, valoresFontes };
      }),
    }));
  };

  const adicionarFonte = (
    fonteInput: Omit<FonteMeta, "id">,
    rebalancearAuto = true
  ) => {
    const id = `fonte_${Date.now()}`;
    const novaFonte: FonteMeta = { ...fonteInput, id };
    setState((prev) => {
      const bruto = [...prev.fontes, novaFonte];
      const novasFontes = rebalancearAuto
        ? rebalancearPesosFontes(bruto, prev.orcamentoIndicadoresPct)
        : bruto;
      return {
        ...prev,
        fontes: novasFontes,
        setores: prev.setores.map((s) => ({
          ...s,
          valoresFontes: [
            ...s.valoresFontes,
            {
              fonteId: id,
              valorManual: novaFonte.metaAlvo,
              usarAutomatico: novaFonte.origemDados !== "manual",
            },
          ],
        })),
      };
    });
    showToast(
      rebalancearAuto
        ? `Indicador "${novaFonte.nome}" criado e pesos rebalanceados em 100%.`
        : `Indicador "${novaFonte.nome}" criado.`
    );
  };

  const atualizarFonte = (fonteId: string, patch: Partial<FonteMeta>) => {
    setState((prev) => ({
      ...prev,
      fontes: prev.fontes.map((f) =>
        f.id === fonteId ? { ...f, ...patch } : f
      ),
    }));
  };

  const removerFonte = (fonteId: string, rebalancearAuto = true) => {
    setState((prev) => {
      const filtradas = prev.fontes.filter((f) => f.id !== fonteId);
      const novasFontes = rebalancearAuto
        ? rebalancearPesosFontes(filtradas, prev.orcamentoIndicadoresPct)
        : filtradas;
      return {
        ...prev,
        fontes: novasFontes,
        setores: prev.setores.map((s) => ({
          ...s,
          valoresFontes: s.valoresFontes.filter((vf) => vf.fonteId !== fonteId),
        })),
      };
    });
    showToast("Indicador removido.");
  };

  const atualizarFaixaProducao = (
    tabela: "setor" | "geral",
    eficiencia: number,
    premio: number
  ) => {
    setState((prev) => {
      const key =
        tabela === "geral" ? "faixasProducaoGeral" : "faixasProducaoSetor";
      return {
        ...prev,
        [key]: prev[key].map((f) =>
          f.eficiencia === eficiencia ? { ...f, premio: Math.max(0, premio) } : f
        ),
      };
    });
  };

  const montarResumoTodosLideres = (): ResumoLiderFechamento[] => {
    return [
      {
        id: "lider_geral",
        perfil: "lider_geral",
        areaNome: `Coordenação Geral (${resultadoGeral.funilPlanta.qtdFuncionarios} func.)`,
        liderNome: resultadoGeral.config.liderNome,
        indicePrincipalPct: resultadoGeral.eficienciaPlantaPct,
        premioBase: resultadoGeral.premioBaseProducao,
        penalidadeIndicadoresPct: resultadoGeral.penalidadeAplicadaPct,
        valorPenalidadeIndicadores: resultadoGeral.valorPenalidadeIndicadores,
        premioFinal: resultadoGeral.premioFinal,
      },
      {
        id: "lider_qualidade",
        perfil: "lider_qualidade",
        areaNome: `${resultadoQualidade.config.setorNome} (Auditoria Fabril)`,
        liderNome: resultadoQualidade.config.liderNome,
        indicePrincipalPct: resultadoQualidade.indiceQualidadePct,
        premioBase: resultadoQualidade.premioBaseQualidade,
        penalidadeIndicadoresPct: resultadoQualidade.penalidadeAplicadaPct,
        valorPenalidadeIndicadores:
          resultadoQualidade.valorPenalidadeIndicadores,
        premioFinal: resultadoQualidade.premioFinal,
      },
      ...resultadosSetores.map((r) => ({
        id: r.setor.id,
        perfil: "lider_setor" as const,
        areaNome: `${r.setor.nome} (${r.qtdFuncionarios} func.)`,
        liderNome: r.setor.liderNome,
        indicePrincipalPct: r.eficienciaPct,
        premioBase: r.premioBaseProducao,
        penalidadeIndicadoresPct: r.penalidadeAplicadaPct,
        valorPenalidadeIndicadores: r.valorPenalidadeIndicadores,
        premioFinal: r.premioFinal,
      })),
    ];
  };

  const downloadBlob = (filename: string, content: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const exportarConsolidadoDetalhadoCSV = () => {
    const fmt = (n: number, dec = 2) => n.toFixed(dec).replace(".", ",");
    const clean = (s?: string) => (s ?? "").replaceAll(";", ",").trim();

    const linhasLideres: string[] = [];
    const linhasIndicadores: string[] = [];

    const registrarLider = (item: {
      perfil: string;
      lider: string;
      area: string;
      equipe: string;
      metaPortas: string;
      portasBrutas: string;
      horasExtras: string;
      portasPerdidasHE: string;
      portasLiquidas: string;
      atingimentoMeta: string;
      indicePct: number;
      faixa: string;
      premioBase: number;
      penalidadePct: number;
      valorPenalidade: number;
      premioFinal: number;
      avaliacoes: typeof resultadoGeral.avaliacoesFontes;
    }) => {
      linhasLideres.push(
        [
          state.competenciaAtual,
          clean(item.perfil),
          clean(item.lider),
          clean(item.area),
          clean(item.equipe),
          item.metaPortas,
          item.portasBrutas,
          item.horasExtras,
          item.portasPerdidasHE,
          item.portasLiquidas,
          item.atingimentoMeta,
          `${fmt(item.indicePct)}%`,
          clean(item.faixa),
          fmt(item.premioBase),
          `-${fmt(item.penalidadePct, 1)}%`,
          `-${fmt(item.valorPenalidade)}`,
          fmt(item.premioFinal),
        ].join(";")
      );

      item.avaliacoes.forEach((av) => {
        const op = av.fonte.direcao === "menor" ? "<=" : ">=";
        linhasIndicadores.push(
          [
            clean(item.lider),
            clean(item.area),
            clean(av.fonte.nome),
            `${fmt(av.valorApurado)}${av.fonte.unidade}`,
            `${op} ${av.fonte.metaAlvo}${av.fonte.unidade}`,
            av.atingiuMeta ? "Meta Batida (0% perda)" : "Abaixo da Meta (Perde)",
            av.atingiuMeta ? "0,0%" : `-${fmt(av.penalidadeAplicadaPct, 1)}%`,
            av.atingiuMeta ? "0,00" : `-${fmt(av.valorPenalidadeReais)}`,
          ].join(";")
        );
      });
    };

    const fp = resultadoGeral.funilPlanta;
    registrarLider({
      perfil: "Líder Geral",
      lider: resultadoGeral.config.liderNome,
      area: "Coordenação Geral (Planta)",
      equipe: `${fp.qtdFuncionarios} pessoas`,
      metaPortas: `${fp.metaPortas}`,
      portasBrutas: fmt(fp.portasProduzidas, 0),
      horasExtras: `${fmt(fp.horasExtrasConsideradas, 1)}h`,
      portasPerdidasHE: `-${fmt(fp.portasPenalidadeHE, 1)}`,
      portasLiquidas: fmt(fp.portasLiquidasPPR, 1),
      atingimentoMeta: `${fmt(fp.atingimentoMetaPct, 1)}%`,
      indicePct: resultadoGeral.eficienciaPlantaPct,
      faixa: resultadoGeral.faixaAtingidaLabel,
      premioBase: resultadoGeral.premioBaseProducao,
      penalidadePct: resultadoGeral.penalidadeAplicadaPct,
      valorPenalidade: resultadoGeral.valorPenalidadeIndicadores,
      premioFinal: resultadoGeral.premioFinal,
      avaliacoes: resultadoGeral.avaliacoesFontes,
    });

    registrarLider({
      perfil: "Líder Qualidade",
      lider: resultadoQualidade.config.liderNome,
      area: resultadoQualidade.config.setorNome,
      equipe: `${state.setores.length} setores auditados`,
      metaPortas: `${state.metaPortasMes}`,
      portasBrutas: "Auditoria",
      horasExtras: "-",
      portasPerdidasHE: "-",
      portasLiquidas: "-",
      atingimentoMeta: "Índice Qualidade",
      indicePct: resultadoQualidade.indiceQualidadePct,
      faixa: resultadoQualidade.faixaAtingidaLabel,
      premioBase: resultadoQualidade.premioBaseQualidade,
      penalidadePct: resultadoQualidade.penalidadeAplicadaPct,
      valorPenalidade: resultadoQualidade.valorPenalidadeIndicadores,
      premioFinal: resultadoQualidade.premioFinal,
      avaliacoes: resultadoQualidade.avaliacoesFontes,
    });

    resultadosSetores.forEach((r) => {
      registrarLider({
        perfil: "Líder de Setor",
        lider: r.setor.liderNome,
        area: r.setor.nome,
        equipe: `${r.qtdFuncionarios} pessoas`,
        metaPortas: `${r.funil.metaPortas}`,
        portasBrutas: fmt(r.funil.portasProduzidas, 0),
        horasExtras: `${fmt(r.funil.horasExtrasConsideradas, 1)}h`,
        portasPerdidasHE: `-${fmt(r.funil.portasPenalidadeHE, 1)}`,
        portasLiquidas: fmt(r.funil.portasLiquidasPPR, 1),
        atingimentoMeta: `${fmt(r.funil.atingimentoMetaPct, 1)}%`,
        indicePct: r.eficienciaPct,
        faixa: r.faixaAtingidaLabel,
        premioBase: r.premioBaseProducao,
        penalidadePct: r.penalidadeAplicadaPct,
        valorPenalidade: r.valorPenalidadeIndicadores,
        premioFinal: r.premioFinal,
        avaliacoes: r.avaliacoesFontes,
      });
    });

    const csv = [
      `DEMONSTRATIVO CONSOLIDADO DE PAGAMENTO PPR (LÍDERES) — AGF PORTAS`,
      `Competência;${state.competenciaAtual};Meta Padrão (Portas);${state.metaPortasMes};Produção Real (Portas);${state.portasProduzidasMes};Total Folha PPR Líderes (R$);${fmt(totalFolhaMes)}`,
      `Composição do Modelo;80% Eficiência Principal (Portas - Penalidade Hora Extra) + 20% Indicadores de Penalização = 100%`,
      ``,
      `1. COMPOSIÇÃO DO PRÊMIO A PAGAR — LÍDERES`,
      `Competência;Perfil;Beneficiário;Área / Setor;Equipe;Meta Portas;Portas Produzidas;Horas Extras;Penalidade HE (Portas);Portas Líquidas PPR;% da Meta;Índice Tabela AGF;Faixa;Prêmio Base (R$);Perda Indicadores (%);Desconto Indicadores (R$);PPR Final a Pagar (R$)`,
      ...linhasLideres,
      `TOTAL FOLHA PPR (LÍDERES);;;;;;;;;;;;;;;;${fmt(totalFolhaMes)}`,
      ``,
      `2. DETALHAMENTO DOS INDICADORES DE PENALIZAÇÃO (20%) — VALOR EM R$ POR INDICADOR`,
      `Beneficiário;Área / Setor;Indicador;Apurado;Meta Esperada;Situação;% Penalidade;Desconto (R$)`,
      ...linhasIndicadores,
    ].join("\n");

    downloadBlob(
      `consolidado-ppr-lideres-agf-${state.competenciaAtual}.csv`,
      "\uFEFF" + csv,
      "text/csv;charset=utf-8;"
    );
    showToast("Demonstrativo consolidado dos líderes (.csv) exportado.");
  };

  const exportarCSV = exportarConsolidadoDetalhadoCSV;

  const exportarRelatorioHorasCSV = ({
    filtroSetor,
    filtroSituacao,
    busca = "",
  }: {
    filtroSetor: string;
    filtroSituacao: FiltroSituacaoHoras;
    busca?: string;
  }) => {
    const setorObj = state.setores.find((s) => s.id === filtroSetor);
    const setorNome = setorObj ? setorObj.nome : "Todos os Setores";
    const liderNome = setorObj ? setorObj.liderNome : "Todos os Líderes";
    const buscaNorm = busca.trim().toLowerCase();
    const horasDia = state.horasPadraoDia ?? 8;

    const filtrados = state.apontamentos
      .filter((a) => a.competencia === state.competenciaAtual)
      .filter((a) => filtroSetor === "todos" || a.setorId === filtroSetor)
      .filter((a) => {
        const tipo = resolverTipoApontamento(a);
        if (filtroSituacao === "todas") return true;
        if (filtroSituacao === "horas_extras") return tipo === "hora_extra";
        if (filtroSituacao === "horas_faltas") {
          return (
            tipo === "atraso" ||
            tipo === "saida_expediente" ||
            tipo === "falta"
          );
        }
        if (filtroSituacao === "atestados") {
          return tipo === "atestado_horas" || tipo === "atestado_dias";
        }
        return tipo === filtroSituacao;
      })
      .filter(
        (a) => !buscaNorm || a.funcionarioNome.toLowerCase().includes(buscaNorm)
      )
      .sort((a, b) => b.data.localeCompare(a.data));

    const fmtNum = (n: number) => n.toFixed(2).replace(".", ",");
    const clean = (s?: string) => (s ?? "").replaceAll(";", ",").trim();

    let totalExtras = 0;
    let totalFaltasSemAtestado = 0;
    let totalAtestados = 0;

    const detailRows = filtrados.map((ap) => {
      const s = state.setores.find((item) => item.id === ap.setorId);
      const det = calcularHorasApontamento(ap, horasDia);
      const tipoLabel = LABELS_TIPO_APONTAMENTO[det.tipo];

      if (det.tipo === "hora_extra") totalExtras += det.horasExtras;
      else if (det.isAtestado) totalAtestados += det.horasAusencia;
      else totalFaltasSemAtestado += det.horasAusencia;

      const periodoTexto =
        det.tipo === "atestado_dias" || ap.modoLancamento === "dias"
          ? `${ap.quantidadeDias ?? 1} dia(s) x ${ap.horasPorDia ?? horasDia}h`
          : ap.modoLancamento === "horas"
            ? `${fmtNum(det.horasEfetivas)}h diretas`
            : `${ap.horaInicio} - ${ap.horaTermino}`;

      return [
        ap.data.split("-").reverse().join("/"),
        clean(s?.nome ?? "-"),
        clean(ap.funcionarioNome),
        tipoLabel,
        periodoTexto,
        fmtNum(det.horasEfetivas),
        clean(ap.autorizacaoLider),
        det.tipo === "hora_extra" ? (ap.lanche ? "Sim" : "Não") : "-",
        clean(ap.observacao),
      ].join(";");
    });

    const linhas = [
      `RELATÓRIO DE HORAS EXTRAS E OCORRÊNCIAS — AGF PORTAS`,
      `Competência;${state.competenciaAtual};Setor;${clean(setorNome)};Líder;${clean(liderNome)}`,
      `Total Horas Extras;${fmtNum(totalExtras)}h;Total Faltas/Atrasos/Saídas;${fmtNum(totalFaltasSemAtestado)}h;Total Atestados;${fmtNum(totalAtestados)}h`,
      ``,
      `Data;Setor;Colaborador;Situação;Período / Duração;Duração (h);Autorização / Resp.;Lanche;Observação`,
      ...detailRows,
    ];

    const slugSetor = (setorObj?.nome ?? "todos")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    downloadBlob(
      `relatorio-horas-${slugSetor}-${state.competenciaAtual}.csv`,
      "\uFEFF" + linhas.join("\n"),
      "text/csv;charset=utf-8;"
    );
    showToast(`Relatório exportado (${setorNome} · ${filtrados.length} registros).`);
  };

  const exportarJSON = () => {
    downloadBlob(
      `backup-ppr-agf-${state.competenciaAtual}.json`,
      JSON.stringify(state, null, 2),
      "application/json"
    );
    showToast("Backup JSON exportado.");
  };

  const fecharMesAtual = (): FechamentoMensal => {
    const hoje = new Date().toISOString().slice(0, 10);
    const resumoLideres = montarResumoTodosLideres();

    const registro: FechamentoMensal = {
      id: `fech_${Date.now()}`,
      competencia: state.competenciaAtual,
      fechadoEm: hoje,
      metaPortasMes: state.metaPortasMes,
      portasProduzidasMes: state.portasProduzidasMes,
      totalFolhaPPR: totalFolhaMes,
      resumoLideres,
    };

    setState((prev) => ({
      ...prev,
      fechamentos: [
        registro,
        ...prev.fechamentos.filter(
          (f) => f.competencia !== prev.competenciaAtual
        ),
      ],
    }));

    showToast(
      `Mês ${state.competenciaAtual} fechado: ${formatBRL(totalFolhaMes)} (Líderes).`
    );
    return registro;
  };

  const restaurarDadosIniciais = () => {
    setState(AGF_SEED_STATE);
    localStorage.removeItem(STORAGE_KEY);
    showToast("Dados padrão da AGF restaurados.");
  };

  return (
    <PPRContext.Provider
      value={{
        state,
        hydrated,
        resultadosSetores,
        resultadoQualidade,
        resultadoGeral,
        totalFolhaMes,
        somaPesosIndicadoresPct,
        fechamento100Ok,
        setCompetenciaAtual,
        setMetaPortasMes,
        setPortasProduzidasMes,
        setDiasUteisMes,
        setHorasPadraoDia,
        setHorasNormaisPorFuncionarioMes,
        setContarSaidaEmAtrasos,
        balancearIndicadoresPara20Pct,
        balancearIndicadoresQualidadePara20Pct,
        adicionarSetor,
        atualizarSetor,
        atualizarAvaliacaoQualidadeSetor,
        atualizarLiderQualidade,
        atualizarLiderGeral,
        removerSetor,
        adicionarFuncionario,
        atualizarFuncionario,
        removerFuncionario,
        adicionarApontamentos,
        atualizarApontamento,
        removerApontamento,
        atualizarValorFonteSetor,
        adicionarFonte,
        atualizarFonte,
        removerFonte,
        atualizarFaixaProducao,
        fecharMesAtual,
        exportarCSV,
        exportarConsolidadoDetalhadoCSV,
        exportarRelatorioHorasCSV,
        exportarJSON,
        restaurarDadosIniciais,
        toastMessage,
        showToast,
      }}
    >
      {children}
    </PPRContext.Provider>
  );
}

export function usePPR() {
  const ctx = useContext(PPRContext);
  if (!ctx) {
    throw new Error("usePPR deve ser usado dentro de PPRProvider");
  }
  return ctx;
}
