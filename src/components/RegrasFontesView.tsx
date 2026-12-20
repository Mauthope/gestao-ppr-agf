"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  DoorOpen,
  Gauge,
  Pencil,
  Plus,
  RotateCcw,
  Scale,
  Sliders,
  Trash2,
} from "lucide-react";
import { usePPR } from "@/context/PPRContext";
import {
  FAIXAS_BONUS_QUALIDADE_ASSIDUIDADE,
  FAIXAS_BONUS_QUALIDADE_AUDITORIAS,
  FAIXAS_BONUS_QUALIDADE_PRODUCAO,
  FAIXAS_BONUS_QUALIDADE_RECLAMACAO,
  FAIXAS_QUALIDADE_ASSIDUIDADE,
  FAIXAS_QUALIDADE_AUDITORIAS,
  FAIXAS_QUALIDADE_PRODUCAO,
  FAIXAS_QUALIDADE_RECLAMACAO,
  recalcularLabelsFaixasBonus,
  recalcularLabelsFaixasPenalidade,
} from "@/data/agfSeedData";
import {
  calcularCapacidadeMaximaPortas,
  formatPortasDecimais,
  formatPortasInt,
  obterBonusMaximoFonte,
  obterPenalidadeMaximaFonte,
  portasNecessariasParaFaixa,
} from "@/services/pprCalculator";
import { formatBRL } from "@/lib/utils";
import type {
  ConfigLiderQualidade,
  DirecaoMeta,
  FaixaBonusIndicador,
  FaixaPenalidadeIndicador,
  OrigemDadosFonte,
} from "@/types/ppr";
import { GlassCapsuleButton } from "./ui/glass-capsule-button";
import { InfoTooltip } from "./ui/info-tooltip";

interface RegrasFontesViewProps {
  onAvancarParaProducao: () => void;
}

const NIVEL_CORES_FAIXA = [
  {
    nome: "Leve",
    pill: "bg-amber-100 text-amber-900 border-amber-200 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-800",
    card: "border-amber-200 bg-amber-50/70 dark:border-amber-800/70 dark:bg-amber-950/25",
    txt: "text-amber-800 dark:text-amber-300",
  },
  {
    nome: "Moderado",
    pill: "bg-yellow-100 text-yellow-900 border-yellow-300 dark:bg-yellow-950/60 dark:text-yellow-200 dark:border-yellow-800",
    card: "border-yellow-300 bg-yellow-50/70 dark:border-yellow-800/70 dark:bg-yellow-950/25",
    txt: "text-yellow-800 dark:text-yellow-300",
  },
  {
    nome: "Atenção",
    pill: "bg-orange-100 text-orange-900 border-orange-300 dark:bg-orange-950/60 dark:text-orange-200 dark:border-orange-800",
    card: "border-orange-300 bg-orange-50/70 dark:border-orange-800/70 dark:bg-orange-950/25",
    txt: "text-orange-800 dark:text-orange-300",
  },
  {
    nome: "Grave",
    pill: "bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-800",
    card: "border-rose-300 bg-rose-50/70 dark:border-rose-800/70 dark:bg-rose-950/25",
    txt: "text-rose-800 dark:text-rose-300",
  },
  {
    nome: "Crítico",
    pill: "bg-red-600 text-white border-red-700 dark:bg-red-700 dark:text-white dark:border-red-600",
    card: "border-red-400 bg-red-50/85 dark:border-red-700 dark:bg-red-950/40",
    txt: "text-red-700 dark:text-red-300",
  },
] as const;

const NIVEL_CORES_BONUS = [
  {
    nome: "Bom",
    pill: "bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-200 dark:border-emerald-800",
    card: "border-emerald-200 bg-emerald-50/60 dark:border-emerald-800/70 dark:bg-emerald-950/25",
    txt: "text-emerald-800 dark:text-emerald-300",
  },
  {
    nome: "Ótimo",
    pill: "bg-teal-100 text-teal-900 border-teal-300 dark:bg-teal-950/60 dark:text-teal-200 dark:border-teal-800",
    card: "border-teal-300 bg-teal-50/70 dark:border-teal-800/70 dark:bg-teal-950/25",
    txt: "text-teal-800 dark:text-teal-300",
  },
  {
    nome: "Destaque",
    pill: "bg-cyan-100 text-cyan-900 border-cyan-300 dark:bg-cyan-950/60 dark:text-cyan-200 dark:border-cyan-800",
    card: "border-cyan-300 bg-cyan-50/70 dark:border-cyan-800/70 dark:bg-cyan-950/25",
    txt: "text-cyan-800 dark:text-cyan-300",
  },
  {
    nome: "Excelente",
    pill: "bg-sky-100 text-sky-900 border-sky-300 dark:bg-sky-950/60 dark:text-sky-200 dark:border-sky-800",
    card: "border-sky-300 bg-sky-50/70 dark:border-sky-800/70 dark:bg-sky-950/25",
    txt: "text-sky-800 dark:text-sky-300",
  },
  {
    nome: "Máximo",
    pill: "bg-[#009944] text-white border-emerald-700 dark:bg-emerald-600 dark:text-white dark:border-emerald-500",
    card: "border-emerald-500 bg-emerald-100/80 dark:border-emerald-600 dark:bg-emerald-950/50",
    txt: "text-[#007a36] dark:text-emerald-300",
  },
] as const;

function fmtPctCurto(v: number): string {
  return Number.isInteger(v) ? `${v}%` : `${v.toFixed(1).replace(".", ",")}%`;
}

