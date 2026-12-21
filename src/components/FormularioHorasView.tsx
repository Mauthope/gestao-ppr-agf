"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowRight,
  CalendarOff,
  CheckCircle2,
  ClipboardList,
  Clock,
  ClockAlert,
  Download,
  FileHeart,
  Filter,
  ListChecks,
  Loader2,
  LogOut,
  Plus,
  Printer,
  Search,
  Trash2,
  UserCheck,
  UserX,
  Users,
} from "lucide-react";
import { usePPR, type FiltroSituacaoHoras } from "@/context/PPRContext";
import {
  calcularHorasApontamento,
  formatHorasDecimais,
  formatMinutosDuracao,
  isTipoAtestado,
  isTipoHoraExtra,
  LABELS_TIPO_APONTAMENTO,
  resolverTipoApontamento,
  TOLERANCIA_PONTO_MINUTOS,
} from "@/services/pprCalculator";
import type {
  ModoLancamentoHoras,
  TipoApontamentoHoras,
} from "@/types/ppr";
import { GlassCapsuleButton } from "./ui/glass-capsule-button";
import { InfoTooltip } from "./ui/info-tooltip";

interface FormularioHorasViewProps {
  initialSetorId?: string;
  onAvancarParaLideres: () => void;
  embedded?: boolean;
}

interface SituacaoOption {
  id: TipoApontamentoHoras;
  label: string;
  curto: string;
  descricao: string;
  badgeClass: string;
  activeBtnClass: string;
  icon: React.ReactNode;
}

const SITUACAO_OPTIONS: SituacaoOption[] = [
  {
    id: "hora_extra",
    label: "Hora Extra",
    curto: "+ Hora Extra",
    descricao:
      "Registre o ponto (entrada, intervalo opcional e saída). Comparamos com a jornada configurada com tolerância de ±10 min.",
    badgeClass:
      "bg-cyan-100 text-cyan-900 border-cyan-300 dark:bg-cyan-950/70 dark:text-cyan-200 dark:border-cyan-800",
    activeBtnClass:
      "bg-gradient-to-r from-cyan-600 to-blue-600 text-white border-cyan-400 shadow-sm",
    icon: <Clock className="w-3.5 h-3.5" />,
  },
  {
    id: "atraso",
    label: "Atraso",
    curto: "- Atraso",
    descricao:
      "Entrada após o início da jornada. Informe o período não trabalhado.",
    badgeClass:
      "bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/70 dark:text-amber-200 dark:border-amber-800",
    activeBtnClass:
      "bg-amber-500 text-slate-950 border-amber-400 shadow-sm",
    icon: <ClockAlert className="w-3.5 h-3.5" />,
  },
  {
    id: "saida_expediente",
    label: "Saída no Expediente",
    curto: "- Saída",
    descricao:
      "Saída antecipada ou ausência durante o turno de trabalho.",
    badgeClass:
      "bg-orange-100 text-orange-900 border-orange-300 dark:bg-orange-950/70 dark:text-orange-200 dark:border-orange-800",
    activeBtnClass:
      "bg-orange-500 text-white border-orange-400 shadow-sm",
    icon: <LogOut className="w-3.5 h-3.5" />,
  },
  {
    id: "falta",
    label: "Falta",
    curto: "- Falta",
    descricao:
      "Falta sem atestado médico (dia inteiro ou período parcial).",
    badgeClass:
      "bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/70 dark:text-rose-200 dark:border-rose-800",
    activeBtnClass:
      "bg-rose-600 text-white border-rose-500 shadow-sm",
    icon: <UserX className="w-3.5 h-3.5" />,
  },
  {
    id: "ausencia_nao_justificada",
    label: "Ausência Não Justificada",
    curto: "- Ausência N/J",
    descricao:
      "Ausência sem justificativa ou comprovação (dia inteiro ou período parcial).",
    badgeClass:
      "bg-red-100 text-red-900 border-red-300 dark:bg-red-950/70 dark:text-red-200 dark:border-red-800",
    activeBtnClass:
      "bg-red-700 text-white border-red-500 shadow-sm",
    icon: <UserX className="w-3.5 h-3.5" />,
  },
  {
    id: "suspensao",
    label: "Suspensão",
    curto: "- Suspensão",
    descricao:
      "Afastamento disciplinar por suspensão (dia inteiro ou período parcial).",
    badgeClass:
      "bg-fuchsia-100 text-fuchsia-900 border-fuchsia-300 dark:bg-fuchsia-950/70 dark:text-fuchsia-200 dark:border-fuchsia-800",
    activeBtnClass:
      "bg-fuchsia-700 text-white border-fuchsia-500 shadow-sm",
    icon: <ClockAlert className="w-3.5 h-3.5" />,
  },
  {
    id: "atestado_horas",
    label: "Atestado (Horas)",
    curto: "Atestado (h)",
    descricao:
      "Ausência parcial justificada com atestado médico/declaração.",
    badgeClass:
      "bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-950/70 dark:text-indigo-200 dark:border-indigo-800",
    activeBtnClass:
      "bg-indigo-600 text-white border-indigo-500 shadow-sm",
    icon: <FileHeart className="w-3.5 h-3.5" />,
  },
  {
    id: "atestado_dias",
    label: "Atestado (Dias)",
    curto: "Atestado (Dias)",
    descricao:
      "Afastamento de 1 ou mais dias com atestado médico.",
    badgeClass:
      "bg-violet-100 text-violet-900 border-violet-300 dark:bg-violet-950/70 dark:text-violet-200 dark:border-violet-800",
    activeBtnClass:
      "bg-violet-600 text-white border-violet-500 shadow-sm",
    icon: <CalendarOff className="w-3.5 h-3.5" />,
  },
];

const FILTRO_SITUACAO_PILLS: Array<{ id: FiltroSituacaoHoras; label: string }> = [
  { id: "todas", label: "Todas situações" },
  { id: "horas_extras", label: "Horas Extras" },
  { id: "horas_faltas", label: "Horas Faltas (Todas s/ atestado)" },
  { id: "atraso", label: "Atrasos" },
  { id: "saida_expediente", label: "Saídas" },
  { id: "falta", label: "Faltas" },
  { id: "ausencia_nao_justificada", label: "Ausência N/J" },
  { id: "suspensao", label: "Suspensão" },
  { id: "atestados", label: "Atestados" },
];

