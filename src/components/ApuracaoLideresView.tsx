"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  ClipboardCheck,
  Clock,
  Crown,
  Plus,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  UserPlus,
} from "lucide-react";
import { usePPR } from "@/context/PPRContext";
import { formatHorasDecimais } from "@/services/pprCalculator";
import { formatBRL } from "@/lib/utils";
import { GlassCapsuleButton } from "./ui/glass-capsule-button";
import { InfoTooltip } from "./ui/info-tooltip";

interface ApuracaoLideresViewProps {
  onAbrirFormularioSetor: (setorId: string) => void;
  onAbrirQualidade: () => void;
  onAbrirFontes: () => void;
  onAbrirFechamento: () => void;
}

export function ApuracaoLideresView({
  onAbrirFormularioSetor,
  onAbrirQualidade,
  onAbrirFontes,
  onAbrirFechamento,
}: ApuracaoLideresViewProps) {
  const {
    state,
    resultadosSetores,
    resultadoQualidade,
    resultadoGeral,
    adicionarSetor,
    atualizarSetor,
    atualizarLiderGeral,
    removerSetor,
    adicionarFuncionario,
    atualizarFuncionario,
    removerFuncionario,
    atualizarValorFonteSetor,
  } = usePPR();

  const [expandidoId, setExpandidoId] = useState<string | null>(null);
  const [novoFuncNome, setNovoFuncNome] = useState<Record<string, string>>({});
  const [criandoSetor, setCriandoSetor] = useState(false);
  const [novoSetorNome, setNovoSetorNome] = useState("");
  const [novoLiderNome, setNovoLiderNome] = useState("");
  const [novoQtdEquipe, setNovoQtdEquipe] = useState(12);

  const handleCriarSetor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoSetorNome.trim()) return;
    const id = adicionarSetor(novoSetorNome, novoLiderNome, novoQtdEquipe);
    setNovoSetorNome("");
    setNovoLiderNome("");
    setNovoQtdEquipe(12);
    setCriandoSetor(false);
    setExpandidoId(id);
  };

  const rg = resultadoGeral;
  const rq = resultadoQualidade;

  const tooltipProducaoJuceli = `Média Integrada da Fábrica: Somamos todas as horas efetivas dos ${state.setores.length} setores (${formatHorasDecimais(rg.totalHorasEfetivasPlanta)}) e dividimos pelo total de ${rg.totalFuncionariosPlanta} funcionários = ${formatHorasDecimais(rg.mediaHorasPorFuncPlanta)} por pessoa. Dividido por 220h = ${rg.eficienciaPlantaPct.toFixed(1).replace(".", ",")}% (Tabela Líder Geral: 80% = R$ 1.200,00 | Faixa atual ${rg.faixaAtingidaLabel} = ${formatBRL(rg.premioProducao)}).`;

  const tooltipBonusJuceli = rg.anulouPorMinimo
    ? `Anulado pela Média Geral: A média consolidada da fábrica ficou abaixo do mínimo aceitável em ${rg.fontesQueAnularam.map((f) => f.fonte.nome).join(", ")}.`
    : `Bônus Consolidado: Média das fontes da fábrica somou +${rg.bonusAplicadoPct.toFixed(1).replace(".", ",")}% sobre ${formatBRL(rg.premioProducao)} = +${formatBRL(rg.valorBonusFontes)}.`;

  return (
    <div className="space-y-5">
      {/* GUIA VISUAL DO PASSO 3 */}
      <div className="glow-card p-5 bg-gradient-to-r from-emerald-50/80 via-white to-cyan-50/70 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/30 border-emerald-200 dark:border-emerald-800/60">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white font-heading font-black text-sm flex items-center justify-center shadow-md shrink-0">
              3
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="font-heading font-black text-base text-slate-900 dark:text-white">
                  Passo 3: Conferência Geral — Líder Geral, Qualidade e Setores
                </h2>
                <InfoTooltip
                  title="Tudo consolidado automaticamente!"
                  text="Os valores já vêm prontos do Passo 1 (Formulário de Horas) e do Passo 2 (Avaliação do Gabriel). Passe o mouse ou toque em '?' ao lado de qualquer valor para ver a conta exata."
                />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Horas Extras, Faltas, Atrasos, Saídas e Atestados do Passo 1 já entram aqui automaticamente. Use <strong>&ldquo;Equipe e Conta&rdquo;</strong> apenas se precisar conferir ou fazer ajuste manual.
              </p>
            </div>
          </div>

          <GlassCapsuleButton
            variant="emerald"
            size="sm"
            icon={<CheckCircle2 className="w-4 h-4" />}
            onClick={onAbrirFechamento}
          >
            Fechar Mês Agora
          </GlassCapsuleButton>
        </div>
      </div>

      {/* 1. DESTAQUE EXECUTIVO: LÍDER GERAL (JUCELI — TABELA MAIOR R$ 1.200+) */}
      <section className="glow-card p-5 border-violet-300 dark:border-violet-800/80 bg-gradient-to-br from-violet-50/60 via-white to-indigo-50/50 dark:from-slate-900 dark:via-slate-900 dark:to-violet-950/30 space-y-4">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-3 space-y-1.5">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-heading font-extrabold bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-200 border border-violet-300 dark:border-violet-700">
              <Crown className="w-3.5 h-3.5" />
              LÍDER GERAL • TABELA MAIOR (80% = R$ 1.200)
            </div>
            <div className="flex items-center gap-2">
              <span className="font-heading font-black text-lg text-slate-900 dark:text-white">
                Geral ·
              </span>
              <input
                type="text"
                value={rg.config.liderNome}
                onChange={(e) =>
                  atualizarLiderGeral({ liderNome: e.target.value })
                }
                aria-label="Nome da Líder Geral"
                className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 font-heading font-black text-sm text-slate-900 dark:text-white w-36"
              />
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Acompanha os {state.setores.length} setores ({rg.totalFuncionariosPlanta} pessoas no total)
            </p>
          </div>

          {/* Produção Planta */}
          <div className="lg:col-span-3 rounded-2xl bg-white/90 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-3.5 flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1 text-[11px] font-heading font-bold text-slate-500 dark:text-slate-400">
                <span>Produção Geral (80%)</span>
                <InfoTooltip
                  title="Cálculo da Líder Geral"
                  text={tooltipProducaoJuceli}
                />
              </div>
              <div className="text-xs text-slate-700 dark:text-slate-200 tabular mt-1">
                {formatHorasDecimais(rg.mediaHorasPorFuncPlanta)} / 220h ·{" "}
                <strong>{rg.eficienciaPlantaPct.toFixed(1).replace(".", ",")}%</strong>
              </div>
            </div>
            <div
              className={`font-heading font-black text-base tabular ${
                rg.anulouPorMinimo
                  ? "line-through text-slate-400"
                  : "text-slate-900 dark:text-white"
              }`}
            >
              {formatBRL(rg.premioProducao)}
            </div>
          </div>

          {/* Bônus Consolidado */}
          <div
            className={`lg:col-span-3 rounded-2xl border p-3.5 flex items-center justify-between gap-2 ${
              rg.anulouPorMinimo
                ? "bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800"
                : "bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70"
            }`}
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1 text-[11px] font-heading font-bold text-slate-600 dark:text-slate-300">
                <span>Média Fontes (+{state.tetoBonusFontesPct}%)</span>
                <InfoTooltip
                  title="Média Geral da Fábrica"
                  text={tooltipBonusJuceli}
                />
              </div>
              {rg.anulouPorMinimo ? (
                <div className="text-xs font-heading font-bold text-rose-700 dark:text-rose-300 truncate mt-1">
                  Anulou: {rg.fontesQueAnularam.map((f) => f.fonte.nome).join(", ")}
                </div>
              ) : (
                <div className="text-xs text-slate-700 dark:text-slate-200 tabular mt-1">
                  Bônus:{" "}
                  <strong className="text-emerald-700 dark:text-emerald-400">
                    +{rg.bonusAplicadoPct.toFixed(1).replace(".", ",")}%
                  </strong>
                </div>
              )}
            </div>
            {!rg.anulouPorMinimo && (
              <div className="font-heading font-black text-base tabular text-emerald-700 dark:text-emerald-300 shrink-0">
                +{formatBRL(rg.valorBonusFontes)}
              </div>
            )}
          </div>

          {/* PPR Final Juceli */}
          <div className="lg:col-span-3 text-left lg:text-right">
            <div className="text-[11px] font-heading font-bold text-violet-700 dark:text-violet-300">
              PPR Final · {rg.config.liderNome}
            </div>
            <div
              className={`font-heading font-black text-2xl tabular ${
                rg.anulouPorMinimo
                  ? "text-rose-600 dark:text-rose-400"
                  : "text-violet-800 dark:text-violet-200"
              }`}
            >
              {formatBRL(rg.premioFinal)}
            </div>
          </div>
        </div>

        {/* Pílulas automáticas das médias da planta */}
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <span className="text-[11px] font-heading font-bold text-slate-500 dark:text-slate-400">
            Médias da planta (100% automáticas):
          </span>
          {rg.avaliacoesFontes.map((av) => (
            <span
              key={av.fonte.id}
              className={`px-2.5 py-1 rounded-full text-[11px] font-heading font-bold border tabular ${
                av.status === "anulou"
                  ? "bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-950 dark:text-rose-300 dark:border-rose-800"
                  : av.status === "meta"
                    ? "bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800"
                    : "bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700"
              }`}
            >
              {av.fonte.nome}: {av.valorApurado}
              {av.fonte.unidade} (
              {av.status === "anulou" ? "Zera" : `+${av.bonusGanhoPct}%`})
            </span>
          ))}
        </div>
      </section>

      {/* 2. RESUMO DA QUALIDADE (GABRIEL — AVALIADOR DOS SETORES) */}
      <section className="glow-card p-5 border-cyan-300/70 dark:border-cyan-800/70">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-3 space-y-1">
            <div className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-heading font-extrabold bg-cyan-100 text-cyan-900 dark:bg-cyan-950 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-800">
              <ShieldCheck className="w-3 h-3" />
              LÍDER QUALIDADE • FOCO INVERTIDO
            </div>
            <h3 className="font-heading font-black text-lg text-slate-900 dark:text-white">
              {rq.config.setorNome} · {rq.config.liderNome}
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">
              Retrabalho, Gestão de Quadros e 5S
            </p>
          </div>

          <div className="lg:col-span-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-3.5 flex items-center justify-between gap-2">
            <div>
              <div className="flex items-center gap-1 text-[11px] font-heading font-bold text-slate-500 dark:text-slate-400">
                <span>Índice Qualidade (80%)</span>
                <InfoTooltip
                  title={`Índice Principal de ${rq.config.liderNome}`}
                  text={`Média dos 4 setores ponderada: Retrabalho (${rq.mediaRetrabalhoSetores}%), 5S (${rq.media5SSetores} pts) e Quadros (${rq.mediaQuadrosSetores} pts) = ${rq.indiceQualidadePct.toFixed(1).replace(".", ",")}% (Base R$ 900 em 80%).`}
                />
              </div>
              <div className="text-xs text-slate-700 dark:text-slate-200 tabular mt-1">
                Nota: <strong>{rq.indiceQualidadePct.toFixed(1).replace(".", ",")}%</strong>
              </div>
            </div>
            <div className="font-heading font-black text-base tabular text-slate-900 dark:text-white">
              {formatBRL(rq.premioBaseQualidade)}
            </div>
          </div>

          <div
            className={`lg:col-span-3 rounded-2xl border p-3.5 flex items-center justify-between gap-2 ${
              rq.anulouPorMinimo
                ? "bg-rose-50 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800"
                : "bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70"
            }`}
          >
            <div>
              <div className="text-[11px] font-heading font-bold text-slate-600 dark:text-slate-300">
                Produção + Auditoria Externa
              </div>
              <div className="text-xs tabular mt-1 font-bold text-emerald-700 dark:text-emerald-400">
                {rq.anulouPorMinimo
                  ? `Anulou (${rq.fontesQueAnularam.map((f) => f.fonte.nome).join(", ")})`
                  : `+${rq.bonusAplicadoPct.toFixed(1).replace(".", ",")}%`}
              </div>
            </div>
            {!rq.anulouPorMinimo && (
              <div className="font-heading font-black text-base tabular text-emerald-700 dark:text-emerald-300">
                +{formatBRL(rq.valorBonusFontes)}
              </div>
            )}
          </div>

          <div className="lg:col-span-3 flex flex-row lg:flex-col items-center lg:items-end justify-between gap-2 min-w-0">
            <div className="text-left lg:text-right">
              <div className="text-[11px] font-heading font-bold text-slate-500 dark:text-slate-400">
                PPR Final
              </div>
              <div
                className={`font-heading font-black text-2xl tabular whitespace-nowrap ${
                  rq.anulouPorMinimo
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-emerald-700 dark:text-emerald-300"
                }`}
              >
                {formatBRL(rq.premioFinal)}
              </div>
            </div>

            <button
              type="button"
              onClick={onAbrirQualidade}
              className="h-8 px-3 rounded-xl border border-cyan-300 dark:border-cyan-700 bg-cyan-50 dark:bg-cyan-950/60 text-cyan-900 dark:text-cyan-200 text-xs font-heading font-bold hover:border-cyan-500 flex items-center gap-1.5 cursor-pointer shrink-0 whitespace-nowrap"
            >
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>Editar Passo 2</span>
            </button>
          </div>
        </div>
      </section>

      {/* 3. OS 4 SETORES PRODUTIVOS */}
      <div className="pt-2">
        <h3 className="font-heading font-black text-sm uppercase tracking-wider text-slate-500 dark:text-slate-400 px-1 mb-3">
          Líderes dos Setores Produtivos (Base 80% = R$ 900,00)
        </h3>

        <div className="space-y-4">
          {resultadosSetores.map((res) => {
            const { setor } = res;
            const aberto = expandidoId === setor.id;

            const tooltipProducao = `Origem da Produção: Equipe de ${res.qtdFuncionarios} pessoas (${formatHorasDecimais(res.totalHorasNormais)} normais) + ${formatHorasDecimais(res.totalHorasFormulario)} extras no Passo 1${res.totalHorasDescontos > 0 ? ` − ${formatHorasDecimais(res.totalHorasDescontos)} de descontos` : ""} = ${formatHorasDecimais(res.totalHorasEfetivas)}. Dividido por ${res.qtdFuncionarios} pessoas = ${formatHorasDecimais(res.mediaHorasPorFunc)} por pessoa ÷ ${setor.horasBaseCLT}h = ${res.eficienciaPct.toFixed(1).replace(".", ",")}% (${formatBRL(res.premioProducao)}).`;

            const tooltipFontes = res.anulouPorMinimo
              ? `Motivo da anulação: A(s) fonte(s) ${res.fontesQueAnularam.map((f) => `${f.fonte.nome} (${f.valorApurado}${f.fonte.unidade})`).join(", ")} não atingiram o mínimo aceitável, zerando inclusive o valor da produção.`
              : `Bônus somou +${res.somaBrutaBonusPct.toFixed(1).replace(".", ",")}%${res.tetoAtingido ? ` (limitado ao teto de +${state.tetoBonusFontesPct}%)` : ""} sobre ${formatBRL(res.premioProducao)} = +${formatBRL(res.valorBonusFontes)}.`;

            return (
              <article key={setor.id} className="glow-card overflow-hidden">
                <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
                  {/* Identificação */}
                  <div className="lg:col-span-3 space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-heading font-extrabold bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-800 tabular">
                        Equipe: {res.qtdFuncionarios} pessoas
                      </span>
                    </div>
                    <h4 className="font-heading font-black text-base text-slate-900 dark:text-white leading-snug">
                      {setor.nome}
                    </h4>
                    <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                      <span className="font-medium">Líder:</span>
                      <input
                        type="text"
                        value={setor.liderNome}
                        onChange={(e) =>
                          atualizarSetor(setor.id, { liderNome: e.target.value })
                        }
                        aria-label={`Líder do setor ${setor.nome}`}
                        className="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-heading font-bold text-slate-900 dark:text-white w-32 focus:outline-none focus:border-cyan-500"
                      />
                    </div>
                  </div>

                  {/* Produção */}
                  <div className="lg:col-span-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-3.5 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 text-[11px] font-heading font-bold text-slate-500 dark:text-slate-400">
                        <span>Produção (80% base)</span>
                        <InfoTooltip
                          title="Como saiu este valor?"
                          text={tooltipProducao}
                        />
                      </div>
                      <div className="text-xs text-slate-600 dark:text-slate-300 tabular mt-1">
                        {formatHorasDecimais(res.mediaHorasPorFunc)} /{" "}
                        {setor.horasBaseCLT}h ·{" "}
                        <strong className="text-slate-900 dark:text-white">
                          {res.eficienciaPct.toFixed(1).replace(".", ",")}%
                        </strong>
                      </div>
                    </div>
                    <div
                      className={`text-right tabular font-heading font-black text-base shrink-0 ${
                        res.anulouPorMinimo
                          ? "line-through text-slate-400"
                          : "text-slate-900 dark:text-white"
                      }`}
                    >
                      {formatBRL(res.premioProducao)}
                    </div>
                  </div>

                  {/* Bônus Fontes */}
                  <div
                    className={`lg:col-span-3 rounded-2xl border p-3.5 flex items-center justify-between gap-2 ${
                      res.anulouPorMinimo
                        ? "bg-rose-50/80 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800"
                        : "bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1 text-[11px] font-heading font-bold text-slate-600 dark:text-slate-300">
                        <span>Fontes (teto +{state.tetoBonusFontesPct}%)</span>
                        <InfoTooltip
                          title="Bônus e Trava Mínima"
                          text={tooltipFontes}
                        />
                      </div>
                      {res.anulouPorMinimo ? (
                        <div className="text-xs font-heading font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1 mt-1">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            Anulou:{" "}
                            {res.fontesQueAnularam
                              .map((f) => f.fonte.nome)
                              .join(", ")}
                          </span>
                        </div>
                      ) : (
                        <div className="text-xs text-slate-700 dark:text-slate-200 tabular mt-1">
                          Bônus:{" "}
                          <strong className="text-emerald-700 dark:text-emerald-400">
                            +{res.bonusAplicadoPct.toFixed(1).replace(".", ",")}%
                          </strong>
                        </div>
                      )}
                    </div>

                    {!res.anulouPorMinimo && (
                      <div className="text-right tabular font-heading font-black text-base text-emerald-700 dark:text-emerald-300 shrink-0">
                        +{formatBRL(res.valorBonusFontes)}
                      </div>
                    )}
                  </div>

                  {/* PPR Final + Botões */}
                  <div className="lg:col-span-3 flex flex-row lg:flex-col items-center lg:items-end justify-between gap-2 min-w-0">
                    <div className="text-left lg:text-right">
                      <div className="text-[11px] font-heading font-bold text-slate-500 dark:text-slate-400">
                        PPR Final
                      </div>
                      <div
                        className={`font-heading font-black text-2xl tabular whitespace-nowrap ${
                          res.anulouPorMinimo
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-emerald-700 dark:text-emerald-300"
                        }`}
                      >
                        {formatBRL(res.premioFinal)}
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => onAbrirFormularioSetor(setor.id)}
                        title="Lançar horas no formulário para este setor"
                        className="h-8 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-heading font-bold text-slate-700 dark:text-slate-200 hover:border-cyan-500 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <Clock className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                        <span>+ Horas</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => setExpandidoId(aberto ? null : setor.id)}
                        aria-expanded={aberto}
                        className="h-8 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-900 dark:bg-slate-800 text-white text-xs font-heading font-bold hover:border-cyan-500 flex items-center gap-1 cursor-pointer whitespace-nowrap"
                      >
                        <span>{aberto ? "Ocultar" : "Equipe e Conta"}</span>
                        {aberto ? (
                          <ChevronUp className="w-3.5 h-3.5" />
                        ) : (
                          <ChevronDown className="w-3.5 h-3.5" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                {/* GRADE DAS FONTES DO SETOR */}
                <div className="px-5 pb-5 pt-1 space-y-2">
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
                    {res.avaliacoesFontes.map((av) => {
                      const { fonte } = av;
                      const podeAuto = fonte.origemDados !== "manual";
                      const valorConfig = setor.valoresFontes.find(
                        (vf) => vf.fonteId === fonte.id
                      );

                      const cardTone =
                        av.status === "anulou"
                          ? "border-rose-400 bg-rose-50/90 dark:border-rose-700 dark:bg-rose-950/40"
                          : av.status === "meta"
                            ? "border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30"
                            : "border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900/60";

                      let seloLabel = "Preencha";
                      let origemTexto =
                        "Valor digitado manualmente para este setor.";
                      if (av.usandoAutomatico) {
                        if (fonte.origemDados.startsWith("qualidade_")) {
                          seloLabel = `Qualidade (${rq.config.liderNome})`;
                          origemTexto = `Nota lançada pela Qualidade (${rq.config.liderNome}) no Passo 2.`;
                        } else if (fonte.origemDados === "formulario_he") {
                          seloLabel = "Auto Form.";
                          origemTexto = `Calculado do Passo 1: ${formatHorasDecimais(res.totalHorasFormulario)} extras ÷ ${formatHorasDecimais(res.totalHorasNormais)} normais = ${av.valorApurado}%.`;
                        } else if (fonte.origemDados === "formulario_atrasos") {
                          seloLabel = "Auto Form.";
                          origemTexto = `Calculado do Passo 1: ${res.totalAtrasosFormulario} atraso(s) ÷ (${res.qtdFuncionarios} func. × ${state.diasUteisMes} dias) = ${av.valorApurado}%.`;
                        } else if (fonte.origemDados === "equipe_faltas") {
                          seloLabel = "Auto Equipe";
                          origemTexto = `Calculado da Equipe: ${res.qtdComFaltaTotal} de ${res.qtdFuncionarios} pessoa(s) com falta injustificada = ${av.valorApurado}%.`;
                        }
                      }

                      return (
                        <div
                          key={fonte.id}
                          className={`rounded-2xl border p-2.5 space-y-1.5 ${cardTone}`}
                        >
                          <div className="flex items-center justify-between gap-1">
                            <div className="flex items-center gap-1 min-w-0">
                              <span className="text-[11px] font-heading font-extrabold text-slate-900 dark:text-white truncate">
                                {fonte.nome}
                              </span>
                              <InfoTooltip
                                title={fonte.nome}
                                text={`${origemTexto} Meta (+${fonte.bonusPct}%): ${fonte.direcao === "menor" ? "≤" : "≥"} ${fonte.metaBonus}${fonte.unidade}. Mínimo: ${fonte.direcao === "menor" ? "≤" : "≥"} ${fonte.minimoAceitavel}${fonte.unidade}.`}
                              />
                            </div>
                            <span
                              className={`px-1.5 py-0.5 rounded-full text-[10px] font-heading font-black tabular shrink-0 ${
                                av.status === "anulou"
                                  ? "bg-rose-600 text-white"
                                  : av.status === "meta"
                                    ? "bg-emerald-600 text-white"
                                    : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                              }`}
                            >
                              {av.status === "anulou"
                                ? "ZERA"
                                : av.status === "meta"
                                  ? `+${av.bonusGanhoPct}%`
                                  : "0%"}
                            </span>
                          </div>

                          <div className="flex items-center gap-1">
                            <input
                              type="number"
                              step="0.05"
                              disabled={av.usandoAutomatico}
                              value={
                                av.usandoAutomatico
                                  ? av.valorApurado
                                  : (valorConfig?.valorManual ?? av.valorApurado)
                              }
                              onChange={(e) => {
                                const v = parseFloat(e.target.value);
                                if (!Number.isNaN(v)) {
                                  atualizarValorFonteSetor(setor.id, fonte.id, {
                                    valorManual: Math.max(0, v),
                                    usarAutomatico: false,
                                  });
                                }
                              }}
                              className={`w-full h-8 px-2 rounded-xl border text-xs font-heading font-black tabular focus:outline-none ${
                                av.usandoAutomatico
                                  ? "border-cyan-200 dark:border-cyan-800/70 bg-white/80 dark:bg-slate-900 text-slate-900 dark:text-white cursor-not-allowed"
                                  : "border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                              }`}
                            />
                            <span className="text-[10px] font-bold text-slate-500">
                              {fonte.unidade}
                            </span>
                          </div>

                          <div className="flex items-center justify-between text-[9.5px] text-slate-500 dark:text-slate-400 tabular">
                            <span className="truncate">{seloLabel}</span>
                            {podeAuto && (
                              <button
                                type="button"
                                onClick={() =>
                                  atualizarValorFonteSetor(setor.id, fonte.id, {
                                    usarAutomatico: !av.usandoAutomatico,
                                    valorManual: av.valorApurado,
                                  })
                                }
                                className="underline hover:text-cyan-600 cursor-pointer shrink-0 ml-1"
                              >
                                {av.usandoAutomatico ? "Editar" : "Auto"}
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* DETALHAMENTO EXPANSÍVEL: EQUIPE, FALTAS RÁPIDAS E CONTA */}
                {aberto && (
                  <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-5 space-y-4">
                    {/* Controles rápidos de tamanho da equipe e faltas gerais */}
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                      <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                        <span className="font-heading font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                          Tamanho da Equipe
                          <InfoTooltip
                            title="Total de Pessoas do Setor"
                            text="Número total de funcionários deste setor (ex: 12, 16, 22). Você não precisa cadastrar todos os nomes: quem não estiver na lista abaixo entra automaticamente com 176h normais."
                          />
                        </span>
                        <input
                          type="number"
                          min={1}
                          value={setor.qtdEquipe}
                          onChange={(e) =>
                            atualizarSetor(setor.id, {
                              qtdEquipe: Math.max(1, Number(e.target.value) || 1),
                            })
                          }
                          className="w-20 h-8 px-2 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50/60 dark:bg-slate-800 text-right font-heading font-black tabular text-slate-900 dark:text-white"
                        />
                      </div>

                      <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                        <span className="font-heading font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                          Pessoas c/ Falta (Extras)
                          <InfoTooltip
                            title="Faltas rápidas sem cadastrar nome"
                            text="Se alguém que não está listado nominalmente abaixo teve falta injustificada no mês, informe quantas pessoas aqui."
                          />
                        </span>
                        <input
                          type="number"
                          min={0}
                          value={setor.faltasExtrasSemNome}
                          onChange={(e) =>
                            atualizarSetor(setor.id, {
                              faltasExtrasSemNome: Math.max(
                                0,
                                Number(e.target.value) || 0
                              ),
                            })
                          }
                          className="w-20 h-8 px-2 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50/60 dark:bg-slate-800 text-right font-heading font-black tabular text-slate-900 dark:text-white"
                        />
                      </div>

                      <div className="p-3 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2">
                        <span className="font-heading font-bold text-slate-700 dark:text-slate-200 flex items-center gap-1">
                          Horas Desconto (Extras)
                          <InfoTooltip
                            title="Horas de falta a descontar"
                            text="Total de horas não trabalhadas de pessoas fora da lista nominal (ex: 8h por 1 dia de falta)."
                          />
                        </span>
                        <input
                          type="number"
                          min={0}
                          step="0.5"
                          value={setor.horasDescontoExtrasSemNome}
                          onChange={(e) =>
                            atualizarSetor(setor.id, {
                              horasDescontoExtrasSemNome: Math.max(
                                0,
                                Number(e.target.value) || 0
                              ),
                            })
                          }
                          className="w-20 h-8 px-2 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50/60 dark:bg-slate-800 text-right font-heading font-black tabular text-slate-900 dark:text-white"
                        />
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs tabular text-slate-600 dark:text-slate-300">
                      <div>
                        Memória da conta:{" "}
                        <strong className="text-slate-900 dark:text-white">
                          ({formatHorasDecimais(res.totalHorasNormais)} normais +{" "}
                          {formatHorasDecimais(res.totalHorasFormulario)}{" "}
                          formulário
                          {res.totalHorasDescontos > 0
                            ? ` − ${formatHorasDecimais(res.totalHorasDescontos)} desc.`
                            : ""}
                          ) ÷ {res.qtdFuncionarios} pessoas ={" "}
                          {formatHorasDecimais(res.mediaHorasPorFunc)}
                        </strong>{" "}
                        ÷ {setor.horasBaseCLT}h ={" "}
                        <strong className="text-cyan-700 dark:text-cyan-300">
                          {res.eficienciaPct.toFixed(2).replace(".", ",")}%
                        </strong>
                      </div>

                      {state.setores.length > 1 && (
                        <button
                          type="button"
                          onClick={() => removerSetor(setor.id)}
                          className="text-rose-600 dark:text-rose-400 font-heading font-bold hover:underline flex items-center gap-1 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          Remover setor
                        </button>
                      )}
                    </div>

                    <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto custom-scrollbar bg-white dark:bg-slate-900">
                      <table className="w-full min-w-[640px] text-xs text-left">
                        <thead className="bg-slate-900 text-white font-heading uppercase text-[10px]">
                          <tr>
                            <th className="py-2.5 px-3">Funcionário</th>
                            <th className="py-2.5 px-3 text-right">Normais (h)</th>
                            <th className="py-2.5 px-3 text-right">H. Extras (h)</th>
                            <th className="py-2.5 px-3 text-right">Desc. Passo 1</th>
                            <th className="py-2.5 px-3 text-right">Ajuste Manual (h)</th>
                            <th className="py-2.5 px-3 text-center">Falta injust.</th>
                            <th className="py-2.5 px-3 text-right">Total (h)</th>
                            <th className="py-2.5 px-3 w-10" />
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                          {res.detalhesFuncionarios.map((det) => (
                            <tr key={det.funcionario.id}>
                              <td className="py-2 px-3 font-semibold text-slate-900 dark:text-white">
                                <span>{det.funcionario.nome}</span>
                                {det.minutosAtrasoFormulario > 0 && (
                                  <span className="ml-2 px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 text-[10px] font-bold tabular">
                                    {det.minutosAtrasoFormulario}m atraso/saída
                                  </span>
                                )}
                                {det.horasAtestado > 0 && (
                                  <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-indigo-100 text-indigo-800 dark:bg-indigo-950 dark:text-indigo-300 text-[10px] font-bold tabular">
                                    Atestado {formatHorasDecimais(det.horasAtestado)}
                                  </span>
                                )}
                              </td>
                              <td className="py-2 px-3 text-right">
                                <input
                                  type="number"
                                  value={det.funcionario.horasNormaisMes}
                                  onChange={(e) =>
                                    atualizarFuncionario(det.funcionario.id, {
                                      horasNormaisMes: Math.max(
                                        0,
                                        Number(e.target.value) || 0
                                      ),
                                    })
                                  }
                                  className="w-20 h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-right tabular text-xs font-semibold text-slate-900 dark:text-white"
                                />
                              </td>
                              <td className="py-2 px-3 text-right tabular font-bold text-cyan-700 dark:text-cyan-300">
                                +{formatHorasDecimais(det.horasFormulario)}
                              </td>
                              <td className="py-2 px-3 text-right tabular font-bold text-rose-600 dark:text-rose-400">
                                {det.horasDescontoFormulario > 0
                                  ? `-${formatHorasDecimais(det.horasDescontoFormulario)}`
                                  : "0,0h"}
                              </td>
                              <td className="py-2 px-3 text-right">
                                <input
                                  type="number"
                                  step="0.5"
                                  value={det.funcionario.horasDescontoManual}
                                  onChange={(e) =>
                                    atualizarFuncionario(det.funcionario.id, {
                                      horasDescontoManual: Math.max(
                                        0,
                                        Number(e.target.value) || 0
                                      ),
                                    })
                                  }
                                  className="w-20 h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-right tabular text-xs font-semibold text-slate-900 dark:text-white"
                                />
                              </td>
                              <td className="py-2 px-3 text-center">
                                <div className="inline-flex items-center gap-1.5">
                                  <input
                                    type="checkbox"
                                    checked={
                                      det.funcionario.teveFaltaInjustificada ||
                                      det.qtdFaltasInjustificadasForm > 0
                                    }
                                    disabled={
                                      det.qtdFaltasInjustificadasForm > 0 &&
                                      !det.funcionario.teveFaltaInjustificada
                                    }
                                    onChange={(e) =>
                                      atualizarFuncionario(det.funcionario.id, {
                                        teveFaltaInjustificada:
                                          e.target.checked,
                                      })
                                    }
                                    aria-label={`Falta injustificada de ${det.funcionario.nome}`}
                                    className="w-4 h-4 accent-cyan-600 cursor-pointer disabled:opacity-60"
                                  />
                                  {det.qtdFaltasInjustificadasForm > 0 && (
                                    <span className="px-1.5 py-0.5 rounded-full bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 text-[9px] font-bold">
                                      Passo 1
                                    </span>
                                  )}
                                </div>
                              </td>
                              <td className="py-2 px-3 text-right tabular font-heading font-black text-slate-900 dark:text-white">
                                {formatHorasDecimais(det.horasEfetivas)}
                              </td>
                              <td className="py-2 px-3 text-right">
                                <button
                                  type="button"
                                  onClick={() =>
                                    removerFuncionario(det.funcionario.id)
                                  }
                                  aria-label={`Remover ${det.funcionario.nome}`}
                                  className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          ))}

                          {res.qtdNaoListados > 0 && (
                            <tr className="bg-slate-50/90 dark:bg-slate-950/60 text-slate-600 dark:text-slate-300 italic">
                              <td className="py-2.5 px-3">
                                Demais colaboradores da equipe ({res.qtdNaoListados}{" "}
                                pessoas × {setor.horasNormaisPadrao}h)
                              </td>
                              <td className="py-2.5 px-3 text-right tabular font-semibold">
                                {formatHorasDecimais(
                                  res.qtdNaoListados * setor.horasNormaisPadrao
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-right tabular">
                                +0,0h
                              </td>
                              <td className="py-2.5 px-3 text-right tabular">
                                0,0h
                              </td>
                              <td className="py-2.5 px-3 text-right tabular">
                                {formatHorasDecimais(
                                  setor.horasDescontoExtrasSemNome || 0
                                )}
                              </td>
                              <td className="py-2.5 px-3 text-center tabular">
                                {setor.faltasExtrasSemNome || 0} falta(s)
                              </td>
                              <td className="py-2.5 px-3 text-right tabular font-bold">
                                {formatHorasDecimais(
                                  Math.max(
                                    0,
                                    res.qtdNaoListados *
                                      setor.horasNormaisPadrao -
                                      (setor.horasDescontoExtrasSemNome || 0)
                                  )
                                )}
                              </td>
                              <td />
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        const nome = novoFuncNome[setor.id]?.trim();
                        if (!nome) return;
                        adicionarFuncionario(setor.id, nome);
                        setNovoFuncNome((prev) => ({
                          ...prev,
                          [setor.id]: "",
                        }));
                      }}
                      className="flex items-center gap-2 max-w-sm"
                    >
                      <input
                        type="text"
                        value={novoFuncNome[setor.id] ?? ""}
                        onChange={(e) =>
                          setNovoFuncNome((prev) => ({
                            ...prev,
                            [setor.id]: e.target.value,
                          }))
                        }
                        placeholder="Cadastrar nome na equipe..."
                        className="flex-1 h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                      />
                      <button
                        type="submit"
                        className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-heading font-bold text-slate-800 dark:text-slate-100 hover:border-cyan-500 flex items-center gap-1.5 cursor-pointer"
                      >
                        <UserPlus className="w-3.5 h-3.5 text-cyan-600" />
                        Adicionar
                      </button>
                    </form>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      </div>

      {/* ADICIONAR SETOR */}
      {criandoSetor ? (
        <form
          onSubmit={handleCriarSetor}
          className="glow-card p-4 flex flex-wrap items-center gap-3 text-xs"
        >
          <input
            type="text"
            value={novoSetorNome}
            onChange={(e) => setNovoSetorNome(e.target.value)}
            placeholder="Nome do setor"
            required
            className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex-1 min-w-[180px] text-slate-900 dark:text-white"
            autoFocus
          />
          <input
            type="text"
            value={novoLiderNome}
            onChange={(e) => setNovoLiderNome(e.target.value)}
            placeholder="Nome do líder"
            required
            className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 w-40 text-slate-900 dark:text-white"
          />
          <input
            type="number"
            min={1}
            value={novoQtdEquipe}
            onChange={(e) => setNovoQtdEquipe(Number(e.target.value) || 1)}
            placeholder="Pessoas"
            className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 w-24 tabular text-slate-900 dark:text-white"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCriandoSetor(false)}
              className="h-10 px-3 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer font-bold"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="h-10 px-4 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-heading font-bold cursor-pointer"
            >
              Salvar setor
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setCriandoSetor(true)}
          className="w-full h-11 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 text-xs font-heading font-bold text-slate-600 dark:text-slate-300 hover:text-cyan-700 dark:hover:text-cyan-300 hover:border-cyan-500 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4" />
          Adicionar novo setor produtivo
        </button>
      )}

      {/* RODAPÉ DE CONDUÇÃO */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-4">
          <button
            type="button"
            onClick={onAbrirQualidade}
            className="text-xs font-heading font-bold text-slate-600 dark:text-slate-300 hover:text-cyan-600 flex items-center gap-1 cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Voltar ao Passo 2 (Qualidade)</span>
          </button>

          <button
            type="button"
            onClick={onAbrirFontes}
            className="text-xs font-heading font-bold text-violet-700 dark:text-violet-400 hover:underline flex items-center gap-1 cursor-pointer"
          >
            <SlidersHorizontal className="w-3.5 h-3.5" />
            <span>Ajustar Regras, Fontes ou Tabelas</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <GlassCapsuleButton
          variant="emerald"
          icon={<CheckCircle2 className="w-4 h-4" />}
          onClick={onAbrirFechamento}
        >
          Finalizar: Fechar Mês &amp; Baixar Planilha
        </GlassCapsuleButton>
      </div>
    </div>
  );
}