export function RegrasFontesView({
  onAvancarParaProducao,
}: RegrasFontesViewProps) {
  const {
    state,
    somaPesosIndicadoresPct,
    somaBonusIndicadoresPct,
    fechamento100Ok,
    setMetaPortasMes,
    setDiasUteisMes,
    setHorasPadraoDia,
    setHorasNormaisPorFuncionarioMes,
    setContarSaidaEmAtrasos,
    balancearIndicadoresPara20Pct,
    balancearIndicadoresQualidadePara20Pct,
    restaurarFaixasPadraoFonte,
    atualizarLiderQualidade,
    adicionarFonte,
    atualizarFonte,
    removerFonte,
    atualizarFaixaProducao,
    exportarJSON,
  } = usePPR();

  const [editandoTabela, setEditandoTabela] = useState(false);
  const [fonteExpandidaId, setFonteExpandidaId] = useState<string | null>(null);
  const [qualidadeExpandidaKey, setQualidadeExpandidaKey] = useState<string | null>(null);
  const [novaNome, setNovaNome] = useState("");
  const [novaUnidade, setNovaUnidade] = useState<"%" | "pts" | "un">("pts");
  const [novaDirecao, setNovaDirecao] = useState<DirecaoMeta>("maior");
  const [novaMetaAlvo, setNovaMetaAlvo] = useState(90);
  const [novaPenalidade, setNovaPenalidade] = useState(20);
  const [autoBalancearAoCriar, setAutoBalancearAoCriar] = useState(false);

  const capacidadeMaxima100 = calcularCapacidadeMaximaPortas(state.metaPortasMes);
  const margemSuperacaoPortas = Math.max(
    0,
    capacidadeMaxima100 - state.metaPortasMes
  );

  // Exemplo dinâmico baseado na meta configurada (10 func × 100h = 1.000h, com 20h extras)
  const exRitmo = state.metaPortasMes / 1000;
  const exPenalidadePortas = Number((exRitmo * 20).toFixed(1));
  const exPortasLiquidas = Number(
    Math.max(0, state.metaPortasMes - exPenalidadePortas).toFixed(1)
  );
  const exEficienciaPct = Number(
    Math.min(100, (exPortasLiquidas / capacidadeMaxima100) * 100).toFixed(1)
  );

  const lq = state.liderQualidade;
  const itensQualidade: Array<{
    key: "producao" | "reclamacao" | "auditorias" | "assiduidade";
    titulo: string;
    direcao: DirecaoMeta;
    metaField: keyof ConfigLiderQualidade;
    penalidadeField: keyof ConfigLiderQualidade;
    faixasField: keyof ConfigLiderQualidade;
    bonusField: keyof ConfigLiderQualidade;
    faixasBonusField: keyof ConfigLiderQualidade;
    metaVal: number;
    step: number;
    min: number;
    max?: number;
    faixas: FaixaPenalidadeIndicador[];
    faixasBonus: FaixaBonusIndicador[];
  }> = [
    {
      key: "producao",
      titulo: "1. Eficiência da Fábrica",
      direcao: "maior",
      metaField: "metaProducaoFabricaPct",
      penalidadeField: "penalidadeProducaoPct",
      faixasField: "faixasProducao",
      bonusField: "bonusProducaoPct",
      faixasBonusField: "faixasBonusProducao",
      metaVal: lq.metaProducaoFabricaPct,
      step: 1,
      min: 1,
      max: 100,
      faixas: lq.faixasProducao ?? FAIXAS_QUALIDADE_PRODUCAO,
      faixasBonus: lq.faixasBonusProducao ?? FAIXAS_BONUS_QUALIDADE_PRODUCAO,
    },
    {
      key: "reclamacao",
      titulo: "2. Reclamação Cliente",
      direcao: "menor",
      metaField: "metaReclamacaoPct",
      penalidadeField: "penalidadeReclamacaoPct",
      faixasField: "faixasReclamacao",
      bonusField: "bonusReclamacaoPct",
      faixasBonusField: "faixasBonusReclamacao",
      metaVal: lq.metaReclamacaoPct,
      step: 0.1,
      min: 0,
      faixas: lq.faixasReclamacao ?? FAIXAS_QUALIDADE_RECLAMACAO,
      faixasBonus: lq.faixasBonusReclamacao ?? FAIXAS_BONUS_QUALIDADE_RECLAMACAO,
    },
    {
      key: "auditorias",
      titulo: "3. Auditorias em Dia",
      direcao: "maior",
      metaField: "metaAuditoriasPct",
      penalidadeField: "penalidadeAuditoriasPct",
      faixasField: "faixasAuditorias",
      bonusField: "bonusAuditoriasPct",
      faixasBonusField: "faixasBonusAuditorias",
      metaVal: lq.metaAuditoriasPct,
      step: 1,
      min: 0,
      max: 100,
      faixas: lq.faixasAuditorias ?? FAIXAS_QUALIDADE_AUDITORIAS,
      faixasBonus: lq.faixasBonusAuditorias ?? FAIXAS_BONUS_QUALIDADE_AUDITORIAS,
    },
    {
      key: "assiduidade",
      titulo: "4. Faltas / Atrasos Dele",
      direcao: "menor",
      metaField: "metaAssiduidadePct",
      penalidadeField: "penalidadeAssiduidadePct",
      faixasField: "faixasAssiduidade",
      bonusField: "bonusAssiduidadePct",
      faixasBonusField: "faixasBonusAssiduidade",
      metaVal: lq.metaAssiduidadePct,
      step: 0.25,
      min: 0,
      faixas: lq.faixasAssiduidade ?? FAIXAS_QUALIDADE_ASSIDUIDADE,
      faixasBonus: lq.faixasBonusAssiduidade ?? FAIXAS_BONUS_QUALIDADE_ASSIDUIDADE,
    },
  ];

  const somaPesosQualidade = Number(
    itensQualidade
      .reduce(
        (acc, item) =>
          acc +
          obterPenalidadeMaximaFonte({
            penalidadePct: 25,
            faixasPenalidade: item.faixas,
          }),
        0
      )
      .toFixed(1)
  );
  const somaBonusQualidade = Number(
    itensQualidade
      .reduce(
        (acc, item) =>
          acc +
          obterBonusMaximoFonte({
            bonusPct: 25,
            faixasBonus: item.faixasBonus,
          }),
        0
      )
      .toFixed(1)
  );
  const qualidadeFecha100 =
    Math.abs(somaPesosQualidade - 100) < 0.05 &&
    Math.abs(somaBonusQualidade - 100) < 0.05;

  const atualizarFaixaFonte = (
    fonteId: string,
    faixasAtuais: FaixaPenalidadeIndicador[],
    idx: number,
    patch: Partial<FaixaPenalidadeIndicador>
  ) => {
    const novas = faixasAtuais.map((fx, i) =>
      i === idx ? { ...fx, ...patch } : fx
    );
    atualizarFonte(fonteId, { faixasPenalidade: novas });
  };

  const atualizarFaixaBonusFonte = (
    fonteId: string,
    faixasAtuais: FaixaBonusIndicador[],
    idx: number,
    patch: Partial<FaixaBonusIndicador>
  ) => {
    const novas = faixasAtuais.map((fx, i) =>
      i === idx ? { ...fx, ...patch } : fx
    );
    atualizarFonte(fonteId, { faixasBonus: novas });
  };

  const atualizarFaixaQualidade = (
    item: (typeof itensQualidade)[number],
    idx: number,
    patch: Partial<FaixaPenalidadeIndicador>
  ) => {
    const brutas = item.faixas.map((fx, i) =>
      i === idx ? { ...fx, ...patch } : fx
    );
    const rotuladas = recalcularLabelsFaixasPenalidade(
      brutas,
      item.direcao,
      item.metaVal,
      "%"
    );
    const maxPct = obterPenalidadeMaximaFonte({
      penalidadePct: 25,
      faixasPenalidade: rotuladas,
    });
    atualizarLiderQualidade({
      [item.faixasField]: rotuladas,
      [item.penalidadeField]: maxPct,
    } as Partial<ConfigLiderQualidade>);
  };

  const atualizarFaixaBonusQualidade = (
    item: (typeof itensQualidade)[number],
    idx: number,
    patch: Partial<FaixaBonusIndicador>
  ) => {
    const brutas = item.faixasBonus.map((fx, i) =>
      i === idx ? { ...fx, ...patch } : fx
    );
    const rotuladas = recalcularLabelsFaixasBonus(
      brutas,
      item.direcao,
      item.metaVal,
      "%"
    );
    const maxPct = obterBonusMaximoFonte({
      bonusPct: 25,
      faixasBonus: rotuladas,
    });
    atualizarLiderQualidade({
      [item.faixasBonusField]: rotuladas,
      [item.bonusField]: maxPct,
    } as Partial<ConfigLiderQualidade>);
  };

  const handleAddFonte = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novaNome.trim()) return;
    adicionarFonte(
      {
        nome: novaNome.trim(),
        unidade: novaUnidade,
        direcao: novaDirecao,
        metaAlvo: novaMetaAlvo,
        penalidadePct: Math.max(1, novaPenalidade),
        origemDados: "manual",
      },
      autoBalancearAoCriar
    );
    setNovaNome("");
  };

  const faixasCombinadas = state.faixasProducaoSetor.map((fs) => {
    const fg = state.faixasProducaoGeral.find(
      (g) => g.eficiencia === fs.eficiencia
    );
    return {
      eficiencia: fs.eficiencia,
      destaque: Boolean(fs.destaque),
      portas: portasNecessariasParaFaixa(fs.eficiencia, state.metaPortasMes),
      premioSetor: fs.premio,
      premioGeral: fg?.premio ?? 0,
    };
  });
  const faixasAbaixoMeta = faixasCombinadas.filter((f) => f.eficiencia < 80);
  const faixasMetaESuperacao = faixasCombinadas.filter(
    (f) => f.eficiencia >= 80
  );
  const faixaMin = faixasCombinadas[0];
  const faixaMeta = faixasCombinadas.find((f) => f.eficiencia === 80);
  const faixaMax = faixasCombinadas[faixasCombinadas.length - 1];

  return (
    <div className="space-y-6">
      {/* GUIA VISUAL DE AMBIENTAÇÃO — PASSO 1 */}
      <section className="glow-card p-5 sm:p-6 bg-gradient-to-r from-emerald-50/90 via-white to-cyan-50/80 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/35 border-emerald-200 dark:border-emerald-800/60 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#009944] to-emerald-700 text-white font-heading font-black text-sm flex items-center justify-center shadow-md shrink-0">
              1
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="font-heading font-black text-base sm:text-lg text-slate-900 dark:text-white">
                  Passo 1: Ambientação &amp; Configuração Completa do PPR AGF
                </h2>
                <InfoTooltip
                  title="Por que começar aqui?"
                  text="Esta tela reúne todas as regras, metas, faixas progressivas de desconto e tabelas do PPR em um só lugar para que qualquer gestor ou líder entenda exatamente como o prêmio é calculado antes de lançar os números do mês."
                />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Configure a <strong>Meta de Portas (80% da capacidade)</strong>, a{" "}
                <strong>Jornada Normal</strong>, as{" "}
                <strong>Faixas Simétricas dos Indicadores (-20% a +20% cada)</strong> e as{" "}
                <strong>Tabelas de Prêmio</strong>. Depois avance para lançar o mês.
              </p>
            </div>
          </div>

          <GlassCapsuleButton
            variant="emerald"
            size="sm"
            icon={<ArrowRight className="w-4 h-4" />}
            onClick={onAvancarParaProducao}
          >
            Avançar para Passo 2 (Lançar Mês)
          </GlassCapsuleButton>
        </div>

        {/* 3 PILARES AUTOEXPLICATIVOS DO PPR AGF */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="rounded-2xl bg-white/90 dark:bg-slate-900/80 border border-emerald-200/80 dark:border-emerald-800/60 p-4 space-y-1.5">
            <div className="flex items-center gap-2 font-heading font-black text-[#007a36] dark:text-emerald-300">
              <DoorOpen className="w-4 h-4 shrink-0" />
              <span>1. Meta = 80% • Margem até 100%</span>
            </div>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              A Meta Padrão ({formatPortasInt(state.metaPortasMes)} portas) vale{" "}
              <strong>80% da capacidade</strong> (prêmio de meta). Produzir acima
              aumenta a faixa de ganho até o teto de{" "}
              <strong>100% ({formatPortasInt(capacidadeMaxima100)} portas)</strong>{" "}
              — o percentual nunca ultrapassa 100%.
            </p>
          </div>

          <div className="rounded-2xl bg-white/90 dark:bg-slate-900/80 border border-rose-200/80 dark:border-rose-800/60 p-4 space-y-1.5">
            <div className="flex items-center gap-2 font-heading font-black text-rose-700 dark:text-rose-300">
              <Clock className="w-4 h-4 shrink-0" />
              <span>2. Hora Extra Desconta Portas</span>
            </div>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              Hora extra não gera bônus — é <strong>penalidade de eficiência</strong>.
              Cada hora extra desconta as portas equivalentes ao ritmo normal do
              setor (<code>HE × Portas/Hora</code>), reduzindo a faixa.
            </p>
          </div>

          <div
            data-tour="pilar-progressivo"
            className="rounded-2xl bg-white/90 dark:bg-slate-900/80 border border-indigo-200/80 dark:border-indigo-800/60 p-4 space-y-1.5"
          >
            <div className="flex items-center gap-2 font-heading font-black text-indigo-700 dark:text-indigo-300">
              <Scale className="w-4 h-4 shrink-0" />
              <span>3. Escala Simétrica (-20% a +20%)</span>
            </div>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              Na meta exata é <strong>0%</strong>. Abaixo da meta desconta (<strong>-5%</strong>{" "}
              a <strong>-20%</strong>, zerando em <strong>-100%</strong>). Acima da meta
              bonifica na mesma proporção (<strong>+5%</strong> a <strong>+20%</strong>,{" "}
              <strong>dobrando o prêmio em +100%</strong>).
            </p>
          </div>
        </div>
      </section>

      {/* BLOCO 1: PARÂMETROS DE META (80%), CAPACIDADE MÁXIMA (100%) E JORNADA NORMAL */}
      <section className="glow-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 flex items-center justify-center">
              <Gauge className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
                1. Parâmetros de Produção, Escala de Capacidade (0% a 100%) e Carga Horária
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Ajuste a meta padrão de portas e a carga horária normal mensal. Toda a régua e os cálculos atualizam na hora.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {/* Meta Padrão = 80% */}
          <div className="rounded-2xl border-2 border-amber-300 dark:border-amber-700 bg-amber-50/60 dark:bg-slate-900/80 p-4 space-y-1.5">
            <label
              htmlFor="cfg-meta-portas"
              className="flex items-center justify-between text-[11px] font-heading font-extrabold uppercase text-amber-900 dark:text-amber-300"
            >
              <span>Meta Padrão do Mês (= 80%)</span>
              <InfoTooltip
                title="Meta Padrão = 80% da Capacidade"
                text="Volume mensal que representa 80% da capacidade produtiva e paga o Prêmio de Meta (ex: 1.800 portas = R$ 900 Setor / R$ 1.200 Geral). Editável pelo usuário."
              />
            </label>
            <div className="flex items-center gap-2">
              <input
                id="cfg-meta-portas"
                type="number"
                min={1}
                step={10}
                value={state.metaPortasMes}
                onChange={(e) =>
                  setMetaPortasMes(Math.max(1, Number(e.target.value) || 1))
                }
                className="w-full h-11 px-3 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-800 font-heading font-black text-xl tabular text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              />
              <span className="text-xs font-heading font-bold text-slate-500">
                portas
              </span>
            </div>
            <p className="text-[11px] text-amber-900/80 dark:text-amber-300 font-semibold">
              Representa 80,0% da capacidade produtiva
            </p>
          </div>

          {/* Capacidade Máxima = 100% (Automático) */}
          <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/60 dark:bg-emerald-950/25 p-4 space-y-1.5 tabular">
            <div className="flex items-center justify-between text-[11px] font-heading font-extrabold uppercase text-emerald-900 dark:text-emerald-300">
              <span>Capacidade Máxima (Teto 100%)</span>
              <InfoTooltip
                title="Por que a capacidade 100% é maior que a meta?"
                text="Como a Meta Padrão equivale a 80% da capacidade, os outros 20% (de 80% até 100%) são a margem de crescimento que aumenta o prêmio do PPR sem que nenhum percentual passe de 100%."
              />
            </div>
            <div className="h-11 flex items-center gap-2">
              <strong className="font-heading font-black text-2xl text-[#007a36] dark:text-emerald-300">
                {formatPortasInt(capacidadeMaxima100)}
              </strong>
              <span className="text-xs font-heading font-bold text-slate-500">
                portas (100%)
              </span>
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-300">
              Margem de superação:{" "}
              <strong>+{formatPortasInt(margemSuperacaoPortas)} portas</strong>{" "}
              (de 80% até 100%)
            </p>
          </div>

          {/* Carga Horária Normal / Funcionário */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/70 p-4 space-y-1.5">
            <label
              htmlFor="cfg-horas-normais"
              className="flex items-center justify-between text-[11px] font-heading font-extrabold uppercase text-slate-700 dark:text-slate-300"
            >
              <span>Horas Normais / Funcionário</span>
              <InfoTooltip
                title="Base de Horas Normais do Mês"
                text="Quantidade de horas normais trabalhadas por funcionário no mês (ex: 22 dias × 8h = 176h, ou 100h). Usado para calcular o ritmo padrão (portas/hora) e o desconto de horas extras."
              />
            </label>
            <div className="flex items-center gap-2">
              <input
                id="cfg-horas-normais"
                type="number"
                min={1}
                step={1}
                value={state.horasNormaisPorFuncionarioMes}
                onChange={(e) =>
                  setHorasNormaisPorFuncionarioMes(
                    Math.max(1, Number(e.target.value) || 176)
                  )
                }
                className="w-full h-11 px-3 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 font-heading font-black text-xl tabular text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              />
              <span className="text-xs font-heading font-bold text-slate-500">
                h/mês
              </span>
            </div>
            <div className="flex items-center justify-between gap-1 text-[11px] text-slate-500 tabular">
              <div className="flex items-center gap-1">
                <input
                  type="number"
                  min={1}
                  max={31}
                  value={state.diasUteisMes}
                  onChange={(e) =>
                    setDiasUteisMes(Number(e.target.value) || 22)
                  }
                  aria-label="Dias úteis no mês"
                  className="w-11 h-6 px-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-center font-bold text-slate-800 dark:text-slate-200"
                />
                <span>d ×</span>
                <input
                  type="number"
                  min={1}
                  max={24}
                  step="0.5"
                  value={state.horasPadraoDia}
                  onChange={(e) =>
                    setHorasPadraoDia(Number(e.target.value) || 8)
                  }
                  aria-label="Horas por dia"
                  className="w-11 h-6 px-1 rounded border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-center font-bold text-slate-800 dark:text-slate-200"
                />
                <span>h</span>
              </div>
              {Math.abs(
                state.horasNormaisPorFuncionarioMes -
                  state.diasUteisMes * state.horasPadraoDia
              ) >= 0.1 && (
                <button
                  type="button"
                  onClick={() =>
                    setHorasNormaisPorFuncionarioMes(
                      Number(
                        (state.diasUteisMes * state.horasPadraoDia).toFixed(1)
                      )
                    )
                  }
                  className="text-[10px] font-bold text-cyan-700 dark:text-cyan-400 hover:underline cursor-pointer"
                >
                  Usar {state.diasUteisMes * state.horasPadraoDia}h
                </button>
              )}
            </div>
          </div>
        </div>

        {/* EXEMPLO PRÁTICO AUTOEXPLICATIVO COM OS VALORES ATUAIS */}
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 p-4 space-y-2 text-xs">
          <div className="flex items-center gap-2 font-heading font-extrabold text-slate-900 dark:text-white">
            <Calculator className="w-4 h-4 text-[#009944]" />
            <span>
              Exemplo prático na prática (usando a Meta atual de{" "}
              {formatPortasInt(state.metaPortasMes)} portas):
            </span>
          </div>
          <p className="text-slate-600 dark:text-slate-300 leading-relaxed tabular">
            Imagine um setor com <strong>10 funcionários × 100h = 1.000h normais</strong>{" "}
            para entregar a meta de{" "}
            <strong>{formatPortasInt(state.metaPortasMes)} portas</strong> → Ritmo padrão ={" "}
            <strong>{exRitmo.toFixed(2).replace(".", ",")} portas/hora</strong>. Se o
            setor produziu {formatPortasInt(state.metaPortasMes)} portas, porém
            precisou de <strong className="text-rose-600 dark:text-rose-400">20h extras</strong>,
            ele recebe uma penalidade de{" "}
            <strong className="text-rose-600 dark:text-rose-400">
              -{formatPortasDecimais(exPenalidadePortas)} portas
            </strong>{" "}
            (20h × {exRitmo.toFixed(2).replace(".", ",")}), ficando com{" "}
            <strong>{formatPortasDecimais(exPortasLiquidas)} portas líquidas</strong>{" "}
            →{" "}
            <strong className="text-[#007a36] dark:text-emerald-300">
              {exEficienciaPct.toFixed(1).replace(".", ",")}% da capacidade
            </strong>{" "}
            (em vez de 80,0%).
          </p>
        </div>
      </section>

      {/* BLOCO 2: RÉGUA VISUAL DA ESCALA PROGRESSIVA SIMÉTRICA (-100% ZERA ATÉ +100% DOBRA) */}
      <section
        data-tour="regua-progressiva"
        className={`glow-card p-5 space-y-4 border-2 ${
          fechamento100Ok
            ? "border-emerald-300 dark:border-emerald-700"
            : "border-amber-400 dark:border-amber-600"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Scale
              className={`w-5 h-5 ${
                fechamento100Ok ? "text-[#009944]" : "text-amber-600"
              }`}
            />
            <div>
              <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
                2. Escala Simétrica de Indicadores (Desconto -20% e Aumento +20% por Nota)
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 tabular">
                Na meta exata = <strong>0%</strong>. Pior que a meta = desconto (<strong>-5%</strong> até <strong>-{somaPesosIndicadoresPct}%</strong> → zera em -100%). Melhor que a meta = aumento (<strong>+5%</strong> até <strong>+{somaBonusIndicadoresPct}%</strong> → dobra 2× em +100%).
              </p>
            </div>
          </div>

          {fechamento100Ok ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200 text-xs font-heading font-extrabold">
              <CheckCircle2 className="w-4 h-4 text-[#009944]" />
              5 × (-20% a +20%) = -100% Zera · +100% Dobra
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200 text-xs font-heading font-bold">
                <AlertTriangle className="w-3.5 h-3.5" />
                Tetos atuais: -{somaPesosIndicadoresPct}% / +{somaBonusIndicadoresPct}% (ideal: -100% / +100%)
              </span>
              <button
                type="button"
                onClick={balancearIndicadoresPara20Pct}
                className="h-9 px-4 rounded-full bg-[#009944] hover:bg-[#007d37] text-white text-xs font-heading font-bold cursor-pointer shadow-sm"
              >
                Ajustar Tetos (-100% / +100%)
              </button>
            </div>
          )}
        </div>

        {/* Barra visual das faixas simétricas: Descontos | Meta | Bônus */}
        <div className="grid grid-cols-1 lg:grid-cols-11 gap-1.5 text-center text-[11px] font-heading tabular">
          <div className="rounded-xl py-2 px-1.5 bg-red-600 text-white border border-red-700">
            <div className="font-black">-20%</div>
            <div className="text-[10px] font-semibold opacity-90">Crítico</div>
          </div>
          <div className="rounded-xl py-2 px-1.5 bg-rose-100 text-rose-900 dark:bg-rose-950/60 dark:text-rose-200 border border-rose-300 dark:border-rose-800">
            <div className="font-black">-15%</div>
            <div className="text-[10px] font-semibold opacity-80">Grave</div>
          </div>
          <div className="rounded-xl py-2 px-1.5 bg-orange-100 text-orange-900 dark:bg-orange-950/60 dark:text-orange-200 border border-orange-300 dark:border-orange-800">
            <div className="font-black">-10%</div>
            <div className="text-[10px] font-semibold opacity-80">Atenção</div>
          </div>
          <div className="rounded-xl py-2 px-1.5 bg-yellow-100 text-yellow-900 dark:bg-yellow-950/60 dark:text-yellow-200 border border-yellow-300 dark:border-yellow-800">
            <div className="font-black">-7,5%</div>
            <div className="text-[10px] font-semibold opacity-80">Moderado</div>
          </div>
          <div className="rounded-xl py-2 px-1.5 bg-amber-100 text-amber-900 dark:bg-amber-950/60 dark:text-amber-200 border border-amber-200 dark:border-amber-800">
            <div className="font-black">-5%</div>
            <div className="text-[10px] font-semibold opacity-80">Leve</div>
          </div>
          <div className="rounded-xl py-2 px-1.5 bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-950 border border-slate-700">
            <div className="font-black">0%</div>
            <div className="text-[10px] font-semibold opacity-85">Na Meta</div>
          </div>
          <div className="rounded-xl py-2 px-1.5 bg-emerald-50 text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800">
            <div className="font-black">+5%</div>
            <div className="text-[10px] font-semibold opacity-80">Bom</div>
          </div>
          <div className="rounded-xl py-2 px-1.5 bg-teal-100 text-teal-900 dark:bg-teal-950/60 dark:text-teal-200 border border-teal-300 dark:border-teal-800">
            <div className="font-black">+7,5%</div>
            <div className="text-[10px] font-semibold opacity-80">Ótimo</div>
          </div>
          <div className="rounded-xl py-2 px-1.5 bg-cyan-100 text-cyan-900 dark:bg-cyan-950/60 dark:text-cyan-200 border border-cyan-300 dark:border-cyan-800">
            <div className="font-black">+10%</div>
            <div className="text-[10px] font-semibold opacity-80">Destaque</div>
          </div>
          <div className="rounded-xl py-2 px-1.5 bg-sky-100 text-sky-900 dark:bg-sky-950/60 dark:text-sky-200 border border-sky-300 dark:border-sky-800">
            <div className="font-black">+15%</div>
            <div className="text-[10px] font-semibold opacity-80">Excelente</div>
          </div>
          <div className="rounded-xl py-2 px-1.5 bg-[#009944] text-white border border-emerald-700">
            <div className="font-black">+20%</div>
            <div className="text-[10px] font-semibold opacity-90">Máximo</div>
          </div>
        </div>
      </section>

      {/* CONFIGURAÇÃO E CRIAÇÃO DE INDICADORES COM FAIXAS SIMÉTRICAS */}
      <section
        data-tour="tabela-indicadores-regras"
        className="glow-card overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            <div>
              <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
                3. Indicadores Progressivos (Desconto &amp; Bônus) — Setores e Líder Geral
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Clique em <strong>&ldquo;Faixas&rdquo;</strong> em qualquer indicador para editar os 5 degraus de desconto (-%) e os 5 degraus de aumento (+%).
              </p>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={state.contarSaidaEmAtrasos ?? true}
              onChange={(e) => setContarSaidaEmAtrasos(e.target.checked)}
              className="w-4 h-4 accent-cyan-600 cursor-pointer"
            />
            <span className="font-heading font-bold text-slate-700 dark:text-slate-200">
              Contar Saída no Expediente em Atrasos (%)
            </span>
          </label>
        </div>

        <div className="w-full overflow-x-auto custom-scrollbar">
          <table className="w-full min-w-[920px] text-xs text-left">
            <thead className="bg-slate-900 text-white font-heading uppercase text-[10px]">
              <tr>
                <th className="py-3 px-4">Nome do Indicador</th>
                <th className="py-3 px-3">Regra</th>
                <th className="py-3 px-3">Meta (0%)</th>
                <th className="py-3 px-3">Desconto (-%) / Aumento (+%)</th>
                <th className="py-3 px-3">Origem dos Dados</th>
                <th className="py-3 px-3 text-right">Faixas / Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.fontes.map((fonte) => {
                const faixas = fonte.faixasPenalidade ?? [];
                const faixasBonus = fonte.faixasBonus ?? [];
                const expandida = fonteExpandidaId === fonte.id;
                return (
                  <React.Fragment key={fonte.id}>
                    <tr
                      data-tour={`linha-fonte-${fonte.id}`}
                      className={`bg-white dark:bg-slate-900/60 ${
                        expandida ? "bg-emerald-50/35 dark:bg-emerald-950/15" : ""
                      }`}
                    >
                      <td className="py-2.5 px-4">
                        <input
                          type="text"
                          value={fonte.nome}
                          onChange={(e) =>
                            atualizarFonte(fonte.id, { nome: e.target.value })
                          }
                          className="w-full h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-heading font-bold text-slate-900 dark:text-white"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <select
                          value={fonte.direcao}
                          onChange={(e) =>
                            atualizarFonte(fonte.id, {
                              direcao: e.target.value as DirecaoMeta,
                            })
                          }
                          className="h-9 px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                        >
                          <option value="menor">Menor melhor (≤)</option>
                          <option value="maior">Maior melhor (≥)</option>
                        </select>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            step="0.1"
                            value={fonte.metaAlvo}
                            onChange={(e) =>
                              atualizarFonte(fonte.id, {
                                metaAlvo: Number(e.target.value),
                              })
                            }
                            className="w-20 h-9 px-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-slate-800 tabular text-right font-bold text-slate-900 dark:text-white"
                          />
                          <span className="text-slate-500 font-bold">
                            {fonte.unidade}
                          </span>
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="space-y-1 tabular">
                          <div className="flex flex-wrap items-center gap-1">
                            {faixas.map((fx, idx) => {
                              const cor =
                                NIVEL_CORES_FAIXA[
                                  Math.min(idx, NIVEL_CORES_FAIXA.length - 1)
                                ];
                              return (
                                <span
                                  key={`${fonte.id}-pill-${idx}`}
                                  title={`Desconto ${fx.label} → -${fmtPctCurto(fx.penalidadePct)}`}
                                  className={`px-1.5 py-0.5 rounded-md border text-[10px] font-heading font-extrabold ${cor.pill}`}
                                >
                                  -{fmtPctCurto(fx.penalidadePct)}
                                </span>
                              );
                            })}
                          </div>
                          <div className="flex flex-wrap items-center gap-1">
                            {faixasBonus.map((fx, idx) => {
                              const cor =
                                NIVEL_CORES_BONUS[
                                  Math.min(idx, NIVEL_CORES_BONUS.length - 1)
                                ];
                              return (
                                <span
                                  key={`${fonte.id}-bpill-${idx}`}
                                  title={`Aumento ${fx.label} → +${fmtPctCurto(fx.bonusPct)}`}
                                  className={`px-1.5 py-0.5 rounded-md border text-[10px] font-heading font-extrabold ${cor.pill}`}
                                >
                                  +{fmtPctCurto(fx.bonusPct)}
                                </span>
                              );
                            })}
                          </div>
                        </div>
                      </td>
                      <td className="py-2.5 px-3">
                        <select
                          value={fonte.origemDados}
                          onChange={(e) =>
                            atualizarFonte(fonte.id, {
                              origemDados: e.target.value as OrigemDadosFonte,
                            })
                          }
                          className="h-9 px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                        >
                          <option value="qualidade_retrabalho">
                            Passo 3 ({lq.liderNome} · Retrabalho)
                          </option>
                          <option value="qualidade_5s">
                            Passo 3 ({lq.liderNome} · 5S)
                          </option>
                          <option value="qualidade_quadros">
                            Passo 3 ({lq.liderNome} · Quadros)
                          </option>
                          <option value="equipe_faltas">Diário (Faltas %)</option>
                          <option value="formulario_atrasos">
                            Diário (Atrasos %)
                          </option>
                          <option value="manual">Digitação Manual no Passo 3</option>
                        </select>
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            data-tour={`toggle-faixas-${fonte.id}`}
                            onClick={() =>
                              setFonteExpandidaId(expandida ? null : fonte.id)
                            }
                            className={`h-8 px-2.5 rounded-lg border text-[11px] font-heading font-bold inline-flex items-center gap-1 cursor-pointer transition-colors ${
                              expandida
                                ? "bg-slate-900 text-white border-slate-900 dark:bg-emerald-600 dark:border-emerald-600"
                                : "bg-slate-50 hover:bg-emerald-50 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-200 dark:border-slate-700"
                            }`}
                          >
                            <span>{expandida ? "Ocultar" : "Faixas"}</span>
                            {expandida ? (
                              <ChevronUp className="w-3.5 h-3.5" />
                            ) : (
                              <ChevronDown className="w-3.5 h-3.5" />
                            )}
                          </button>

                          {state.fontes.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                removerFonte(fonte.id, autoBalancearAoCriar)
                              }
                              aria-label={`Remover ${fonte.nome}`}
                              title="Remover indicador"
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>

                    {expandida && (
                      <tr
                        data-tour={`painel-faixas-${fonte.id}`}
                        className="bg-slate-50/90 dark:bg-slate-950/70"
                      >
                        <td colSpan={6} className="px-4 py-4">
                          <div className="space-y-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="text-xs font-heading font-bold text-slate-800 dark:text-slate-100">
                                Escalas Progressivas de{" "}
                                <span className="text-[#007a36] dark:text-emerald-300">
                                  {fonte.nome}
                                </span>{" "}
                                — Na meta ({fonte.metaAlvo}
                                {fonte.unidade === "pts" ? " pts" : fonte.unidade}) ={" "}
                                <span className="text-slate-600 dark:text-slate-300">0%</span>
                              </div>
                              <button
                                type="button"
                                onClick={() => restaurarFaixasPadraoFonte(fonte.id)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-[11px] font-heading font-bold text-slate-600 dark:text-slate-300 hover:text-[#009944] cursor-pointer"
                              >
                                <RotateCcw className="w-3 h-3" />
                                Restaurar faixas padrão
                              </button>
                            </div>

                            {/* AUMENTO PROGRESSIVO (+% BÔNUS) */}
                            <div className="space-y-1.5">
                              <div className="text-[11px] font-heading font-extrabold text-[#007a36] dark:text-emerald-300 uppercase">
                                Aumento Progressivo (Acima da Meta — até +{obterBonusMaximoFonte(fonte)}%)
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 tabular">
                                {faixasBonus.map((fx, idx) => {
                                  const cor =
                                    NIVEL_CORES_BONUS[
                                      Math.min(idx, NIVEL_CORES_BONUS.length - 1)
                                    ];
                                  return (
                                    <div
                                      key={`${fonte.id}-bedit-${idx}`}
                                      className={`rounded-xl border p-3 space-y-2 ${cor.card}`}
                                    >
                                      <div className="flex items-center justify-between">
                                        <span
                                          className={`text-[10px] font-heading font-black uppercase ${cor.txt}`}
                                        >
                                          {cor.nome}
                                        </span>
                                        <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">
                                          {fx.label}
                                        </span>
                                      </div>

                                      {fx.limite !== null ? (
                                        <div className="flex items-center justify-between gap-1.5">
                                          <label className="text-[10px] text-slate-600 dark:text-slate-300 font-semibold">
                                            {fonte.direcao === "maior"
                                              ? "Até:"
                                              : "A partir de:"}
                                          </label>
                                          <div className="flex items-center gap-1">
                                            <input
                                              type="number"
                                              step={fonte.unidade === "%" ? "0.05" : "1"}
                                              value={fx.limite}
                                              onChange={(e) =>
                                                atualizarFaixaBonusFonte(
                                                  fonte.id,
                                                  faixasBonus,
                                                  idx,
                                                  {
                                                    limite: Number(e.target.value),
                                                  }
                                                )
                                              }
                                              className="w-16 h-7 px-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-right font-bold text-slate-900 dark:text-white"
                                            />
                                            <span className="text-[10px] text-slate-500 font-bold">
                                              {fonte.unidade}
                                            </span>
                                          </div>
                                        </div>
                                      ) : (
                                        <div className="h-7 flex items-center text-[11px] font-bold text-[#007a36] dark:text-emerald-300">
                                          Topo máximo ({fx.label})
                                        </div>
                                      )}

                                      <div className="flex items-center justify-between gap-1.5">
                                        <label className="text-[10px] font-bold text-[#007a36] dark:text-emerald-300">
                                          Bônus:
                                        </label>
                                        <div className="flex items-center gap-1">
                                          <span className="font-black text-[#009944]">+</span>
                                          <input
                                            type="number"
                                            step="0.5"
                                            min={0}
                                            max={100}
                                            value={fx.bonusPct}
                                            onChange={(e) =>
                                              atualizarFaixaBonusFonte(
                                                fonte.id,
                                                faixasBonus,
                                                idx,
                                                {
                                                  bonusPct: Math.max(
                                                    0,
                                                    Math.min(
                                                      100,
                                                      Number(e.target.value) || 0
                                                    )
                                                  ),
                                                }
                                              )
                                            }
                                            className="w-16 h-7 px-1.5 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 text-right font-heading font-black text-[#007a36] dark:text-emerald-300"
                                          />
                                          <span className="text-[10px] font-bold text-slate-500">
                                            %
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>

                            {/* DESCONTO PROGRESSIVO (-% PENALIDADE) */}
                            <div className="space-y-1.5">
                              <div className="text-[11px] font-heading font-extrabold text-rose-700 dark:text-rose-300 uppercase">
                                Desconto Progressivo (Abaixo da Meta — até -{obterPenalidadeMaximaFonte(fonte)}%)
                              </div>
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 tabular">
                                {faixas.map((fx, idx) => {
                                  const cor =
                                    NIVEL_CORES_FAIXA[
                                      Math.min(idx, NIVEL_CORES_FAIXA.length - 1)
                                    ];
                                  return (
                                    <div
                                      key={`${fonte.id}-edit-${idx}`}
                                      className={`rounded-xl border p-3 space-y-2 ${cor.card}`}
                                    >
                                      <div className="flex items-center justify-between">
                                        <span
                                          className={`text-[10px] font-heading font-black uppercase ${cor.txt}`}
                                        >
                                          {cor.nome}
                                        </span>
                                        <span className="text-[10px] font-bold text-slate-600 dark:text-slate-300">
                                          {fx.label}
                                        </span>
                                      </div>

                                      {fx.limite !== null ? (
                                        <div className="flex items-center justify-between gap-1.5">
                                          <label className="text-[10px] text-slate-600 dark:text-slate-300 font-semibold">
                                            {fonte.direcao === "maior"
                                              ? "A partir de:"
                                              : "Até:"}
                                          </label>
                                          <div className="flex items-center gap-1">
                                            <input
                                              type="number"
                                              step={fonte.unidade === "%" ? "0.1" : "1"}
                                              value={fx.limite}
                                              onChange={(e) =>
                                                atualizarFaixaFonte(
                                                  fonte.id,
                                                  faixas,
                                                  idx,
                                                  {
                                                    limite: Number(e.target.value),
                                                  }
                                                )
                                              }
                                              className="w-16 h-7 px-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-right font-bold text-slate-900 dark:text-white"
                                            />
                                            <span className="text-[10px] text-slate-500 font-bold">
                                              {fonte.unidade}
                                            </span>
                                          </div>
                                        </div>
                                      ) : (
                                        <div className="h-7 flex items-center text-[11px] font-bold text-red-700 dark:text-red-300">
                                          Faixa crítica ({fx.label})
                                        </div>
                                      )}

                                      <div className="flex items-center justify-between gap-1.5">
                                        <label className="text-[10px] font-bold text-rose-700 dark:text-rose-300">
                                          Desconto:
                                        </label>
                                        <div className="flex items-center gap-1">
                                          <span className="font-black text-rose-600">-</span>
                                          <input
                                            type="number"
                                            step="0.5"
                                            min={0}
                                            max={100}
                                            value={fx.penalidadePct}
                                            onChange={(e) =>
                                              atualizarFaixaFonte(
                                                fonte.id,
                                                faixas,
                                                idx,
                                                {
                                                  penalidadePct: Math.max(
                                                    0,
                                                    Math.min(
                                                      100,
                                                      Number(e.target.value) || 0
                                                    )
                                                  ),
                                                }
                                              )
                                            }
                                            className="w-16 h-7 px-1.5 rounded-lg border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-right font-heading font-black text-rose-700 dark:text-rose-300"
                                          />
                                          <span className="text-[10px] font-bold text-slate-500">
                                            %
                                          </span>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* CRIAR NOVO INDICADOR */}
        <form
          onSubmit={handleAddFonte}
          className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 space-y-3 text-xs"
        >
          <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-end">
            <div className="col-span-2 sm:col-span-4">
              <label className="block font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
                Criar novo indicador com faixas progressivas
              </label>
              <input
                type="text"
                value={novaNome}
                onChange={(e) => setNovaNome(e.target.value)}
                placeholder="Ex: Segurança / Uso de EPI"
                required
                className="w-full h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
                Regra
              </label>
              <select
                value={novaDirecao}
                onChange={(e) => setNovaDirecao(e.target.value as DirecaoMeta)}
                className="w-full h-9 px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="maior">Maior melhor (≥)</option>
                <option value="menor">Menor melhor (≤)</option>
              </select>
            </div>

            <div className="sm:col-span-1">
              <label className="block font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
                Un.
              </label>
              <select
                value={novaUnidade}
                onChange={(e) =>
                  setNovaUnidade(e.target.value as "%" | "pts" | "un")
                }
                className="w-full h-9 px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
              >
                <option value="pts">pts</option>
                <option value="%">%</option>
                <option value="un">un</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
                Meta (0% perda)
              </label>
              <input
                type="number"
                step="0.1"
                value={novaMetaAlvo}
                onChange={(e) => setNovaMetaAlvo(Number(e.target.value))}
                className="w-full h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular text-slate-900 dark:text-white"
              />
            </div>

            <div className="sm:col-span-1">
              <label className="block font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
                Teto (-%)
              </label>
              <input
                type="number"
                step="1"
                min={1}
                max={100}
                value={novaPenalidade}
                onChange={(e) => setNovaPenalidade(Number(e.target.value))}
                className="w-full h-9 px-2.5 rounded-xl border border-rose-300 dark:border-rose-700 bg-white dark:bg-slate-800 tabular text-slate-900 dark:text-white"
              />
            </div>

            <div className="col-span-2 sm:col-span-2">
              <button
                type="submit"
                className="w-full h-9 px-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:brightness-110 text-white font-heading font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
              >
                <Plus className="w-3.5 h-3.5" />
                Criar Indicador
              </button>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer text-[11px] text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={autoBalancearAoCriar}
              onChange={(e) => setAutoBalancearAoCriar(e.target.checked)}
              className="w-4 h-4 accent-[#009944] cursor-pointer"
            />
            <span>
              Rebalancear automaticamente os tetos ao criar/excluir para manter a soma dos tetos exatamente em{" "}
              <strong>-100%</strong> (teto global continua travado em -100% / R$ 0,00)
            </span>
          </label>
        </form>
      </section>

      {/* FAIXAS SIMÉTRICAS DOS 4 INDICADORES DO LÍDER DE QUALIDADE (GABRIEL — -25% A +25% CADA = -100% / +100%) */}
      <section className="glow-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
              4. Indicadores Simétricos do Líder de Qualidade ({lq.liderNome}) — 4 × (-{somaPesosQualidade / 4}% a +{somaBonusQualidade / 4}%) = -{somaPesosQualidade}% / +{somaBonusQualidade}%
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Escala progressiva (-5% a -25% abaixo da meta | +5% a +25% acima da meta). Zera se crítico nos 4 ou dobra o prêmio se atingir o topo nos 4.
            </p>
          </div>
          {!qualidadeFecha100 && (
            <button
              type="button"
              onClick={balancearIndicadoresQualidadePara20Pct}
              className="h-8 px-3.5 rounded-full bg-[#009944] text-white text-xs font-heading font-bold cursor-pointer"
            >
              Restaurar Qualidade (-100% / +100%)
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {itensQualidade.map((item) => {
            const aberto = qualidadeExpandidaKey === item.key;
            return (
              <div
                key={item.key}
                className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-2.5"
              >
                <div className="font-heading font-bold text-slate-900 dark:text-white">
                  {item.titulo} ({item.direcao === "maior" ? "≥" : "≤"})
                </div>

                <div className="flex items-center justify-between gap-2">
                  <label className="text-slate-500">Meta (0%):</label>
                  <div className="flex items-center gap-1">
                    <input
                      type="number"
                      step={item.step}
                      min={item.min}
                      max={item.max}
                      value={item.metaVal}
                      onChange={(e) => {
                        const raw = Number(e.target.value);
                        const val = Math.max(
                          item.min,
                          item.max !== undefined ? Math.min(item.max, raw) : raw
                        );
                        const rotPen = recalcularLabelsFaixasPenalidade(
                          item.faixas,
                          item.direcao,
                          val,
                          "%"
                        );
                        const rotBon = recalcularLabelsFaixasBonus(
                          item.faixasBonus,
                          item.direcao,
                          val,
                          "%"
                        );
                        atualizarLiderQualidade({
                          [item.metaField]: val,
                          [item.faixasField]: rotPen,
                          [item.faixasBonusField]: rotBon,
                        } as Partial<ConfigLiderQualidade>);
                      }}
                      className="w-18 h-8 px-2 rounded-lg border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-800 text-right font-bold tabular"
                    />
                    <span className="text-slate-400 font-bold">%</span>
                  </div>
                </div>

                <div className="space-y-1 tabular">
                  <div className="flex flex-wrap gap-1">
                    {item.faixasBonus.map((fx, idx) => {
                      const cor =
                        NIVEL_CORES_BONUS[
                          Math.min(idx, NIVEL_CORES_BONUS.length - 1)
                        ];
                      return (
                        <span
                          key={`${item.key}-bp-${idx}`}
                          title={`Bônus ${fx.label} → +${fmtPctCurto(fx.bonusPct)}`}
                          className={`px-1.5 py-0.5 rounded border text-[10px] font-heading font-extrabold ${cor.pill}`}
                        >
                          +{fmtPctCurto(fx.bonusPct)}
                        </span>
                      );
                    })}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {item.faixas.map((fx, idx) => {
                      const cor =
                        NIVEL_CORES_FAIXA[
                          Math.min(idx, NIVEL_CORES_FAIXA.length - 1)
                        ];
                      return (
                        <span
                          key={`${item.key}-p-${idx}`}
                          title={`Desconto ${fx.label} → -${fmtPctCurto(fx.penalidadePct)}`}
                          className={`px-1.5 py-0.5 rounded border text-[10px] font-heading font-extrabold ${cor.pill}`}
                        >
                          -{fmtPctCurto(fx.penalidadePct)}
                        </span>
                      );
                    })}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setQualidadeExpandidaKey(aberto ? null : item.key)
                  }
                  className="w-full h-7 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-[11px] font-heading font-bold text-slate-700 dark:text-slate-200 hover:border-[#009944] inline-flex items-center justify-center gap-1 cursor-pointer"
                >
                  <span>{aberto ? "Ocultar Faixas" : "Ver / Editar Faixas (+/-)"}</span>
                  {aberto ? (
                    <ChevronUp className="w-3 h-3" />
                  ) : (
                    <ChevronDown className="w-3 h-3" />
                  )}
                </button>

                {aberto && (
                  <div className="pt-2 border-t border-slate-200 dark:border-slate-700 space-y-2.5 tabular">
                    <div className="space-y-1">
                      <div className="text-[10px] font-heading font-extrabold uppercase text-[#007a36] dark:text-emerald-300">
                        Bônus (+% acima da meta)
                      </div>
                      {item.faixasBonus.map((fx, idx) => (
                        <div
                          key={`${item.key}-brow-${idx}`}
                          className="flex items-center justify-between gap-1 text-[11px]"
                        >
                          {fx.limite !== null ? (
                            <div className="flex items-center gap-1">
                              <span className="text-slate-500">
                                {item.direcao === "maior" ? "≤" : "≥"}
                              </span>
                              <input
                                type="number"
                                step={item.step}
                                value={fx.limite}
                                onChange={(e) =>
                                  atualizarFaixaBonusQualidade(item, idx, {
                                    limite: Number(e.target.value),
                                  })
                                }
                                className="w-14 h-6 px-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-right font-bold"
                              />
                              <span className="text-slate-400">%</span>
                            </div>
                          ) : (
                            <span className="font-bold text-[#007a36] dark:text-emerald-300">
                              {fx.label}
                            </span>
                          )}

                          <div className="flex items-center gap-0.5">
                            <span className="font-bold text-[#009944]">+</span>
                            <input
                              type="number"
                              step="1"
                              min={0}
                              max={100}
                              value={fx.bonusPct}
                              onChange={(e) =>
                                atualizarFaixaBonusQualidade(item, idx, {
                                  bonusPct: Math.max(
                                    0,
                                    Math.min(100, Number(e.target.value) || 0)
                                  ),
                                })
                              }
                              className="w-12 h-6 px-1 rounded border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-900 text-right font-black text-[#007a36] dark:text-emerald-300"
                            />
                            <span className="text-slate-400">%</span>
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="space-y-1 pt-1.5 border-t border-slate-200/70 dark:border-slate-800">
                      <div className="text-[10px] font-heading font-extrabold uppercase text-rose-700 dark:text-rose-300">
                        Desconto (-% abaixo da meta)
                      </div>
                      {item.faixas.map((fx, idx) => (
                        <div
                          key={`${item.key}-row-${idx}`}
                          className="flex items-center justify-between gap-1 text-[11px]"
                        >
                          {fx.limite !== null ? (
                            <div className="flex items-center gap-1">
                              <span className="text-slate-500">
                                {item.direcao === "maior" ? "≥" : "≤"}
                              </span>
                              <input
                                type="number"
                                step={item.step}
                                value={fx.limite}
                                onChange={(e) =>
                                  atualizarFaixaQualidade(item, idx, {
                                    limite: Number(e.target.value),
                                  })
                                }
                                className="w-14 h-6 px-1 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-right font-bold"
                              />
                              <span className="text-slate-400">%</span>
                            </div>
                          ) : (
                            <span className="font-bold text-red-600 dark:text-red-400">
                              {fx.label}
                            </span>
                          )}

                          <div className="flex items-center gap-0.5">
                            <span className="font-bold text-rose-600">-</span>
                            <input
                              type="number"
                              step="1"
                              min={0}
                              max={100}
                              value={fx.penalidadePct}
                              onChange={(e) =>
                                atualizarFaixaQualidade(item, idx, {
                                  penalidadePct: Math.max(
                                    0,
                                    Math.min(100, Number(e.target.value) || 0)
                                  ),
                                })
                              }
                              className="w-12 h-6 px-1 rounded border border-rose-300 dark:border-rose-800 bg-white dark:bg-slate-900 text-right font-black text-rose-700 dark:text-rose-300"
                            />
                            <span className="text-slate-400">%</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* BLOCO 5: TABELA LIMPA E LADO A LADO DE PRÊMIOS POR FAIXA */}
      <section className="glow-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div>
            <h3 className="font-heading font-black text-sm sm:text-base text-slate-900 dark:text-white">
              5. Tabela de Prêmios por Faixa (Setores, Qualidade e Líder Geral)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Compare lado a lado quanto cada cargo ganha conforme as{" "}
              <strong>portas líquidas</strong> entregues (escala de 0% a 100%, onde{" "}
              <strong>80% = Meta</strong>).
            </p>
          </div>

          <button
            type="button"
            onClick={() => setEditandoTabela((v) => !v)}
            className={`h-9 px-4 rounded-full text-xs font-heading font-bold flex items-center gap-1.5 cursor-pointer transition-all ${
              editandoTabela
                ? "bg-[#009944] hover:bg-[#007d37] text-white shadow-sm"
                : "border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:border-[#009944]"
            }`}
          >
            {editandoTabela ? (
              <>
                <Check className="w-3.5 h-3.5" />
                <span>Concluir Edição</span>
              </>
            ) : (
              <>
                <Pencil className="w-3.5 h-3.5 text-[#009944]" />
                <span>Editar Valores</span>
              </>
            )}
          </button>
        </div>

        {/* 3 MARCOS PRINCIPAIS EM DESTAQUE (LEITURA EM 3 SEGUNDOS) */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs tabular">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 p-3.5 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-heading font-extrabold uppercase text-[10px] text-slate-500 dark:text-slate-400">
                Piso Mínimo (72%)
              </span>
              <span className="px-2 py-0.5 rounded-full bg-slate-200/80 dark:bg-slate-800 text-[10px] font-bold text-slate-700 dark:text-slate-300">
                {faixaMin ? formatPortasInt(faixaMin.portas) : "1.620"} p.
              </span>
            </div>
            <div className="font-heading font-black text-sm text-slate-900 dark:text-white">
              Setores: {formatBRL(faixaMin?.premioSetor ?? 100)} · Geral:{" "}
              {formatBRL(faixaMin?.premioGeral ?? 400)}
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Abaixo de 72% (&lt;{" "}
              {faixaMin ? formatPortasInt(faixaMin.portas) : "1.620"} p.) = sem
              prêmio (R$ 0)
            </p>
          </div>

          <div className="rounded-2xl border-2 border-amber-400 dark:border-amber-600 bg-amber-50/70 dark:bg-amber-950/30 p-3.5 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-heading font-extrabold uppercase text-[10px] text-amber-900 dark:text-amber-300">
                Meta Padrão (80%)
              </span>
              <span className="px-2 py-0.5 rounded-full bg-amber-200/90 dark:bg-amber-900 text-[10px] font-heading font-black text-amber-950 dark:text-amber-200">
                {formatPortasInt(state.metaPortasMes)} portas
              </span>
            </div>
            <div className="font-heading font-black text-sm text-slate-900 dark:text-white">
              Setores: {formatBRL(faixaMeta?.premioSetor ?? 900)} · Geral:{" "}
              {formatBRL(faixaMeta?.premioGeral ?? 1200)}
            </div>
            <p className="text-[11px] text-amber-900/80 dark:text-amber-300/90">
              Entregou a meta sem hora extra = recebe o Prêmio de Meta
            </p>
          </div>

          <div className="rounded-2xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50/70 dark:bg-emerald-950/30 p-3.5 space-y-1">
            <div className="flex items-center justify-between">
              <span className="font-heading font-extrabold uppercase text-[10px] text-[#007a36] dark:text-emerald-300">
                Prêmio Máximo (93% a 100%)
              </span>
              <span className="px-2 py-0.5 rounded-full bg-emerald-200/80 dark:bg-emerald-900 text-[10px] font-heading font-black text-emerald-950 dark:text-emerald-200">
                {faixaMax ? formatPortasInt(faixaMax.portas) : "2.093"}+ p.
              </span>
            </div>
            <div className="font-heading font-black text-sm text-[#007a36] dark:text-emerald-300">
              Setores: {formatBRL(faixaMax?.premioSetor ?? 2600)} · Geral:{" "}
              {formatBRL(faixaMax?.premioGeral ?? 3200)}
            </div>
            <p className="text-[11px] text-slate-600 dark:text-slate-300">
              Teto máximo da tabela (capacidade 100% ={" "}
              {formatPortasInt(capacidadeMaxima100)} p.)
            </p>
          </div>
        </div>

        {/* DUAS TABELAS VERTICAIS LADO A LADO: ABAIXO DA META vs META & SUPERAÇÃO */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 items-start">
          {/* COLUNA ESQUERDA: ABAIXO DA META (< 80%) */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden bg-white dark:bg-slate-900/70">
            <div className="px-4 py-2.5 bg-slate-100 dark:bg-slate-800/90 border-b border-slate-200 dark:border-slate-700 flex items-center justify-between">
              <span className="font-heading font-black text-xs text-slate-800 dark:text-slate-100">
                Abaixo da Meta (menos de 80%)
              </span>
              <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400">
                Prêmio proporcional reduzido
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse tabular">
                <thead className="bg-slate-50 dark:bg-slate-950/60 text-slate-600 dark:text-slate-300 font-heading uppercase text-[10px] border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2.5 px-3">Faixa</th>
                    <th className="py-2.5 px-3 text-right">Portas Líquidas</th>
                    <th className="py-2.5 px-3 text-right">Setores / Qualid.</th>
                    <th className="py-2.5 px-3 text-right">
                      Geral ({state.liderGeral.liderNome})
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  <tr className="bg-slate-50/70 dark:bg-slate-950/40 text-slate-500">
                    <td className="py-2 px-3 font-heading font-bold">
                      &lt; 72%
                    </td>
                    <td className="py-2 px-3 text-right">
                      &lt; {faixaMin ? formatPortasInt(faixaMin.portas) : "1.620"} p.
                    </td>
                    <td className="py-2 px-3 text-right font-semibold">
                      R$ 0,00
                    </td>
                    <td className="py-2 px-3 text-right font-semibold">
                      R$ 0,00
                    </td>
                  </tr>
                  {faixasAbaixoMeta.map((f) => (
                    <tr
                      key={`abaixo-${f.eficiencia}`}
                      className="hover:bg-slate-50 dark:hover:bg-slate-800/40"
                    >
                      <td className="py-2 px-3 font-heading font-black text-slate-800 dark:text-slate-100">
                        {f.eficiencia}%
                      </td>
                      <td className="py-2 px-3 text-right text-slate-600 dark:text-slate-300">
                        {formatPortasInt(f.portas)} p.
                      </td>
                      <td className="py-2 px-3 text-right font-bold text-slate-900 dark:text-white">
                        {editandoTabela ? (
                          <input
                            type="number"
                            min={0}
                            value={f.premioSetor}
                            onChange={(e) =>
                              atualizarFaixaProducao(
                                "setor",
                                f.eficiencia,
                                Number(e.target.value) || 0
                              )
                            }
                            aria-label={`Prêmio Setor ${f.eficiencia}%`}
                            className="w-24 h-7 px-2 rounded-lg border border-cyan-300 dark:border-cyan-700 bg-white dark:bg-slate-800 text-right font-bold tabular"
                          />
                        ) : (
                          formatBRL(f.premioSetor)
                        )}
                      </td>
                      <td className="py-2 px-3 text-right font-bold text-violet-700 dark:text-violet-300">
                        {editandoTabela ? (
                          <input
                            type="number"
                            min={0}
                            value={f.premioGeral}
                            onChange={(e) =>
                              atualizarFaixaProducao(
                                "geral",
                                f.eficiencia,
                                Number(e.target.value) || 0
                              )
                            }
                            aria-label={`Prêmio Geral ${f.eficiencia}%`}
                            className="w-24 h-7 px-2 rounded-lg border border-violet-300 dark:border-violet-700 bg-white dark:bg-slate-800 text-right font-bold tabular"
                          />
                        ) : (
                          formatBRL(f.premioGeral)
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="px-4 py-3 bg-slate-50/80 dark:bg-slate-950/50 border-t border-slate-200 dark:border-slate-800 text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
              <strong>Como ler:</strong> se o setor entregou a meta de{" "}
              {formatPortasInt(state.metaPortasMes)} portas, mas fez horas extras,
              o desconto em portas pode fazê-lo cair para uma destas faixas abaixo
              de 80%.
            </div>
          </div>

          {/* COLUNA DIREITA: META (80%) E SUPERAÇÃO (ATÉ 100%) */}
          <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/80 overflow-hidden bg-white dark:bg-slate-900/70">
            <div className="px-4 py-2.5 bg-[#009944] text-white flex items-center justify-between">
              <span className="font-heading font-black text-xs">
                Meta (80%) &amp; Superação (até 100%)
              </span>
              <span className="text-[10px] font-semibold text-emerald-50">
                Quanto mais portas sem HE, maior o prêmio
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left border-collapse tabular">
                <thead className="bg-emerald-50/70 dark:bg-emerald-950/40 text-emerald-950 dark:text-emerald-200 font-heading uppercase text-[10px] border-b border-emerald-200 dark:border-emerald-800">
                  <tr>
                    <th className="py-2.5 px-3">Faixa</th>
                    <th className="py-2.5 px-3 text-right">Portas Líquidas</th>
                    <th className="py-2.5 px-3 text-right">Setores / Qualid.</th>
                    <th className="py-2.5 px-3 text-right">
                      Geral ({state.liderGeral.liderNome})
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800/80">
                  {faixasMetaESuperacao.map((f) => {
                    const isMeta = f.eficiencia === 80;
                    const isTeto = f.eficiencia === 93;
                    return (
                      <tr
                        key={`meta-${f.eficiencia}`}
                        className={
                          isMeta
                            ? "bg-amber-50/90 dark:bg-amber-950/35"
                            : isTeto
                              ? "bg-emerald-50/80 dark:bg-emerald-950/35"
                              : "hover:bg-slate-50 dark:hover:bg-slate-800/40"
                        }
                      >
                        <td className="py-2 px-3 font-heading font-black text-slate-900 dark:text-white whitespace-nowrap">
                          <span>
                            {f.eficiencia}%{isTeto ? "+" : ""}
                          </span>
                          {isMeta && (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-amber-300/90 text-amber-950 text-[9px] font-black uppercase">
                              META
                            </span>
                          )}
                          {isTeto && (
                            <span className="ml-1.5 px-1.5 py-0.5 rounded bg-emerald-200 text-emerald-950 text-[9px] font-black uppercase">
                              TETO
                            </span>
                          )}
                        </td>
                        <td className="py-2 px-3 text-right text-slate-700 dark:text-slate-300 font-medium">
                          {formatPortasInt(f.portas)}
                          {isTeto ? "+" : ""} p.
                        </td>
                        <td className="py-2 px-3 text-right font-heading font-black text-[#007a36] dark:text-emerald-300">
                          {editandoTabela ? (
                            <input
                              type="number"
                              min={0}
                              value={f.premioSetor}
                              onChange={(e) =>
                                atualizarFaixaProducao(
                                  "setor",
                                  f.eficiencia,
                                  Number(e.target.value) || 0
                                )
                              }
                              aria-label={`Prêmio Setor ${f.eficiencia}%`}
                              className="w-24 h-7 px-2 rounded-lg border border-emerald-400 dark:border-emerald-700 bg-white dark:bg-slate-800 text-right font-bold tabular text-slate-900 dark:text-white"
                            />
                          ) : (
                            formatBRL(f.premioSetor)
                          )}
                        </td>
                        <td className="py-2 px-3 text-right font-heading font-black text-violet-700 dark:text-violet-300">
                          {editandoTabela ? (
                            <input
                              type="number"
                              min={0}
                              value={f.premioGeral}
                              onChange={(e) =>
                                atualizarFaixaProducao(
                                  "geral",
                                  f.eficiencia,
                                  Number(e.target.value) || 0
                                )
                              }
                              aria-label={`Prêmio Geral ${f.eficiencia}%`}
                              className="w-24 h-7 px-2 rounded-lg border border-violet-400 dark:border-violet-700 bg-white dark:bg-slate-800 text-right font-bold tabular text-slate-900 dark:text-white"
                            />
                          ) : (
                            formatBRL(f.premioGeral)
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </section>

      {/* HISTÓRICO DE FECHAMENTOS */}
      {state.fechamentos.length > 0 && (
        <section className="glow-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
              Meses Fechados
            </h3>
            <button
              type="button"
              onClick={exportarJSON}
              className="text-xs font-heading font-bold text-cyan-700 dark:text-cyan-400 hover:underline cursor-pointer"
            >
              Baixar backup (.json)
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {state.fechamentos.map((fech) => (
              <div
                key={fech.id}
                className="py-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <strong className="tabular text-slate-900 dark:text-white">
                    {fech.competencia}
                  </strong>
                  <span className="ml-2 text-slate-500 tabular">
                    Meta {fech.metaPortasMes} p. / Prod. {fech.portasProduzidasMes} p. • fechado em{" "}
                    {fech.fechadoEm.split("-").reverse().join("/")}
                  </span>
                </div>
                <strong className="tabular text-sm font-heading font-black text-emerald-700 dark:text-emerald-300">
                  {formatBRL(fech.totalFolhaPPR)}
                </strong>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* RODAPÉ DE CONDUÇÃO */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Todas as alterações desta configuração ficam salvas automaticamente.
        </span>

        <GlassCapsuleButton
          variant="emerald"
          icon={<ArrowRight className="w-4 h-4" />}
          onClick={onAvancarParaProducao}
        >
          Tudo Configurado! Avançar para o Passo 2: Produção &amp; Horas do Mês
        </GlassCapsuleButton>
      </div>
    </div>
  );
}
