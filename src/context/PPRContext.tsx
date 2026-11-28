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
import { AGF_SEED_STATE } from "@/data/agfSeedData";
import { calcularSetorLider } from "@/services/pprCalculator";
import { formatBRL } from "@/lib/utils";
import type {
  ApontamentoFormularioHoras,
  FechamentoMensal,
  FonteMeta,
  FuncionarioSetor,
  PPRDatabaseState,
  ResultadoSetorLider,
  SetorLider,
  ValorFonteSetor,
} from "@/types/ppr";

const STORAGE_KEY = "gestao_ppr_agf_state_v2";
const emptySubscribe = () => () => {};

export interface NovoApontamentoInput {
  competencia?: string;
  data: string;
  setorId: string;
  funcionarioId?: string;
  funcionarioNome: string;
  autorizacaoLider: string;
  horaInicio: string;
  horaTermino: string;
  chegadaReal?: string;
  lanche: boolean;
  observacao?: string;
}

interface PPRContextValue {
  state: PPRDatabaseState;
  hydrated: boolean;
  resultadosSetores: ResultadoSetorLider[];
  setCompetenciaAtual: (competencia: string) => void;
  setDiasUteisMes: (dias: number) => void;
  setTetoBonusFontesPct: (teto: number) => void;
  adicionarSetor: (nome: string, liderNome: string) => string;
  atualizarSetor: (setorId: string, patch: Partial<SetorLider>) => void;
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
  atualizarFaixaProducao: (eficiencia: number, premio: number) => void;
  fecharMesAtual: () => FechamentoMensal;
  exportarCSV: () => void;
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
          if (parsed?.setores?.length && parsed?.fontes?.length) {
            hasRestoredRef.current = true;
            setState(parsed);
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

  const setCompetenciaAtual = (competenciaAtual: string) => {
    setState((prev) => ({ ...prev, competenciaAtual }));
  };

  const setDiasUteisMes = (dias: number) => {
    setState((prev) => ({
      ...prev,
      diasUteisMes: Math.max(1, Math.min(31, Math.round(dias) || 22)),
    }));
  };

  const setTetoBonusFontesPct = (teto: number) => {
    setState((prev) => ({
      ...prev,
      tetoBonusFontesPct: Math.max(0, Math.min(100, teto)),
    }));
  };

  const adicionarSetor = (nome: string, liderNome: string): string => {
    const id = `setor_${Date.now()}`;
    const novo: SetorLider = {
      id,
      nome: nome.trim(),
      liderNome: liderNome.trim() || "Líder",
      horasBaseCLT: 220,
      horasNormaisPadrao: 176,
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
          autorizacaoLider: item.autorizacaoLider,
          horaInicio: item.horaInicio,
          horaTermino: item.horaTermino,
          chegadaReal: item.chegadaReal?.trim() || undefined,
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

  const atualizarFaixaProducao = (eficiencia: number, premio: number) => {
    setState((prev) => ({
      ...prev,
      faixasProducao: prev.faixasProducao.map((f) =>
        f.eficiencia === eficiencia ? { ...f, premio: Math.max(0, premio) } : f
      ),
    }));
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
    const header = [
      "Competência",
      "Setor",
      "Líder",
      "Funcionários",
      "Média Horas/Func.",
      "Eficiência (%)",
      "Produção (R$)",
      "Bônus Fontes (%)",
      "Status Mínimo",
      "PPR Final (R$)",
    ].join(";");

    const rows = resultadosSetores.map((r) =>
      [
        state.competenciaAtual,
        r.setor.nome,
        r.setor.liderNome,
        r.qtdFuncionarios,
        r.mediaHorasPorFunc.toFixed(2).replace(".", ","),
        r.eficienciaPct.toFixed(2).replace(".", ","),
        r.premioProducao.toFixed(2).replace(".", ","),
        `${r.bonusAplicadoPct.toFixed(1).replace(".", ",")}%`,
        r.anulouPorMinimo
          ? `ANULADO (${r.fontesQueAnularam.map((f) => f.fonte.nome).join(", ")})`
          : "OK",
        r.premioFinal.toFixed(2).replace(".", ","),
      ].join(";")
    );

    const total = resultadosSetores.reduce((acc, r) => acc + r.premioFinal, 0);
    rows.push(`TOTAL;;;;;;;;;${total.toFixed(2).replace(".", ",")}`);

    downloadBlob(
      `ppr-lideres-agf-${state.competenciaAtual}.csv`,
      "\uFEFF" + [header, ...rows].join("\n"),
      "text/csv;charset=utf-8;"
    );
    showToast("Planilha CSV exportada.");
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
    const resumoSetores = resultadosSetores.map((r) => ({
      setorId: r.setor.id,
      setorNome: r.setor.nome,
      liderNome: r.setor.liderNome,
      qtdFuncionarios: r.qtdFuncionarios,
      mediaHorasPorFunc: r.mediaHorasPorFunc,
      eficienciaPct: r.eficienciaPct,
      premioProducao: r.premioProducao,
      bonusFontesPct: r.bonusAplicadoPct,
      anulouPorMinimo: r.anulouPorMinimo,
      motivoAnulacao: r.anulouPorMinimo
        ? r.fontesQueAnularam.map((f) => f.fonte.nome).join(", ")
        : undefined,
      premioFinal: r.premioFinal,
    }));

    const totalFolhaPPR = Number(
      resumoSetores.reduce((acc, s) => acc + s.premioFinal, 0).toFixed(2)
    );

    const registro: FechamentoMensal = {
      id: `fech_${Date.now()}`,
      competencia: state.competenciaAtual,
      fechadoEm: hoje,
      totalFolhaPPR,
      resumoSetores,
    };

    setState((prev) => ({
      ...prev,
      fechamentos: [
        registro,
        ...prev.fechamentos.filter((f) => f.competencia !== prev.competenciaAtual),
      ],
    }));

    showToast(
      `Mês ${state.competenciaAtual} fechado: ${formatBRL(totalFolhaPPR)}.`
    );
    return registro;
  };

  const restaurarDadosIniciais = () => {
    setState(AGF_SEED_STATE);
    localStorage.removeItem(STORAGE_KEY);
    showToast("Dados de exemplo restaurados.");
  };

  return (
    <PPRContext.Provider
      value={{
        state,
        hydrated,
        resultadosSetores,
        setCompetenciaAtual,
        setDiasUteisMes,
        setTetoBonusFontesPct,
        adicionarSetor,
        atualizarSetor,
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
