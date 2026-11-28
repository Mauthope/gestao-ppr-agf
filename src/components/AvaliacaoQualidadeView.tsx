"use client";

import React from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  ClipboardCheck,
  ShieldCheck,
} from "lucide-react";
import { usePPR } from "@/context/PPRContext";
import { formatBRL } from "@/lib/utils";
import { GlassCapsuleButton } from "./ui/glass-capsule-button";
import { InfoTooltip } from "./ui/info-tooltip";

interface AvaliacaoQualidadeViewProps {
  onVoltarFormulario: () => void;
  onAvancarParaLideres: () => void;
}

export function AvaliacaoQualidadeView({
  onVoltarFormulario,
  onAvancarParaLideres,
}: AvaliacaoQualidadeViewProps) {
  const {
    state,
    resultadosSetores,
    resultadoQualidade,
    atualizarAvaliacaoQualidadeSetor,
    atualizarLiderQualidade,
  } = usePPR();

  const fqRetrabalho = state.fontes.find(
    (f) => f.origemDados === "qualidade_retrabalho"
  );
  const fqQuadros = state.fontes.find(
    (f) => f.origemDados === "qualidade_quadros"
  );
  const fq5S = state.fontes.find((f) => f.origemDados === "qualidade_5s");

  const kq = resultadoQualidade;
  const cfg = kq.config;

  const tooltipIndiceGabriel = `Foco Invertido da Qualidade: Calculamos a média dos 4 setores em Retrabalho (${kq.mediaRetrabalhoSetores}% → equiv. ${kq.notaRetrabalhoEquiv}%), 5S (${kq.media5SSetores} pts → equiv. ${kq.nota5SEquiv}%) e Gestão de Quadros (${kq.mediaQuadrosSetores} pts → equiv. ${kq.notaQuadrosEquiv}%). Ponderando ${cfg.pesoRetrabalho}% Retrabalho + ${cfg.peso5S}% 5S + ${cfg.pesoQuadros}% Quadros = ${kq.indiceQualidadePct.toFixed(1).replace(".", ",")}% (Faixa ${kq.faixaAtingidaLabel} = ${formatBRL(kq.premioBaseQualidade)}).`;

  const tooltipBonusGabriel = kq.anulouPorMinimo
    ? `Prêmio Anulado: Falhou o mínimo aceitável em ${kq.fontesQueAnularam.map((f) => f.fonte.nome).join(", ")}, zerando inclusive o valor principal.`
    : `Bônus de +${kq.bonusAplicadoPct.toFixed(1).replace(".", ",")}% sobre ${formatBRL(kq.premioBaseQualidade)} = +${formatBRL(kq.valorBonusFontes)}.`;

  return (
    <div className="space-y-6">
      {/* GUIA VISUAL DO PASSO 2 */}
      <div className="glow-card p-5 bg-gradient-to-r from-amber-50/90 via-white to-cyan-50/80 dark:from-slate-900 dark:via-slate-900 dark:to-amber-950/30 border-amber-200 dark:border-amber-800/60">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 font-heading font-black text-sm flex items-center justify-center shadow-md shrink-0">
              2
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="font-heading font-black text-base text-slate-900 dark:text-white">
                  Passo 2: Avaliação da Qualidade ({cfg.liderNome}) nos 4 Setores
                </h2>
                <InfoTooltip
                  title="Como funciona a etapa do Gabriel?"
                  text="Como a Qualidade avalia os demais setores, preencha abaixo o Retrabalho, a Gestão de Quadros e o 5S de cada setor. Esses números já alimentam automaticamente os 4 líderes de setor, a Líder Geral e o próprio PPR do Gabriel."
                />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Digite as notas dos 4 setores na tabela abaixo e confira logo em seguida o cálculo específico do líder da Qualidade.
              </p>
            </div>
          </div>

          <GlassCapsuleButton
            variant="primary"
            size="sm"
            icon={<ArrowRight className="w-4 h-4" />}
            onClick={onAvancarParaLideres}
          >
            Ir para o Passo 3
          </GlassCapsuleButton>
        </div>
      </div>

      {/* BLOCO 1: AVALIAÇÃO DOS 4 SETORES PELO GABRIEL */}
      <section className="glow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 flex items-center justify-center">
              <ClipboardCheck className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
                Notas Aplicadas pela Qualidade em Cada Setor
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Verde = bateu a meta de bônus • Cinza = dentro do mínimo • Vermelho = abaixo do mínimo (zera o setor)
              </p>
            </div>
          </div>
        </div>

        <div className="w-full overflow-x-auto custom-scrollbar">
          <table className="w-full min-w-[720px] text-xs text-left">
            <thead className="bg-slate-900 text-white font-heading uppercase text-[10px]">
              <tr>
                <th className="py-3 px-4">Setor · Líder</th>
                <th className="py-3 px-3">
                  <span className="inline-flex items-center gap-1">
                    1. Retrabalho Interno (%)
                    <InfoTooltip
                      title="Qualidade / Retrabalho do Setor"
                      text={`Percentual de retrabalho/perdas do setor no mês. Meta bônus: ≤ ${fqRetrabalho?.metaBonus ?? 2.2}%. Mínimo aceitável: ≤ ${fqRetrabalho?.minimoAceitavel ?? 3.5}%.`}
                    />
                  </span>
                </th>
                <th className="py-3 px-3">
                  <span className="inline-flex items-center gap-1">
                    2. Gestão de Quadros (0–100)
                    <InfoTooltip
                      title="Gestão à Vista / Quadro de Metas"
                      text={`Nota de atualização do quadro de metas, acompanhamento diário e planos de ação. Meta bônus: ≥ ${fqQuadros?.metaBonus ?? 90} pts. Mínimo: ≥ ${fqQuadros?.minimoAceitavel ?? 75} pts.`}
                    />
                  </span>
                </th>
                <th className="py-3 px-3">
                  <span className="inline-flex items-center gap-1">
                    3. Auditoria 5S (0–100)
                    <InfoTooltip
                      title="Organização & 5S do Setor"
                      text={`Nota da auditoria 5S aplicada pela Qualidade. Meta bônus: ≥ ${fq5S?.metaBonus ?? 90} pts. Mínimo: ≥ ${fq5S?.minimoAceitavel ?? 75} pts.`}
                      align="right"
                    />
                  </span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {resultadosSetores.map(({ setor, qtdFuncionarios }) => {
                const av = setor.avaliacaoQualidade;
                const retStatus =
                  av.retrabalhoPct > (fqRetrabalho?.minimoAceitavel ?? 3.5)
                    ? "anulou"
                    : av.retrabalhoPct <= (fqRetrabalho?.metaBonus ?? 2.2)
                      ? "meta"
                      : "ok";
                const quaStatus =
                  av.gestaoQuadrosPts < (fqQuadros?.minimoAceitavel ?? 75)
                    ? "anulou"
                    : av.gestaoQuadrosPts >= (fqQuadros?.metaBonus ?? 90)
                      ? "meta"
                      : "ok";
                const s5Status =
                  av.organizacao5sPts < (fq5S?.minimoAceitavel ?? 75)
                    ? "anulou"
                    : av.organizacao5sPts >= (fq5S?.metaBonus ?? 90)
                      ? "meta"
                      : "ok";

                const inputClass = (st: "anulou" | "meta" | "ok") =>
                  st === "anulou"
                    ? "border-rose-400 bg-rose-50 dark:border-rose-700 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200"
                    : st === "meta"
                      ? "border-emerald-300 bg-emerald-50/70 dark:border-emerald-700 dark:bg-emerald-950/30 text-slate-900 dark:text-white"
                      : "border-amber-300 bg-amber-50/70 dark:border-amber-700 dark:bg-slate-800 text-slate-900 dark:text-white";

                return (
                  <tr
                    key={setor.id}
                    className="bg-white dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-800/40"
                  >
                    <td className="py-3 px-4">
                      <div className="font-heading font-black text-sm text-slate-900 dark:text-white">
                        {setor.nome}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400">
                        Líder: <strong>{setor.liderNome}</strong> •{" "}
                        {qtdFuncionarios} pessoas
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step="0.05"
                          min={0}
                          value={av.retrabalhoPct}
                          onChange={(e) => {
                            const v = parseFloat(e.target.value);
                            if (!Number.isNaN(v)) {
                              atualizarAvaliacaoQualidadeSetor(setor.id, {
                                retrabalhoPct: Math.max(0, v),
                              });
                            }
                          }}
                          className={`w-24 h-9 px-2.5 rounded-xl border font-heading font-black tabular text-right focus:outline-none focus:border-cyan-500 ${inputClass(retStatus)}`}
                        />
                        <span className="text-slate-500 font-bold">%</span>
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step="1"
                          min={0}
                          max={100}
                          value={av.gestaoQuadrosPts}
                          onChange={(e) => {
                            const v = parseFloat(e.target.value);
                            if (!Number.isNaN(v)) {
                              atualizarAvaliacaoQualidadeSetor(setor.id, {
                                gestaoQuadrosPts: Math.max(0, Math.min(100, v)),
                              });
                            }
                          }}
                          className={`w-24 h-9 px-2.5 rounded-xl border font-heading font-black tabular text-right focus:outline-none focus:border-cyan-500 ${inputClass(quaStatus)}`}
                        />
                        <span className="text-slate-500 font-bold">pts</span>
                      </div>
                    </td>

                    <td className="py-3 px-3">
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step="1"
                          min={0}
                          max={100}
                          value={av.organizacao5sPts}
                          onChange={(e) => {
                            const v = parseFloat(e.target.value);
                            if (!Number.isNaN(v)) {
                              atualizarAvaliacaoQualidadeSetor(setor.id, {
                                organizacao5sPts: Math.max(0, Math.min(100, v)),
                              });
                            }
                          }}
                          className={`w-24 h-9 px-2.5 rounded-xl border font-heading font-black tabular text-right focus:outline-none focus:border-cyan-500 ${inputClass(s5Status)}`}
                        />
                        <span className="text-slate-500 font-bold">pts</span>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot className="bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800 font-heading font-bold">
              <tr>
                <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                  MÉDIA CONSOLIDADA DA FÁBRICA (alimenta {cfg.liderNome} e{" "}
                  {state.liderGeral.liderNome}):
                </td>
                <td className="py-3 px-3 tabular text-cyan-700 dark:text-cyan-300 font-black">
                  {kq.mediaRetrabalhoSetores.toFixed(2).replace(".", ",")}%
                </td>
                <td className="py-3 px-3 tabular text-cyan-700 dark:text-cyan-300 font-black">
                  {kq.mediaQuadrosSetores.toFixed(1).replace(".", ",")} pts
                </td>
                <td className="py-3 px-3 tabular text-cyan-700 dark:text-cyan-300 font-black">
                  {kq.media5SSetores.toFixed(1).replace(".", ",")} pts
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* BLOCO 2: PPR DO PRÓPRIO LÍDER DA QUALIDADE (GABRIEL — FOCO INVERTIDO 80/20) */}
      <section className="glow-card p-5 sm:p-6 space-y-5 border-cyan-300/70 dark:border-cyan-800/70">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center pb-4 border-b border-slate-200 dark:border-slate-800">
          <div className="lg:col-span-4 space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-heading font-extrabold bg-cyan-100 text-cyan-900 dark:bg-cyan-950 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-800">
              <ShieldCheck className="w-3.5 h-3.5" />
              PPR DA QUALIDADE • FOCO INVERTIDO (80% QUALIDADE / +20% METAS)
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
              80% vem de Retrabalho ({cfg.pesoRetrabalho}%), 5S ({cfg.peso5S}%) e Quadros ({cfg.pesoQuadros}%)
            </p>
          </div>

          {/* Índice Principal de Qualidade */}
          <div className="lg:col-span-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-3.5 flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1 text-[11px] font-heading font-bold text-slate-500 dark:text-slate-400">
                <span>Índice Qualidade (80%)</span>
                <InfoTooltip
                  title="Como é calculado o principal do Gabriel?"
                  text={tooltipIndiceGabriel}
                />
              </div>
              <div className="text-xs text-slate-700 dark:text-slate-200 tabular mt-1">
                Nota: <strong>{kq.indiceQualidadePct.toFixed(1).replace(".", ",")}%</strong>{" "}
                (Faixa {kq.faixaAtingidaLabel})
              </div>
            </div>
            <div
              className={`font-heading font-black text-base tabular ${
                kq.anulouPorMinimo
                  ? "line-through text-slate-400"
                  : "text-slate-900 dark:text-white"
              }`}
            >
              {formatBRL(kq.premioBaseQualidade)}
            </div>
          </div>

          {/* Bônus +20% e Travas */}
          <div
            className={`lg:col-span-3 rounded-2xl border p-3.5 flex items-center justify-between gap-2 ${
              kq.anulouPorMinimo
                ? "bg-rose-50/80 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800"
                : "bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70"
            }`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-[11px] font-heading font-bold text-slate-600 dark:text-slate-300">
                <span>Bônus &amp; Travas (+{state.tetoBonusFontesPct}%)</span>
                <InfoTooltip title="Metas de Bônus do Gabriel" text={tooltipBonusGabriel} />
              </div>
              {kq.anulouPorMinimo ? (
                <div className="text-xs font-heading font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1 mt-1">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span className="truncate">
                    Anulou: {kq.fontesQueAnularam.map((f) => f.fonte.nome).join(", ")}
                  </span>
                </div>
              ) : (
                <div className="text-xs text-slate-700 dark:text-slate-200 tabular mt-1">
                  Bônus:{" "}
                  <strong className="text-emerald-700 dark:text-emerald-400">
                    +{kq.bonusAplicadoPct.toFixed(1).replace(".", ",")}%
                  </strong>
                </div>
              )}
            </div>
            {!kq.anulouPorMinimo && (
              <div className="font-heading font-black text-base tabular text-emerald-700 dark:text-emerald-300 shrink-0">
                +{formatBRL(kq.valorBonusFontes)}
              </div>
            )}
          </div>

          {/* PPR Final do Gabriel */}
          <div className="lg:col-span-2 text-left lg:text-right">
            <div className="text-[11px] font-heading font-bold text-slate-500 dark:text-slate-400 flex items-center lg:justify-end gap-1">
              <Award className="w-3.5 h-3.5 text-emerald-600" />
              <span>PPR {cfg.liderNome}</span>
            </div>
            <div
              className={`font-heading font-black text-2xl tabular ${
                kq.anulouPorMinimo
                  ? "text-rose-600 dark:text-rose-400"
                  : "text-emerald-700 dark:text-emerald-300"
              }`}
            >
              {formatBRL(kq.premioFinal)}
            </div>
          </div>
        </div>

        {/* OS 4 INDICADORES COMPLEMENTARES (+20%) DO GABRIEL */}
        <div className="space-y-2.5">
          <div className="text-xs font-heading font-bold text-slate-700 dark:text-slate-200">
            Indicadores de Bônus (+20%) e Auditoria Externa do {cfg.liderNome}:
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
            {/* 1. Produção Média da Fábrica (Auto) */}
            <div className="rounded-2xl border border-cyan-200 dark:border-cyan-800 bg-cyan-50/50 dark:bg-cyan-950/30 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-1">
                <span className="font-heading font-extrabold text-slate-900 dark:text-white flex items-center gap-1">
                  Produção Fábrica
                  <InfoTooltip
                    title="Vínculo com a Produção"
                    text="Vem automaticamente da média das 62 pessoas dos 4 setores. Garante que a Qualidade caminhe junto com o ritmo da fábrica."
                  />
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-heading font-black bg-cyan-100 text-cyan-900 dark:bg-cyan-900 dark:text-cyan-200">
                  Auto
                </span>
              </div>
              <div className="h-9 px-3 rounded-xl border border-cyan-200 dark:border-cyan-800 bg-white/80 dark:bg-slate-900 flex items-center justify-between font-heading font-black tabular text-cyan-900 dark:text-cyan-200">
                <span>{kq.producaoMediaFabricaPct.toFixed(1).replace(".", ",")}%</span>
                <span className="text-[10px] text-emerald-600 dark:text-emerald-400">
                  {kq.avaliacoesFontes[0]?.status === "anulou"
                    ? "ZEROU"
                    : `+${kq.avaliacoesFontes[0]?.bonusGanhoPct ?? 0}%`}
                </span>
              </div>
              <div className="text-[10px] text-slate-500 tabular">
                Meta ≥ {cfg.metaProducaoFabricaPct}% · Mín ≥ {cfg.minProducaoFabricaPct}%
              </div>
            </div>

            {/* 2. Reclamação / Devolução de Cliente Externo */}
            <div className="rounded-2xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/40 dark:bg-slate-900/70 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-1">
                <span className="font-heading font-extrabold text-slate-900 dark:text-white flex items-center gap-1">
                  Reclamação Cliente
                  <InfoTooltip
                    title="Trava Anti-Conflito (Cliente Final)"
                    text="Percentual de pedidos/lotes com devolução ou reclamação externa no mês. Impede notas internas artificiais: se passar defeito para o cliente acima do mínimo, zera o prêmio."
                  />
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-heading font-black bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300">
                  Preencha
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
                  className="w-full h-9 px-2.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-800 font-heading font-black tabular text-slate-900 dark:text-white"
                />
                <span className="font-bold text-slate-500">%</span>
              </div>
              <div className="flex justify-between text-[10px] text-slate-500 tabular">
                <span>
                  Meta ≤ {cfg.metaReclamacaoPct}% · Mín ≤ {cfg.minReclamacaoPct}%
                </span>
                <strong className="text-emerald-700 dark:text-emerald-400">
                  {kq.avaliacoesFontes[1]?.status === "anulou"
                    ? "ZEROU"
                    : `+${kq.avaliacoesFontes[1]?.bonusGanhoPct ?? 0}%`}
                </strong>
              </div>
            </div>

            {/* 3. Auditorias & RNCs em Dia */}
            <div className="rounded-2xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/40 dark:bg-slate-900/70 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-1">
                <span className="font-heading font-extrabold text-slate-900 dark:text-white flex items-center gap-1">
                  Auditorias em Dia
                  <InfoTooltip
                    title="Rotina de Auditoria 5S, Quadros e RNC"
                    text="Percentual das auditorias semanais dos 4 setores e tratativas de RNC realizadas dentro do prazo no mês."
                  />
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-heading font-black bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300">
                  Preencha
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
                  className="w-full h-9 px-2.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-800 font-heading font-black tabular text-slate-900 dark:text-white"
                />
                <span className="font-bold text-slate-500">%</span>
              </div>
              <div className="flex justify-between text-[10px] text-slate-500 tabular">
                <span>
                  Meta {cfg.metaAuditoriasPct}% · Mín ≥ {cfg.minAuditoriasPct}%
                </span>
                <strong className="text-emerald-700 dark:text-emerald-400">
                  {kq.avaliacoesFontes[2]?.status === "anulou"
                    ? "ZEROU"
                    : `+${kq.avaliacoesFontes[2]?.bonusGanhoPct ?? 0}%`}
                </strong>
              </div>
            </div>

            {/* 4. Assiduidade Pessoal */}
            <div className="rounded-2xl border border-amber-200 dark:border-amber-800/70 bg-amber-50/40 dark:bg-slate-900/70 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-1">
                <span className="font-heading font-extrabold text-slate-900 dark:text-white flex items-center gap-1">
                  Faltas / Atrasos Dele
                  <InfoTooltip
                    title="Assiduidade do Líder de Qualidade"
                    text="Percentual de faltas ou atrasos injustificados do próprio líder de Qualidade no mês (0% garante o bônus)."
                    align="right"
                  />
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-heading font-black bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300">
                  Preencha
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
                  className="w-full h-9 px-2.5 rounded-xl border border-amber-300 dark:border-amber-700 bg-white dark:bg-slate-800 font-heading font-black tabular text-slate-900 dark:text-white"
                />
                <span className="font-bold text-slate-500">%</span>
              </div>
              <div className="flex justify-between text-[10px] text-slate-500 tabular">
                <span>
                  Meta {cfg.metaAssiduidadePct}% · Mín ≤ {cfg.minAssiduidadePct}%
                </span>
                <strong className="text-emerald-700 dark:text-emerald-400">
                  {kq.avaliacoesFontes[3]?.status === "anulou"
                    ? "ZEROU"
                    : `+${kq.avaliacoesFontes[3]?.bonusGanhoPct ?? 0}%`}
                </strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* RODAPÉ DE CONDUÇÃO */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <GlassCapsuleButton
          variant="porcelain"
          size="sm"
          icon={<ArrowLeft className="w-4 h-4" />}
          onClick={onVoltarFormulario}
        >
          Voltar ao Passo 1 (Formulário)
        </GlassCapsuleButton>

        <GlassCapsuleButton
          variant="cyan"
          icon={<ArrowRight className="w-4 h-4" />}
          onClick={onAvancarParaLideres}
        >
          Próximo Passo: Ver Resultado dos 6 Líderes
        </GlassCapsuleButton>
      </div>
    </div>
  );
}
