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
  FAIXAS_BONUS_QUALIDADE_ASSIDUIDADE,
  FAIXAS_BONUS_QUALIDADE_AUDITORIAS,
  FAIXAS_BONUS_QUALIDADE_PRODUCAO,
  FAIXAS_BONUS_QUALIDADE_RECLAMACAO,
  FAIXAS_QUALIDADE_ASSIDUIDADE,
  FAIXAS_QUALIDADE_AUDITORIAS,
  FAIXAS_QUALIDADE_PRODUCAO,
  FAIXAS_QUALIDADE_RECLAMACAO,
  FONTES_PADRAO_AGF,
  gerarFaixasBonusPadrao,
  gerarFaixasPenalidadePadrao,
  recalcularLabelsFaixasBonus,
  recalcularLabelsFaixasPenalidade,
} from "@/data/agfSeedData";
import {
  exportarConsolidadoPPRXlsx,
  exportarRelatorioHorasXlsx,
} from "@/services/excelExportService";
import {
  calcularLiderGeral,
  calcularLiderQualidade,
  calcularSetorLider,
  obterBonusMaximoFonte,
  obterPenalidadeMaximaFonte,
  parseHoraParaMinutos,
  resolverTipoApontamento,
} from "@/services/pprCalculator";
import { formatBRL } from "@/lib/utils";
import type {
  ApontamentoFormularioHoras,
  AvaliacaoQualidadeSetor,
  ConfigLiderGeral,
  ConfigLiderQualidade,
  FaixaBonusIndicador,
  FaixaPenalidadeIndicador,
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

const STORAGE_KEY = "gestao_ppr_agf_state_v6";
const LEGACY_STORAGE_KEY_V5 = "gestao_ppr_agf_state_v5";
const LEGACY_STORAGE_KEY_V4 = "gestao_ppr_agf_state_v4";
const COMPETENCIA_LOCAL_KEY = "gestao_prr_agf_competencia_local";
const emptySubscribe = () => () => {};

export type CloudSyncStatus = "loading" | "saving" | "saved" | "error" | "offline";
export type ToastVariant = "info" | "success" | "error";

export interface ResultadoSalvarApontamentos {
  ok: boolean;
  count: number;
  savedIds: string[];
  error?: string;
}

function buildWorkspacePayload(s: PPRDatabaseState): Partial<PPRDatabaseState> {
  return {
    metaPortasMes: s.metaPortasMes,
    portasProduzidasMes: s.portasProduzidasMes,
    diasUteisMes: s.diasUteisMes,
    horasPadraoDia: s.horasPadraoDia,
    horasNormaisPorFuncionarioMes: s.horasNormaisPorFuncionarioMes,
    contarSaidaEmAtrasos: s.contarSaidaEmAtrasos,
    pesoEficienciaPrincipalPct: s.pesoEficienciaPrincipalPct,
    orcamentoIndicadoresPct: s.orcamentoIndicadoresPct,
    faixasProducaoSetor: s.faixasProducaoSetor,
    faixasProducaoGeral: s.faixasProducaoGeral,
    fontes: s.fontes,
    liderQualidade: s.liderQualidade,
    liderGeral: s.liderGeral,
    setores: s.setores,
    fechamentos: s.fechamentos,
  };
}

function formatHoraLocal(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "";
  return dt.toLocaleTimeString("pt-BR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

const PROPORCOES_FAIXAS_5 = [0.25, 0.375, 0.5, 0.75, 1] as const;

function escalarFaixasParaTeto(
  faixas: FaixaPenalidadeIndicador[],
  novoTetoPct: number
): FaixaPenalidadeIndicador[] {
  if (faixas.length === 0) return faixas;
  const teto = Math.max(0, Number(novoTetoPct.toFixed(1)));
  if (faixas.length === 5) {
    return faixas.map((fx, idx) => ({
      ...fx,
      penalidadePct: Number((teto * PROPORCOES_FAIXAS_5[idx]).toFixed(1)),
    }));
  }
  const maxAtual = Math.max(...faixas.map((f) => f.penalidadePct), 1);
  return faixas.map((fx) => ({
    ...fx,
    penalidadePct: Number(((fx.penalidadePct / maxAtual) * teto).toFixed(1)),
  }));
}

function escalarFaixasBonusParaTeto(
  faixas: FaixaBonusIndicador[],
  novoTetoPct: number
): FaixaBonusIndicador[] {
  if (faixas.length === 0) return faixas;
  const teto = Math.max(0, Number(novoTetoPct.toFixed(1)));
  if (faixas.length === 5) {
    return faixas.map((fx, idx) => ({
      ...fx,
      bonusPct: Number((teto * PROPORCOES_FAIXAS_5[idx]).toFixed(1)),
    }));
  }
  const maxAtual = Math.max(...faixas.map((f) => f.bonusPct), 1);
  return faixas.map((fx) => ({
    ...fx,
    bonusPct: Number(((fx.bonusPct / maxAtual) * teto).toFixed(1)),
  }));
}

function rebalancearPesosFontes(
  fontes: FonteMeta[],
  alvoTotalPct = 100
): FonteMeta[] {
  if (fontes.length === 0) return fontes;
  const igual = Number((alvoTotalPct / fontes.length).toFixed(1));
  const pesos = fontes.map(() => igual);

  const somaArred = Number(pesos.reduce((a, b) => a + b, 0).toFixed(1));
  const diff = Number((alvoTotalPct - somaArred).toFixed(1));
  if (diff !== 0) {
    pesos[0] = Number(Math.max(0, pesos[0] + diff).toFixed(1));
  }

  return fontes.map((f, idx) => {
    const novoTeto = pesos[idx];
    const baseFaixas =
      f.faixasPenalidade && f.faixasPenalidade.length > 0
        ? f.faixasPenalidade
        : gerarFaixasPenalidadePadrao(f.direcao, f.metaAlvo, f.unidade);
    const baseBonus =
      f.faixasBonus && f.faixasBonus.length > 0
        ? f.faixasBonus
        : gerarFaixasBonusPadrao(f.direcao, f.metaAlvo, f.unidade);
    return {
      ...f,
      penalidadePct: novoTeto,
      faixasPenalidade: escalarFaixasParaTeto(baseFaixas, novoTeto),
      bonusPct: novoTeto,
      faixasBonus: escalarFaixasBonusParaTeto(baseBonus, novoTeto),
    };
  });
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

  // Normaliza fontes (incluindo migração automática da v4 sem faixas progressivas)
  const fontesBrutas =
    raw.fontes && raw.fontes.length > 0 ? raw.fontes : FONTES_PADRAO_AGF;
  const fontesNormalizadas: FonteMeta[] = fontesBrutas
    .filter((f) => f.origemDados !== "formulario_he" || !f.fixa)
    .map((f) => {
      const padrao = FONTES_PADRAO_AGF.find((p) => p.id === f.id);
      const direcao = f.direcao ?? padrao?.direcao ?? "menor";
      const unidade = f.unidade ?? padrao?.unidade ?? "%";
      const metaAlvo =
        typeof f.metaAlvo === "number"
          ? f.metaAlvo
          : typeof f.metaBonus === "number"
            ? f.metaBonus
            : (padrao?.metaAlvo ?? 0);

      const faixasPenalidade =
        f.faixasPenalidade && f.faixasPenalidade.length > 0
          ? f.faixasPenalidade
          : padrao?.faixasPenalidade
            ? padrao.faixasPenalidade.map((fx) => ({ ...fx }))
            : gerarFaixasPenalidadePadrao(direcao, metaAlvo, unidade);

      const penalidadeMax = obterPenalidadeMaximaFonte({
        penalidadePct: f.penalidadePct ?? 20,
        faixasPenalidade,
      });

      const faixasBonus =
        f.faixasBonus && f.faixasBonus.length > 0
          ? f.faixasBonus
          : padrao?.faixasBonus &&
              Math.abs(metaAlvo - padrao.metaAlvo) < 1e-6 &&
              direcao === padrao.direcao
            ? padrao.faixasBonus.map((fx) => ({ ...fx }))
            : gerarFaixasBonusPadrao(direcao, metaAlvo, unidade);

      const bonusMax = obterBonusMaximoFonte({
        bonusPct: f.bonusPct ?? penalidadeMax,
        penalidadePct: penalidadeMax,
        faixasBonus,
      });

      return {
        id: f.id,
        nome: f.nome,
        unidade,
        direcao,
        metaAlvo,
        penalidadePct: penalidadeMax,
        faixasPenalidade,
        bonusPct: bonusMax,
        faixasBonus,
        origemDados: f.origemDados ?? padrao?.origemDados ?? "manual",
        fixa: f.fixa,
      };
    });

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
  const veioSemBonus = !lqRaw.faixasBonusProducao;
  const metaAuditorias =
    veioSemBonus && lqRaw.metaAuditoriasPct === 100
      ? 90
      : (lqRaw.metaAuditoriasPct ?? AGF_SEED_STATE.liderQualidade.metaAuditoriasPct);
  const metaAssiduidade =
    veioSemBonus && lqRaw.metaAssiduidadePct === 0
      ? 1.0
      : (lqRaw.metaAssiduidadePct ?? AGF_SEED_STATE.liderQualidade.metaAssiduidadePct);

  const faixasProducao =
    lqRaw.faixasProducao && lqRaw.faixasProducao.length > 0
      ? lqRaw.faixasProducao
      : FAIXAS_QUALIDADE_PRODUCAO.map((fx) => ({ ...fx }));
  const faixasBonusProducao =
    lqRaw.faixasBonusProducao && lqRaw.faixasBonusProducao.length > 0
      ? lqRaw.faixasBonusProducao
      : FAIXAS_BONUS_QUALIDADE_PRODUCAO.map((fx) => ({ ...fx }));

  const faixasReclamacao =
    lqRaw.faixasReclamacao && lqRaw.faixasReclamacao.length > 0
      ? lqRaw.faixasReclamacao
      : FAIXAS_QUALIDADE_RECLAMACAO.map((fx) => ({ ...fx }));
  const faixasBonusReclamacao =
    lqRaw.faixasBonusReclamacao && lqRaw.faixasBonusReclamacao.length > 0
      ? lqRaw.faixasBonusReclamacao
      : FAIXAS_BONUS_QUALIDADE_RECLAMACAO.map((fx) => ({ ...fx }));

  const faixasAuditorias =
    !veioSemBonus && lqRaw.faixasAuditorias && lqRaw.faixasAuditorias.length > 0
      ? lqRaw.faixasAuditorias
      : FAIXAS_QUALIDADE_AUDITORIAS.map((fx) => ({ ...fx }));
  const faixasBonusAuditorias =
    lqRaw.faixasBonusAuditorias && lqRaw.faixasBonusAuditorias.length > 0
      ? lqRaw.faixasBonusAuditorias
      : FAIXAS_BONUS_QUALIDADE_AUDITORIAS.map((fx) => ({ ...fx }));

  const faixasAssiduidade =
    !veioSemBonus && lqRaw.faixasAssiduidade && lqRaw.faixasAssiduidade.length > 0
      ? lqRaw.faixasAssiduidade
      : FAIXAS_QUALIDADE_ASSIDUIDADE.map((fx) => ({ ...fx }));
  const faixasBonusAssiduidade =
    lqRaw.faixasBonusAssiduidade && lqRaw.faixasBonusAssiduidade.length > 0
      ? lqRaw.faixasBonusAssiduidade
      : FAIXAS_BONUS_QUALIDADE_ASSIDUIDADE.map((fx) => ({ ...fx }));

  const liderQualidade: ConfigLiderQualidade = {
    ...AGF_SEED_STATE.liderQualidade,
    ...lqRaw,
    metaAuditoriasPct: metaAuditorias,
    metaAssiduidadePct: metaAssiduidade,
    faixasProducao,
    penalidadeProducaoPct: obterPenalidadeMaximaFonte({
      penalidadePct: 25,
      faixasPenalidade: faixasProducao,
    }),
    faixasBonusProducao,
    bonusProducaoPct: obterBonusMaximoFonte({
      bonusPct: 25,
      faixasBonus: faixasBonusProducao,
    }),
    faixasReclamacao,
    penalidadeReclamacaoPct: obterPenalidadeMaximaFonte({
      penalidadePct: 25,
      faixasPenalidade: faixasReclamacao,
    }),
    faixasBonusReclamacao,
    bonusReclamacaoPct: obterBonusMaximoFonte({
      bonusPct: 25,
      faixasBonus: faixasBonusReclamacao,
    }),
    faixasAuditorias,
    penalidadeAuditoriasPct: obterPenalidadeMaximaFonte({
      penalidadePct: 25,
      faixasPenalidade: faixasAuditorias,
    }),
    faixasBonusAuditorias,
    bonusAuditoriasPct: obterBonusMaximoFonte({
      bonusPct: 25,
      faixasBonus: faixasBonusAuditorias,
    }),
    faixasAssiduidade,
    penalidadeAssiduidadePct: obterPenalidadeMaximaFonte({
      penalidadePct: 25,
      faixasPenalidade: faixasAssiduidade,
    }),
    faixasBonusAssiduidade,
    bonusAssiduidadePct: obterBonusMaximoFonte({
      bonusPct: 25,
      faixasBonus: faixasBonusAssiduidade,
    }),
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
    orcamentoIndicadoresPct: 100,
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
  temIntervalo?: boolean;
  horaSaidaIntervalo?: string;
  horaRetornoIntervalo?: string;
  descontarJornadaNormal?: boolean;
  quantidadeDias?: number;
  horasPorDia?: number;
  horasInformadas?: number;
  lanche: boolean;
  observacao?: string;
}

interface PPRContextValue {
  state: PPRDatabaseState;
  hydrated: boolean;
  syncStatus: CloudSyncStatus;
  lastSyncedAt: string | null;
  syncError: string | null;
  sincronizarAgora: () => Promise<void>;
  resultadosSetores: ResultadoSetorLider[];
  resultadoQualidade: ResultadoLiderQualidade;
  resultadoGeral: ResultadoLiderGeral;
  totalFolhaMes: number;
  somaPesosIndicadoresPct: number;
  somaBonusIndicadoresPct: number;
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
  restaurarFaixasPadraoFonte: (fonteId: string) => void;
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
  adicionarApontamentos: (
    items: NovoApontamentoInput[]
  ) => Promise<ResultadoSalvarApontamentos>;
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
  exportarExcel: () => void;
  exportarConsolidadoXlsx: () => void;
  exportarRelatorioHorasXlsx: (opcoes: {
    filtroSetor: string;
    filtroSituacao: FiltroSituacaoHoras;
    busca?: string;
  }) => void;
  exportarJSON: () => void;
  restaurarDadosIniciais: () => Promise<void>;
  toastMessage: string | null;
  toastVariant: ToastVariant;
  showToast: (msg: string, variant?: ToastVariant) => void;
}

const PPRContext = createContext<PPRContextValue | null>(null);

export function PPRProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PPRDatabaseState>(AGF_SEED_STATE);
  const stateRef = useRef<PPRDatabaseState>(AGF_SEED_STATE);
  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const hasRestoredRef = useRef(false);
  const localCompetenciaRef = useRef<string>(AGF_SEED_STATE.competenciaAtual);
  const [syncStatus, setSyncStatus] = useState<CloudSyncStatus>("loading");
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastVariant, setToastVariant] = useState<ToastVariant>("info");

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const workspaceTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const workspaceDirtyRef = useRef(false);
  const workspaceVersionRef = useRef(0);
  const pendingRemovedSetorsRef = useRef<Set<string>>(new Set());
  const pendingMutationsRef = useRef(0);
  const lastFetchAtRef = useRef(0);
  const pendingApTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map()
  );
  const pendingApPatchesRef = useRef<
    Map<string, Partial<ApontamentoFormularioHoras>>
  >(new Map());
  const pendingFuncTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(
    new Map()
  );
  const pendingFuncPatchesRef = useRef<Map<string, Partial<FuncionarioSetor>>>(
    new Map()
  );

  const showToast = (msg: string, variant: ToastVariant = "info") => {
    setToastMessage(msg);
    setToastVariant(variant);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    const ms = variant === "error" ? 6500 : variant === "success" ? 4000 : 3200;
    toastTimerRef.current = setTimeout(() => {
      setToastMessage((prev) => (prev === msg ? null : prev));
    }, ms);
  };

  const applyLocalState = (next: PPRDatabaseState) => {
    stateRef.current = next;
    setState(next);
  };

  const fetchCloudState = async (options?: {
    manual?: boolean;
    force?: boolean;
    initial?: boolean;
  }) => {
    const manual = Boolean(options?.manual);
    const force = Boolean(options?.force);
    const initial = Boolean(options?.initial);

    if (
      !force &&
      !manual &&
      (pendingMutationsRef.current > 0 ||
        workspaceDirtyRef.current ||
        pendingApTimersRef.current.size > 0 ||
        pendingFuncTimersRef.current.size > 0)
    ) {
      return;
    }

    const now = Date.now();
    if (!manual && !force && now - lastFetchAtRef.current < 5000) {
      return;
    }
    lastFetchAtRef.current = now;

    if (typeof navigator !== "undefined" && !navigator.onLine) {
      setSyncStatus("offline");
      setSyncError("Sem conexão com a internet.");
      if (manual) {
        showToast("Sem conexão com a internet para sincronizar.", "error");
      }
      return;
    }

    if (!initial && (manual || !lastSyncedAt)) {
      setSyncStatus("loading");
    }

    try {
      const res = await fetch("/api/state", {
        method: "GET",
        cache: "no-store",
        headers: { "Cache-Control": "no-cache" },
      });

      const payload = (await res.json()) as {
        state?: Partial<PPRDatabaseState>;
        serverUpdatedAt?: string;
        error?: string;
      };

      if (!res.ok || !payload?.state) {
        throw new Error(payload?.error || `HTTP ${res.status}`);
      }

      if (
        !force &&
        (pendingMutationsRef.current > 0 ||
          workspaceDirtyRef.current ||
          pendingApTimersRef.current.size > 0 ||
          pendingFuncTimersRef.current.size > 0)
      ) {
        return;
      }

      const normalized = normalizarEstadoRestaurado(payload.state);
      const merged: PPRDatabaseState = {
        ...normalized,
        competenciaAtual: localCompetenciaRef.current || normalized.competenciaAtual,
      };
      applyLocalState(merged);
      hasRestoredRef.current = true;
      setSyncStatus("saved");
      setSyncError(null);
      setLastSyncedAt(payload.serverUpdatedAt || new Date().toISOString());

      if (manual) {
        showToast("Dados sincronizados com a nuvem.", "success");
      }
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Erro ao conectar ao banco.";
      setSyncStatus(
        typeof navigator !== "undefined" && !navigator.onLine
          ? "offline"
          : "error"
      );
      setSyncError(msg);
      if (manual) {
        showToast(`Erro ao sincronizar: ${msg}`, "error");
      }
    }
  };

  const sincronizarAgora = async () => {
    await fetchCloudState({ manual: true, force: false });
  };

  const flushWorkspaceSave = async (versionAtSchedule: number) => {
    const snapshot = stateRef.current;
    const removedSetorIds = Array.from(pendingRemovedSetorsRef.current);
    pendingRemovedSetorsRef.current.clear();

    pendingMutationsRef.current += 1;
    setSyncStatus("saving");
    try {
      const res = await fetch("/api/workspace", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workspace: buildWorkspacePayload(snapshot),
          removedSetorIds,
        }),
      });
      const payload = (await res.json()) as {
        ok?: boolean;
        serverUpdatedAt?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(payload?.error || `HTTP ${res.status}`);
      }
      if (workspaceVersionRef.current === versionAtSchedule) {
        workspaceDirtyRef.current = false;
        setSyncStatus("saved");
        setSyncError(null);
        setLastSyncedAt(payload.serverUpdatedAt || new Date().toISOString());
      }
    } catch (err) {
      for (const id of removedSetorIds) {
        pendingRemovedSetorsRef.current.add(id);
      }
      const msg =
        err instanceof Error ? err.message : "Falha ao salvar configurações.";
      setSyncStatus(
        typeof navigator !== "undefined" && !navigator.onLine
          ? "offline"
          : "error"
      );
      setSyncError(msg);
      showToast(`Erro ao salvar na nuvem: ${msg}`, "error");
    } finally {
      pendingMutationsRef.current = Math.max(0, pendingMutationsRef.current - 1);
    }
  };

  const scheduleWorkspaceSave = (removedSetorId?: string) => {
    if (removedSetorId) {
      pendingRemovedSetorsRef.current.add(removedSetorId);
    }
    workspaceDirtyRef.current = true;
    workspaceVersionRef.current += 1;
    const versionAtSchedule = workspaceVersionRef.current;
    setSyncStatus("saving");
    if (workspaceTimerRef.current) clearTimeout(workspaceTimerRef.current);
    workspaceTimerRef.current = setTimeout(() => {
      workspaceTimerRef.current = null;
      void flushWorkspaceSave(versionAtSchedule);
    }, 600);
  };

  const updateWorkspaceState = (
    updater: (prev: PPRDatabaseState) => PPRDatabaseState,
    removedSetorId?: string
  ) => {
    const next = updater(stateRef.current);
    applyLocalState(next);
    scheduleWorkspaceSave(removedSetorId);
  };

  // Restaura cache local imediato e busca estado real na nuvem (Neon Postgres)
  useEffect(() => {
    let active = true;
    try {
      const savedComp = localStorage.getItem(COMPETENCIA_LOCAL_KEY);
      const raw =
        localStorage.getItem(STORAGE_KEY) ??
        localStorage.getItem(LEGACY_STORAGE_KEY_V5) ??
        localStorage.getItem(LEGACY_STORAGE_KEY_V4);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<PPRDatabaseState>;
        if (
          parsed?.setores?.length &&
          parsed?.liderQualidade &&
          parsed?.liderGeral
        ) {
          const normalized = normalizarEstadoRestaurado(parsed);
          const comp = savedComp || normalized.competenciaAtual;
          localCompetenciaRef.current = comp;
          const next = { ...normalized, competenciaAtual: comp };
          if (active) {
            stateRef.current = next;
            queueMicrotask(() => {
              if (!active) return;
              setState(next);
              hasRestoredRef.current = true;
            });
          }
        } else if (savedComp) {
          localCompetenciaRef.current = savedComp;
        }
      } else if (savedComp) {
        localCompetenciaRef.current = savedComp;
      }
    } catch {
      // fallback para seed AGF enquanto busca nuvem
    }

    hasRestoredRef.current = true;
    queueMicrotask(() => {
      if (!active) return;
      void fetchCloudState({ force: true, initial: true });
    });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cache local instantâneo (a fonte da verdade é o Neon Postgres)
  useEffect(() => {
    if (!hydrated || !hasRestoredRef.current) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      localStorage.setItem(COMPETENCIA_LOCAL_KEY, state.competenciaAtual);
    } catch {
      // ignore quota errors
    }
  }, [state, hydrated]);

  // Atualização automática ao voltar para a aba, focar a janela ou a cada 30s
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        void fetchCloudState();
      }
    };
    const handleFocus = () => {
      void fetchCloudState();
    };
    const handleOnline = () => {
      void fetchCloudState({ force: false });
    };
    const handleOffline = () => {
      setSyncStatus("offline");
      setSyncError("Sem conexão com a internet.");
    };

    document.addEventListener("visibilitychange", handleVisibility);
    window.addEventListener("focus", handleFocus);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    const interval = setInterval(() => {
      if (document.visibilityState === "visible") {
        void fetchCloudState();
      }
    }, 30000);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibility);
      window.removeEventListener("focus", handleFocus);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      clearInterval(interval);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Limpa timers ao desmontar
  useEffect(() => {
    const apTimers = pendingApTimersRef.current;
    const funcTimers = pendingFuncTimersRef.current;
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
      if (workspaceTimerRef.current) clearTimeout(workspaceTimerRef.current);
      apTimers.forEach((t) => clearTimeout(t));
      funcTimers.forEach((t) => clearTimeout(t));
    };
  }, []);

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
        .reduce((acc, f) => acc + obterPenalidadeMaximaFonte(f), 0)
        .toFixed(1)
    );
  }, [state.fontes]);

  const somaBonusIndicadoresPct = useMemo(() => {
    return Number(
      state.fontes
        .reduce((acc, f) => acc + obterBonusMaximoFonte(f), 0)
        .toFixed(1)
    );
  }, [state.fontes]);

  const fechamento100Ok =
    Math.abs(somaPesosIndicadoresPct - 100) < 0.05 &&
    Math.abs(somaBonusIndicadoresPct - 100) < 0.05;

  const setCompetenciaAtual = (competenciaAtual: string) => {
    localCompetenciaRef.current = competenciaAtual;
    try {
      localStorage.setItem(COMPETENCIA_LOCAL_KEY, competenciaAtual);
    } catch {
      // ignore
    }
    applyLocalState({ ...stateRef.current, competenciaAtual });
  };

  const setMetaPortasMes = (meta: number) => {
    updateWorkspaceState((prev) => ({
      ...prev,
      metaPortasMes: Math.max(1, Math.round(Number(meta) || 1)),
    }));
  };

  const setPortasProduzidasMes = (portas: number) => {
    updateWorkspaceState((prev) => ({
      ...prev,
      portasProduzidasMes: Math.max(0, Number(portas) || 0),
    }));
  };

  const setDiasUteisMes = (dias: number) => {
    updateWorkspaceState((prev) => {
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
    updateWorkspaceState((prev) => {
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
    updateWorkspaceState((prev) => ({
      ...prev,
      horasNormaisPorFuncionarioMes: Math.max(1, Number(horas) || 176),
    }));
  };

  const setContarSaidaEmAtrasos = (contarSaidaEmAtrasos: boolean) => {
    updateWorkspaceState((prev) => ({ ...prev, contarSaidaEmAtrasos }));
  };

  const balancearIndicadoresPara20Pct = () => {
    updateWorkspaceState((prev) => ({
      ...prev,
      fontes: rebalancearPesosFontes(prev.fontes, 100),
    }));
    showToast("Escalas simétricas ajustadas para fechar -100% (zera) e +100% (dobra).");
  };

  const balancearIndicadoresQualidadePara20Pct = () => {
    updateWorkspaceState((prev) => ({
      ...prev,
      liderQualidade: {
        ...prev.liderQualidade,
        penalidadeProducaoPct: 25,
        faixasProducao: FAIXAS_QUALIDADE_PRODUCAO.map((fx) => ({ ...fx })),
        bonusProducaoPct: 25,
        faixasBonusProducao: FAIXAS_BONUS_QUALIDADE_PRODUCAO.map((fx) => ({ ...fx })),
        penalidadeReclamacaoPct: 25,
        faixasReclamacao: FAIXAS_QUALIDADE_RECLAMACAO.map((fx) => ({ ...fx })),
        bonusReclamacaoPct: 25,
        faixasBonusReclamacao: FAIXAS_BONUS_QUALIDADE_RECLAMACAO.map((fx) => ({ ...fx })),
        metaAuditoriasPct: 90,
        penalidadeAuditoriasPct: 25,
        faixasAuditorias: FAIXAS_QUALIDADE_AUDITORIAS.map((fx) => ({ ...fx })),
        bonusAuditoriasPct: 25,
        faixasBonusAuditorias: FAIXAS_BONUS_QUALIDADE_AUDITORIAS.map((fx) => ({ ...fx })),
        metaAssiduidadePct: 1.0,
        penalidadeAssiduidadePct: 25,
        faixasAssiduidade: FAIXAS_QUALIDADE_ASSIDUIDADE.map((fx) => ({ ...fx })),
        bonusAssiduidadePct: 25,
        faixasBonusAssiduidade: FAIXAS_BONUS_QUALIDADE_ASSIDUIDADE.map((fx) => ({ ...fx })),
      },
    }));
    showToast("Faixas simétricas da Qualidade restauradas (-25% a +25% cada, teto -100%/+100%).");
  };

  const restaurarFaixasPadraoFonte = (fonteId: string) => {
    updateWorkspaceState((prev) => ({
      ...prev,
      fontes: prev.fontes.map((f) => {
        if (f.id !== fonteId) return f;
        const padrao = FONTES_PADRAO_AGF.find((p) => p.id === fonteId);
        const faixas = padrao?.faixasPenalidade
          ? padrao.faixasPenalidade.map((fx) => ({ ...fx }))
          : gerarFaixasPenalidadePadrao(f.direcao, f.metaAlvo, f.unidade);
        const faixasBonus = padrao?.faixasBonus
          ? padrao.faixasBonus.map((fx) => ({ ...fx }))
          : gerarFaixasBonusPadrao(f.direcao, f.metaAlvo, f.unidade);
        return {
          ...f,
          metaAlvo: padrao ? padrao.metaAlvo : f.metaAlvo,
          penalidadePct: obterPenalidadeMaximaFonte({
            penalidadePct: 20,
            faixasPenalidade: faixas,
          }),
          faixasPenalidade: faixas,
          bonusPct: obterBonusMaximoFonte({
            bonusPct: 20,
            faixasBonus,
          }),
          faixasBonus,
        };
      }),
    }));
    showToast("Faixas progressivas (desconto e aumento) restauradas para o padrão AGF.");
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
      valoresFontes: stateRef.current.fontes.map((f) => ({
        fonteId: f.id,
        valorManual: f.metaAlvo,
        usarAutomatico: f.origemDados !== "manual",
      })),
    };
    updateWorkspaceState((prev) => ({ ...prev, setores: [...prev.setores, novo] }));
    showToast(`Setor "${novo.nome}" adicionado.`, "success");
    return id;
  };

  const atualizarSetor = (setorId: string, patch: Partial<SetorLider>) => {
    updateWorkspaceState((prev) => ({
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
    updateWorkspaceState((prev) => ({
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
    updateWorkspaceState((prev) => ({
      ...prev,
      liderQualidade: { ...prev.liderQualidade, ...patch },
    }));
  };

  const atualizarLiderGeral = (patch: Partial<ConfigLiderGeral>) => {
    updateWorkspaceState((prev) => ({
      ...prev,
      liderGeral: { ...prev.liderGeral, ...patch },
    }));
  };

  const removerSetor = (setorId: string) => {
    updateWorkspaceState(
      (prev) => ({
        ...prev,
        setores: prev.setores.filter((s) => s.id !== setorId),
        funcionarios: prev.funcionarios.filter((f) => f.setorId !== setorId),
        apontamentos: prev.apontamentos.filter((a) => a.setorId !== setorId),
      }),
      setorId
    );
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
      horasNormaisMes:
        horasNormaisMes ?? stateRef.current.horasNormaisPorFuncionarioMes,
      horasDescontoManual: 0,
      teveFaltaInjustificada: false,
    };
    applyLocalState({
      ...stateRef.current,
      funcionarios: [...stateRef.current.funcionarios, novo],
    });
    pendingMutationsRef.current += 1;
    setSyncStatus("saving");
    void fetch("/api/funcionarios", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ funcionario: novo }),
    })
      .then(async (res) => {
        const payload = (await res.json()) as {
          serverUpdatedAt?: string;
          error?: string;
        };
        if (!res.ok) throw new Error(payload?.error || `HTTP ${res.status}`);
        setSyncStatus("saved");
        setSyncError(null);
        setLastSyncedAt(payload.serverUpdatedAt || new Date().toISOString());
      })
      .catch((err) => {
        applyLocalState({
          ...stateRef.current,
          funcionarios: stateRef.current.funcionarios.filter((f) => f.id !== id),
        });
        const msg =
          err instanceof Error ? err.message : "Falha ao adicionar colaborador.";
        setSyncStatus("error");
        setSyncError(msg);
        showToast(`Erro ao salvar colaborador: ${msg}`, "error");
      })
      .finally(() => {
        pendingMutationsRef.current = Math.max(0, pendingMutationsRef.current - 1);
      });
    return id;
  };

  const atualizarFuncionario = (
    funcionarioId: string,
    patch: Partial<FuncionarioSetor>
  ) => {
    applyLocalState({
      ...stateRef.current,
      funcionarios: stateRef.current.funcionarios.map((f) =>
        f.id === funcionarioId ? { ...f, ...patch } : f
      ),
    });

    const prevPatch = pendingFuncPatchesRef.current.get(funcionarioId) ?? {};
    pendingFuncPatchesRef.current.set(funcionarioId, { ...prevPatch, ...patch });

    const existingTimer = pendingFuncTimersRef.current.get(funcionarioId);
    if (existingTimer) clearTimeout(existingTimer);

    setSyncStatus("saving");
    const timer = setTimeout(() => {
      pendingFuncTimersRef.current.delete(funcionarioId);
      const mergedPatch = pendingFuncPatchesRef.current.get(funcionarioId);
      pendingFuncPatchesRef.current.delete(funcionarioId);
      if (!mergedPatch) return;

      pendingMutationsRef.current += 1;
      void fetch(`/api/funcionarios/${encodeURIComponent(funcionarioId)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mergedPatch),
      })
        .then(async (res) => {
          const payload = (await res.json()) as {
            serverUpdatedAt?: string;
            error?: string;
          };
          if (!res.ok) throw new Error(payload?.error || `HTTP ${res.status}`);
          setSyncStatus("saved");
          setSyncError(null);
          setLastSyncedAt(payload.serverUpdatedAt || new Date().toISOString());
        })
        .catch((err) => {
          const msg =
            err instanceof Error ? err.message : "Falha ao atualizar colaborador.";
          setSyncStatus("error");
          setSyncError(msg);
          showToast(`Erro ao atualizar colaborador: ${msg}`, "error");
        })
        .finally(() => {
          pendingMutationsRef.current = Math.max(0, pendingMutationsRef.current - 1);
        });
    }, 400);
    pendingFuncTimersRef.current.set(funcionarioId, timer);
  };

  const removerFuncionario = (funcionarioId: string) => {
    const existingTimer = pendingFuncTimersRef.current.get(funcionarioId);
    if (existingTimer) {
      clearTimeout(existingTimer);
      pendingFuncTimersRef.current.delete(funcionarioId);
    }
    pendingFuncPatchesRef.current.delete(funcionarioId);

    const backup = stateRef.current.funcionarios.find(
      (f) => f.id === funcionarioId
    );
    applyLocalState({
      ...stateRef.current,
      funcionarios: stateRef.current.funcionarios.filter(
        (f) => f.id !== funcionarioId
      ),
    });

    pendingMutationsRef.current += 1;
    setSyncStatus("saving");
    void fetch(`/api/funcionarios/${encodeURIComponent(funcionarioId)}`, {
      method: "DELETE",
    })
      .then(async (res) => {
        const payload = (await res.json()) as {
          serverUpdatedAt?: string;
          error?: string;
        };
        if (!res.ok) throw new Error(payload?.error || `HTTP ${res.status}`);
        setSyncStatus("saved");
        setSyncError(null);
        setLastSyncedAt(payload.serverUpdatedAt || new Date().toISOString());
      })
      .catch((err) => {
        if (backup) {
          applyLocalState({
            ...stateRef.current,
            funcionarios: [...stateRef.current.funcionarios, backup],
          });
        }
        const msg =
          err instanceof Error ? err.message : "Falha ao remover colaborador.";
        setSyncStatus("error");
        setSyncError(msg);
        showToast(`Erro ao remover colaborador: ${msg}`, "error");
      })
      .finally(() => {
        pendingMutationsRef.current = Math.max(0, pendingMutationsRef.current - 1);
      });
  };

  const adicionarApontamentos = async (
    items: NovoApontamentoInput[]
  ): Promise<ResultadoSalvarApontamentos> => {
    if (items.length === 0) {
      return { ok: false, count: 0, savedIds: [], error: "Nenhum item informado." };
    }

    const prev = stateRef.current;
    const nextFuncionarios = [...prev.funcionarios];
    const novosFuncionarios: FuncionarioSetor[] = [];
    const novosApontamentos: ApontamentoFormularioHoras[] = [];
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
        novosFuncionarios.push(funcMatch);
      }

      novosApontamentos.push({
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
        temIntervalo: item.temIntervalo,
        horaSaidaIntervalo: item.horaSaidaIntervalo,
        horaRetornoIntervalo: item.horaRetornoIntervalo,
        descontarJornadaNormal: item.descontarJornadaNormal,
        quantidadeDias: item.quantidadeDias,
        horasPorDia: item.horasPorDia,
        horasInformadas: item.horasInformadas,
        lanche: item.lanche,
        observacao: item.observacao?.trim() || undefined,
      });
    });

    if (novosApontamentos.length === 0) {
      return { ok: false, count: 0, savedIds: [], error: "Nome inválido." };
    }

    const savedIds = novosApontamentos.map((a) => a.id);
    const savedIdSet = new Set(savedIds);
    const newFuncIdSet = new Set(novosFuncionarios.map((f) => f.id));

    applyLocalState({
      ...prev,
      funcionarios: nextFuncionarios,
      apontamentos: [...novosApontamentos, ...prev.apontamentos],
    });

    pendingMutationsRef.current += 1;
    setSyncStatus("saving");

    try {
      const res = await fetch("/api/apontamentos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          apontamentos: novosApontamentos,
          funcionarios: novosFuncionarios,
        }),
      });
      const payload = (await res.json()) as {
        insertedIds?: string[];
        serverUpdatedAt?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(payload?.error || `HTTP ${res.status}`);
      }

      const timestamp = payload.serverUpdatedAt || new Date().toISOString();
      setSyncStatus("saved");
      setSyncError(null);
      setLastSyncedAt(timestamp);

      const horaFmt = formatHoraLocal(timestamp);
      showToast(
        novosApontamentos.length === 1
          ? `Salvo na nuvem às ${horaFmt}.`
          : `${novosApontamentos.length} registros salvos na nuvem às ${horaFmt}.`,
        "success"
      );

      return { ok: true, count: novosApontamentos.length, savedIds };
    } catch (err) {
      // Reverte inserção otimista para não enganar o usuário
      applyLocalState({
        ...stateRef.current,
        funcionarios: stateRef.current.funcionarios.filter(
          (f) => !newFuncIdSet.has(f.id)
        ),
        apontamentos: stateRef.current.apontamentos.filter(
          (a) => !savedIdSet.has(a.id)
        ),
      });

      const msg =
        err instanceof Error ? err.message : "Falha ao gravar no banco.";
      setSyncStatus(
        typeof navigator !== "undefined" && !navigator.onLine
          ? "offline"
          : "error"
      );
      setSyncError(msg);
      showToast(`Erro ao salvar na nuvem: ${msg}`, "error");

      return { ok: false, count: 0, savedIds: [], error: msg };
    } finally {
      pendingMutationsRef.current = Math.max(0, pendingMutationsRef.current - 1);
    }
  };

  const atualizarApontamento = (
    id: string,
    patch: Partial<ApontamentoFormularioHoras>
  ) => {
    applyLocalState({
      ...stateRef.current,
      apontamentos: stateRef.current.apontamentos.map((a) =>
        a.id === id ? { ...a, ...patch } : a
      ),
    });

    const prevPatch = pendingApPatchesRef.current.get(id) ?? {};
    pendingApPatchesRef.current.set(id, { ...prevPatch, ...patch });

    const existingTimer = pendingApTimersRef.current.get(id);
    if (existingTimer) clearTimeout(existingTimer);

    const isDiscrete =
      patch.tipo !== undefined || patch.lanche !== undefined;
    const delay = isDiscrete ? 80 : 400;

    setSyncStatus("saving");
    const timer = setTimeout(() => {
      pendingApTimersRef.current.delete(id);
      const mergedPatch = pendingApPatchesRef.current.get(id);
      pendingApPatchesRef.current.delete(id);
      if (!mergedPatch) return;

      pendingMutationsRef.current += 1;
      void fetch(`/api/apontamentos/${encodeURIComponent(id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(mergedPatch),
      })
        .then(async (res) => {
          const payload = (await res.json()) as {
            serverUpdatedAt?: string;
            error?: string;
          };
          if (!res.ok) throw new Error(payload?.error || `HTTP ${res.status}`);
          setSyncStatus("saved");
          setSyncError(null);
          setLastSyncedAt(payload.serverUpdatedAt || new Date().toISOString());
        })
        .catch((err) => {
          const msg =
            err instanceof Error ? err.message : "Falha ao atualizar registro.";
          setSyncStatus(
            typeof navigator !== "undefined" && !navigator.onLine
              ? "offline"
              : "error"
          );
          setSyncError(msg);
          showToast(`Erro ao atualizar na nuvem: ${msg}`, "error");
        })
        .finally(() => {
          pendingMutationsRef.current = Math.max(0, pendingMutationsRef.current - 1);
        });
    }, delay);

    pendingApTimersRef.current.set(id, timer);
  };

  const removerApontamento = (id: string) => {
    const existingTimer = pendingApTimersRef.current.get(id);
    if (existingTimer) {
      clearTimeout(existingTimer);
      pendingApTimersRef.current.delete(id);
    }
    pendingApPatchesRef.current.delete(id);

    const backup = stateRef.current.apontamentos.find((a) => a.id === id);
    applyLocalState({
      ...stateRef.current,
      apontamentos: stateRef.current.apontamentos.filter((a) => a.id !== id),
    });

    pendingMutationsRef.current += 1;
    setSyncStatus("saving");
    void fetch(`/api/apontamentos/${encodeURIComponent(id)}`, {
      method: "DELETE",
    })
      .then(async (res) => {
        const payload = (await res.json()) as {
          serverUpdatedAt?: string;
          error?: string;
        };
        if (!res.ok) throw new Error(payload?.error || `HTTP ${res.status}`);
        setSyncStatus("saved");
        setSyncError(null);
        setLastSyncedAt(payload.serverUpdatedAt || new Date().toISOString());
        showToast("Registro excluído da nuvem.", "info");
      })
      .catch((err) => {
        if (backup) {
          applyLocalState({
            ...stateRef.current,
            apontamentos: [backup, ...stateRef.current.apontamentos],
          });
        }
        const msg =
          err instanceof Error ? err.message : "Falha ao excluir registro.";
        setSyncStatus(
          typeof navigator !== "undefined" && !navigator.onLine
            ? "offline"
            : "error"
        );
        setSyncError(msg);
        showToast(`Erro ao excluir na nuvem: ${msg}`, "error");
      })
      .finally(() => {
        pendingMutationsRef.current = Math.max(0, pendingMutationsRef.current - 1);
      });
  };

  const atualizarValorFonteSetor = (
    setorId: string,
    fonteId: string,
    patch: Partial<ValorFonteSetor>
  ) => {
    updateWorkspaceState((prev) => ({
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
    rebalancearAuto = false
  ) => {
    const id = `fonte_${Date.now()}`;
    const faixasIniciais =
      fonteInput.faixasPenalidade && fonteInput.faixasPenalidade.length > 0
        ? fonteInput.faixasPenalidade
        : gerarFaixasPenalidadePadrao(
            fonteInput.direcao,
            fonteInput.metaAlvo,
            fonteInput.unidade
          );
    const teto = Math.max(
      1,
      Number(fonteInput.penalidadePct) ||
        obterPenalidadeMaximaFonte({
          penalidadePct: 20,
          faixasPenalidade: faixasIniciais,
        })
    );
    const faixasEscaladas =
      fonteInput.faixasPenalidade && fonteInput.faixasPenalidade.length > 0
        ? faixasIniciais
        : escalarFaixasParaTeto(faixasIniciais, teto);
    const tetoBonus = Math.max(
      1,
      Number(fonteInput.bonusPct ?? teto) ||
        obterBonusMaximoFonte({
          bonusPct: teto,
          faixasBonus: fonteInput.faixasBonus,
        })
    );
    const faixasBonusIniciais =
      fonteInput.faixasBonus && fonteInput.faixasBonus.length > 0
        ? fonteInput.faixasBonus
        : gerarFaixasBonusPadrao(
            fonteInput.direcao,
            fonteInput.metaAlvo,
            fonteInput.unidade
          );
    const faixasBonusEscaladas =
      fonteInput.faixasBonus && fonteInput.faixasBonus.length > 0
        ? faixasBonusIniciais
        : escalarFaixasBonusParaTeto(faixasBonusIniciais, tetoBonus);
    const novaFonte: FonteMeta = {
      ...fonteInput,
      id,
      penalidadePct: obterPenalidadeMaximaFonte({
        penalidadePct: teto,
        faixasPenalidade: faixasEscaladas,
      }),
      faixasPenalidade: faixasEscaladas,
      bonusPct: obterBonusMaximoFonte({
        bonusPct: tetoBonus,
        faixasBonus: faixasBonusEscaladas,
      }),
      faixasBonus: faixasBonusEscaladas,
    };
    updateWorkspaceState((prev) => {
      const bruto = [...prev.fontes, novaFonte];
      const novasFontes = rebalancearAuto
        ? rebalancearPesosFontes(bruto, 100)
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
        ? `Indicador "${novaFonte.nome}" criado e escalas rebalanceadas para teto de -100%.`
        : `Indicador "${novaFonte.nome}" criado com escala progressiva.`,
      "success"
    );
  };

  const atualizarFonte = (fonteId: string, patch: Partial<FonteMeta>) => {
    updateWorkspaceState((prev) => ({
      ...prev,
      fontes: prev.fontes.map((f) => {
        if (f.id !== fonteId) return f;
        const atualizado: FonteMeta = { ...f, ...patch };
        let faixas = atualizado.faixasPenalidade;
        let faixasBonus = atualizado.faixasBonus;

        if (
          typeof patch.penalidadePct === "number" &&
          !patch.faixasPenalidade &&
          faixas &&
          faixas.length > 0
        ) {
          faixas = escalarFaixasParaTeto(faixas, patch.penalidadePct);
        }

        if (
          typeof patch.bonusPct === "number" &&
          !patch.faixasBonus &&
          faixasBonus &&
          faixasBonus.length > 0
        ) {
          faixasBonus = escalarFaixasBonusParaTeto(faixasBonus, patch.bonusPct);
        }

        if (
          faixas &&
          faixas.length > 0 &&
          (patch.faixasPenalidade !== undefined ||
            patch.metaAlvo !== undefined ||
            patch.direcao !== undefined ||
            patch.unidade !== undefined)
        ) {
          faixas = recalcularLabelsFaixasPenalidade(
            faixas,
            atualizado.direcao,
            atualizado.metaAlvo,
            atualizado.unidade
          );
        }

        if (
          faixasBonus &&
          faixasBonus.length > 0 &&
          (patch.faixasBonus !== undefined ||
            patch.metaAlvo !== undefined ||
            patch.direcao !== undefined ||
            patch.unidade !== undefined)
        ) {
          faixasBonus = recalcularLabelsFaixasBonus(
            faixasBonus,
            atualizado.direcao,
            atualizado.metaAlvo,
            atualizado.unidade
          );
        }

        const penMax = obterPenalidadeMaximaFonte({
          penalidadePct: atualizado.penalidadePct,
          faixasPenalidade: faixas,
        });
        const bonMax = obterBonusMaximoFonte({
          bonusPct: atualizado.bonusPct ?? penMax,
          penalidadePct: penMax,
          faixasBonus,
        });

        return {
          ...atualizado,
          faixasPenalidade: faixas,
          penalidadePct: penMax,
          faixasBonus,
          bonusPct: bonMax,
        };
      }),
    }));
  };

  const removerFonte = (fonteId: string, rebalancearAuto = false) => {
    updateWorkspaceState((prev) => {
      const filtradas = prev.fontes.filter((f) => f.id !== fonteId);
      const novasFontes = rebalancearAuto
        ? rebalancearPesosFontes(filtradas, 100)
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
    updateWorkspaceState((prev) => {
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
        bonusIndicadoresPct: resultadoGeral.bonusAplicadoPct,
        valorBonusIndicadores: resultadoGeral.valorBonusIndicadores,
        saldoIndicadoresPct: resultadoGeral.saldoIndicadoresPct,
        valorSaldoIndicadores: resultadoGeral.valorSaldoIndicadores,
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
        bonusIndicadoresPct: resultadoQualidade.bonusAplicadoPct,
        valorBonusIndicadores: resultadoQualidade.valorBonusIndicadores,
        saldoIndicadoresPct: resultadoQualidade.saldoIndicadoresPct,
        valorSaldoIndicadores: resultadoQualidade.valorSaldoIndicadores,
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
        bonusIndicadoresPct: r.bonusAplicadoPct,
        valorBonusIndicadores: r.valorBonusIndicadores,
        saldoIndicadoresPct: r.saldoIndicadoresPct,
        valorSaldoIndicadores: r.valorSaldoIndicadores,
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

  const exportarConsolidadoXlsx = () => {
    void exportarConsolidadoPPRXlsx({
      state,
      resultadosSetores,
      resultadoQualidade,
      resultadoGeral,
      totalFolhaMes,
    })
      .then(() => {
        showToast("Planilha Excel (.xlsx) dos líderes exportada.");
      })
      .catch(() => {
        showToast("Erro ao gerar a planilha Excel (.xlsx).");
      });
  };

  const exportarExcel = exportarConsolidadoXlsx;

  const exportarRelatorioHoras = ({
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
            tipo === "falta" ||
            tipo === "ausencia_nao_justificada" ||
            tipo === "suspensao"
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

    const slugSetor = (setorObj?.nome ?? "todos")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    void exportarRelatorioHorasXlsx({
      state,
      filtrados,
      setorNome,
      liderNome,
      slugSetor,
    })
      .then(() => {
        showToast(
          `Relatório Excel (.xlsx) exportado (${setorNome} · ${filtrados.length} registros).`
        );
      })
      .catch(() => {
        showToast("Erro ao gerar o relatório de horas em Excel (.xlsx).");
      });
  };

  const exportarJSON = () => {
    downloadBlob(
      `backup-prr-agf-${state.competenciaAtual}.json`,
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

    updateWorkspaceState((prev) => ({
      ...prev,
      fechamentos: [
        registro,
        ...prev.fechamentos.filter(
          (f) => f.competencia !== prev.competenciaAtual
        ),
      ],
    }));

    showToast(
      `Mês ${state.competenciaAtual} fechado: ${formatBRL(totalFolhaMes)} (Líderes).`,
      "success"
    );
    return registro;
  };

  const restaurarDadosIniciais = async () => {
    if (
      typeof window !== "undefined" &&
      !window.confirm(
        "Isso vai restaurar os dados de exemplo para TODOS os usuários no banco da nuvem. Deseja continuar?"
      )
    ) {
      return;
    }

    if (workspaceTimerRef.current) {
      clearTimeout(workspaceTimerRef.current);
      workspaceTimerRef.current = null;
    }
    workspaceDirtyRef.current = false;
    pendingRemovedSetorsRef.current.clear();
    pendingApTimersRef.current.forEach((t) => clearTimeout(t));
    pendingApTimersRef.current.clear();
    pendingApPatchesRef.current.clear();
    pendingFuncTimersRef.current.forEach((t) => clearTimeout(t));
    pendingFuncTimersRef.current.clear();
    pendingFuncPatchesRef.current.clear();

    setSyncStatus("saving");
    try {
      const res = await fetch("/api/reset", { method: "POST" });
      const payload = (await res.json()) as {
        state?: Partial<PPRDatabaseState>;
        serverUpdatedAt?: string;
        error?: string;
      };
      if (!res.ok || !payload?.state) {
        throw new Error(payload?.error || `HTTP ${res.status}`);
      }
      const normalized = normalizarEstadoRestaurado(payload.state);
      const merged = {
        ...normalized,
        competenciaAtual: localCompetenciaRef.current || normalized.competenciaAtual,
      };
      applyLocalState(merged);
      localStorage.removeItem(LEGACY_STORAGE_KEY_V5);
      localStorage.removeItem(LEGACY_STORAGE_KEY_V4);
      setSyncStatus("saved");
      setSyncError(null);
      setLastSyncedAt(payload.serverUpdatedAt || new Date().toISOString());
      showToast("Dados padrão da AGF restaurados na nuvem.", "success");
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "Falha ao restaurar dados.";
      setSyncStatus("error");
      setSyncError(msg);
      showToast(`Erro ao restaurar dados: ${msg}`, "error");
    }
  };

  return (
    <PPRContext.Provider
      value={{
        state,
        hydrated,
        syncStatus,
        lastSyncedAt,
        syncError,
        sincronizarAgora,
        resultadosSetores,
        resultadoQualidade,
        resultadoGeral,
        totalFolhaMes,
        somaPesosIndicadoresPct,
        somaBonusIndicadoresPct,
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
        restaurarFaixasPadraoFonte,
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
        exportarExcel,
        exportarConsolidadoXlsx,
        exportarRelatorioHorasXlsx: exportarRelatorioHoras,
        exportarJSON,
        restaurarDadosIniciais,
        toastMessage,
        toastVariant,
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
