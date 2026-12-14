"use client";

import React from "react";
import {
  ArrowLeft,
  ArrowRight,
  Award,
  ClipboardCheck,
  ShieldCheck,
  SlidersHorizontal,
} from "lucide-react";
import { usePPR } from "@/context/PPRContext";
import { formatBRL } from "@/lib/utils";
import type { FonteMeta, NivelSeveridadePenalidade } from "@/types/ppr";
import { GlassCapsuleButton } from "./ui/glass-capsule-button";
import { InfoTooltip } from "./ui/info-tooltip";

interface AvaliacaoQualidadeViewProps {
  onVoltarProducao: () => void;
  onAvancarParaConsolidado: () => void;
  onAbrirRegrasIndicadores: () => void;
}

function estiloSeveridade(nivel: NivelSeveridadePenalidade): {
  input: string;
  badge: string;
} {
  switch (nivel) {
    case "ok":
      return {
        input:
          "border-emerald-300 bg-emerald-50/70 dark:border-emerald-700 dark:bg-emerald-950/30 text-slate-900 dark:text-white",
        badge:
          "bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300",
      };
    case "leve":
      return {
        input:
          "border-amber-400 bg-amber-50/80 dark:border-amber-700 dark:bg-amber-950/35 text-amber-950 dark:text-amber-200",
        badge:
          "bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-200",
      };
    case "moderado":
      return {
        input:
          "border-yellow-500 bg-yellow-50/90 dark:border-yellow-700 dark:bg-yellow-950/35 text-yellow-950 dark:text-yellow-200",
        badge:
          "bg-yellow-100 text-yellow-900 dark:bg-yellow-950/70 dark:text-yellow-200",
      };
    case "atencao":
      return {
        input:
          "border-orange-400 bg-orange-50 dark:border-orange-700 dark:bg-orange-950/40 text-orange-950 dark:text-orange-200",
        badge:
          "bg-orange-100 text-orange-900 dark:bg-orange-950/70 dark:text-orange-200",
      };
    case "grave":
      return {
        input:
          "border-rose-400 bg-rose-50 dark:border-rose-700 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200",
        badge:
          "bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300",
      };
    case "critico":
      return {
        input:
          "border-red-600 bg-red-50 dark:border-red-600 dark:bg-red-950/50 text-red-900 dark:text-red-200",
        badge:
          "bg-red-600 text-white dark:bg-red-700 dark:text-white",
      };
  }
}

function fmtPct(v: number): string {
  return Number.isInteger(v) ? `${v}%` : `${v.toFixed(1).replace(".", ",")}%`;
}

function resumoTabelaFaixasTexto(fonte: FonteMeta): string {
  const op = fonte.direcao === "menor" ? "≤" : "≥";
  const base = `Meta ${op} ${fonte.metaAlvo}${fonte.unidade} = 0% de perda.`;
  if (!fonte.faixasPenalidade || fonte.faixasPenalidade.length === 0) {
    return `${base} Fora da meta: -${fonte.penalidadePct}%.`;
  }
  const partes = fonte.faixasPenalidade.map(
    (fx) => `${fx.label}: -${fmtPct(fx.penalidadePct)}`
  );
  return `${base} Faixas: ${partes.join(" | ")}.`;
}