export function FormularioHorasView({
  initialSetorId,
  onAvancarParaLideres,
  embedded = false,
}: FormularioHorasViewProps) {
  const {
    state,
    setCompetenciaAtual,
    adicionarApontamentos,
    atualizarApontamento,
    removerApontamento,
    exportarRelatorioHorasXlsx,
  } = usePPR();

  const horasPadraoDia = state.horasPadraoDia ?? 8;

  const defaultSetor =
    state.setores.find((s) => s.id === initialSetorId) ?? state.setores[0];

  const [tipo, setTipo] = useState<TipoApontamentoHoras>("hora_extra");
  const [modoLancamento, setModoLancamento] =
    useState<ModoLancamentoHoras>("ponto");
  const [modo, setModo] = useState<"individual" | "lote">("individual");
  const [setorId, setSetorId] = useState(defaultSetor?.id ?? "");
  const [autorizacaoLider, setAutorizacaoLider] = useState(
    defaultSetor?.liderNome ?? ""
  );
  const [dataPorCompetencia, setDataPorCompetencia] = useState<{
    competencia: string;
    value: string;
  } | null>(null);
  const dataPadraoMes = useMemo(() => {
    const [yStr, mStr] = state.competenciaAtual.split("-");
    const y = Number(yStr);
    const m = Number(mStr);
    const maxDay =
      Number.isFinite(y) && Number.isFinite(m)
        ? new Date(y, m, 0).getDate()
        : 28;
    const hoje = new Date();
    const dia =
      hoje.getFullYear() === y && hoje.getMonth() + 1 === m
        ? hoje.getDate()
        : Math.min(28, maxDay);
    return `${state.competenciaAtual}-${String(dia).padStart(2, "0")}`;
  }, [state.competenciaAtual]);
  const data =
    dataPorCompetencia && dataPorCompetencia.competencia === state.competenciaAtual
      ? dataPorCompetencia.value
      : dataPadraoMes;
  const setData = (value: string) =>
    setDataPorCompetencia({ competencia: state.competenciaAtual, value });

  const isDataFimDeSemana = useMemo(() => {
    if (!data) return false;
    const d = new Date(`${data}T12:00:00`).getDay();
    return d === 0 || d === 6;
  }, [data]);

  const [horaInicio, setHoraInicio] = useState("08:00");
  const [horaSaidaIntervalo, setHoraSaidaIntervalo] = useState("12:00");
  const [horaRetornoIntervalo, setHoraRetornoIntervalo] = useState("13:00");
  const [horaTermino, setHoraTermino] = useState("18:00");
  const [temIntervalo, setTemIntervalo] = useState(true);
  const [descontarJornadaOverride, setDescontarJornadaOverride] = useState<
    boolean | null
  >(null);
  const descontarJornadaNormal =
    descontarJornadaOverride ?? !isDataFimDeSemana;
  const [quantidadeDias, setQuantidadeDias] = useState<number>(1);
  const [horasPorDia, setHorasPorDia] = useState<number>(horasPadraoDia);
  const [funcionarioNome, setFuncionarioNome] = useState("");
  const [lanche, setLanche] = useState(false);
  const [observacao, setObservacao] = useState("");
  const [selecionadosLote, setSelecionadosLote] = useState<string[]>([]);
  const [salvandoForm, setSalvandoForm] = useState(false);
  const [feedbackForm, setFeedbackForm] = useState<
    | {
        kind: "success";
        resumo: string;
        competencia: string;
        setorId: string;
        tipo: TipoApontamentoHoras;
        nomes: string[];
        savedAt: string;
      }
    | {
        kind: "error";
        mensagem: string;
      }
    | null
  >(null);

  // Filtros combinados e visualização para líderes
  const [filtroSetor, setFiltroSetor] = useState<string>(
    initialSetorId ?? "todos"
  );
  const [filtroSituacao, setFiltroSituacao] =
    useState<FiltroSituacaoHoras>("todas");
  const [buscaFuncionario, setBuscaFuncionario] = useState("");
  const [modoTabela, setModoTabela] = useState<"detalhado" | "resumo">(
    "detalhado"
  );

  const setorAtual = useMemo(
    () => state.setores.find((s) => s.id === setorId) ?? state.setores[0],
    [state.setores, setorId]
  );

  const funcionariosDoSetor = useMemo(
    () => state.funcionarios.filter((f) => f.setorId === setorAtual?.id),
    [state.funcionarios, setorAtual]
  );

  const situacaoAtualMeta = useMemo(
    () =>
      SITUACAO_OPTIONS.find((item) => item.id === tipo) ?? SITUACAO_OPTIONS[0],
    [tipo]
  );

  const usaModoDias =
    tipo === "atestado_dias" ||
    ((tipo === "falta" ||
      tipo === "ausencia_nao_justificada" ||
      tipo === "suspensao") &&
      modoLancamento === "dias");

  const usaModoPonto = tipo === "hora_extra" && modoLancamento === "ponto";

  const handleSelecionarTipo = (novoTipo: TipoApontamentoHoras) => {
    setTipo(novoTipo);
    if (novoTipo === "atestado_dias") {
      setModoLancamento("dias");
      setQuantidadeDias(1);
      setHorasPorDia(horasPadraoDia);
    } else if (
      novoTipo === "falta" ||
      novoTipo === "ausencia_nao_justificada" ||
      novoTipo === "suspensao"
    ) {
      setModoLancamento("dias");
      setQuantidadeDias(1);
      setHorasPorDia(horasPadraoDia);
      setHoraInicio("07:30");
      setHoraTermino("17:30");
    } else if (novoTipo === "atraso") {
      setModoLancamento("horario");
      setHoraInicio("07:30");
      setHoraTermino("08:00");
    } else if (novoTipo === "saida_expediente") {
      setModoLancamento("horario");
      setHoraInicio("14:00");
      setHoraTermino("16:00");
    } else if (novoTipo === "atestado_horas") {
      setModoLancamento("horario");
      setHoraInicio("08:00");
      setHoraTermino("10:30");
    } else {
      setModoLancamento("ponto");
      setDescontarJornadaOverride(null);
      setTemIntervalo(true);
      setHoraInicio("08:00");
      setHoraSaidaIntervalo("12:00");
      setHoraRetornoIntervalo("13:00");
      setHoraTermino("18:00");
    }
  };

  const handleSetorChange = (novoSetorId: string) => {
    setSetorId(novoSetorId);
    const s = state.setores.find((item) => item.id === novoSetorId);
    if (s) setAutorizacaoLider(s.liderNome);
    setSelecionadosLote([]);
    setFuncionarioNome("");
  };

  const previewHoras = useMemo(() => {
    return calcularHorasApontamento(
      {
        id: "preview",
        competencia: state.competenciaAtual,
        data,
        setorId: setorAtual?.id ?? "",
        funcionarioNome: "Preview",
        tipo,
        modoLancamento: usaModoDias
          ? "dias"
          : usaModoPonto
            ? "ponto"
            : "horario",
        autorizacaoLider,
        horaInicio,
        horaTermino,
        temIntervalo: usaModoPonto ? temIntervalo : false,
        horaSaidaIntervalo: usaModoPonto && temIntervalo ? horaSaidaIntervalo : undefined,
        horaRetornoIntervalo: usaModoPonto && temIntervalo ? horaRetornoIntervalo : undefined,
        descontarJornadaNormal: usaModoPonto ? descontarJornadaNormal : undefined,
        quantidadeDias,
        horasPorDia,
        lanche,
      },
      horasPadraoDia
    );
  }, [
    state.competenciaAtual,
    data,
    setorAtual,
    tipo,
    usaModoDias,
    usaModoPonto,
    autorizacaoLider,
    horaInicio,
    horaTermino,
    temIntervalo,
    horaSaidaIntervalo,
    horaRetornoIntervalo,
    descontarJornadaNormal,
    quantidadeDias,
    horasPorDia,
    lanche,
    horasPadraoDia,
  ]);

  const textoResultadoPreview = useMemo(() => {
    if (usaModoPonto) {
      if (previewHoras.statusPonto === "tolerancia") {
        return "0,0h (Tolerância ±10 min)";
      }
      if (previewHoras.statusPonto === "falta") {
        return `-${formatMinutosDuracao(Math.abs(previewHoras.saldoPontoMinutos))} Falta`;
      }
      return `+${formatMinutosDuracao(previewHoras.saldoPontoMinutos)} Extra`;
    }
    const sinal = isTipoHoraExtra(tipo) ? "+" : isTipoAtestado(tipo) ? "" : "-";
    return `${sinal}${formatHorasDecimais(previewHoras.horasEfetivas)}`;
  }, [usaModoPonto, previewHoras, tipo]);

  const handleSubmitIndividual = async () => {
    if (!setorAtual || !funcionarioNome.trim() || salvandoForm) return;
    const nomeLimpo = funcionarioNome.trim();
    const funcMatch = funcionariosDoSetor.find(
      (f) => f.nome.toLowerCase() === nomeLimpo.toLowerCase()
    );
    const compDestino = data.slice(0, 7) || state.competenciaAtual;
    const dataFmt = data.split("-").reverse().join("/");
    const periodoResumo = usaModoPonto
      ? temIntervalo
        ? `${horaInicio}-${horaSaidaIntervalo}; ${horaRetornoIntervalo}-${horaTermino}`
        : `${horaInicio}-${horaTermino}`
      : "";
    const rotuloFeedback = usaModoPonto
      ? `Ponto (${periodoResumo})`
      : situacaoAtualMeta.label;

    setSalvandoForm(true);
    setFeedbackForm(null);
    const res = await adicionarApontamentos([
      {
        competencia: compDestino,
        data,
        setorId: setorAtual.id,
        funcionarioId: funcMatch?.id,
        funcionarioNome: nomeLimpo,
        tipo,
        modoLancamento: usaModoDias
          ? "dias"
          : usaModoPonto
            ? "ponto"
            : "horario",
        autorizacaoLider: autorizacaoLider.trim() || setorAtual.liderNome,
        horaInicio: usaModoDias ? "00:00" : horaInicio,
        horaTermino: usaModoDias ? "00:00" : horaTermino,
        temIntervalo: usaModoPonto ? temIntervalo : false,
        horaSaidaIntervalo:
          usaModoPonto && temIntervalo ? horaSaidaIntervalo : undefined,
        horaRetornoIntervalo:
          usaModoPonto && temIntervalo ? horaRetornoIntervalo : undefined,
        descontarJornadaNormal: usaModoPonto ? descontarJornadaNormal : undefined,
        quantidadeDias: usaModoDias ? quantidadeDias : undefined,
        horasPorDia: usaModoDias ? horasPorDia : undefined,
        lanche: isTipoHoraExtra(tipo) ? lanche : false,
        observacao: observacao.trim() || undefined,
      },
    ]);
    setSalvandoForm(false);

    if (res.ok) {
      setFeedbackForm({
        kind: "success",
        resumo: `${nomeLimpo} · ${rotuloFeedback} · ${dataFmt} (${textoResultadoPreview})`,
        competencia: compDestino,
        setorId: setorAtual.id,
        tipo,
        nomes: [nomeLimpo],
        savedAt: new Date().toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      });
      setFuncionarioNome("");
      setObservacao("");
    } else {
      setFeedbackForm({
        kind: "error",
        mensagem:
          res.error ||
          "Não foi possível gravar na nuvem. Seus dados continuam preenchidos — tente novamente.",
      });
    }
  };

  const handleSubmitLote = async () => {
    if (!setorAtual || selecionadosLote.length === 0 || salvandoForm) return;
    const compDestino = data.slice(0, 7) || state.competenciaAtual;
    const dataFmt = data.split("-").reverse().join("/");
    const funcs = selecionadosLote
      .map((id) => funcionariosDoSetor.find((f) => f.id === id))
      .filter((f): f is NonNullable<typeof f> => Boolean(f));

    if (funcs.length === 0) return;

    const itens = funcs.map((func) => ({
      competencia: compDestino,
      data,
      setorId: setorAtual.id,
      funcionarioId: func.id,
      funcionarioNome: func.nome,
      tipo,
      modoLancamento: usaModoDias
        ? ("dias" as const)
        : usaModoPonto
          ? ("ponto" as const)
          : ("horario" as const),
      autorizacaoLider: autorizacaoLider.trim() || setorAtual.liderNome,
      horaInicio: usaModoDias ? "00:00" : horaInicio,
      horaTermino: usaModoDias ? "00:00" : horaTermino,
      temIntervalo: usaModoPonto ? temIntervalo : false,
      horaSaidaIntervalo:
        usaModoPonto && temIntervalo ? horaSaidaIntervalo : undefined,
      horaRetornoIntervalo:
        usaModoPonto && temIntervalo ? horaRetornoIntervalo : undefined,
      descontarJornadaNormal: usaModoPonto ? descontarJornadaNormal : undefined,
      quantidadeDias: usaModoDias ? quantidadeDias : undefined,
      horasPorDia: usaModoDias ? horasPorDia : undefined,
      lanche: isTipoHoraExtra(tipo) ? lanche : false,
      observacao: observacao.trim() || undefined,
    }));

    setSalvandoForm(true);
    setFeedbackForm(null);
    const res = await adicionarApontamentos(itens);
    setSalvandoForm(false);

    if (res.ok) {
      setFeedbackForm({
        kind: "success",
        resumo: `${res.count} colaboradores · ${usaModoPonto ? "Registro de Ponto" : situacaoAtualMeta.label} · ${dataFmt} (${textoResultadoPreview})`,
        competencia: compDestino,
        setorId: setorAtual.id,
        tipo,
        nomes: funcs.map((f) => f.nome),
        savedAt: new Date().toLocaleTimeString("pt-BR", {
          hour: "2-digit",
          minute: "2-digit",
        }),
      });
      setSelecionadosLote([]);
      setObservacao("");
    } else {
      setFeedbackForm({
        kind: "error",
        mensagem:
          res.error ||
          "Não foi possível gravar os lançamentos na nuvem. Tente novamente.",
      });
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (modo === "individual") {
      void handleSubmitIndividual();
    } else {
      void handleSubmitLote();
    }
  };

  const ultimoSalvoOcultoPorFiltro = useMemo(() => {
    if (!feedbackForm || feedbackForm.kind !== "success") return false;
    if (feedbackForm.competencia !== state.competenciaAtual) return true;
    if (filtroSetor !== "todos" && filtroSetor !== feedbackForm.setorId) {
      return true;
    }
    if (filtroSituacao !== "todas") {
      const t = feedbackForm.tipo;
      if (filtroSituacao === "horas_extras" && t !== "hora_extra") return true;
      if (
        filtroSituacao === "horas_faltas" &&
        t !== "atraso" &&
        t !== "saida_expediente" &&
        t !== "falta" &&
        t !== "ausencia_nao_justificada" &&
        t !== "suspensao"
      ) {
        return true;
      }
      if (filtroSituacao === "atestados" && !isTipoAtestado(t)) return true;
      if (
        filtroSituacao !== "horas_extras" &&
        filtroSituacao !== "horas_faltas" &&
        filtroSituacao !== "atestados" &&
        filtroSituacao !== t
      ) {
        return true;
      }
    }
    const buscaNorm = buscaFuncionario.trim().toLowerCase();
    if (
      buscaNorm &&
      !feedbackForm.nomes.some((n) => n.toLowerCase().includes(buscaNorm))
    ) {
      return true;
    }
    return false;
  }, [
    feedbackForm,
    state.competenciaAtual,
    filtroSetor,
    filtroSituacao,
    buscaFuncionario,
  ]);

  const apontamentosFiltrados = useMemo(() => {
    const buscaNorm = buscaFuncionario.trim().toLowerCase();
    return state.apontamentos
      .filter((a) => a.competencia === state.competenciaAtual)
      .filter((a) => filtroSetor === "todos" || a.setorId === filtroSetor)
      .filter((a) => {
        const t = resolverTipoApontamento(a);
        if (filtroSituacao === "todas") return true;
        if (filtroSituacao === "horas_extras") {
          return t === "hora_extra";
        }
        if (filtroSituacao === "horas_faltas") {
          if (a.modoLancamento === "ponto" && t === "hora_extra") {
            const det = calcularHorasApontamento(a, horasPadraoDia);
            return det.statusPonto === "falta";
          }
          return (
            t === "atraso" ||
            t === "saida_expediente" ||
            t === "falta" ||
            t === "ausencia_nao_justificada" ||
            t === "suspensao"
          );
        }
        if (filtroSituacao === "atestados") return isTipoAtestado(t);
        return t === filtroSituacao;
      })
      .filter(
        (a) =>
          !buscaNorm || a.funcionarioNome.toLowerCase().includes(buscaNorm)
      )
      .sort((a, b) => b.data.localeCompare(a.data));
  }, [
    state.apontamentos,
    state.competenciaAtual,
    filtroSetor,
    filtroSituacao,
    buscaFuncionario,
    horasPadraoDia,
  ]);

  const totais = useMemo(() => {
    let horasExtras = 0;
    let horasFaltas = 0;
    let horasAtestados = 0;
    let qtdExtras = 0;
    let qtdFaltas = 0;
    let qtdAtestados = 0;

    for (const ap of apontamentosFiltrados) {
      const det = calcularHorasApontamento(ap, horasPadraoDia);
      if (det.modoPonto) {
        if (det.horasExtras > 0) {
          horasExtras += det.horasExtras;
          qtdExtras += 1;
        } else if (det.horasAusencia > 0) {
          horasFaltas += det.horasAusencia;
          qtdFaltas += 1;
        }
      } else if (isTipoHoraExtra(det.tipo)) {
        horasExtras += det.horasExtras;
        qtdExtras += 1;
      } else if (det.isAtestado) {
        horasAtestados += det.horasAusencia;
        qtdAtestados += 1;
      } else {
        horasFaltas += det.horasAusencia;
        qtdFaltas += 1;
      }
    }

    return {
      registros: apontamentosFiltrados.length,
      horasExtras: Number(horasExtras.toFixed(2)),
      horasFaltas: Number(horasFaltas.toFixed(2)),
      horasAtestados: Number(horasAtestados.toFixed(2)),
      saldo: Number((horasExtras - horasFaltas).toFixed(2)),
      qtdExtras,
      qtdFaltas,
      qtdAtestados,
    };
  }, [apontamentosFiltrados, horasPadraoDia]);

  const resumoPorColaborador = useMemo(() => {
    interface LinhaResumoPessoa {
      key: string;
      setorNome: string;
      nome: string;
      extras: number;
      atrasos: number;
      saidas: number;
      faltas: number;
      atestados: number;
      qtdRegistros: number;
    }

    const mapa = new Map<string, LinhaResumoPessoa>();
    for (const ap of apontamentosFiltrados) {
      const setor = state.setores.find((s) => s.id === ap.setorId);
      const det = calcularHorasApontamento(ap, horasPadraoDia);
      const key = `${ap.setorId}::${ap.funcionarioNome.trim().toLowerCase()}`;
      const atual = mapa.get(key) ?? {
        key,
        setorNome: setor?.nome ?? "-",
        nome: ap.funcionarioNome,
        extras: 0,
        atrasos: 0,
        saidas: 0,
        faltas: 0,
        atestados: 0,
        qtdRegistros: 0,
      };
      atual.qtdRegistros += 1;
      if (det.modoPonto) {
        if (det.horasExtras > 0) atual.extras += det.horasExtras;
        else if (det.horasAusencia > 0) atual.atrasos += det.horasAusencia;
      } else if (det.tipo === "hora_extra") atual.extras += det.horasExtras;
      else if (det.tipo === "atraso") atual.atrasos += det.horasAusencia;
      else if (det.tipo === "saida_expediente")
        atual.saidas += det.horasAusencia;
      else if (
        det.tipo === "falta" ||
        det.tipo === "ausencia_nao_justificada" ||
        det.tipo === "suspensao"
      )
        atual.faltas += det.horasAusencia;
      else if (det.isAtestado) atual.atestados += det.horasAusencia;
      mapa.set(key, atual);
    }

    return Array.from(mapa.values()).sort((a, b) =>
      a.nome.localeCompare(b.nome, "pt-BR")
    );
  }, [apontamentosFiltrados, state.setores, horasPadraoDia]);

  const setorFiltroObj = state.setores.find((s) => s.id === filtroSetor);
  const situacaoFiltroLabel =
    FILTRO_SITUACAO_PILLS.find((p) => p.id === filtroSituacao)?.label ??
    "Todas";

  return (
    <div className="ppr-print-sheet space-y-6">
      {/* CABEÇALHO EXCLUSIVO DE IMPRESSÃO / PDF PARA LÍDERES */}
      <div className="hidden print:block border-b-2 border-[#009944] pb-3 mb-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <Image
              src="/agf-logo.png"
              alt="AGF Portas e Rodapés"
              width={213}
              height={122}
              unoptimized
              className="h-9 w-auto object-contain block"
            />
            <div>
              <p className="ppr-print-green text-[10px] font-bold uppercase tracking-wider text-[#007a36]">
                AGF Portas e Rodapés — Prestação de Contas PRR
              </p>
              <h2 className="text-lg font-black text-slate-900">
                Relatório de Horas Extras, Faltas e Ocorrências
              </h2>
              <p className="ppr-print-muted text-xs text-slate-700 mt-0.5">
                Competência: <strong>{state.competenciaAtual}</strong> • Setor:{" "}
                <strong>{setorFiltroObj?.nome ?? "Todos os Setores"}</strong>
                {setorFiltroObj && (
                  <>
                    {" "}
                    • Líder: <strong>{setorFiltroObj.liderNome}</strong>
                  </>
                )}{" "}
                • Filtro: <strong>{situacaoFiltroLabel}</strong>
              </p>
            </div>
          </div>
          <div className="ppr-print-muted text-right text-xs text-slate-600">
            <div>Emitido em {new Date().toLocaleDateString("pt-BR")}</div>
            <div>{totais.registros} registro(s) no recorte</div>
          </div>
        </div>
      </div>

      {/* GUIA VISUAL DO PASSO 1 */}
      {!embedded && (
        <div className="print:hidden glow-card p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#0F2B7B] via-[#2563EB] to-[#00D2FF] text-white font-heading font-extrabold text-sm flex items-center justify-center shadow-[0_10px_22px_-6px_rgba(15,43,123,0.45)] ring-2 ring-white/80 shrink-0">
                1
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <h2 className="font-heading font-extrabold text-base text-[#081940]">
                    Diário Detalhado de Horas Extras, Faltas e Ocorrências
                  </h2>
                  <InfoTooltip
                    title="Lançamento Diário Opcional"
                    text="Lance Horas Extras, Atrasos, Saídas, Faltas e Atestados dia a dia. As Horas Extras reduzem proporcionalmente as portas líquidas do setor no PRR."
                  />
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  Passe os horários reais direto em <strong>Início</strong> e{" "}
                  <strong>Término</strong>.
                </p>
              </div>
            </div>

            <GlassCapsuleButton
              variant="primary"
              size="sm"
              icon={<ArrowRight className="w-4 h-4" />}
              onClick={onAvancarParaLideres}
            >
              Ir para o Passo 2
            </GlassCapsuleButton>
          </div>
        </div>
      )}

      {/* BLOCO DE LANÇAMENTO UNIFICADO */}
      <section className="print:hidden glow-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-100 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
                Novo Lançamento de Ponto / Ocorrência
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {situacaoAtualMeta.descricao}
              </p>
            </div>
          </div>

          <div className="p-1 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center gap-1 text-xs">
            <button
              type="button"
              onClick={() => setModo("individual")}
              className={`px-3.5 py-1.5 rounded-full font-heading font-bold transition-all cursor-pointer ${
                modo === "individual"
                  ? "glossy-pill glossy-pill-navy shadow-sm"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              1 funcionário
            </button>
            <button
              type="button"
              onClick={() => setModo("lote")}
              className={`px-3.5 py-1.5 rounded-full font-heading font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                modo === "lote"
                  ? "glossy-pill glossy-pill-navy shadow-sm"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Vários do setor
            </button>
          </div>
        </div>

        {/* SELETOR DE SITUAÇÃO */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[11px] font-heading font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              1. Escolha o Tipo de Lançamento (Situação)
            </span>
            {tipo === "hora_extra" && (
              <div className="flex items-center gap-1 text-[11px] bg-slate-100 dark:bg-slate-800 p-0.5 rounded-full border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => {
                    setModoLancamento("ponto");
                    setDescontarJornadaOverride(null);
                    setTemIntervalo(true);
                    setHoraInicio("08:00");
                    setHoraSaidaIntervalo("12:00");
                    setHoraRetornoIntervalo("13:00");
                    setHoraTermino("18:00");
                  }}
                  className={`px-2.5 py-0.5 rounded-full font-heading font-bold cursor-pointer ${
                    modoLancamento === "ponto"
                      ? "bg-blue-600 text-white"
                      : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  Registro de Ponto
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setModoLancamento("horario");
                    setHoraInicio("05:00");
                    setHoraTermino("12:00");
                  }}
                  className={`px-2.5 py-0.5 rounded-full font-heading font-bold cursor-pointer ${
                    modoLancamento !== "ponto"
                      ? "bg-blue-600 text-white"
                      : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  Período Direto
                </button>
              </div>
            )}
            {(tipo === "falta" ||
              tipo === "ausencia_nao_justificada" ||
              tipo === "suspensao") && (
              <div className="flex items-center gap-1 text-[11px] bg-slate-100 dark:bg-slate-800 p-0.5 rounded-full border border-slate-200 dark:border-slate-700">
                <button
                  type="button"
                  onClick={() => setModoLancamento("dias")}
                  className={`px-2.5 py-0.5 rounded-full font-heading font-bold cursor-pointer ${
                    modoLancamento === "dias"
                      ? "bg-rose-600 text-white"
                      : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  Dia inteiro / Dias
                </button>
                <button
                  type="button"
                  onClick={() => setModoLancamento("horario")}
                  className={`px-2.5 py-0.5 rounded-full font-heading font-bold cursor-pointer ${
                    modoLancamento === "horario"
                      ? "bg-rose-600 text-white"
                      : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  Por horário
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8 gap-2">
            {SITUACAO_OPTIONS.map((opt) => {
              const ativo = tipo === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => handleSelecionarTipo(opt.id)}
                  className={`h-10 px-3 rounded-xl border text-xs font-heading font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    ativo
                      ? opt.activeBtnClass
                      : "bg-slate-50 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-cyan-400"
                  }`}
                >
                  {opt.icon}
                  <span className="truncate">{opt.curto}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* FORMULÁRIO UNIFICADO: TODOS OS CAMPOS DENTRO DO <form> PARA SALVAR COM ENTER */}
        <form onSubmit={handleFormSubmit} className="space-y-4">
          {/* CAMPOS BASE DO FORMULÁRIO */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
            <div>
              <label className="flex items-center gap-1 font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
                <span>Data</span>
                <InfoTooltip
                  title="Data do registro"
                  text="Em dias úteis, o Registro de Ponto compara automaticamente com a jornada configurada (tolerância de ±10 min). Em sábados/domingos, 100% das horas trabalhadas entram como extra."
                  align="left"
                />
              </label>
              <input
                type="date"
                value={data}
                onChange={(e) => setData(e.target.value)}
                required
                className="w-full h-10 px-2.5 rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50/50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold tabular focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div>
              <label className="flex items-center gap-1 font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
                <span>Setor</span>
                <InfoTooltip
                  title="Setor do colaborador"
                  text="As horas extras somam e as faltas/atrasos atualizam automaticamente os indicadores do setor selecionado."
                />
              </label>
              <select
                value={setorAtual?.id ?? ""}
                onChange={(e) => handleSetorChange(e.target.value)}
                className="w-full h-10 px-2.5 rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50/50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold focus:outline-none focus:border-cyan-500"
              >
                {state.setores.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nome}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="flex items-center gap-1 font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
                <span>
                  {isTipoHoraExtra(tipo) ? "Autorização" : "Líder / Responsável"}
                </span>
                <InfoTooltip
                  title="Responsável / Autorização"
                  text="Nome do líder que autorizou a hora extra ou acompanhou a ocorrência."
                />
              </label>
              <input
                type="text"
                value={autorizacaoLider}
                onChange={(e) => setAutorizacaoLider(e.target.value)}
                placeholder="Nome do líder"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-none focus:border-cyan-500"
              />
            </div>

            {usaModoDias ? (
              <>
                <div>
                  <label className="flex items-center gap-1 font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
                    <span>Qtd. de Dias</span>
                    <InfoTooltip
                      title="Quantidade de dias"
                      text="Informe 1 para um dia inteiro, 0,5 para meio período ou o total de dias do atestado/falta."
                    />
                  </label>
                  <input
                    type="number"
                    min={0.5}
                    step="0.5"
                    value={quantidadeDias}
                    onChange={(e) =>
                      setQuantidadeDias(
                        Math.max(0.5, Number(e.target.value) || 1)
                      )
                    }
                    className="w-full h-10 px-2.5 rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50/50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold tabular focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1 font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
                    <span>Horas por Dia</span>
                    <InfoTooltip
                      title="Jornada diária"
                      text={`Padrão da fábrica: ${horasPadraoDia}h/dia (176h ÷ 22 dias). Ajuste se o dia tiver outra carga horária.`}
                    />
                  </label>
                  <input
                    type="number"
                    min={0.5}
                    max={24}
                    step="0.1"
                    value={horasPorDia}
                    onChange={(e) =>
                      setHorasPorDia(Math.max(0.5, Number(e.target.value) || 8))
                    }
                    className="w-full h-10 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold tabular focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </>
            ) : usaModoPonto ? (
              <div className="col-span-2 flex flex-col justify-end gap-1.5">
                <label className="inline-flex items-center gap-2 h-10 px-3 rounded-xl border border-blue-200 bg-blue-50/70 text-slate-900 font-heading font-bold cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={temIntervalo}
                    onChange={(e) => {
                      const marcado = e.target.checked;
                      setTemIntervalo(marcado);
                      if (marcado && !horaSaidaIntervalo) {
                        setHoraSaidaIntervalo("12:00");
                        setHoraRetornoIntervalo("13:00");
                      }
                    }}
                    className="w-4 h-4 accent-blue-600 rounded cursor-pointer"
                  />
                  <span>Teve intervalo? (2 períodos)</span>
                </label>
              </div>
            ) : (
              <>
                <div>
                  <label className="flex items-center gap-1 font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
                    <span>Início Real</span>
                    <InfoTooltip
                      title="Horário de Início Real"
                      text={
                        isTipoHoraExtra(tipo)
                          ? "Digite exatamente a hora em que o período extra começou (ex: 05:14)."
                          : "Horário inicial da ocorrência (ex: 07:30 em um atraso das 07:30 às 08:15)."
                      }
                    />
                  </label>
                  <input
                    type="time"
                    value={horaInicio}
                    onChange={(e) => setHoraInicio(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50/50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold tabular focus:outline-none focus:border-cyan-500"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1 font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
                    <span>Término Real</span>
                    <InfoTooltip
                      title="Horário de Término Real"
                      text={
                        isTipoHoraExtra(tipo)
                          ? "Horário efetivo de encerramento da hora extra."
                          : "Horário final da ausência/ocorrência (ex: 08:15)."
                      }
                    />
                  </label>
                  <input
                    type="time"
                    value={horaTermino}
                    onChange={(e) => setHoraTermino(e.target.value)}
                    className="w-full h-10 px-2.5 rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50/50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold tabular focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </>
            )}

            {isTipoHoraExtra(tipo) ? (
              <div>
                <label className="flex items-center gap-1 font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
                  <span>Lanche</span>
                  <InfoTooltip
                    title="Controle de Lanche"
                    text="Marque Sim ou Não conforme assinalado na folha de Horas Extras."
                    align="right"
                  />
                </label>
                <div className="h-10 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 grid grid-cols-2 gap-1">
                  <button
                    type="button"
                    onClick={() => setLanche(true)}
                    className={`rounded-lg font-heading font-bold cursor-pointer transition-all ${
                      lanche
                        ? "bg-emerald-500 text-white shadow-sm"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    Sim
                  </button>
                  <button
                    type="button"
                    onClick={() => setLanche(false)}
                    className={`rounded-lg font-heading font-bold cursor-pointer transition-all ${
                      !lanche
                        ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                        : "text-slate-500 dark:text-slate-400"
                    }`}
                  >
                    Não
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <label className="block font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Total Calculado
                </label>
                <div
                  className={`h-10 px-3 rounded-xl border flex items-center justify-between font-heading font-black tabular ${situacaoAtualMeta.badgeClass}`}
                >
                  <span>
                    {isTipoAtestado(tipo) ? "" : "-"}
                    {formatHorasDecimais(previewHoras.horasEfetivas)}
                  </span>
                  <span className="text-[10px] font-semibold opacity-80">
                    {isTipoAtestado(tipo) ? "Justificado" : "Desconto"}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* BLOCO DE REGISTRO DE PONTO (ENTRADA / INTERVALO / SAÍDA + TOLERÂNCIA 10 MIN) */}
          {usaModoPonto && (
            <div className="rounded-2xl border border-blue-200/90 bg-gradient-to-r from-blue-50/70 via-sky-50/50 to-slate-50 p-3.5 sm:p-4 space-y-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 font-heading font-bold text-[#081940]">
                  <Clock className="w-4 h-4 text-blue-600 shrink-0" />
                  <span>
                    {temIntervalo
                      ? "Horários do Ponto (com intervalo — 2 períodos)"
                      : "Horários do Ponto (sem intervalo — período contínuo)"}
                  </span>
                </div>

                <label className="inline-flex items-center gap-2 text-[11px] font-heading font-bold text-slate-700 cursor-pointer select-none bg-white/90 border border-slate-200 rounded-full px-3 py-1">
                  <input
                    type="checkbox"
                    checked={descontarJornadaNormal}
                    onChange={(e) => setDescontarJornadaOverride(e.target.checked)}
                    className="w-3.5 h-3.5 accent-blue-600 cursor-pointer"
                  />
                  <span>
                    {descontarJornadaNormal
                      ? `Descontar jornada normal (${formatHorasDecimais(horasPadraoDia)}/dia · tol. ${TOLERANCIA_PONTO_MINUTOS} min)`
                      : isDataFimDeSemana
                        ? "Fim de semana: 100% Extra (sem descontar jornada)"
                        : "100% Extra (sem descontar jornada normal)"}
                  </span>
                </label>
              </div>

              {temIntervalo ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-heading font-bold text-slate-700 mb-1">
                      Entrada 1
                    </label>
                    <input
                      type="time"
                      value={horaInicio}
                      onChange={(e) => setHoraInicio(e.target.value)}
                      required
                      className="w-full h-10 px-2.5 rounded-xl border border-amber-300 bg-white text-slate-900 font-semibold tabular focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-heading font-bold text-slate-700 mb-1">
                      Saída 1 (Intervalo)
                    </label>
                    <input
                      type="time"
                      value={horaSaidaIntervalo}
                      onChange={(e) => setHoraSaidaIntervalo(e.target.value)}
                      required
                      className="w-full h-10 px-2.5 rounded-xl border border-amber-300 bg-white text-slate-900 font-semibold tabular focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-heading font-bold text-slate-700 mb-1">
                      Entrada 2 (Retorno)
                    </label>
                    <input
                      type="time"
                      value={horaRetornoIntervalo}
                      onChange={(e) => setHoraRetornoIntervalo(e.target.value)}
                      required
                      className="w-full h-10 px-2.5 rounded-xl border border-amber-300 bg-white text-slate-900 font-semibold tabular focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-heading font-bold text-slate-700 mb-1">
                      Saída 2 (Final)
                    </label>
                    <input
                      type="time"
                      value={horaTermino}
                      onChange={(e) => setHoraTermino(e.target.value)}
                      required
                      className="w-full h-10 px-2.5 rounded-xl border border-amber-300 bg-white text-slate-900 font-semibold tabular focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block font-heading font-bold text-slate-700 mb-1">
                      Entrada
                    </label>
                    <input
                      type="time"
                      value={horaInicio}
                      onChange={(e) => setHoraInicio(e.target.value)}
                      required
                      className="w-full h-10 px-2.5 rounded-xl border border-amber-300 bg-white text-slate-900 font-semibold tabular focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-heading font-bold text-slate-700 mb-1">
                      Saída
                    </label>
                    <input
                      type="time"
                      value={horaTermino}
                      onChange={(e) => setHoraTermino(e.target.value)}
                      required
                      className="w-full h-10 px-2.5 rounded-xl border border-amber-300 bg-white text-slate-900 font-semibold tabular focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
              )}

              {/* Resumo automático do cálculo */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-blue-200/70">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-700 tabular">
                  <span>
                    Trabalhado:{" "}
                    <strong className="text-[#081940]">
                      {formatMinutosDuracao(previewHoras.minutosTrabalhados)}
                    </strong>
                  </span>
                  {temIntervalo && (
                    <span>
                      Intervalo:{" "}
                      <strong className="text-slate-900">
                        {formatMinutosDuracao(previewHoras.minutosIntervalo)}
                      </strong>
                    </span>
                  )}
                  <span>
                    Jornada configurada:{" "}
                    <strong className="text-[#081940]">
                      {previewHoras.aplicandoJornadaNormal
                        ? formatMinutosDuracao(previewHoras.minutosJornadaEsperada)
                        : "0h00 (dia extra)"}
                    </strong>
                  </span>
                  <span>
                    Tolerância:{" "}
                    <strong className="text-slate-900">
                      ±{TOLERANCIA_PONTO_MINUTOS} min
                    </strong>
                  </span>
                </div>

                <div
                  className={`px-3 py-1 rounded-full border font-heading font-black text-xs tabular ${
                    previewHoras.statusPonto === "extra"
                      ? "bg-cyan-100 text-cyan-900 border-cyan-300"
                      : previewHoras.statusPonto === "falta"
                        ? "bg-rose-100 text-rose-900 border-rose-300"
                        : "bg-emerald-100 text-emerald-900 border-emerald-300"
                  }`}
                >
                  {previewHoras.statusPonto === "extra"
                    ? `Hora Extra: +${formatMinutosDuracao(previewHoras.saldoPontoMinutos)} (+${formatHorasDecimais(previewHoras.horasExtras)})`
                    : previewHoras.statusPonto === "falta"
                      ? `Abaixo da jornada: -${formatMinutosDuracao(Math.abs(previewHoras.saldoPontoMinutos))} (-${formatHorasDecimais(previewHoras.horasAusencia)})`
                      : `Dentro da tolerância (±${TOLERANCIA_PONTO_MINUTOS} min) — sem extra/falta`}
                </div>
              </div>
            </div>
          )}

          {data.slice(0, 7) !== state.competenciaAtual && (
            <div className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-xs text-amber-900 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                A data selecionada (<strong>{data.split("-").reverse().join("/")}</strong>) pertence a um mês diferente do filtro atual (<strong>{state.competenciaAtual.split("-").reverse().join("/")}</strong>). Ao salvar, ela ficará registrada no mês da data escolhida.
              </span>
            </div>
          )}

          {modo === "individual" ? (
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs pt-1">
              <div className="sm:col-span-5">
                <label className="flex items-center gap-1 font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
                  <span>Nome do Funcionário</span>
                  <InfoTooltip
                    title="Quem fez este registro?"
                    text="Escolha um nome já cadastrado ou digite um nome novo — ele será adicionado automaticamente à equipe do setor."
                    align="left"
                  />
                </label>
                <input
                  type="text"
                  list={`func-list-${setorAtual?.id}`}
                  value={funcionarioNome}
                  onChange={(e) => setFuncionarioNome(e.target.value)}
                  placeholder="Escolha ou digite o nome..."
                  required
                  className="w-full h-10 px-3 rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50/50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold focus:outline-none focus:border-cyan-500"
                />
                <datalist id={`func-list-${setorAtual?.id}`}>
                  {funcionariosDoSetor.map((f) => (
                    <option key={f.id} value={f.nome} />
                  ))}
                </datalist>
              </div>

              <div className="sm:col-span-4">
                <label className="block font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
                  Observação / Motivo (opcional)
                </label>
                <input
                  type="text"
                  value={observacao}
                  onChange={(e) => setObservacao(e.target.value)}
                  placeholder={
                    isTipoHoraExtra(tipo)
                      ? "Ex: Confirmar ou setor atendido"
                      : "Ex: Consulta odontológica, CID ou motivo"
                  }
                  className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="sm:col-span-3 flex items-end gap-2">
                <button
                  type="submit"
                  disabled={salvandoForm}
                  className="w-full h-10 px-4 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:brightness-110 disabled:opacity-60 text-white font-heading font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-md transition-all"
                >
                  {salvandoForm ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Plus className="w-4 h-4" />
                  )}
                  <span className="truncate">
                    {salvandoForm
                      ? "Salvando na nuvem..."
                      : usaModoPonto
                        ? `Salvar Ponto (${textoResultadoPreview})`
                        : `Salvar ${situacaoAtualMeta.label} (${isTipoHoraExtra(tipo) ? "+" : "-"}${formatHorasDecimais(previewHoras.horasEfetivas)})`}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <div className="pt-2 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-heading font-bold text-slate-700 dark:text-slate-300">
                  Selecione os colaboradores de {setorAtual?.nome} para lançar{" "}
                  <strong>{situacaoAtualMeta.label}</strong>:
                </span>
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() =>
                      setSelecionadosLote(funcionariosDoSetor.map((f) => f.id))
                    }
                    className="text-cyan-700 dark:text-cyan-400 font-heading font-bold hover:underline cursor-pointer"
                  >
                    Marcar todos
                  </button>
                  <button
                    type="button"
                    onClick={() => setSelecionadosLote([])}
                    className="text-slate-500 hover:underline cursor-pointer"
                  >
                    Limpar
                  </button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {funcionariosDoSetor.map((func) => {
                  const marcado = selecionadosLote.includes(func.id);
                  return (
                    <button
                      key={func.id}
                      type="button"
                      onClick={() =>
                        setSelecionadosLote((prev) =>
                          marcado
                            ? prev.filter((id) => id !== func.id)
                            : [...prev, func.id]
                        )
                      }
                      className={`px-3.5 py-2 rounded-xl text-xs font-heading font-bold border transition-all cursor-pointer ${
                        marcado
                          ? "bg-gradient-to-r from-cyan-600 to-blue-600 text-white border-cyan-400 shadow-sm"
                          : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-cyan-500"
                      }`}
                    >
                      {func.nome}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs items-end">
                <div className="sm:col-span-8">
                  <label className="block font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
                    Observação / Motivo (opcional)
                  </label>
                  <input
                    type="text"
                    value={observacao}
                    onChange={(e) => setObservacao(e.target.value)}
                    placeholder={
                      isTipoHoraExtra(tipo)
                        ? "Ex: Confirmar ou setor atendido"
                        : "Ex: Consulta odontológica, CID ou motivo"
                    }
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
                  />
                </div>
                <div className="sm:col-span-4 flex justify-end">
                  <button
                    type="submit"
                    disabled={selecionadosLote.length === 0 || salvandoForm}
                    className="w-full h-10 px-5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:brightness-110 disabled:opacity-40 text-white text-xs font-heading font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-md transition-all"
                  >
                    {salvandoForm ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Plus className="w-4 h-4" />
                    )}
                    <span>
                      {salvandoForm
                        ? "Salvando na nuvem..."
                        : `Salvar ${selecionadosLote.length || ""} selecionado(s)`}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* CONFIRMAÇÃO PERSISTENTE DO ÚLTIMO SALVAMENTO OU ALERTA DE ERRO */}
          {feedbackForm?.kind === "success" && (
            <div
              role="status"
              className="rounded-xl border border-emerald-300 bg-emerald-50 px-3.5 py-2.5 text-xs text-emerald-900 flex flex-wrap items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2 min-w-0">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="truncate">
                  <strong>Salvo na nuvem às {feedbackForm.savedAt}:</strong>{" "}
                  {feedbackForm.resumo}
                </span>
              </div>
              {ultimoSalvoOcultoPorFiltro && (
                <button
                  type="button"
                  onClick={() => {
                    if (feedbackForm.competencia !== state.competenciaAtual) {
                      setCompetenciaAtual(feedbackForm.competencia);
                    }
                    setFiltroSetor("todos");
                    setFiltroSituacao("todas");
                    setBuscaFuncionario("");
                  }}
                  className="px-3 py-1 rounded-full bg-amber-100 border border-amber-300 text-amber-900 font-heading font-bold hover:bg-amber-200 cursor-pointer shrink-0 inline-flex items-center gap-1"
                >
                  <AlertTriangle className="w-3.5 h-3.5 text-amber-700" />
                  Oculto pelo filtro — Limpar filtros e ver registro
                </button>
              )}
            </div>
          )}

          {feedbackForm?.kind === "error" && (
            <div
              role="alert"
              className="rounded-xl border border-rose-300 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-900 flex items-center gap-2"
            >
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>
                <strong>Erro ao salvar:</strong> {feedbackForm.mensagem}
              </span>
            </div>
          )}
        </form>
      </section>

      {/* CENTRAL DE VISUALIZAÇÃO, FILTROS E RELATÓRIO PARA LÍDERES */}
      <section className="glow-card overflow-hidden">
        {/* BARRA SUPERIOR DE FILTROS E EXPORTAÇÃO */}
        <div className="p-5 border-b border-slate-200 dark:border-slate-800 space-y-4">
          <div className="print:hidden flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 flex-wrap">
              <ClipboardList className="w-4 h-4 text-cyan-600 dark:text-cyan-400 mr-1" />
              <button
                type="button"
                onClick={() => setFiltroSetor("todos")}
                className={`px-3 py-1.5 rounded-full text-xs font-heading font-bold cursor-pointer transition-all ${
                  filtroSetor === "todos"
                    ? "bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                Todos os Setores
              </button>
              {state.setores.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setFiltroSetor(s.id)}
                  className={`px-3 py-1.5 rounded-full text-xs font-heading font-bold cursor-pointer transition-all ${
                    filtroSetor === s.id
                      ? "bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950"
                      : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                  }`}
                >
                  {s.nome}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() =>
                  exportarRelatorioHorasXlsx({
                    filtroSetor,
                    filtroSituacao,
                    busca: buscaFuncionario,
                  })
                }
                className="h-9 px-3.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-heading font-bold text-slate-800 dark:text-slate-100 hover:border-cyan-500 flex items-center gap-1.5 cursor-pointer transition-colors"
                title="Exportar planilha Excel (.xlsx) detalhada e resumo por colaborador com os filtros aplicados"
              >
                <Download className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                <span>Excel do Filtro (.xlsx)</span>
              </button>

              <button
                type="button"
                onClick={() => window.print()}
                className="h-9 px-3.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-heading font-bold text-slate-800 dark:text-slate-100 hover:border-emerald-500 flex items-center gap-1.5 cursor-pointer transition-colors"
                title="Imprimir ou salvar em PDF para apresentar aos líderes"
              >
                <Printer className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>Imprimir / PDF p/ Líder</span>
              </button>
            </div>
          </div>

          {/* FILTRO DE SITUAÇÃO + BUSCA + MODO DE VISÃO */}
          <div className="print:hidden flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5 flex-wrap">
              <span className="inline-flex items-center gap-1 text-[11px] font-heading font-bold text-slate-500 dark:text-slate-400 mr-1">
                <Filter className="w-3.5 h-3.5" />
                Situação:
              </span>
              {FILTRO_SITUACAO_PILLS.map((pill) => {
                const ativo = filtroSituacao === pill.id;
                return (
                  <button
                    key={pill.id}
                    type="button"
                    onClick={() => setFiltroSituacao(pill.id)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-heading font-bold border cursor-pointer transition-all ${
                      ativo
                        ? "bg-cyan-600 text-white border-cyan-500 shadow-sm"
                        : "bg-slate-50 dark:bg-slate-900 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-cyan-400"
                    }`}
                  >
                    {pill.label}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={buscaFuncionario}
                  onChange={(e) => setBuscaFuncionario(e.target.value)}
                  placeholder="Buscar colaborador..."
                  className="h-9 pl-8 pr-3 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white w-44 focus:outline-none focus:border-cyan-500"
                />
              </div>

              <div className="p-0.5 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center text-[11px]">
                <button
                  type="button"
                  onClick={() => setModoTabela("detalhado")}
                  className={`px-3 py-1 rounded-full font-heading font-bold flex items-center gap-1 cursor-pointer ${
                    modoTabela === "detalhado"
                      ? "bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950"
                      : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  <ListChecks className="w-3.5 h-3.5" />
                  Detalhado
                </button>
                <button
                  type="button"
                  onClick={() => setModoTabela("resumo")}
                  className={`px-3 py-1 rounded-full font-heading font-bold flex items-center gap-1 cursor-pointer ${
                    modoTabela === "resumo"
                      ? "bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950"
                      : "text-slate-600 dark:text-slate-300"
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5" />
                  Resumo p/ Pessoa
                </button>
              </div>
            </div>
          </div>

          {/* TOTALIZADORES TRANSPARENTES DO RECORTE ATUAL */}
          <div className="grid grid-cols-2 sm:grid-cols-4 print:grid-cols-4 gap-2.5 text-xs tabular">
            <div className="ppr-print-card rounded-2xl border border-cyan-200 dark:border-cyan-800/70 bg-cyan-50/70 dark:bg-cyan-950/30 px-3.5 py-2.5 flex items-center justify-between">
              <div>
                <div className="ppr-print-cyan text-[10px] font-heading font-bold uppercase text-cyan-800 dark:text-cyan-300">
                  Horas Extras (+)
                </div>
                <div className="ppr-print-muted text-[11px] text-slate-500 dark:text-slate-400">
                  {totais.qtdExtras} lançamento(s)
                </div>
              </div>
              <strong className="ppr-print-cyan font-heading font-black text-base text-cyan-700 dark:text-cyan-300">
                +{formatHorasDecimais(totais.horasExtras)}
              </strong>
            </div>

            <div className="ppr-print-card rounded-2xl border border-rose-200 dark:border-rose-800/70 bg-rose-50/70 dark:bg-rose-950/30 px-3.5 py-2.5 flex items-center justify-between">
              <div>
                <div className="ppr-print-rose text-[10px] font-heading font-bold uppercase text-rose-800 dark:text-rose-300">
                  Horas Faltas (-)
                </div>
                <div className="ppr-print-muted text-[11px] text-slate-500 dark:text-slate-400">
                  {totais.qtdFaltas} ocorr. (Falta/Atraso/Saída)
                </div>
              </div>
              <strong className="ppr-print-rose font-heading font-black text-base text-rose-700 dark:text-rose-300">
                -{formatHorasDecimais(totais.horasFaltas)}
              </strong>
            </div>

            <div className="ppr-print-card rounded-2xl border border-indigo-200 dark:border-indigo-800/70 bg-indigo-50/70 dark:bg-indigo-950/30 px-3.5 py-2.5 flex items-center justify-between">
              <div>
                <div className="text-[10px] font-heading font-bold uppercase text-indigo-800 dark:text-indigo-300">
                  Atestados (Justif.)
                </div>
                <div className="ppr-print-muted text-[11px] text-slate-500 dark:text-slate-400">
                  {totais.qtdAtestados} atestado(s) no recorte
                </div>
              </div>
              <strong className="font-heading font-black text-base text-indigo-700 dark:text-indigo-300">
                {formatHorasDecimais(totais.horasAtestados)}
              </strong>
            </div>

            <div className="ppr-print-card-emerald rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-900/70 px-3.5 py-2.5 flex items-center justify-between">
              <div>
                <div className="ppr-print-muted text-[10px] font-heading font-bold uppercase text-slate-600 dark:text-slate-300">
                  Saldo (Extras - Faltas)
                </div>
                <div className="ppr-print-muted text-[11px] text-slate-500 dark:text-slate-400">
                  {totais.registros} registro(s) no filtro
                </div>
              </div>
              <strong
                className={`font-heading font-black text-base ${
                  totais.saldo >= 0
                    ? "ppr-print-green text-emerald-700 dark:text-emerald-300"
                    : "ppr-print-rose text-rose-700 dark:text-rose-300"
                }`}
              >
                {totais.saldo > 0 ? "+" : ""}
                {formatHorasDecimais(totais.saldo)}
              </strong>
            </div>
          </div>
        </div>

        {/* CONTEÚDO DA TABELA: DETALHADO OU RESUMO POR PESSOA */}
        {modoTabela === "detalhado" ? (
          <div className="w-full overflow-x-auto custom-scrollbar">
            <table className="w-full min-w-[820px] text-xs text-left">
              <thead className="ppr-print-keep-white bg-gradient-to-r from-[#07163E] via-[#0F2B7B] to-[#163B96] text-white font-heading uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-4">Data</th>
                  <th className="py-3 px-3">Setor</th>
                  <th className="py-3 px-3">Funcionário</th>
                  <th className="py-3 px-3">Situação</th>
                  <th className="py-3 px-3">Início Real</th>
                  <th className="py-3 px-3">Término / Qtd.</th>
                  <th className="py-3 px-3">Líder / Motivo</th>
                  <th className="py-3 px-3 text-center">Lanche</th>
                  <th className="py-3 px-3 text-right">Impacto</th>
                  <th className="print:hidden py-3 px-3 w-10" />
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {apontamentosFiltrados.length === 0 ? (
                  <tr>
                    <td
                      colSpan={10}
                      className="py-10 text-center text-slate-500 dark:text-slate-400"
                    >
                      Nenhum registro encontrado para os filtros atuais.
                    </td>
                  </tr>
                ) : (
                  apontamentosFiltrados.map((ap) => {
                    const setor = state.setores.find(
                      (s) => s.id === ap.setorId
                    );
                    const det = calcularHorasApontamento(ap, horasPadraoDia);
                    const opt =
                      SITUACAO_OPTIONS.find((item) => item.id === det.tipo) ??
                      SITUACAO_OPTIONS[0];
                    const emDias =
                      det.tipo === "atestado_dias" ||
                      ap.modoLancamento === "dias";

                    return (
                      <tr
                        key={ap.id}
                        className="bg-white dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                      >
                        <td className="py-2.5 px-4 tabular text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {ap.data.split("-").reverse().join("/")}
                        </td>
                        <td className="py-2.5 px-3 font-heading font-bold text-slate-900 dark:text-white">
                          {setor?.nome ?? "-"}
                        </td>
                        <td className="py-2.5 px-3">
                          <span className="font-semibold text-slate-900 dark:text-white">
                            {ap.funcionarioNome}
                          </span>
                          {ap.observacao && (
                            <span className="ml-1.5 text-[11px] text-slate-500">
                              ({ap.observacao})
                            </span>
                          )}
                        </td>
                        <td className="py-2.5 px-3">
                          <select
                            value={det.tipo}
                            aria-label={`Situação de ${ap.funcionarioNome}`}
                            onChange={(e) => {
                              const novoTipo = e.target
                                .value as TipoApontamentoHoras;
                              atualizarApontamento(ap.id, {
                                tipo: novoTipo,
                                modoLancamento:
                                  novoTipo === "atestado_dias"
                                    ? "dias"
                                    : ap.modoLancamento === "dias" &&
                                        novoTipo !== "falta" &&
                                        novoTipo !== "ausencia_nao_justificada" &&
                                        novoTipo !== "suspensao"
                                      ? "horario"
                                      : ap.modoLancamento === "ponto" &&
                                          novoTipo !== "hora_extra"
                                        ? "horario"
                                        : ap.modoLancamento,
                                quantidadeDias:
                                  novoTipo === "atestado_dias"
                                    ? (ap.quantidadeDias ?? 1)
                                    : ap.quantidadeDias,
                              });
                            }}
                            className={`print:hidden h-7 px-2 rounded-full border text-[11px] font-heading font-bold cursor-pointer focus:outline-none ${
                              det.modoPonto
                                ? det.statusPonto === "extra"
                                  ? "bg-cyan-100 text-cyan-900 border-cyan-300"
                                  : det.statusPonto === "falta"
                                    ? "bg-rose-100 text-rose-900 border-rose-300"
                                    : "bg-emerald-100 text-emerald-900 border-emerald-300"
                                : opt.badgeClass
                            }`}
                          >
                            {SITUACAO_OPTIONS.map((s) => (
                              <option key={s.id} value={s.id}>
                                {s.id === "hora_extra" && det.modoPonto
                                  ? det.statusPonto === "extra"
                                    ? "Ponto · Extra"
                                    : det.statusPonto === "falta"
                                      ? "Ponto · Falta"
                                      : "Ponto · Tol. ±10m"
                                  : LABELS_TIPO_APONTAMENTO[s.id]}
                              </option>
                            ))}
                          </select>
                          <span className="hidden print:inline font-semibold text-slate-900">
                            {det.modoPonto
                              ? det.statusPonto === "extra"
                                ? "Ponto (Extra)"
                                : det.statusPonto === "falta"
                                  ? "Ponto (Falta)"
                                  : "Ponto (Tol. ±10m)"
                              : LABELS_TIPO_APONTAMENTO[det.tipo]}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 tabular">
                          {emDias ? (
                            <>
                              <div className="print:hidden flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300 tabular">
                                <span>Dias:</span>
                                <input
                                  type="number"
                                  min={0.5}
                                  step="0.5"
                                  value={ap.quantidadeDias ?? 1}
                                  onChange={(e) =>
                                    atualizarApontamento(ap.id, {
                                      quantidadeDias: Math.max(
                                        0.5,
                                        Number(e.target.value) || 1
                                      ),
                                    })
                                  }
                                  className="w-14 h-8 px-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-right tabular text-xs text-slate-900 dark:text-white"
                                />
                              </div>
                              <span className="hidden print:inline">
                                {ap.quantidadeDias ?? 1} dia(s)
                              </span>
                            </>
                          ) : det.modoPonto && ap.temIntervalo ? (
                            <>
                              <div className="print:hidden flex flex-col gap-1">
                                <div className="flex items-center gap-1">
                                  <span className="text-[10px] font-bold text-slate-400 w-5">E1</span>
                                  <input
                                    type="time"
                                    value={ap.horaInicio}
                                    onChange={(e) =>
                                      atualizarApontamento(ap.id, {
                                        horaInicio: e.target.value,
                                      })
                                    }
                                    className="h-7 px-1.5 rounded-lg border border-slate-200 bg-slate-50 tabular text-[11px] text-slate-900"
                                  />
                                </div>
                                <div className="flex items-center gap-1">
                                  <span className="text-[10px] font-bold text-slate-400 w-5">S1</span>
                                  <input
                                    type="time"
                                    value={ap.horaSaidaIntervalo ?? "12:00"}
                                    onChange={(e) =>
                                      atualizarApontamento(ap.id, {
                                        horaSaidaIntervalo: e.target.value,
                                      })
                                    }
                                    className="h-7 px-1.5 rounded-lg border border-slate-200 bg-slate-50 tabular text-[11px] text-slate-900"
                                  />
                                </div>
                              </div>
                              <span className="hidden print:inline">
                                {ap.horaInicio}–{ap.horaSaidaIntervalo ?? "12:00"}
                              </span>
                            </>
                          ) : (
                            <>
                              <input
                                type="time"
                                value={ap.horaInicio}
                                onChange={(e) =>
                                  atualizarApontamento(ap.id, {
                                    horaInicio: e.target.value,
                                  })
                                }
                                className="print:hidden h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular text-xs text-slate-900 dark:text-white"
                              />
                              <span className="hidden print:inline">
                                {ap.horaInicio || "-"}
                              </span>
                            </>
                          )}
                        </td>
                        <td className="py-2.5 px-3 tabular">
                          {emDias ? (
                            <>
                              <div className="print:hidden flex items-center gap-1 text-[11px] text-slate-600 dark:text-slate-300 tabular">
                                <input
                                  type="number"
                                  min={1}
                                  max={24}
                                  step="0.1"
                                  value={ap.horasPorDia ?? horasPadraoDia}
                                  onChange={(e) =>
                                    atualizarApontamento(ap.id, {
                                      horasPorDia: Math.max(
                                        0.5,
                                        Number(e.target.value) || horasPadraoDia
                                      ),
                                    })
                                  }
                                  className="w-14 h-8 px-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-right tabular text-xs text-slate-900 dark:text-white"
                                />
                                <span>h/dia</span>
                              </div>
                              <span className="hidden print:inline">
                                {ap.horasPorDia ?? horasPadraoDia}h/dia
                              </span>
                            </>
                          ) : det.modoPonto && ap.temIntervalo ? (
                            <>
                              <div className="print:hidden flex flex-col gap-1">
                                <div className="flex items-center gap-1">
                                  <span className="text-[10px] font-bold text-slate-400 w-5">E2</span>
                                  <input
                                    type="time"
                                    value={ap.horaRetornoIntervalo ?? "13:00"}
                                    onChange={(e) =>
                                      atualizarApontamento(ap.id, {
                                        horaRetornoIntervalo: e.target.value,
                                      })
                                    }
                                    className="h-7 px-1.5 rounded-lg border border-slate-200 bg-slate-50 tabular text-[11px] text-slate-900"
                                  />
                                </div>
                                <div className="flex items-center gap-1">
                                  <span className="text-[10px] font-bold text-slate-400 w-5">S2</span>
                                  <input
                                    type="time"
                                    value={ap.horaTermino}
                                    onChange={(e) =>
                                      atualizarApontamento(ap.id, {
                                        horaTermino: e.target.value,
                                      })
                                    }
                                    className="h-7 px-1.5 rounded-lg border border-slate-200 bg-slate-50 tabular text-[11px] text-slate-900"
                                  />
                                </div>
                              </div>
                              <span className="hidden print:inline">
                                {ap.horaRetornoIntervalo ?? "13:00"}–{ap.horaTermino}
                              </span>
                            </>
                          ) : (
                            <>
                              <input
                                type="time"
                                value={ap.horaTermino}
                                onChange={(e) =>
                                  atualizarApontamento(ap.id, {
                                    horaTermino: e.target.value,
                                  })
                                }
                                className="print:hidden h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular text-xs text-slate-900 dark:text-white"
                              />
                              <span className="hidden print:inline">
                                {ap.horaTermino || "-"}
                              </span>
                            </>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                          {ap.autorizacaoLider}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          {isTipoHoraExtra(det.tipo) ? (
                            <>
                              <button
                                type="button"
                                onClick={() =>
                                  atualizarApontamento(ap.id, {
                                    lanche: !ap.lanche,
                                  })
                                }
                                className={`print:hidden px-2.5 py-1 rounded-full text-[11px] font-heading font-bold border cursor-pointer transition-colors ${
                                  ap.lanche
                                    ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                    : "border-slate-200 dark:border-slate-700 text-slate-500"
                                }`}
                              >
                                {ap.lanche ? "Sim" : "Não"}
                              </button>
                              <span className="hidden print:inline font-semibold">
                                {ap.lanche ? "Sim" : "Não"}
                              </span>
                            </>
                          ) : (
                            <span className="text-slate-400">-</span>
                          )}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular font-heading font-black whitespace-nowrap">
                          {det.modoPonto ? (
                            <>
                              {det.statusPonto === "extra" ? (
                                <span className="ppr-print-cyan text-cyan-700 dark:text-cyan-300">
                                  +{formatMinutosDuracao(det.saldoPontoMinutos)}
                                </span>
                              ) : det.statusPonto === "falta" ? (
                                <span className="ppr-print-rose text-rose-600 dark:text-rose-400">
                                  -{formatMinutosDuracao(Math.abs(det.saldoPontoMinutos))}
                                </span>
                              ) : (
                                <span className="ppr-print-green text-emerald-700 dark:text-emerald-300">
                                  0h00 (tol.)
                                </span>
                              )}
                              <span className="block text-[10px] font-sans font-semibold text-slate-500">
                                {formatMinutosDuracao(det.minutosTrabalhados)} trab.
                                {det.aplicandoJornadaNormal
                                  ? ` / ${formatMinutosDuracao(det.minutosJornadaEsperada)}`
                                  : ""}
                              </span>
                            </>
                          ) : isTipoHoraExtra(det.tipo) ? (
                            <span className="ppr-print-cyan text-cyan-700 dark:text-cyan-300">
                              +{formatHorasDecimais(det.horasExtras)}
                            </span>
                          ) : det.isAtestado ? (
                            <span className="text-indigo-700 dark:text-indigo-300">
                              {formatHorasDecimais(det.horasAusencia)} (Just.)
                            </span>
                          ) : (
                            <span className="ppr-print-rose text-rose-600 dark:text-rose-400">
                              -{formatHorasDecimais(det.horasAusencia)}
                            </span>
                          )}
                          {det.foraRegraSemana && (
                            <span
                              title="Hora extra em dia útil fora da faixa 1h–2h"
                              className="block text-[10px] font-sans font-semibold text-amber-600 dark:text-amber-400"
                            >
                              fora 1–2h
                            </span>
                          )}
                        </td>
                        <td className="print:hidden py-2.5 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => removerApontamento(ap.id)}
                            aria-label="Excluir linha"
                            className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="w-full overflow-x-auto custom-scrollbar">
            <table className="w-full min-w-[780px] text-xs text-left">
              <thead className="ppr-print-keep-white bg-gradient-to-r from-[#07163E] via-[#0F2B7B] to-[#163B96] text-white font-heading uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-4">Colaborador</th>
                  <th className="py-3 px-3">Setor</th>
                  <th className="py-3 px-3 text-right">H. Extras (+)</th>
                  <th className="py-3 px-3 text-right">Atrasos (-)</th>
                  <th className="py-3 px-3 text-right">Saídas (-)</th>
                  <th className="py-3 px-3 text-right">Faltas (-)</th>
                  <th className="py-3 px-3 text-right">Atestados (Just.)</th>
                  <th className="py-3 px-4 text-right">Saldo (Extras - Faltas)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {resumoPorColaborador.length === 0 ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="py-10 text-center text-slate-500 dark:text-slate-400"
                    >
                      Nenhum colaborador encontrado para os filtros selecionados.
                    </td>
                  </tr>
                ) : (
                  resumoPorColaborador.map((item) => {
                    const faltasTotais =
                      item.atrasos + item.saidas + item.faltas;
                    const saldo = item.extras - faltasTotais;
                    return (
                      <tr
                        key={item.key}
                        className="bg-white dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-800/60"
                      >
                        <td className="py-2.5 px-4 font-heading font-bold text-slate-900 dark:text-white">
                          {item.nome}
                          <span className="ml-1.5 text-[10px] font-sans font-normal text-slate-500">
                            ({item.qtdRegistros} reg.)
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                          {item.setorNome}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular font-bold text-cyan-700 dark:text-cyan-300">
                          {item.extras > 0
                            ? `+${formatHorasDecimais(item.extras)}`
                            : "-"}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular text-amber-700 dark:text-amber-300">
                          {item.atrasos > 0
                            ? `-${formatHorasDecimais(item.atrasos)}`
                            : "-"}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular text-orange-700 dark:text-orange-300">
                          {item.saidas > 0
                            ? `-${formatHorasDecimais(item.saidas)}`
                            : "-"}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular font-bold text-rose-600 dark:text-rose-400">
                          {item.faltas > 0
                            ? `-${formatHorasDecimais(item.faltas)}`
                            : "-"}
                        </td>
                        <td className="py-2.5 px-3 text-right tabular text-indigo-700 dark:text-indigo-300">
                          {item.atestados > 0
                            ? formatHorasDecimais(item.atestados)
                            : "-"}
                        </td>
                        <td
                          className={`py-2.5 px-4 text-right tabular font-heading font-black ${
                            saldo >= 0
                              ? "text-emerald-700 dark:text-emerald-300"
                              : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {saldo > 0 ? "+" : ""}
                          {formatHorasDecimais(saldo)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* RODAPÉ DE CONDUÇÃO */}
      {!embedded && (
        <div className="print:hidden flex flex-wrap items-center justify-between gap-3 pt-1">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Salvo automaticamente na nuvem e compartilhado em tempo real. Quando terminar os lançamentos, avance para o Passo 2.
          </span>
          <GlassCapsuleButton
            variant="cyan"
            icon={<ArrowRight className="w-4 h-4" />}
            onClick={onAvancarParaLideres}
          >
            Próximo Passo: Indicadores &amp; Qualidade
          </GlassCapsuleButton>
        </div>
      )}
    </div>
  );
}
