"use client";

import React, { useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  ChevronDown,
  ChevronUp,
  Clock,
  DoorOpen,
  Factory,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Trash2,
} from "lucide-react";
import { usePPR } from "@/context/PPRContext";
import {
  calcularCapacidadeMaximaPortas,
  formatHorasDecimais,
  formatPortasDecimais,
  formatPortasInt,
} from "@/services/pprCalculator";
import { formatBRL } from "@/lib/utils";
import { FormularioHorasView } from "./FormularioHorasView";
import { GlassCapsuleButton } from "./ui/glass-capsule-button";
import { InfoTooltip } from "./ui/info-tooltip";

interface ProducaoEHorasViewProps {
  initialSetorId?: string;
  onVoltarConfiguracao: () => void;
  onAvancarParaIndicadores: () => void;
}

export function ProducaoEHorasView({
  initialSetorId,
  onVoltarConfiguracao,
  onAvancarParaIndicadores,
}: ProducaoEHorasViewProps) {
  const {
    state,
    resultadosSetores,
    resultadoGeral,
    setMetaPortasMes,
    setPortasProduzidasMes,
    setDiasUteisMes,
    setHorasPadraoDia,
    setHorasNormaisPorFuncionarioMes,
    atualizarSetor,
    adicionarSetor,
    removerSetor,
  } = usePPR();

  const [diarioAberto, setDiarioAberto] = useState(Boolean(initialSetorId));
  const [criandoSetor, setCriandoSetor] = useState(false);
  const [novoSetorNome, setNovoSetorNome] = useState("");
  const [novoLiderNome, setNovoLiderNome] = useState("");
  const [novoQtdEquipe, setNovoQtdEquipe] = useState(12);
  const [setorOverrideAberto, setSetorOverrideAberto] = useState<
    Record<string, boolean>
  >({});

  const handleCriarSetor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoSetorNome.trim()) return;
    adicionarSetor(novoSetorNome, novoLiderNome, novoQtdEquipe);
    setNovoSetorNome("");
    setNovoLiderNome("");
    setNovoQtdEquipe(12);
    setCriandoSetor(false);
  };

  const fp = resultadoGeral.funilPlanta;
  const capacidadeMaxGlobal = calcularCapacidadeMaximaPortas(state.metaPortasMes);
  const totalRegistrosDiario = resultadosSetores.reduce(
    (acc, r) => acc + r.totalRegistrosDiario,
    0
  );

  return (
    <div className="space-y-6">
      {/* GUIA AUTOEXPLICATIVO DO PASSO 2 */}
      <div className="print:hidden glow-card p-5 bg-gradient-to-r from-cyan-50/90 via-white to-emerald-50/80 dark:from-slate-900 dark:via-slate-900 dark:to-cyan-950/35 border-cyan-200 dark:border-cyan-800/60">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white font-heading font-black text-sm flex items-center justify-center shadow-md shrink-0">
              2
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="font-heading font-black text-base text-slate-900 dark:text-white">
                  Passo 2: Lançamento do Mês — Produção de Portas &amp; Horas Extras (80% do PPR)
                </h2>
                <InfoTooltip
                  title="Escala de 0% a 100% (Meta = 80%)"
                  text="A Meta Padrão representa 80% da capacidade produtiva (prêmio de meta), deixando margem de 80% até 100% para superação. Se o setor fizer Hora Extra, o equivalente em portas é descontado automaticamente."
                />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Informe quantas portas foram produzidas no mês e o{" "}
                <strong>total de Horas Extras de cada setor</strong> (ou lance dia a dia no Diário Detalhado abaixo).
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onVoltarConfiguracao}
              className="h-9 px-3.5 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-heading font-bold text-slate-800 dark:text-slate-100 hover:border-[#009944] flex items-center gap-1.5 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-[#009944]" />
              <span>Regras &amp; Tabelas (Aba 1)</span>
            </button>

            <GlassCapsuleButton
              variant="primary"
              size="sm"
              icon={<ArrowRight className="w-4 h-4" />}
              onClick={onAvancarParaIndicadores}
            >
              Ir para Passo 3 (Indicadores)
            </GlassCapsuleButton>
          </div>
        </div>
      </div>

      {/* BLOCO 1: PAINEL GLOBAL DE PORTAS E CAPACIDADE NORMAL */}
      <section className="print:hidden glow-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-100 dark:bg-emerald-950 text-[#007a36] dark:text-emerald-300 flex items-center justify-center">
              <DoorOpen className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
                Meta Padrão e Produção Real de Portas no Mês ({state.competenciaAtual})
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Campos em destaque são editáveis a qualquer momento — toda a fábrica recalcula na hora.
              </p>
            </div>
          </div>

          <span className="px-3 py-1 rounded-full text-[11px] font-heading font-extrabold bg-emerald-50 text-[#007a36] border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800 tabular">
            Meta 80% = {formatPortasInt(state.metaPortasMes)} p. · Capacidade Máx. 100% = {formatPortasInt(capacidadeMaxGlobal)} p.
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* 1. Meta Padrão de Portas (Ajustável) */}
          <div className="rounded-2xl border-2 border-amber-300 dark:border-amber-700 bg-amber-50/60 dark:bg-slate-900/80 p-4 space-y-1.5">
            <label
              htmlFor="input-meta-portas"
              className="flex items-center justify-between text-[11px] font-heading font-extrabold uppercase text-amber-900 dark:text-amber-300"
            >
              <span>Meta Padrão do Mês (Portas)</span>
              <InfoTooltip
                title="Meta Ajustável de Portas"
                text="Quantidade padrão esperada no mês para receber o prêmio de Meta (ex: 1.800 portas). Produzir acima disso sem hora extra aumenta o percentual de ganho na tabela."
              />
            </label>
            <div className="flex items-center gap-2">
              <input
                id="input-meta-portas"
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
            <p className="text-[11px] text-slate-600 dark:text-slate-400 tabular">
              Vale 80% • Teto 100% = {formatPortasInt(capacidadeMaxGlobal)} p.
            </p>
          </div>

          {/* 2. Portas Produzidas Reais no Mês */}
          <div className="rounded-2xl border-2 border-emerald-300 dark:border-emerald-700 bg-emerald-50/60 dark:bg-slate-900/80 p-4 space-y-1.5">
            <label
              htmlFor="input-portas-produzidas"
              className="flex items-center justify-between text-[11px] font-heading font-extrabold uppercase text-emerald-900 dark:text-emerald-300"
            >
              <span>Portas Produzidas no Mês</span>
              <InfoTooltip
                title="Volume Entregue pela Fábrica"
                text="Quantidade real de portas entregues no mês antes de descontar a penalidade de horas extras de cada setor."
              />
            </label>
            <div className="flex items-center gap-2">
              <input
                id="input-portas-produzidas"
                type="number"
                min={0}
                step={10}
                value={state.portasProduzidasMes}
                onChange={(e) =>
                  setPortasProduzidasMes(
                    Math.max(0, Number(e.target.value) || 0)
                  )
                }
                className="w-full h-11 px-3 rounded-xl border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-800 font-heading font-black text-xl tabular text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              />
              <span className="text-xs font-heading font-bold text-slate-500">
                portas
              </span>
            </div>
            <p className="text-[11px] text-emerald-800 dark:text-emerald-300 font-semibold tabular">
              Bruto:{" "}
              {fp.capacidadeBrutaPct.toFixed(1).replace(".", ",")}% da capacidade
              (máx. 100%)
            </p>
          </div>

          {/* 3. Horas Normais por Funcionário no Mês */}
          <div className="rounded-2xl border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-900/70 p-4 space-y-1.5">
            <label
              htmlFor="input-horas-normais-func"
              className="flex items-center justify-between text-[11px] font-heading font-extrabold uppercase text-slate-700 dark:text-slate-300"
            >
              <span>Horas Normais / Funcionário</span>
              <InfoTooltip
                title="Capacidade Normal Mensal por Pessoa"
                text="Carga horária normal de 1 funcionário no mês (ex: 22 dias × 8h = 176h, ou 100h no exemplo). Multiplicado pela equipe do setor, define quantas horas normais o setor tem para entregar a meta."
              />
            </label>
            <div className="flex items-center gap-2">
              <input
                id="input-horas-normais-func"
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

          {/* 4. Resumo Consolidado da Fábrica (Planta) */}
          <div className="rounded-2xl border border-cyan-200 dark:border-cyan-800/70 bg-cyan-50/60 dark:bg-cyan-950/25 p-4 space-y-1.5 tabular">
            <div className="flex items-center justify-between text-[11px] font-heading font-extrabold uppercase text-cyan-900 dark:text-cyan-300">
              <span>Saldo Líquido da Planta</span>
              <Factory className="w-4 h-4" />
            </div>
            <div className="font-heading font-black text-xl text-slate-900 dark:text-white">
              {formatPortasDecimais(fp.portasLiquidasPPR)} portas
            </div>
            <div className="text-[11px] text-slate-600 dark:text-slate-300 leading-snug">
              {fp.horasExtrasConsideradas > 0 ? (
                <>
                  <span className="text-rose-600 dark:text-rose-400 font-bold">
                    -{formatPortasDecimais(fp.portasPenalidadeHE)} portas
                  </span>{" "}
                  por {formatHorasDecimais(fp.horasExtrasConsideradas)} extras •{" "}
                </>
              ) : (
                <span>Zero hora extra • </span>
              )}
              <strong>
                {fp.eficienciaEscalaAgfPct.toFixed(1).replace(".", ",")}% da capacidade
              </strong>
            </div>
          </div>
        </div>

        {/* REGRA VISUAL AUTOEXPLICATIVA EM 1 LINHA */}
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 px-4 py-3 text-xs text-slate-700 dark:text-slate-200 flex flex-wrap items-center gap-2">
          <Calculator className="w-4 h-4 text-[#009944] shrink-0" />
          <span>
            <strong>Fórmula aplicada em cada setor:</strong>{" "}
            <code>Ritmo Padrão = Meta ÷ Horas Normais do Setor</code> →{" "}
            <code className="text-rose-600 dark:text-rose-400">
              Penalidade = Horas Extras × Ritmo Padrão
            </code>{" "}
            →{" "}
            <code className="text-[#007a36] dark:text-emerald-300">
              Portas Líquidas = Portas Produzidas − Penalidade
            </code>
            .
          </span>
        </div>
      </section>

      {/* BLOCO 2: TABELA RÁPIDA DE CAPACIDADE E HORAS EXTRAS POR SETOR */}
      <section className="print:hidden glow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
              Capacidade Normal, Horas Extras e Portas Líquidas por Setor
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Altere a equipe ou digite o total de Horas Extras direto na tabela para ver na hora quantas portas são descontadas.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setCriandoSetor((v) => !v)}
            className="h-9 px-3.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-heading font-bold text-slate-800 dark:text-slate-100 hover:border-cyan-500 flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5 text-[#009944]" />
            <span>Adicionar Setor</span>
          </button>
        </div>

        {criandoSetor && (
          <form
            onSubmit={handleCriarSetor}
            className="p-4 bg-slate-50 dark:bg-slate-950/60 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-end gap-3 text-xs"
          >
            <div>
              <label className="block font-heading font-bold mb-1">
                Nome do Setor
              </label>
              <input
                type="text"
                required
                value={novoSetorNome}
                onChange={(e) => setNovoSetorNome(e.target.value)}
                placeholder="Ex: Embalagem"
                className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block font-heading font-bold mb-1">
                Nome do Líder
              </label>
              <input
                type="text"
                required
                value={novoLiderNome}
                onChange={(e) => setNovoLiderNome(e.target.value)}
                placeholder="Ex: Marcos"
                className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800"
              />
            </div>
            <div>
              <label className="block font-heading font-bold mb-1">
                Funcionários
              </label>
              <input
                type="number"
                min={1}
                value={novoQtdEquipe}
                onChange={(e) =>
                  setNovoQtdEquipe(Math.max(1, Number(e.target.value) || 1))
                }
                className="w-24 h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular"
              />
            </div>
            <button
              type="submit"
              className="h-9 px-4 rounded-xl bg-[#009944] text-white font-heading font-bold cursor-pointer"
            >
              Salvar Setor
            </button>
          </form>
        )}

        <div className="w-full overflow-x-auto custom-scrollbar">
          <table className="w-full min-w-[920px] text-xs text-left border-collapse">
            <thead className="bg-slate-900 text-white font-heading uppercase text-[10px]">
              <tr>
                <th className="py-3 px-4">Setor · Líder</th>
                <th className="py-3 px-2.5 text-center">Equipe</th>
                <th className="py-3 px-2.5 text-right">Horas Normais</th>
                <th className="py-3 px-2.5 text-right">Ritmo Padrão</th>
                <th className="py-3 px-3 text-right">Horas Extras no Mês</th>
                <th className="py-3 px-2.5 text-right">Penalidade HE</th>
                <th className="py-3 px-2.5 text-right">Portas Líquidas PPR</th>
                <th className="py-3 px-2.5 text-center">Faixa AGF</th>
                <th className="py-3 px-4 text-right">Prêmio Base (80%)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {resultadosSetores.map((r) => {
                const { setor, funil } = r;
                const overrideAberto =
                  Boolean(setorOverrideAberto[setor.id]) ||
                  !setor.usarProducaoFabrica;

                return (
                  <React.Fragment key={setor.id}>
                    <tr className="bg-white dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-800/40">
                      <td className="py-3 px-4">
                        <div className="font-heading font-black text-sm text-slate-900 dark:text-white">
                          {setor.nome}
                        </div>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          <span className="text-[11px] text-slate-500">
                            Líder:
                          </span>
                          <input
                            type="text"
                            value={setor.liderNome}
                            onChange={(e) =>
                              atualizarSetor(setor.id, {
                                liderNome: e.target.value,
                              })
                            }
                            aria-label={`Líder de ${setor.nome}`}
                            className="h-7 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-heading font-bold text-slate-900 dark:text-white w-28"
                          />
                          <button
                            type="button"
                            onClick={() =>
                              setSetorOverrideAberto((prev) => ({
                                ...prev,
                                [setor.id]: !overrideAberto,
                              }))
                            }
                            className="text-[10px] font-heading font-bold text-cyan-700 dark:text-cyan-400 hover:underline cursor-pointer"
                          >
                            {setor.usarProducaoFabrica
                              ? "Meta própria?"
                              : "Usando meta própria"}
                          </button>
                          {state.setores.length > 1 && (
                            <button
                              type="button"
                              onClick={() => removerSetor(setor.id)}
                              title="Remover setor"
                              className="text-slate-400 hover:text-rose-600 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>

                      {/* Equipe */}
                      <td className="py-3 px-2.5 text-center">
                        <input
                          type="number"
                          min={1}
                          value={setor.qtdEquipe}
                          onChange={(e) =>
                            atualizarSetor(setor.id, {
                              qtdEquipe: Math.max(
                                1,
                                Math.round(Number(e.target.value) || 1)
                              ),
                            })
                          }
                          aria-label={`Quantidade de pessoas em ${setor.nome}`}
                          className="w-16 h-9 px-2 rounded-xl border border-amber-300 dark:border-amber-700 bg-amber-50/60 dark:bg-slate-800 text-center font-heading font-black tabular text-slate-900 dark:text-white"
                        />
                        <span className="block text-[10px] text-slate-500 mt-0.5">
                          pessoas
                        </span>
                      </td>

                      {/* Horas Normais Totais */}
                      <td className="py-3 px-2.5 text-right tabular">
                        <strong className="text-slate-900 dark:text-white">
                          {formatHorasDecimais(funil.horasNormaisTotais)}
                        </strong>
                        <span className="block text-[10px] text-slate-500">
                          {funil.qtdFuncionarios} ×{" "}
                          {funil.horasNormaisPorFunc}h
                        </span>
                      </td>

                      {/* Ritmo Padrão (portas/hora) */}
                      <td className="py-3 px-2.5 text-right tabular">
                        <strong className="text-slate-900 dark:text-white">
                          {funil.ritmoPadraoPortasPorHora
                            .toFixed(2)
                            .replace(".", ",")}{" "}
                          p/h
                        </strong>
                        <span className="block text-[10px] text-slate-500">
                          {funil.metaPortas} ÷{" "}
                          {Math.round(funil.horasNormaisTotais)}h
                        </span>
                      </td>

                      {/* Horas Extras no Mês (Digitação Rápida ou Diário) */}
                      <td className="py-3 px-3 text-right">
                        <div className="inline-flex items-center justify-end gap-1.5">
                          <input
                            type="number"
                            min={0}
                            step="0.5"
                            value={funil.horasExtrasConsideradas}
                            onChange={(e) =>
                              atualizarSetor(setor.id, {
                                usarHorasExtrasManuais: true,
                                horasExtrasManuaisMes: Math.max(
                                  0,
                                  Number(e.target.value) || 0
                                ),
                              })
                            }
                            aria-label={`Horas extras no mês em ${setor.nome}`}
                            className={`w-20 h-9 px-2 rounded-xl border text-right font-heading font-black tabular text-slate-900 dark:text-white ${
                              funil.usandoHorasExtrasManuais
                                ? "border-amber-400 bg-amber-50 dark:border-amber-600 dark:bg-slate-800"
                                : "border-cyan-200 bg-cyan-50/50 dark:border-cyan-800 dark:bg-slate-800"
                            }`}
                          />
                          <span className="text-[11px] font-bold text-slate-500">
                            h
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-500 mt-0.5 flex items-center justify-end gap-1">
                          {funil.usandoHorasExtrasManuais ? (
                            <>
                              <span className="text-amber-700 dark:text-amber-300 font-semibold">
                                Manual
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  atualizarSetor(setor.id, {
                                    usarHorasExtrasManuais: false,
                                  })
                                }
                                title="Voltar a somar automaticamente do Diário abaixo"
                                className="inline-flex items-center gap-0.5 text-cyan-700 dark:text-cyan-400 hover:underline cursor-pointer"
                              >
                                <RotateCcw className="w-2.5 h-2.5" />
                                <span>
                                  Auto ({formatHorasDecimais(funil.horasExtrasDiario)})
                                </span>
                              </button>
                            </>
                          ) : (
                            <span className="text-cyan-700 dark:text-cyan-400">
                              Auto do Diário ({r.totalRegistrosDiario} reg.)
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Penalidade em Portas */}
                      <td className="py-3 px-2.5 text-right tabular">
                        {funil.portasPenalidadeHE > 0 ? (
                          <div>
                            <strong className="text-rose-600 dark:text-rose-400 font-black">
                              -{formatPortasDecimais(funil.portasPenalidadeHE)}{" "}
                              portas
                            </strong>
                            <span className="block text-[10px] text-slate-500">
                              {formatHorasDecimais(funil.horasExtrasConsideradas)} ×{" "}
                              {funil.ritmoPadraoPortasPorHora
                                .toFixed(2)
                                .replace(".", ",")}
                            </span>
                          </div>
                        ) : (
                          <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                            0 portas
                          </span>
                        )}
                      </td>

                      {/* Portas Líquidas PPR */}
                      <td className="py-3 px-2.5 text-right tabular">
                        <strong className="font-heading font-black text-sm text-slate-900 dark:text-white">
                          {formatPortasDecimais(funil.portasLiquidasPPR)} portas
                        </strong>
                        <span className="block text-[10px] text-slate-500">
                          de {formatPortasInt(funil.capacidadeMaximaPortas)} p. (Cap. 100%)
                        </span>
                      </td>

                      {/* Faixa AGF */}
                      <td className="py-3 px-2.5 text-center">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-mono font-bold text-[11px] text-slate-800 dark:text-slate-200">
                          {r.faixaAtingidaLabel}
                        </span>
                        <span className="block text-[10px] text-slate-500 tabular mt-0.5">
                          ({r.eficienciaPct.toFixed(1).replace(".", ",")}%)
                        </span>
                      </td>

                      {/* Prêmio Base */}
                      <td className="py-3 px-4 text-right tabular font-heading font-black text-sm text-[#007a36] dark:text-emerald-300 whitespace-nowrap">
                        {formatBRL(r.premioBaseProducao)}
                      </td>
                    </tr>

                    {/* OPÇÃO DISCRETA DE META / PRODUÇÃO PRÓPRIA DO SETOR */}
                    {overrideAberto && (
                      <tr className="bg-slate-50/90 dark:bg-slate-950/50">
                        <td colSpan={9} className="px-4 py-2.5">
                          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                            <label className="flex items-center gap-2 cursor-pointer font-heading font-bold text-slate-700 dark:text-slate-200">
                              <input
                                type="checkbox"
                                checked={!setor.usarProducaoFabrica}
                                onChange={(e) =>
                                  atualizarSetor(setor.id, {
                                    usarProducaoFabrica: !e.target.checked,
                                    metaPortasSetor:
                                      setor.metaPortasSetor ??
                                      state.metaPortasMes,
                                    portasProduzidasSetor:
                                      setor.portasProduzidasSetor ??
                                      state.portasProduzidasMes,
                                  })
                                }
                                className="w-4 h-4 accent-cyan-600 cursor-pointer"
                              />
                              <span>
                                Usar Meta e Produção próprias apenas para{" "}
                                {setor.nome}
                              </span>
                            </label>

                            {!setor.usarProducaoFabrica && (
                              <div className="flex flex-wrap items-center gap-3 tabular">
                                <label className="flex items-center gap-1.5">
                                  <span className="text-slate-600 dark:text-slate-300">
                                    Meta do setor:
                                  </span>
                                  <input
                                    type="number"
                                    min={1}
                                    value={
                                      setor.metaPortasSetor ??
                                      state.metaPortasMes
                                    }
                                    onChange={(e) =>
                                      atualizarSetor(setor.id, {
                                        metaPortasSetor: Math.max(
                                          1,
                                          Number(e.target.value) || 1
                                        ),
                                      })
                                    }
                                    className="w-24 h-8 px-2 rounded-lg border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-800 text-right font-bold"
                                  />
                                </label>

                                <label className="flex items-center gap-1.5">
                                  <span className="text-slate-600 dark:text-slate-300">
                                    Produzido pelo setor:
                                  </span>
                                  <input
                                    type="number"
                                    min={0}
                                    value={
                                      setor.portasProduzidasSetor ??
                                      state.portasProduzidasMes
                                    }
                                    onChange={(e) =>
                                      atualizarSetor(setor.id, {
                                        portasProduzidasSetor: Math.max(
                                          0,
                                          Number(e.target.value) || 0
                                        ),
                                      })
                                    }
                                    className="w-24 h-8 px-2 rounded-lg border border-emerald-300 dark:border-emerald-700 bg-white dark:bg-slate-800 text-right font-bold"
                                  />
                                </label>
                              </div>
                            )}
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
      </section>

      {/* BLOCO 3: DIÁRIO DETALHADO DE HORAS EXTRAS, FALTAS E ATRASOS (ACORDEÃO LIMPO) */}
      <div className="space-y-4">
        <div className="print:hidden glow-card px-5 py-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-100 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
                Diário Detalhado de Horas Extras, Faltas, Atrasos e Atestados ({totalRegistrosDiario} lançamentos)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Opcional: use quando quiser lançar dia a dia os horários da folha de papel e imprimir o relatório de horas para os líderes.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setDiarioAberto((v) => !v)}
            className="h-9 px-4 rounded-full border border-slate-300 dark:border-slate-700 bg-slate-900 dark:bg-slate-800 text-white text-xs font-heading font-bold flex items-center gap-1.5 cursor-pointer"
          >
            <span>
              {diarioAberto ? "Recolher Diário" : "Abrir Diário Detalhado"}
            </span>
            {diarioAberto ? (
              <ChevronUp className="w-3.5 h-3.5" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5" />
            )}
          </button>
        </div>

        {diarioAberto && (
          <FormularioHorasView
            initialSetorId={initialSetorId}
            onAvancarParaLideres={onAvancarParaIndicadores}
            embedded
          />
        )}
      </div>

      {/* RODAPÉ DE NAVEGAÇÃO */}
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3 pt-1">
        <GlassCapsuleButton
          variant="porcelain"
          size="sm"
          icon={<ArrowLeft className="w-4 h-4" />}
          onClick={onVoltarConfiguracao}
        >
          Voltar ao Passo 1 (Configuração &amp; Regras)
        </GlassCapsuleButton>
        <GlassCapsuleButton
          variant="cyan"
          icon={<ArrowRight className="w-4 h-4" />}
          onClick={onAvancarParaIndicadores}
        >
          Próximo Passo 3: Notas dos Indicadores Progressivos &amp; Qualidade
        </GlassCapsuleButton>
      </div>
    </div>
  );
}