export function AvaliacaoQualidadeView({
  onVoltarProducao,
  onAvancarParaConsolidado,
  onAbrirRegrasIndicadores,
}: AvaliacaoQualidadeViewProps) {
  const {
    state,
    resultadosSetores,
    resultadoQualidade,
    atualizarAvaliacaoQualidadeSetor,
    atualizarValorFonteSetor,
    atualizarLiderQualidade,
  } = usePPR();

  const kq = resultadoQualidade;
  const cfg = kq.config;

  const atualizarNotaIndicadorSetor = (
    setorId: string,
    fonte: FonteMeta,
    novoValor: number
  ) => {
    const val = Math.max(0, novoValor);
    if (fonte.origemDados === "qualidade_retrabalho") {
      atualizarAvaliacaoQualidadeSetor(setorId, { retrabalhoPct: val });
      atualizarValorFonteSetor(setorId, fonte.id, {
        valorManual: val,
      });
    } else if (fonte.origemDados === "qualidade_quadros") {
      const lim = Math.min(100, val);
      atualizarAvaliacaoQualidadeSetor(setorId, { gestaoQuadrosPts: lim });
      atualizarValorFonteSetor(setorId, fonte.id, {
        valorManual: lim,
      });
    } else if (fonte.origemDados === "qualidade_5s") {
      const lim = Math.min(100, val);
      atualizarAvaliacaoQualidadeSetor(setorId, { organizacao5sPts: lim });
      atualizarValorFonteSetor(setorId, fonte.id, {
        valorManual: lim,
      });
    } else {
      atualizarValorFonteSetor(setorId, fonte.id, {
        valorManual: val,
        usarAutomatico: false,
      });
    }
  };

  return (
    <div className="space-y-6">
      {/* GUIA VISUAL DO PASSO 3 */}
      <div className="glow-card p-5 bg-gradient-to-r from-amber-50/90 via-white to-cyan-50/80 dark:from-slate-900 dark:via-slate-900 dark:to-amber-950/30 border-amber-200 dark:border-amber-800/60">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 font-heading font-black text-sm flex items-center justify-center shadow-md shrink-0">
              3
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="font-heading font-black text-base text-slate-900 dark:text-white">
                  Passo 3: Notas dos Indicadores Progressivos &amp; Qualidade ({cfg.liderNome})
                </h2>
                <InfoTooltip
                  title="Como funciona o Desconto Progressivo?"
                  text="Se o setor BATER a meta do indicador = 0% de perda. Se ficar um pouco abaixo, perde pouco (-5%). Quanto mais baixa a nota, maior o degrau (-7,5%, -10%, -15% até -20%). Se atingir -20% nos 5 indicadores (-100%), o prêmio zera (R$ 0,00)."
                />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Preencha ou confira as notas abaixo. <strong>Verde = 0%</strong> •{" "}
                <strong>Amarelo/Laranja = perda leve a moderada (-5% a -10%)</strong> •{" "}
                <strong>Vermelho = perda grave/crítica (-15% a -20%)</strong>.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onAbrirRegrasIndicadores}
              className="h-9 px-3.5 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-heading font-bold text-slate-800 dark:text-slate-100 hover:border-violet-500 flex items-center gap-1.5 cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5 text-violet-600" />
              <span>Ver / Editar Faixas Progressivas</span>
            </button>

            <GlassCapsuleButton
              variant="primary"
              size="sm"
              icon={<ArrowRight className="w-4 h-4" />}
              onClick={onAvancarParaConsolidado}
            >
              Ver Resultado dos 6 Líderes
            </GlassCapsuleButton>
          </div>
        </div>
      </div>

      {/* BLOCO 1: MATRIZ COMPLETA DOS INDICADORES PROGRESSIVOS DOS SETORES */}
      <section
        data-tour="matriz-indicadores"
        className="glow-card overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 flex items-center justify-center">
              <ClipboardCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
                Notas dos Indicadores por Setor (Escala Progressiva: 0% até -20% por indicador)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Altere qualquer nota para ver o degrau de desconto atualizar na hora. Passe o mouse no ícone (i) da coluna para ver a tabela completa de faixas.
              </p>
            </div>
          </div>
        </div>

        <div className="w-full overflow-x-auto custom-scrollbar">
          <table className="w-full min-w-[860px] text-xs text-left border-collapse">
            <thead className="bg-slate-900 text-white font-heading uppercase text-[10px]">
              <tr>
                <th className="py-3 px-4">Setor · Líder</th>
                {state.fontes.map((fonte) => {
                  const op = fonte.direcao === "menor" ? "≤" : "≥";
                  const minPen = fonte.faixasPenalidade?.[0]?.penalidadePct ?? fonte.penalidadePct;
                  const maxPen = fonte.penalidadePct;
                  return (
                    <th key={fonte.id} className="py-3 px-3">
                      <div className="flex items-center gap-1 font-extrabold text-white">
                        <span>{fonte.nome}</span>
                        <InfoTooltip
                          title={`Faixas — ${fonte.nome}`}
                          text={resumoTabelaFaixasTexto(fonte)}
                        />
                      </div>
                      <div className="text-[9.5px] font-normal text-slate-300 mt-0.5 tabular">
                        Meta {op} {fonte.metaAlvo}
                        {fonte.unidade} •{" "}
                        <span className="text-amber-300 font-bold">
                          -{fmtPct(minPen)} a -{fmtPct(maxPen)}
                        </span>
                      </div>
                    </th>
                  );
                })}
                <th className="py-3 px-4 text-right">Impacto no PPR</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {resultadosSetores.map((r) => {
                const { setor } = r;
                const zerado = r.penalidadeAplicadaPct >= 100 - 1e-6;
                return (
                  <tr
                    key={setor.id}
                    data-tour={`linha-setor-${setor.id}`}
                    className={`bg-white dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-800/40 ${
                      zerado ? "bg-red-50/50 dark:bg-red-950/20" : ""
                    }`}
                  >
                    <td className="py-3 px-4">
                      <div className="font-heading font-black text-sm text-slate-900 dark:text-white">
                        {setor.nome}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Líder: <strong>{setor.liderNome}</strong> • Base:{" "}
                        <strong>{formatBRL(r.premioBaseProducao)}</strong>
                      </div>
                    </td>

                    {r.avaliacoesFontes.map((av) => {
                      const { fonte } = av;
                      const isQualidadeDireta =
                        fonte.origemDados === "qualidade_retrabalho" ||
                        fonte.origemDados === "qualidade_quadros" ||
                        fonte.origemDados === "qualidade_5s";
                      const editavelDireto =
                        isQualidadeDireta ||
                        fonte.origemDados === "manual" ||
                        !av.usandoAutomatico;
                      const estilo = estiloSeveridade(av.nivelSeveridade);

                      return (
                        <td
                          key={fonte.id}
                          data-tour={`celula-${setor.id}-${fonte.id}`}
                          className="py-3 px-3 align-top"
                        >
                          <div className="space-y-1.5">
                            <div className="flex items-center gap-1">
                              <input
                                type="number"
                                step={fonte.unidade === "pts" ? "1" : "0.1"}
                                min={0}
                                disabled={!editavelDireto}
                                value={av.valorApurado}
                                onChange={(e) => {
                                  const v = parseFloat(e.target.value);
                                  if (!Number.isNaN(v)) {
                                    atualizarNotaIndicadorSetor(
                                      setor.id,
                                      fonte,
                                      v
                                    );
                                  }
                                }}
                                aria-label={`${fonte.nome} em ${setor.nome}`}
                                className={`w-20 h-9 px-2 rounded-xl border font-heading font-black tabular text-right focus:outline-none ${estilo.input} ${
                                  !editavelDireto ? "opacity-85 cursor-not-allowed" : ""
                                }`}
                              />
                              <span className="text-[11px] font-bold text-slate-500">
                                {fonte.unidade}
                              </span>
                            </div>

                            <div className="flex flex-col gap-0.5">
                              <div className="flex items-center justify-between gap-1">
                                {av.atingiuMeta ? (
                                  <span
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-heading font-bold ${estilo.badge}`}
                                  >
                                    OK (0%)
                                  </span>
                                ) : (
                                  <span
                                    title={`Faixa atingida: ${av.faixaAtingidaLabel}`}
                                    className={`px-2 py-0.5 rounded-full text-[10px] font-heading font-extrabold tabular ${estilo.badge}`}
                                  >
                                    -{fmtPct(av.penalidadeAplicadaPct)} (-
                                    {formatBRL(av.valorPenalidadeReais)})
                                  </span>
                                )}

                                {!isQualidadeDireta &&
                                  fonte.origemDados !== "manual" && (
                                    <button
                                      type="button"
                                      onClick={() =>
                                        atualizarValorFonteSetor(
                                          setor.id,
                                          fonte.id,
                                          {
                                            usarAutomatico: !av.usandoAutomatico,
                                            valorManual: av.valorApurado,
                                          }
                                        )
                                      }
                                      className="text-[10px] font-semibold text-cyan-700 dark:text-cyan-400 hover:underline cursor-pointer"
                                    >
                                      {av.usandoAutomatico ? "Editar" : "Auto"}
                                    </button>
                                  )}
                              </div>

                              {!av.atingiuMeta && (
                                <span className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 tabular">
                                  Faixa: {av.faixaAtingidaLabel}
                                </span>
                              )}
                            </div>
                          </div>
                        </td>
                      );
                    })}

                    <td
                      data-tour={`impacto-${setor.id}`}
                      className="py-3 px-4 text-right tabular whitespace-nowrap"
                    >
                      {zerado ? (
                        <div>
                          <span className="inline-block px-2 py-0.5 rounded-full bg-red-600 text-white text-[10px] font-heading font-black uppercase">
                            Zerado (-100%)
                          </span>
                          <span className="block font-heading font-black text-red-700 dark:text-red-400 mt-1">
                            Final: R$ 0,00
                          </span>
                        </div>
                      ) : r.penalidadeAplicadaPct > 0 ? (
                        <div>
                          <span className="font-heading font-black text-rose-600 dark:text-rose-400">
                            -{fmtPct(r.penalidadeAplicadaPct)} (-
                            {formatBRL(r.valorPenalidadeIndicadores)})
                          </span>
                          <span className="block text-[11px] text-slate-600 dark:text-slate-300 font-bold mt-0.5">
                            Final: {formatBRL(r.premioFinal)}
                          </span>
                        </div>
                      ) : (
                        <div>
                          <span className="font-heading font-black text-emerald-700 dark:text-emerald-300">
                            0% de perda
                          </span>
                          <span className="block text-[11px] text-slate-600 dark:text-slate-300 font-bold mt-0.5">
                            Final: {formatBRL(r.premioFinal)}
                          </span>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* BLOCO 2: PPR DO LÍDER DA QUALIDADE (GABRIEL — ESCALA PROGRESSIVA -5% A -25% CADA) */}
      <section
        data-tour="card-qualidade-gabriel"
        className="glow-card p-5 sm:p-6 space-y-5 border-cyan-300/70 dark:border-cyan-800/70"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="lg:col-span-4 space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-heading font-extrabold bg-cyan-100 text-cyan-900 dark:bg-cyan-950 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-800">
              <ShieldCheck className="w-3.5 h-3.5" />
              LÍDER DA QUALIDADE • ESCALA PROGRESSIVA (ATÉ -25% CADA)
            </div>
            <div className="flex items-center gap-2">
              <h3 className="font-heading font-black text-lg text-slate-900 dark:text-white">
                {cfg.setorNome} ·
              </h3>
              <input
                type="text"
                value={cfg.liderNome}
                onChange={(e) =>
                  atualizarLiderQualidade({ liderNome: e.target.value })
                }
                aria-label="Nome do Líder de Qualidade"
                className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-heading font-black text-sm text-slate-900 dark:text-white w-36"
              />
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Base: Retrabalho ({cfg.pesoRetrabalho}%), 5S ({cfg.peso5S}%) e Quadros ({cfg.pesoQuadros}%)
            </p>
          </div>

          <div className="lg:col-span-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-3.5 flex items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-heading font-bold text-slate-500 dark:text-slate-400">
                Índice Qualidade (Base)
              </div>
              <div className="text-xs text-slate-700 dark:text-slate-200 tabular mt-1">
                <strong>{kq.indiceQualidadePct.toFixed(1).replace(".", ",")}%</strong>{" "}
                (Faixa {kq.faixaAtingidaLabel})
              </div>
            </div>
            <div className="font-heading font-black text-base tabular text-slate-900 dark:text-white">
              {formatBRL(kq.premioBaseQualidade)}
            </div>
          </div>

          <div
            className={`lg:col-span-3 rounded-2xl border p-3.5 flex items-center justify-between gap-2 ${
              kq.penalidadeAplicadaPct > 0
                ? "bg-rose-50/80 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800"
                : "bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70"
            }`}
          >
            <div>
              <div className="text-[11px] font-heading font-bold text-slate-600 dark:text-slate-300">
                Desconto Progressivo
              </div>
              <div className="text-xs tabular mt-1 font-bold">
                {kq.penalidadeAplicadaPct > 0 ? (
                  <span className="text-rose-700 dark:text-rose-300">
                    -{fmtPct(kq.penalidadeAplicadaPct)}
                  </span>
                ) : (
                  <span className="text-emerald-700 dark:text-emerald-400">
                    0% (Todos em dia)
                  </span>
                )}
              </div>
            </div>
            <div className="font-heading font-black text-base tabular text-slate-900 dark:text-white">
              {kq.valorPenalidadeIndicadores > 0
                ? `-${formatBRL(kq.valorPenalidadeIndicadores)}`
                : "R$ 0,00"}
            </div>
          </div>

          <div className="lg:col-span-2 text-left lg:text-right">
            <div className="text-[11px] font-heading font-bold text-slate-500 dark:text-slate-400 flex items-center lg:justify-end gap-1">
              <Award className="w-3.5 h-3.5 text-emerald-600" />
              <span>PPR {cfg.liderNome}</span>
            </div>
            <div className="font-heading font-black text-2xl tabular text-[#007a36] dark:text-emerald-300">
              {formatBRL(kq.premioFinal)}
            </div>
          </div>
        </div>

        {/* OS 4 INDICADORES PROGRESSIVOS (-5% A -25% CADA) DO GABRIEL */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {/* 1. Eficiência Líquida da Fábrica (Auto) */}
          {(() => {
            const av0 = kq.avaliacoesFontes[0];
            const est0 = estiloSeveridade(av0?.nivelSeveridade ?? "ok");
            return (
              <div className="rounded-2xl border border-cyan-200 dark:border-cyan-800 bg-cyan-50/50 dark:bg-cyan-950/30 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-heading font-extrabold text-slate-900 dark:text-white">
                    Eficiência da Fábrica
                  </span>
                  <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400">
                    -5% a -{cfg.penalidadeProducaoPct}%
                  </span>
                </div>
                <div className="h-9 px-3 rounded-xl border border-cyan-200 dark:border-cyan-800 bg-white/80 dark:bg-slate-900 flex items-center justify-between font-heading font-black tabular">
                  <span>{kq.eficienciaLiquidaPlantaPct.toFixed(1).replace(".", ",")}%</span>
                  <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${est0.badge}`}>
                    {av0?.atingiuMeta
                      ? "OK (0%)"
                      : `-${fmtPct(av0?.penalidadeAplicadaPct ?? 0)}`}
                  </span>
                </div>
                <div className="flex items-center justify-between text-[10px] text-slate-500 tabular">
                  <span>Meta ≥ {cfg.metaProducaoFabricaPct}% (auto)</span>
                  {!av0?.atingiuMeta && (
                    <span className="font-bold text-slate-600 dark:text-slate-300">
                      {av0?.faixaAtingidaLabel}
                    </span>
                  )}
                </div>
              </div>
            );
          })()}

          {/* 2. Reclamação Cliente */}
          {(() => {
            const av1 = kq.avaliacoesFontes[1];
            const est1 = estiloSeveridade(av1?.nivelSeveridade ?? "ok");
            return (
              <div className="rounded-2xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/40 dark:bg-slate-900/70 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-heading font-extrabold text-slate-900 dark:text-white">
                    Reclamação Cliente
                  </span>
                  <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400">
                    -5% a -{cfg.penalidadeReclamacaoPct}%
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="0.05"
                    min={0}
                    value={cfg.reclamacaoClientePct}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v)) {
                        atualizarLiderQualidade({
                          reclamacaoClientePct: Math.max(0, v),
                        });
                      }
                    }}
                    className={`w-full h-9 px-2.5 rounded-xl border font-heading font-black tabular ${est1.input}`}
                  />
                  <span className="font-bold text-slate-500">%</span>
                </div>
                <div className="flex items-center justify-between gap-1 text-[10px] text-slate-500 tabular">
                  <span>Meta ≤ {cfg.metaReclamacaoPct}%</span>
                  <span className={`px-1.5 py-0.5 rounded-full font-extrabold ${est1.badge}`}>
                    {av1?.atingiuMeta
                      ? "OK (0%)"
                      : `-${fmtPct(av1?.penalidadeAplicadaPct ?? 0)}`}
                  </span>
                </div>
              </div>
            );
          })()}

          {/* 3. Auditorias em Dia */}
          {(() => {
            const av2 = kq.avaliacoesFontes[2];
            const est2 = estiloSeveridade(av2?.nivelSeveridade ?? "ok");
            return (
              <div className="rounded-2xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/40 dark:bg-slate-900/70 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-heading font-extrabold text-slate-900 dark:text-white">
                    Auditorias em Dia
                  </span>
                  <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400">
                    -5% a -{cfg.penalidadeAuditoriasPct}%
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="5"
                    min={0}
                    max={100}
                    value={cfg.auditoriasRncPct}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v)) {
                        atualizarLiderQualidade({
                          auditoriasRncPct: Math.max(0, Math.min(100, v)),
                        });
                      }
                    }}
                    className={`w-full h-9 px-2.5 rounded-xl border font-heading font-black tabular ${est2.input}`}
                  />
                  <span className="font-bold text-slate-500">%</span>
                </div>
                <div className="flex items-center justify-between gap-1 text-[10px] text-slate-500 tabular">
                  <span>Meta ≥ {cfg.metaAuditoriasPct}%</span>
                  <span className={`px-1.5 py-0.5 rounded-full font-extrabold ${est2.badge}`}>
                    {av2?.atingiuMeta
                      ? "OK (0%)"
                      : `-${fmtPct(av2?.penalidadeAplicadaPct ?? 0)}`}
                  </span>
                </div>
              </div>
            );
          })()}

          {/* 4. Assiduidade Pessoal */}
          {(() => {
            const av3 = kq.avaliacoesFontes[3];
            const est3 = estiloSeveridade(av3?.nivelSeveridade ?? "ok");
            return (
              <div className="rounded-2xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/40 dark:bg-slate-900/70 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-1">
                  <span className="font-heading font-extrabold text-slate-900 dark:text-white">
                    Faltas / Atrasos Dele
                  </span>
                  <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400">
                    -5% a -{cfg.penalidadeAssiduidadePct}%
                  </span>
                </div>
                <div className="flex items-center gap-1.5">
                  <input
                    type="number"
                    step="0.5"
                    min={0}
                    value={cfg.faltasAtrasosPessoalPct}
                    onChange={(e) => {
                      const v = parseFloat(e.target.value);
                      if (!Number.isNaN(v)) {
                        atualizarLiderQualidade({
                          faltasAtrasosPessoalPct: Math.max(0, v),
                        });
                      }
                    }}
                    className={`w-full h-9 px-2.5 rounded-xl border font-heading font-black tabular ${est3.input}`}
                  />
                  <span className="font-bold text-slate-500">%</span>
                </div>
                <div className="flex items-center justify-between gap-1 text-[10px] text-slate-500 tabular">
                  <span>Meta ≤ {cfg.metaAssiduidadePct}%</span>
                  <span className={`px-1.5 py-0.5 rounded-full font-extrabold ${est3.badge}`}>
                    {av3?.atingiuMeta
                      ? "OK (0%)"
                      : `-${fmtPct(av3?.penalidadeAplicadaPct ?? 0)}`}
                  </span>
                </div>
              </div>
            );
          })()}
        </div>
      </section>

      {/* RODAPÉ DE CONDUÇÃO */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <GlassCapsuleButton
          variant="porcelain"
          size="sm"
          icon={<ArrowLeft className="w-4 h-4" />}
          onClick={onVoltarProducao}
        >
          Voltar ao Passo 2 (Produção &amp; Horas)
        </GlassCapsuleButton>

        <GlassCapsuleButton
          variant="emerald"
          icon={<ArrowRight className="w-4 h-4" />}
          onClick={onAvancarParaConsolidado}
        >
          Próximo Passo 4: Resultado Consolidado dos 6 Líderes
        </GlassCapsuleButton>
      </div>
    </div>
  );
}
