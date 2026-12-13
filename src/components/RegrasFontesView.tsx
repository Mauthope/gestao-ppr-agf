"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Calculator,
  CheckCircle2,
  Clock,
  DoorOpen,
  Gauge,
  Plus,
  Scale,
  Sliders,
  Trash2,
} from "lucide-react";
import { usePPR } from "@/context/PPRContext";
import {
  calcularCapacidadeMaximaPortas,
  formatPortasDecimais,
  formatPortasInt,
  portasNecessariasParaFaixa,
} from "@/services/pprCalculator";
import { formatBRL } from "@/lib/utils";
import type { DirecaoMeta, OrigemDadosFonte } from "@/types/ppr";
import { GlassCapsuleButton } from "./ui/glass-capsule-button";
import { InfoTooltip } from "./ui/info-tooltip";

interface RegrasFontesViewProps {
  onAvancarParaProducao: () => void;
}

export function RegrasFontesView({
  onAvancarParaProducao,
}: RegrasFontesViewProps) {
  const {
    state,
    somaPesosIndicadoresPct,
    fechamento100Ok,
    setMetaPortasMes,
    setDiasUteisMes,
    setHorasPadraoDia,
    setHorasNormaisPorFuncionarioMes,
    setContarSaidaEmAtrasos,
    balancearIndicadoresPara20Pct,
    balancearIndicadoresQualidadePara20Pct,
    atualizarLiderQualidade,
    adicionarFonte,
    atualizarFonte,
    removerFonte,
    atualizarFaixaProducao,
    exportarJSON,
  } = usePPR();

  const [abaTabela, setAbaTabela] = useState<"setor" | "geral">("setor");
  const [novaNome, setNovaNome] = useState("");
  const [novaUnidade, setNovaUnidade] = useState<"%" | "pts" | "un">("pts");
  const [novaDirecao, setNovaDirecao] = useState<DirecaoMeta>("maior");
  const [novaMetaAlvo, setNovaMetaAlvo] = useState(90);
  const [novaPenalidade, setNovaPenalidade] = useState(4);
  const [autoBalancearAoCriar, setAutoBalancearAoCriar] = useState(true);

  const somaTotalComposicao = Number(
    (state.pesoEficienciaPrincipalPct + somaPesosIndicadoresPct).toFixed(1)
  );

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
  const somaPesosQualidade = Number(
    (
      lq.penalidadeProducaoPct +
      lq.penalidadeReclamacaoPct +
      lq.penalidadeAuditoriasPct +
      lq.penalidadeAssiduidadePct
    ).toFixed(1)
  );
  const qualidadeFecha100 =
    Math.abs(state.pesoEficienciaPrincipalPct + somaPesosQualidade - 100) < 0.05;

  const handleAddFonte = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novaNome.trim()) return;
    adicionarFonte(
      {
        nome: novaNome.trim(),
        unidade: novaUnidade,
        direcao: novaDirecao,
        metaAlvo: novaMetaAlvo,
        penalidadePct: Math.max(0.5, novaPenalidade),
        origemDados: "manual",
      },
      autoBalancearAoCriar
    );
    setNovaNome("");
  };

  const faixasAtivas =
    abaTabela === "geral"
      ? state.faixasProducaoGeral
      : state.faixasProducaoSetor;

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
                  text="Esta tela reúne todas as regras, metas, pesos e tabelas do PPR em um só lugar para que qualquer gestor ou líder entenda exatamente como o prêmio é calculado antes de lançar os números do mês."
                />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Configure a <strong>Meta de Portas (80% da capacidade)</strong>, a{" "}
                <strong>Jornada Normal</strong>, os{" "}
                <strong>Indicadores (80% + 20% = 100%)</strong> e as{" "}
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

          <div className="rounded-2xl bg-white/90 dark:bg-slate-900/80 border border-indigo-200/80 dark:border-indigo-800/60 p-4 space-y-1.5">
            <div className="flex items-center gap-2 font-heading font-black text-indigo-700 dark:text-indigo-300">
              <Scale className="w-4 h-4 shrink-0" />
              <span>3. Indicadores (20%) Penalizam Falhas</span>
            </div>
            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
              <strong>80%</strong> Produção Líquida + <strong>20%</strong>{" "}
              Indicadores = <strong>100%</strong>. Bater a meta do indicador
              mantém o valor (<strong>0% perda</strong>); não bater desconta o
              percentual configurado daquele item.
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

      {/* BLOCO 2: BALANÇO VISUAL 80% + 20% = 100% */}
      <section
        className={`glow-card p-5 space-y-3 border-2 ${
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
                2. Composição do PPR dos Setores &amp; Líder Geral (Sempre Fecha em 100%)
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 tabular">
                <strong>{state.pesoEficienciaPrincipalPct}%</strong> Eficiência Principal (Portas − HE) +{" "}
                <strong>{somaPesosIndicadoresPct}%</strong> Indicadores de Penalização ={" "}
                <strong
                  className={
                    fechamento100Ok
                      ? "text-[#007a36] dark:text-emerald-300 text-sm"
                      : "text-amber-700 dark:text-amber-300 text-sm"
                  }
                >
                  {somaTotalComposicao}%
                </strong>
              </p>
            </div>
          </div>

          {fechamento100Ok ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200 text-xs font-heading font-extrabold">
              <CheckCircle2 className="w-4 h-4 text-[#009944]" />
              Fechado exatamente em 100% (80% + 20%)
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200 text-xs font-heading font-bold">
                <AlertTriangle className="w-3.5 h-3.5" />
                Soma dos indicadores está em {somaPesosIndicadoresPct}% (ideal: 20%)
              </span>
              <button
                type="button"
                onClick={balancearIndicadoresPara20Pct}
                className="h-9 px-4 rounded-full bg-[#009944] hover:bg-[#007d37] text-white text-xs font-heading font-bold cursor-pointer shadow-sm"
              >
                Ajustar Pesos para Fechar 100%
              </button>
            </div>
          )}
        </div>

        {/* Barra de progresso visual 80 / 20 */}
        <div className="w-full h-3.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
          <div
            style={{ width: "80%" }}
            className="bg-[#009944] h-full flex items-center justify-center text-[9px] font-heading font-black text-white"
          >
            80% PORTAS LÍQUIDAS (META - HE)
          </div>
          <div
            style={{
              width: `${Math.min(20, somaPesosIndicadoresPct)}%`,
            }}
            className={`h-full flex items-center justify-center text-[9px] font-heading font-black text-white ${
              fechamento100Ok ? "bg-indigo-600" : "bg-amber-500"
            }`}
          >
            {somaPesosIndicadoresPct}%
          </div>
        </div>
      </section>

      {/* CONFIGURAÇÃO E CRIAÇÃO DE INDICADORES DE PENALIZAÇÃO (20%) */}
      <section className="glow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            <div>
              <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
                3. Indicadores de Penalização dos Setores e Líder Geral (Meta = 0% | Falha = -X%)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Se o setor bater a meta esperada não acrescenta nem tira valor. Se não bater, perde o % configurado abaixo.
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
          <table className="w-full min-w-[760px] text-xs text-left">
            <thead className="bg-slate-900 text-white font-heading uppercase text-[10px]">
              <tr>
                <th className="py-3 px-4">Nome do Indicador</th>
                <th className="py-3 px-3">Regra</th>
                <th className="py-3 px-3">Meta Esperada (0% perda)</th>
                <th className="py-3 px-3">Perda se Não Bater (-%)</th>
                <th className="py-3 px-3">Origem dos Dados</th>
                <th className="py-3 px-3 w-12 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.fontes.map((fonte) => (
                <tr key={fonte.id} className="bg-white dark:bg-slate-900/60">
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
                      <option value="menor">Menor ou igual é melhor (≤)</option>
                      <option value="maior">Maior ou igual é melhor (≥)</option>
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
                    <div className="flex items-center gap-1">
                      <span className="font-bold text-rose-600">-</span>
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        max={20}
                        value={fonte.penalidadePct}
                        onChange={(e) =>
                          atualizarFonte(fonte.id, {
                            penalidadePct: Math.max(
                              0,
                              Number(e.target.value) || 0
                            ),
                          })
                        }
                        className="w-18 h-9 px-2 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50/50 dark:bg-slate-800 tabular text-right font-heading font-black text-rose-700 dark:text-rose-300"
                      />
                      <span className="text-slate-500 font-bold">%</span>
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
                  </td>
                </tr>
              ))}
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
                Criar novo indicador de penalização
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
                Meta esperada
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
                Perda (-%)
              </label>
              <input
                type="number"
                step="0.5"
                min={0.5}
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
              Rebalancear automaticamente todos os indicadores ao criar/excluir para manter o fechamento exato em{" "}
              <strong>20% (Total 100%)</strong>
            </span>
          </label>
        </form>
      </section>

      {/* PESOS DOS 4 INDICADORES DO LÍDER DE QUALIDADE (GABRIEL — 80% + 20% = 100%) */}
      <section className="glow-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
              4. Indicadores Específicos do Líder de Qualidade ({lq.liderNome}) — 80% + {somaPesosQualidade}% ={" "}
              {80 + somaPesosQualidade}%
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Percentuais de perda caso algum dos 4 indicadores próprios da Qualidade não atinja a meta.
            </p>
          </div>
          {!qualidadeFecha100 && (
            <button
              type="button"
              onClick={balancearIndicadoresQualidadePara20Pct}
              className="h-8 px-3.5 rounded-full bg-[#009944] text-white text-xs font-heading font-bold cursor-pointer"
            >
              Fechar Qualidade em 100%
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-2">
            <div className="font-heading font-bold">1. Eficiência da Fábrica (≥)</div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-slate-500">Meta (%):</label>
              <input
                type="number"
                step="1"
                min={1}
                max={100}
                value={lq.metaProducaoFabricaPct}
                onChange={(e) =>
                  atualizarLiderQualidade({
                    metaProducaoFabricaPct: Math.min(
                      100,
                      Math.max(1, Number(e.target.value) || 80)
                    ),
                  })
                }
                className="w-20 h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-right font-bold tabular"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-rose-600 font-bold">Perda (-%):</label>
              <input
                type="number"
                step="0.5"
                min={0}
                value={lq.penalidadeProducaoPct}
                onChange={(e) =>
                  atualizarLiderQualidade({
                    penalidadeProducaoPct: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-20 h-8 px-2 rounded-lg border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-800 text-right font-black text-rose-600 tabular"
              />
            </div>
          </div>

          <div className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-2">
            <div className="font-heading font-bold">2. Reclamação Cliente (≤)</div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-slate-500">Meta (%):</label>
              <input
                type="number"
                step="0.1"
                value={lq.metaReclamacaoPct}
                onChange={(e) =>
                  atualizarLiderQualidade({
                    metaReclamacaoPct: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-20 h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-right font-bold tabular"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-rose-600 font-bold">Perda (-%):</label>
              <input
                type="number"
                step="0.5"
                min={0}
                value={lq.penalidadeReclamacaoPct}
                onChange={(e) =>
                  atualizarLiderQualidade({
                    penalidadeReclamacaoPct: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-20 h-8 px-2 rounded-lg border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-800 text-right font-black text-rose-600 tabular"
              />
            </div>
          </div>

          <div className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-2">
            <div className="font-heading font-bold">3. Auditorias em Dia (≥)</div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-slate-500">Meta (%):</label>
              <input
                type="number"
                step="5"
                min={0}
                max={100}
                value={lq.metaAuditoriasPct}
                onChange={(e) =>
                  atualizarLiderQualidade({
                    metaAuditoriasPct: Math.min(
                      100,
                      Math.max(0, Number(e.target.value) || 0)
                    ),
                  })
                }
                className="w-20 h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-right font-bold tabular"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-rose-600 font-bold">Perda (-%):</label>
              <input
                type="number"
                step="0.5"
                min={0}
                value={lq.penalidadeAuditoriasPct}
                onChange={(e) =>
                  atualizarLiderQualidade({
                    penalidadeAuditoriasPct: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-20 h-8 px-2 rounded-lg border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-800 text-right font-black text-rose-600 tabular"
              />
            </div>
          </div>

          <div className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-2">
            <div className="font-heading font-bold">4. Faltas / Atrasos Dele (≤)</div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-slate-500">Meta (%):</label>
              <input
                type="number"
                step="0.5"
                value={lq.metaAssiduidadePct}
                onChange={(e) =>
                  atualizarLiderQualidade({
                    metaAssiduidadePct: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-20 h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-right font-bold tabular"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-rose-600 font-bold">Perda (-%):</label>
              <input
                type="number"
                step="0.5"
                min={0}
                value={lq.penalidadeAssiduidadePct}
                onChange={(e) =>
                  atualizarLiderQualidade({
                    penalidadeAssiduidadePct: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-20 h-8 px-2 rounded-lg border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-800 text-right font-black text-rose-600 tabular"
              />
            </div>
          </div>
        </div>
      </section>

      {/* BLOCO 5: TABELAS DE 22 FAIXAS COM RÉGUA AUTOMÁTICA DE PORTAS LÍQUIDAS */}
      <section className="glow-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
              5. Tabelas de Prêmio Base (22 Faixas — 72% a 93%+) com Régua em Portas
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Faixa <strong>80% = Meta Padrão ({formatPortasInt(state.metaPortasMes)} portas)</strong> •{" "}
              Capacidade Máxima <strong>100% = {formatPortasInt(capacidadeMaxima100)} portas</strong>{" "}
              (margem crescente de ganho de 80% até 100%). Valores editáveis em R$.
            </p>
          </div>

          <div className="p-1 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center gap-1 text-xs">
            <button
              type="button"
              onClick={() => setAbaTabela("setor")}
              className={`px-3.5 py-1.5 rounded-full font-heading font-bold cursor-pointer transition-all ${
                abaTabela === "setor"
                  ? "bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              Setores &amp; Qualidade (80% = R$ 900)
            </button>
            <button
              type="button"
              onClick={() => setAbaTabela("geral")}
              className={`px-3.5 py-1.5 rounded-full font-heading font-bold cursor-pointer transition-all ${
                abaTabela === "geral"
                  ? "bg-violet-600 text-white"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              Líder Geral · {state.liderGeral.liderNome} (80% = R$ 1.200)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 text-xs">
          {faixasAtivas.map((f) => {
            const portasEq = portasNecessariasParaFaixa(
              f.eficiencia,
              state.metaPortasMes
            );
            return (
              <div
                key={`${abaTabela}-${f.eficiencia}`}
                className={`rounded-2xl border p-2.5 space-y-1.5 ${
                  f.destaque
                    ? "border-amber-400 bg-amber-50 dark:border-amber-600 dark:bg-amber-950/50"
                    : "border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-heading font-black tabular text-slate-900 dark:text-white">
                    {f.eficiencia}%{f.eficiencia === 93 ? "+" : ""}
                    {f.destaque ? " (META)" : ""}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-500 tabular">
                    {formatPortasInt(portasEq)}
                    {f.eficiencia === 93 ? "+" : ""} p.
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-[10px] text-slate-500 font-bold">R$</span>
                  <input
                    type="number"
                    value={f.premio}
                    onChange={(e) =>
                      atualizarFaixaProducao(
                        abaTabela,
                        f.eficiencia,
                        Number(e.target.value) || 0
                      )
                    }
                    aria-label={`Prêmio ${abaTabela} para ${f.eficiencia}%`}
                    className="w-full h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-right tabular font-bold text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            );
          })}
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
