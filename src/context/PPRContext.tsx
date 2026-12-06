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
import {
  AGF_SEED_STATE,
  FAIXAS_PRODUCAO_OPERACIONAL,
} from "@/data/agfSeedData";
import {
  calcularDetalheBonusPorFonte,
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
  BaseEficienciaColaborador,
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

const STORAGE_KEY = "gestao_ppr_agf_state_v3";
const emptySubscribe = () => () => {};

function normalizarEstadoRestaurado(raw: PPRDatabaseState): PPRDatabaseState {
  const apontamentos = (raw.apontamentos ?? []).map((ap) => {
    const tipo = resolverTipoApontamento(ap);
    let horaInicio = ap.horaInicio;
    let chegadaReal = ap.chegadaReal;

    // Migração suave de registros legados com 'chegadaReal' -> horário real direto no Início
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
      tipo,
      chegadaReal,
    };
  });

  return {
    ...raw,
    horasPadraoDia: raw.horasPadraoDia ?? 8,
    descontarAtestadoNaProducao: raw.descontarAtestadoNaProducao ?? true,
    contarSaidaEmAtrasos: raw.contarSaidaEmAtrasos ?? true,
    baseEficienciaColaborador: raw.baseEficienciaColaborador ?? "individual",
    aplicarBonusSetorColaborador: raw.aplicarBonusSetorColaborador ?? true,
    zerarColaboradorPorFaltaIndividual:
      raw.zerarColaboradorPorFaltaIndividual ?? true,
    faixasProducaoOperacional:
      raw.faixasProducaoOperacional && raw.faixasProducaoOperacional.length > 0
        ? raw.faixasProducaoOperacional
        : FAIXAS_PRODUCAO_OPERACIONAL,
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
  totalFolhaColaboradores: number;
  totalFolhaGeral: number;
  setCompetenciaAtual: (competencia: string) => void;
  setDiasUteisMes: (dias: number) => void;
  setHorasPadraoDia: (horas: number) => void;
  setDescontarAtestadoNaProducao: (descontar: boolean) => void;
  setContarSaidaEmAtrasos: (contar: boolean) => void;
  setBaseEficienciaColaborador: (modo: BaseEficienciaColaborador) => void;
  setAplicarBonusSetorColaborador: (aplicar: boolean) => void;
  setZerarColaboradorPorFaltaIndividual: (zerar: boolean) => void;
  setTetoBonusFontesPct: (teto: number) => void;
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
  adicionarFonte: (fonte: Omit<FonteMeta, "id">) => void;
  atualizarFonte: (fonteId: string, patch: Partial<FonteMeta>) => void;
  removerFonte: (fonteId: string) => void;
  atualizarFaixaProducao: (
    tabela: "operacional" | "setor" | "geral",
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
          const parsed = JSON.parse(raw) as PPRDatabaseState;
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

  const totalFolhaColaboradores = useMemo(() => {
    return Number(
      resultadosSetores
        .reduce((acc, r) => acc + r.totalPremioColaboradoresSetor, 0)
        .toFixed(2)
    );
  }, [resultadosSetores]);

  const totalFolhaGeral = useMemo(() => {
    return Number((totalFolhaMes + totalFolhaColaboradores).toFixed(2));
  }, [totalFolhaMes, totalFolhaColaboradores]);

  const setCompetenciaAtual = (competenciaAtual: string) => {
    setState((prev) => ({ ...prev, competenciaAtual }));
  };

  const setDiasUteisMes = (dias: number) => {
    setState((prev) => ({
      ...prev,
      diasUteisMes: Math.max(1, Math.min(31, Math.round(dias) || 22)),
    }));
  };

  const setHorasPadraoDia = (horas: number) => {
    setState((prev) => ({
      ...prev,
      horasPadraoDia: Math.max(1, Math.min(24, Number(horas) || 8)),
    }));
  };

  const setDescontarAtestadoNaProducao = (descontarAtestadoNaProducao: boolean) => {
    setState((prev) => ({ ...prev, descontarAtestadoNaProducao }));
  };

  const setContarSaidaEmAtrasos = (contarSaidaEmAtrasos: boolean) => {
    setState((prev) => ({ ...prev, contarSaidaEmAtrasos }));
  };

  const setBaseEficienciaColaborador = (
    baseEficienciaColaborador: BaseEficienciaColaborador
  ) => {
    setState((prev) => ({ ...prev, baseEficienciaColaborador }));
  };

  const setAplicarBonusSetorColaborador = (
    aplicarBonusSetorColaborador: boolean
  ) => {
    setState((prev) => ({ ...prev, aplicarBonusSetorColaborador }));
  };

  const setZerarColaboradorPorFaltaIndividual = (
    zerarColaboradorPorFaltaIndividual: boolean
  ) => {
    setState((prev) => ({ ...prev, zerarColaboradorPorFaltaIndividual }));
  };

  const setTetoBonusFontesPct = (teto: number) => {
    setState((prev) => ({
      ...prev,
      tetoBonusFontesPct: Math.max(0, Math.min(100, teto)),
    }));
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
      horasBaseCLT: 220,
      horasNormaisPadrao: 176,
      faltasExtrasSemNome: 0,
      horasDescontoExtrasSemNome: 0,
      avaliacaoQualidade: {
        retrabalhoPct: 2.0,
        gestaoQuadrosPts: 90,
        organizacao5sPts: 90,
      },
      valoresFontes: state.fontes.map((f) => ({
        fonteId: f.id,
        valorManual: f.metaBonus,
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
    const setor = state.setores.find((s) => s.id === setorId);
    const id = `func_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    const novo: FuncionarioSetor = {
      id,
      setorId,
      nome: nome.trim(),
      horasNormaisMes: horasNormaisMes ?? setor?.horasNormaisPadrao ?? 176,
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
          const setor = prev.setores.find((s) => s.id === item.setorId);
          funcMatch = {
            id: `func_${Date.now()}_${idx}_${Math.random()
              .toString(36)
              .slice(2, 5)}`,
            setorId: item.setorId,
            nome: nomeLimpo,
            horasNormaisMes: setor?.horasNormaisPadrao ?? 176,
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
        ? "Registro salvo no formulário."
        : `${items.length} registros salvos no formulário.`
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

  const adicionarFonte = (fonteInput: Omit<FonteMeta, "id">) => {
    const id = `fonte_${Date.now()}`;
    const novaFonte: FonteMeta = { ...fonteInput, id };
    setState((prev) => ({
      ...prev,
      fontes: [...prev.fontes, novaFonte],
      setores: prev.setores.map((s) => ({
        ...s,
        valoresFontes: [
          ...s.valoresFontes,
          {
            fonteId: id,
            valorManual: novaFonte.metaBonus,
            usarAutomatico: novaFonte.origemDados !== "manual",
          },
        ],
      })),
    }));
    showToast(`Fonte "${novaFonte.nome}" adicionada.`);
  };

  const atualizarFonte = (fonteId: string, patch: Partial<FonteMeta>) => {
    setState((prev) => ({
      ...prev,
      fontes: prev.fontes.map((f) =>
        f.id === fonteId ? { ...f, ...patch } : f
      ),
    }));
  };

  const removerFonte = (fonteId: string) => {
    setState((prev) => ({
      ...prev,
      fontes: prev.fontes.filter((f) => f.id !== fonteId),
      setores: prev.setores.map((s) => ({
        ...s,
        valoresFontes: s.valoresFontes.filter((vf) => vf.fonteId !== fonteId),
      })),
    }));
    showToast("Fonte removida.");
  };

  const atualizarFaixaProducao = (
    tabela: "operacional" | "setor" | "geral",
    eficiencia: number,
    premio: number
  ) => {
    setState((prev) => {
      if (tabela === "operacional") {
        const atual =
          prev.faixasProducaoOperacional &&
          prev.faixasProducaoOperacional.length > 0
            ? prev.faixasProducaoOperacional
            : FAIXAS_PRODUCAO_OPERACIONAL;
        return {
          ...prev,
          faixasProducaoOperacional: atual.map((f) =>
            f.eficiencia === eficiencia
              ? { ...f, premio: Math.max(0, premio) }
              : f
          ),
        };
      }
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
    const lista: ResumoLiderFechamento[] = [
      {
        id: "lider_geral",
        perfil: "lider_geral",
        areaNome: `Coordenação Geral (${resultadoGeral.totalFuncionariosPlanta} func.)`,
        liderNome: resultadoGeral.config.liderNome,
        indicePrincipalPct: resultadoGeral.eficienciaPlantaPct,
        premioBase: resultadoGeral.premioProducao,
        bonusFontesPct: resultadoGeral.bonusAplicadoPct,
        anulouPorMinimo: resultadoGeral.anulouPorMinimo,
        motivoAnulacao: resultadoGeral.anulouPorMinimo
          ? resultadoGeral.fontesQueAnularam.map((f) => f.fonte.nome).join(", ")
          : undefined,
        premioFinal: resultadoGeral.premioFinal,
      },
      {
        id: "lider_qualidade",
        perfil: "lider_qualidade",
        areaNome: `${resultadoQualidade.config.setorNome} (Auditoria Fabril)`,
        liderNome: resultadoQualidade.config.liderNome,
        indicePrincipalPct: resultadoQualidade.indiceQualidadePct,
        premioBase: resultadoQualidade.premioBaseQualidade,
        bonusFontesPct: resultadoQualidade.bonusAplicadoPct,
        anulouPorMinimo: resultadoQualidade.anulouPorMinimo,
        motivoAnulacao: resultadoQualidade.anulouPorMinimo
          ? resultadoQualidade.fontesQueAnularam
              .map((f) => f.fonte.nome)
              .join(", ")
          : undefined,
        premioFinal: resultadoQualidade.premioFinal,
      },
      ...resultadosSetores.map((r) => ({
        id: r.setor.id,
        perfil: "lider_setor" as const,
        areaNome: `${r.setor.nome} (${r.qtdFuncionarios} func.)`,
        liderNome: r.setor.liderNome,
        indicePrincipalPct: r.eficienciaPct,
        premioBase: r.premioProducao,
        bonusFontesPct: r.bonusAplicadoPct,
        anulouPorMinimo: r.anulouPorMinimo,
        motivoAnulacao: r.anulouPorMinimo
          ? r.fontesQueAnularam.map((f) => f.fonte.nome).join(", ")
          : undefined,
        premioFinal: r.premioFinal,
      })),
    ];
    return lista;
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

  const exportarCSV = () => {
    const resumo = montarResumoTodosLideres();
    const header = [
      "Competência",
      "Perfil",
      "Setor / Área",
      "Líder",
      "Índice Principal (%)",
      "Base 80% (R$)",
      "Bônus Fontes (%)",
      "Status Mínimo",
      "PPR Final (R$)",
    ].join(";");

    const rows = resumo.map((r) =>
      [
        state.competenciaAtual,
        r.perfil === "lider_geral"
          ? "Líder Geral"
          : r.perfil === "lider_qualidade"
            ? "Líder Qualidade"
            : "Líder de Setor",
        r.areaNome,
        r.liderNome,
        r.indicePrincipalPct.toFixed(2).replace(".", ","),
        r.premioBase.toFixed(2).replace(".", ","),
        `${r.bonusFontesPct.toFixed(1).replace(".", ",")}%`,
        r.anulouPorMinimo ? `ANULADO (${r.motivoAnulacao})` : "OK",
        r.premioFinal.toFixed(2).replace(".", ","),
      ].join(";")
    );

    rows.push(`TOTAL;;;;;;;;${totalFolhaMes.toFixed(2).replace(".", ",")}`);

    downloadBlob(
      `ppr-lideres-agf-${state.competenciaAtual}.csv`,
      "\uFEFF" + [header, ...rows].join("\n"),
      "text/csv;charset=utf-8;"
    );
    showToast("Planilha CSV exportada com todos os 6 líderes.");
  };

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

    interface ResumoPessoaCSV {
      nome: string;
      setor: string;
      extras: number;
      atrasos: number;
      saidas: number;
      faltas: number;
      atestados: number;
    }
    const porPessoa = new Map<string, ResumoPessoaCSV>();

    const detailRows = filtrados.map((ap) => {
      const s = state.setores.find((item) => item.id === ap.setorId);
      const det = calcularHorasApontamento(ap, horasDia);
      const tipoLabel = LABELS_TIPO_APONTAMENTO[det.tipo];

      if (det.tipo === "hora_extra") totalExtras += det.horasExtras;
      else if (det.isAtestado) totalAtestados += det.horasAusencia;
      else totalFaltasSemAtestado += det.horasAusencia;

      const key = `${ap.setorId}::${ap.funcionarioNome.trim().toLowerCase()}`;
      const atual = porPessoa.get(key) ?? {
        nome: ap.funcionarioNome,
        setor: s?.nome ?? "-",
        extras: 0,
        atrasos: 0,
        saidas: 0,
        faltas: 0,
        atestados: 0,
      };
      if (det.tipo === "hora_extra") atual.extras += det.horasExtras;
      else if (det.tipo === "atraso") atual.atrasos += det.horasAusencia;
      else if (det.tipo === "saida_expediente") atual.saidas += det.horasAusencia;
      else if (det.tipo === "falta") atual.faltas += det.horasAusencia;
      else if (det.isAtestado) atual.atestados += det.horasAusencia;
      porPessoa.set(key, atual);

      const periodoTexto =
        det.tipo === "atestado_dias" || ap.modoLancamento === "dias"
          ? `${ap.quantidadeDias ?? 1} dia(s) x ${ap.horasPorDia ?? horasDia}h`
          : ap.modoLancamento === "horas"
            ? `${fmtNum(det.horasEfetivas)}h diretas`
            : `${ap.horaInicio} - ${ap.horaTermino}`;

      const impactoTexto =
        det.tipo === "hora_extra"
          ? `+${fmtNum(det.horasExtras)}`
          : `-${fmtNum(det.horasAusencia)}`;

      return [
        ap.data.split("-").reverse().join("/"),
        clean(s?.nome ?? "-"),
        clean(ap.funcionarioNome),
        tipoLabel,
        periodoTexto,
        impactoTexto,
        clean(ap.autorizacaoLider),
        det.tipo === "hora_extra" ? (ap.lanche ? "Sim" : "Não") : "-",
        clean(ap.observacao),
      ].join(";");
    });

    const resumoRows = Array.from(porPessoa.values())
      .sort((a, b) => a.nome.localeCompare(b.nome, "pt-BR"))
      .map((p) => {
        const faltasTot = p.atrasos + p.saidas + p.faltas;
        const saldo = p.extras - faltasTot;
        return [
          clean(p.setor),
          clean(p.nome),
          fmtNum(p.extras),
          fmtNum(p.atrasos),
          fmtNum(p.saidas),
          fmtNum(p.faltas),
          fmtNum(p.atestados),
          fmtNum(saldo),
        ].join(";");
      });

    const linhas = [
      `RELATÓRIO TRANSPARENTE DE HORAS E OCORRÊNCIAS — AGF`,
      `Competência;${state.competenciaAtual};Setor;${clean(setorNome)};Líder;${clean(liderNome)}`,
      `Total Horas Extras (+);${fmtNum(totalExtras)}h;Total Faltas/Atrasos/Saídas (-);${fmtNum(totalFaltasSemAtestado)}h;Total Atestados Justificados;${fmtNum(totalAtestados)}h;Saldo (Extras - Faltas);${fmtNum(totalExtras - totalFaltasSemAtestado)}h`,
      ``,
      `1. LANÇAMENTOS DETALHADOS (${filtrados.length} registros)`,
      `Data;Setor;Colaborador;Situação;Período / Duração;Impacto (h);Autorização / Resp.;Lanche;Observação`,
      ...detailRows,
      ``,
      `2. RESUMO CONSOLIDADO POR COLABORADOR`,
      `Setor;Colaborador;Horas Extras (h);Atrasos (h);Saídas Expediente (h);Faltas (h);Atestados Justif. (h);Saldo Extras - Faltas (h)`,
      ...resumoRows,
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

  const exportarConsolidadoDetalhadoCSV = () => {
    const fmt = (n: number, dec = 2) => n.toFixed(dec).replace(".", ",");
    const clean = (s?: string) => (s ?? "").replaceAll(";", ",").trim();

    const linhasLideres: string[] = [];
    const linhasFontes: string[] = [];

    const registrarLider = (item: {
      perfil: string;
      lider: string;
      area: string;
      equipe: string;
      baseFormula: string;
      indicePct: number;
      faixa: string;
      premioBase: number;
      somaBrutaPct: number;
      bonusAplicadoPct: number;
      valorBonus: number;
      anulou: boolean;
      motivoAnulacao: string;
      premioFinal: number;
      fontes: typeof resultadoGeral.avaliacoesFontes;
    }) => {
      linhasLideres.push(
        [
          state.competenciaAtual,
          clean(item.perfil),
          clean(item.lider),
          clean(item.area),
          clean(item.equipe),
          clean(item.baseFormula),
          `${fmt(item.indicePct)}%`,
          clean(item.faixa),
          fmt(item.premioBase),
          `${fmt(item.somaBrutaPct, 1)}%`,
          `${fmt(item.bonusAplicadoPct, 1)}%`,
          fmt(item.valorBonus),
          item.anulou ? "ANULADO" : "APROVADO",
          clean(item.motivoAnulacao || "-"),
          fmt(item.premioFinal),
        ].join(";")
      );

      const notas = calcularDetalheBonusPorFonte({
        avaliacoesFontes: item.fontes,
        premioBase: item.premioBase,
        somaBrutaBonusPct: item.somaBrutaPct,
        bonusAplicadoPct: item.bonusAplicadoPct,
        valorBonusTotal: item.valorBonus,
        anulou: item.anulou,
      });

      notas.forEach((nb) => {
        const op = nb.direcao === "menor" ? "<=" : ">=";
        linhasFontes.push(
          [
            clean(item.lider),
            clean(item.area),
            clean(nb.fonteNome),
            `${fmt(nb.valorApurado)}${nb.unidade}`,
            `${op} ${nb.minimoAceitavel}${nb.unidade}`,
            `${op} ${nb.metaBonus}${nb.unidade}`,
            nb.status === "anulou"
              ? "ZERA PPR (Abaixo Minimo)"
              : nb.status === "meta"
                ? "Bateu Meta"
                : "Dentro do Minimo",
            `+${fmt(nb.bonusEfetivoPct, 1)}%`,
            fmt(nb.valorEfetivoReais),
          ].join(";")
        );
      });
    };

    registrarLider({
      perfil: "Líder Geral",
      lider: resultadoGeral.config.liderNome,
      area: "Coordenação Geral (Planta)",
      equipe: `${resultadoGeral.totalFuncionariosPlanta} pessoas`,
      baseFormula: `(${fmt(resultadoGeral.totalHorasNormaisPlanta, 1)}h + ${fmt(resultadoGeral.totalHorasFormularioPlanta, 1)}h - ${fmt(resultadoGeral.totalHorasDescontosPlanta, 1)}h) / ${resultadoGeral.totalFuncionariosPlanta} / 220h`,
      indicePct: resultadoGeral.eficienciaPlantaPct,
      faixa: resultadoGeral.faixaAtingidaLabel,
      premioBase: resultadoGeral.premioProducao,
      somaBrutaPct: resultadoGeral.somaBrutaBonusPct,
      bonusAplicadoPct: resultadoGeral.bonusAplicadoPct,
      valorBonus: resultadoGeral.valorBonusFontes,
      anulou: resultadoGeral.anulouPorMinimo,
      motivoAnulacao: resultadoGeral.fontesQueAnularam
        .map((f) => `${f.fonte.nome} (${f.valorApurado}${f.fonte.unidade})`)
        .join(", "),
      premioFinal: resultadoGeral.premioFinal,
      fontes: resultadoGeral.avaliacoesFontes,
    });

    registrarLider({
      perfil: "Líder Qualidade",
      lider: resultadoQualidade.config.liderNome,
      area: resultadoQualidade.config.setorNome,
      equipe: `${state.setores.length} setores auditados`,
      baseFormula: `Retrabalho ${fmt(resultadoQualidade.mediaRetrabalhoSetores)}% (${resultadoQualidade.config.pesoRetrabalho}%) + 5S ${fmt(resultadoQualidade.media5SSetores, 1)} (${resultadoQualidade.config.peso5S}%) + Quadros ${fmt(resultadoQualidade.mediaQuadrosSetores, 1)} (${resultadoQualidade.config.pesoQuadros}%)`,
      indicePct: resultadoQualidade.indiceQualidadePct,
      faixa: resultadoQualidade.faixaAtingidaLabel,
      premioBase: resultadoQualidade.premioBaseQualidade,
      somaBrutaPct: resultadoQualidade.somaBrutaBonusPct,
      bonusAplicadoPct: resultadoQualidade.bonusAplicadoPct,
      valorBonus: resultadoQualidade.valorBonusFontes,
      anulou: resultadoQualidade.anulouPorMinimo,
      motivoAnulacao: resultadoQualidade.fontesQueAnularam
        .map((f) => `${f.fonte.nome} (${f.valorApurado}${f.fonte.unidade})`)
        .join(", "),
      premioFinal: resultadoQualidade.premioFinal,
      fontes: resultadoQualidade.avaliacoesFontes,
    });

    resultadosSetores.forEach((r) => {
      registrarLider({
        perfil: "Líder de Setor",
        lider: r.setor.liderNome,
        area: r.setor.nome,
        equipe: `${r.qtdFuncionarios} pessoas`,
        baseFormula: `(${fmt(r.totalHorasNormais, 1)}h + ${fmt(r.totalHorasFormulario, 1)}h - ${fmt(r.totalHorasDescontos, 1)}h) / ${r.qtdFuncionarios} / ${r.setor.horasBaseCLT}h`,
        indicePct: r.eficienciaPct,
        faixa: r.faixaAtingidaLabel,
        premioBase: r.premioProducao,
        somaBrutaPct: r.somaBrutaBonusPct,
        bonusAplicadoPct: r.bonusAplicadoPct,
        valorBonus: r.valorBonusFontes,
        anulou: r.anulouPorMinimo,
        motivoAnulacao: r.fontesQueAnularam
          .map((f) => `${f.fonte.nome} (${f.valorApurado}${f.fonte.unidade})`)
          .join(", "),
        premioFinal: r.premioFinal,
        fontes: r.avaliacoesFontes,
      });
    });

    const aplicarBonusColab = state.aplicarBonusSetorColaborador ?? true;
    const linhasColaboradores: string[] = [];
    resultadosSetores.forEach((r) => {
      r.detalhesFuncionarios.forEach((det) => {
        const statusColab = det.anulouColaborador
          ? `ANULADO (${det.motivoAnulacaoColaborador ?? "Trava"})`
          : det.premioBaseColaborador <= 0
            ? "ABAIXO DE 72%"
            : "APROVADO";
        const notasColab = calcularDetalheBonusPorFonte({
          avaliacoesFontes: r.avaliacoesFontes,
          premioBase: det.premioBaseColaborador,
          somaBrutaBonusPct: r.somaBrutaBonusPct,
          bonusAplicadoPct: det.bonusColaboradorPct,
          valorBonusTotal: det.valorBonusColaborador,
          anulou: det.anulouColaborador,
          aplicarBonus: aplicarBonusColab,
        });
        const valoresNotasCols = state.fontes.map((f) => {
          const nb = notasColab.find((n) => n.fonteId === f.id);
          return fmt(nb ? nb.valorEfetivoReais : 0);
        });
        linhasColaboradores.push(
          [
            clean(r.setor.nome),
            clean(r.setor.liderNome),
            clean(det.funcionario.nome),
            fmt(det.horasNormais, 1),
            fmt(det.horasFormulario, 1),
            fmt(det.horasDescontoFormulario, 1),
            fmt(det.funcionario.horasDescontoManual, 1),
            fmt(det.horasAtestado, 1),
            `${det.minutosAtrasoFormulario} min`,
            det.teveFaltaIndividual ? "Sim" : "Não",
            fmt(det.horasEfetivas, 1),
            `${fmt(det.eficienciaIndividualPct, 1)}%`,
            clean(det.faixaColaboradorLabel),
            fmt(det.premioBaseColaborador),
            ...valoresNotasCols,
            `${fmt(det.bonusColaboradorPct, 1)}%`,
            fmt(det.valorBonusColaborador),
            clean(statusColab),
            fmt(det.premioFinalColaborador),
          ].join(";")
        );
      });
      if (r.resumoNaoListados) {
        const grp = r.resumoNaoListados;
        const statusGrp = grp.anulouPorSetor
          ? `ANULADO (${grp.motivoAnulacao ?? "Trava setor"})`
          : grp.premioBaseUnitario <= 0
            ? "ABAIXO DE 72%"
            : `${grp.qtdElegiveis}/${grp.qtdPessoas} ELEGIVEIS (${fmt(grp.premioFinalUnitario)}/pess.)`;
        const notasGrp = calcularDetalheBonusPorFonte({
          avaliacoesFontes: r.avaliacoesFontes,
          premioBase: grp.premioBaseUnitario,
          somaBrutaBonusPct: r.somaBrutaBonusPct,
          bonusAplicadoPct: grp.bonusPct,
          valorBonusTotal: grp.valorBonusUnitario,
          anulou: grp.anulouPorSetor,
          aplicarBonus: aplicarBonusColab,
        });
        const valoresNotasGrp = state.fontes.map((f) => {
          const nb = notasGrp.find((n) => n.fonteId === f.id);
          const unit = nb ? nb.valorEfetivoReais : 0;
          return `${fmt(unit * grp.qtdElegiveis)} (${fmt(unit)}/p)`;
        });
        linhasColaboradores.push(
          [
            clean(r.setor.nome),
            clean(r.setor.liderNome),
            `Demais colaboradores (${grp.qtdPessoas} pessoas padrao)`,
            fmt(grp.horasNormais, 1),
            fmt(grp.horasExtras, 1),
            fmt(grp.horasDescForm, 1),
            fmt(grp.horasDescManual, 1),
            fmt(grp.horasAtestado, 1),
            "0 min",
            grp.qtdComFalta > 0 ? `${grp.qtdComFalta} pessoa(s)` : "Não",
            fmt(grp.horasEfetivas, 1),
            `${fmt(grp.eficienciaMediaPct, 1)}%`,
            clean(grp.faixaLabel),
            `${fmt(grp.premioBaseUnitario)}/pess.`,
            ...valoresNotasGrp,
            `${fmt(grp.bonusPct, 1)}%`,
            `${fmt(grp.valorBonusUnitario)}/pess.`,
            clean(statusGrp),
            fmt(grp.premioFinalTotalGrupo),
          ].join(";")
        );
      }
    });

    const headersNotasCSV = state.fontes.map(
      (f) => `Nota: ${clean(f.nome)} (+${f.bonusPct}% R$)`
    );
    const padColsTotais = ";".repeat(17 + state.fontes.length);

    const csv = [
      `DEMONSTRATIVO CONSOLIDADO DE PAGAMENTO PPR — AGF PORTAS`,
      `Competência;${state.competenciaAtual};Folha Líderes (R$);${fmt(totalFolhaMes)};Folha Colaboradores (R$);${fmt(totalFolhaColaboradores)};TOTAL GERAL PPR (R$);${fmt(totalFolhaGeral)};Teto Bônus;+${state.tetoBonusFontesPct}%`,
      ``,
      `1. COMPOSIÇÃO DO PRÊMIO A PAGAR — LÍDERES`,
      `Competência;Perfil;Beneficiário;Área / Setor;Equipe;Memória Índice Principal;Índice (%);Faixa;Prêmio Base (R$);Bônus Bruto (%);Bônus Aplicado (%);Valor Bônus (R$);Status Trava;Motivo Anulação;PPR Final (R$)`,
      ...linhasLideres,
      `SUBTOTAL LÍDERES;;;;;;;;;;;;;;${fmt(totalFolhaMes)}`,
      ``,
      `2. DETALHAMENTO EM R$ DE CADA NOTA DOS +${state.tetoBonusFontesPct}% — LÍDERES`,
      `Beneficiário;Área / Setor;Fonte / Nota;Apurado;Mínimo Aceitável;Meta Bônus;Situação;Bônus Ganho (%);Valor da Nota (R$)`,
      ...linhasFontes,
      ``,
      `3. PAGAMENTO E COMPOSIÇÃO DE CADA NOTA POR COLABORADOR (TABELA OPERACIONAL)`,
      [
        "Setor",
        "Líder",
        "Colaborador",
        "Normais (h)",
        "Horas Extras (+)",
        "Desc. Passo 1 (-)",
        "Ajuste Manual (-)",
        "Atestados Justif. (h)",
        "Atrasos/Saídas",
        "Falta Injustificada",
        "Horas Efetivas (h)",
        "Eficiência Indiv. (% / 220h)",
        "Faixa Operacional",
        "Prêmio Base (R$)",
        ...headersNotasCSV,
        "Bônus Setor (%)",
        "Valor Bônus Total (R$)",
        "Situação Pagamento",
        "Valor a Pagar (R$)",
      ].join(";"),
      ...linhasColaboradores,
      `SUBTOTAL EQUIPES OPERACIONAIS${padColsTotais}${fmt(totalFolhaColaboradores)}`,
      `TOTAL GERAL FOLHA PPR (LÍDERES + EQUIPES)${padColsTotais}${fmt(totalFolhaGeral)}`,
    ].join("\n");

    downloadBlob(
      `consolidado-pagamento-ppr-agf-${state.competenciaAtual}.csv`,
      "\uFEFF" + csv,
      "text/csv;charset=utf-8;"
    );
    showToast("Demonstrativo consolidado (.csv) exportado para pagamento.");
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
      totalFolhaPPR: totalFolhaGeral,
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
      `Mês ${state.competenciaAtual} fechado: ${formatBRL(totalFolhaGeral)} (Líderes + Equipes).`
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
        totalFolhaColaboradores,
        totalFolhaGeral,
        setCompetenciaAtual,
        setDiasUteisMes,
        setHorasPadraoDia,
        setDescontarAtestadoNaProducao,
        setContarSaidaEmAtrasos,
        setBaseEficienciaColaborador,
        setAplicarBonusSetorColaborador,
        setZerarColaboradorPorFaltaIndividual,
        setTetoBonusFontesPct,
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
