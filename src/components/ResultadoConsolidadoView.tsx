"use client";

import React, { useMemo, useState } from "react";
import Image from "next/image";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Crown,
  Download,
  FileSpreadsheet,
  Printer,
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { usePPR } from "@/context/PPRContext";
import { formatHorasDecimais } from "@/services/pprCalculator";
import { formatBRL } from "@/lib/utils";
import type { AvaliacaoFonteResultado } from "@/types/ppr";
import { GlassCapsuleButton } from "./ui/glass-capsule-button";

interface ResultadoConsolidadoViewProps {
  onVoltarLideres: () => void;
  onAbrirFechamento: () => void;
}

interface BeneficiarioConsolidado {
  id: string;
  perfilLabel: string;
  perfilBadgeClass: string;
  beneficiarioNome: string;
  areaNome: string;
  equipeResumo: string;
  indiceLabel: string;
  indicePct: number;
  faixaLabel: string;
  formulaMemoria: string;
  premioBase: number;
  somaBrutaBonusPct: number;
  bonusAplicadoPct: number;
  tetoAtingido: boolean;
  valorBonus: number;
  anulouPorMinimo: boolean;
  motivoAnulacao: string;
  premioFinal: number;
  avaliacoesFontes: AvaliacaoFonteResultado[];
}

export function ResultadoConsolidadoView({
  onVoltarLideres,
  onAbrirFechamento,
}: ResultadoConsolidadoViewProps) {
  const {
    state,
    resultadosSetores,
    resultadoQualidade,
    resultadoGeral,
    totalFolhaMes,
    exportarConsolidadoDetalhadoCSV,
  } = usePPR();

  const [expandidos, setExpandidos] = useState<Record<string, boolean>>({});
  const [filtroSetorColab, setFiltroSetorColab] = useState<string>("todos");
  const [buscaColab, setBuscaColab] = useState("");

  const beneficiarios: BeneficiarioConsolidado[] = useMemo(() => {
    const lista: BeneficiarioConsolidado[] = [
      {
        id: "lider_geral",
        perfilLabel: "Líder Geral",
        perfilBadgeClass:
          "bg-violet-100 text-violet-900 border-violet-300 dark:bg-violet-950/60 dark:text-violet-200 dark:border-violet-700",
        beneficiarioNome: resultadoGeral.config.liderNome,
        areaNome: "Coordenação Geral (Planta)",
        equipeResumo: `${resultadoGeral.totalFuncionariosPlanta} pessoas`,
        indiceLabel: `${formatHorasDecimais(resultadoGeral.mediaHorasPorFuncPlanta)} / 220h`,
        indicePct: resultadoGeral.eficienciaPlantaPct,
        faixaLabel: resultadoGeral.faixaAtingidaLabel,
        formulaMemoria: `(${formatHorasDecimais(resultadoGeral.totalHorasNormaisPlanta)} normais + ${formatHorasDecimais(resultadoGeral.totalHorasFormularioPlanta)} extras − ${formatHorasDecimais(resultadoGeral.totalHorasDescontosPlanta)} descontos) ÷ ${resultadoGeral.totalFuncionariosPlanta} pessoas = ${formatHorasDecimais(resultadoGeral.mediaHorasPorFuncPlanta)} ÷ 220h = ${resultadoGeral.eficienciaPlantaPct.toFixed(2).replace(".", ",")}% (Tabela Líder Geral: Faixa ${resultadoGeral.faixaAtingidaLabel}).`,
        premioBase: resultadoGeral.premioProducao,
        somaBrutaBonusPct: resultadoGeral.somaBrutaBonusPct,
        bonusAplicadoPct: resultadoGeral.bonusAplicadoPct,
        tetoAtingido: resultadoGeral.tetoAtingido,
        valorBonus: resultadoGeral.valorBonusFontes,
        anulouPorMinimo: resultadoGeral.anulouPorMinimo,
        motivoAnulacao: resultadoGeral.fontesQueAnularam
          .map((f) => `${f.fonte.nome} (${f.valorApurado}${f.fonte.unidade})`)
          .join(", "),
        premioFinal: resultadoGeral.premioFinal,
        avaliacoesFontes: resultadoGeral.avaliacoesFontes,
      },
      {
        id: "lider_qualidade",
        perfilLabel: "Qualidade",
        perfilBadgeClass:
          "bg-cyan-100 text-cyan-900 border-cyan-300 dark:bg-cyan-950/60 dark:text-cyan-200 dark:border-cyan-700",
        beneficiarioNome: resultadoQualidade.config.liderNome,
        areaNome: `${resultadoQualidade.config.setorNome} (Auditoria Fabril)`,
        equipeResumo: `${state.setores.length} setores`,
        indiceLabel: `Índice Qualidade`,
        indicePct: resultadoQualidade.indiceQualidadePct,
        faixaLabel: resultadoQualidade.faixaAtingidaLabel,
        formulaMemoria: `Retrabalho ${resultadoQualidade.mediaRetrabalhoSetores}% (equiv. ${resultadoQualidade.notaRetrabalhoEquiv}% × ${resultadoQualidade.config.pesoRetrabalho}%) + 5S ${resultadoQualidade.media5SSetores} pts (equiv. ${resultadoQualidade.nota5SEquiv}% × ${resultadoQualidade.config.peso5S}%) + Quadros ${resultadoQualidade.mediaQuadrosSetores} pts (equiv. ${resultadoQualidade.notaQuadrosEquiv}% × ${resultadoQualidade.config.pesoQuadros}%) = ${resultadoQualidade.indiceQualidadePct.toFixed(2).replace(".", ",")}% (Faixa ${resultadoQualidade.faixaAtingidaLabel}).`,
        premioBase: resultadoQualidade.premioBaseQualidade,
        somaBrutaBonusPct: resultadoQualidade.somaBrutaBonusPct,
        bonusAplicadoPct: resultadoQualidade.bonusAplicadoPct,
        tetoAtingido: resultadoQualidade.tetoAtingido,
        valorBonus: resultadoQualidade.valorBonusFontes,
        anulouPorMinimo: resultadoQualidade.anulouPorMinimo,
        motivoAnulacao: resultadoQualidade.fontesQueAnularam
          .map((f) => `${f.fonte.nome} (${f.valorApurado}${f.fonte.unidade})`)
          .join(", "),
        premioFinal: resultadoQualidade.premioFinal,
        avaliacoesFontes: resultadoQualidade.avaliacoesFontes,
      },
      ...resultadosSetores.map((r) => ({
        id: r.setor.id,
        perfilLabel: "Líder Setor",
        perfilBadgeClass:
          "bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700",
        beneficiarioNome: r.setor.liderNome,
        areaNome: r.setor.nome,
        equipeResumo: `${r.qtdFuncionarios} pessoas`,
        indiceLabel: `${formatHorasDecimais(r.mediaHorasPorFunc)} / ${r.setor.horasBaseCLT}h`,
        indicePct: r.eficienciaPct,
        faixaLabel: r.faixaAtingidaLabel,
        formulaMemoria: `(${formatHorasDecimais(r.totalHorasNormais)} normais + ${formatHorasDecimais(r.totalHorasFormulario)} extras − ${formatHorasDecimais(r.totalHorasDescontos)} descontos) ÷ ${r.qtdFuncionarios} pessoas = ${formatHorasDecimais(r.mediaHorasPorFunc)} ÷ ${r.setor.horasBaseCLT}h = ${r.eficienciaPct.toFixed(2).replace(".", ",")}% (Tabela Setores: Faixa ${r.faixaAtingidaLabel}).`,
        premioBase: r.premioProducao,
        somaBrutaBonusPct: r.somaBrutaBonusPct,
        bonusAplicadoPct: r.bonusAplicadoPct,
        tetoAtingido: r.tetoAtingido,
        valorBonus: r.valorBonusFontes,
        anulouPorMinimo: r.anulouPorMinimo,
        motivoAnulacao: r.fontesQueAnularam
          .map((f) => `${f.fonte.nome} (${f.valorApurado}${f.fonte.unidade})`)
          .join(", "),
        premioFinal: r.premioFinal,
        avaliacoesFontes: r.avaliacoesFontes,
      })),
    ];
    return lista;
  }, [resultadoGeral, resultadoQualidade, resultadosSetores, state.setores.length]);

  const todosExpandidos =
    beneficiarios.length > 0 && beneficiarios.every((b) => expandidos[b.id]);

  const toggleExpandirTodos = () => {
    const proximo = !todosExpandidos;
    const mapa: Record<string, boolean> = {};
    beneficiarios.forEach((b) => {
      mapa[b.id] = proximo;
    });
    setExpandidos(mapa);
  };

  const totaisPagamento = useMemo(() => {
    const somaBase = beneficiarios.reduce(
      (acc, b) => acc + (b.anulouPorMinimo ? 0 : b.premioBase),
      0
    );
    const somaBonus = beneficiarios.reduce(
      (acc, b) => acc + (b.anulouPorMinimo ? 0 : b.valorBonus),
      0
    );
    const aprovados = beneficiarios.filter((b) => !b.anulouPorMinimo).length;
    const anulados = beneficiarios.filter((b) => b.anulouPorMinimo).length;
    return { somaBase, somaBonus, aprovados, anulados };
  }, [beneficiarios]);

  interface LinhaColaboradorAuditoria {
    key: string;
    setorId: string;
    setorNome: string;
    liderNome: string;
    colaboradorNome: string;
    isGrupoPadrao: boolean;
    horasNormais: number;
    horasExtras: number;
    horasDescForm: number;
    horasDescManual: number;
    horasAtestado: number;
    minutosAtraso: number;
    faltaLabel: string;
    teveFalta: boolean;
    horasEfetivas: number;
    eficienciaIndivPct: number;
  }

  const linhasColaboradores = useMemo(() => {
    const buscaNorm = buscaColab.trim().toLowerCase();
    const lista: LinhaColaboradorAuditoria[] = [];

    for (const r of resultadosSetores) {
      if (filtroSetorColab !== "todos" && r.setor.id !== filtroSetorColab) {
        continue;
      }
      const baseClt = Math.max(1, r.setor.horasBaseCLT || 220);

      for (const det of r.detalhesFuncionarios) {
        if (
          buscaNorm &&
          !det.funcionario.nome.toLowerCase().includes(buscaNorm)
        ) {
          continue;
        }
        const teveFalta =
          det.funcionario.teveFaltaInjustificada ||
          det.qtdFaltasInjustificadasForm > 0;
        lista.push({
          key: det.funcionario.id,
          setorId: r.setor.id,
          setorNome: r.setor.nome,
          liderNome: r.setor.liderNome,
          colaboradorNome: det.funcionario.nome,
          isGrupoPadrao: false,
          horasNormais: det.horasNormais,
          horasExtras: det.horasFormulario,
          horasDescForm: det.horasDescontoFormulario,
          horasDescManual: det.funcionario.horasDescontoManual,
          horasAtestado: det.horasAtestado,
          minutosAtraso: det.minutosAtrasoFormulario,
          faltaLabel: teveFalta
            ? det.qtdFaltasInjustificadasForm > 0
              ? `Sim (${det.qtdFaltasInjustificadasForm}x Passo 1)`
              : "Sim (Manual)"
            : "Não",
          teveFalta,
          horasEfetivas: det.horasEfetivas,
          eficienciaIndivPct: Number(
            ((det.horasEfetivas / baseClt) * 100).toFixed(1)
          ),
        });
      }

      if (r.qtdNaoListados > 0 && !buscaNorm) {
        const normNaoList = r.qtdNaoListados * r.setor.horasNormaisPadrao;
        const descNaoList = r.setor.horasDescontoExtrasSemNome || 0;
        const efNaoList = Math.max(0, normNaoList - descNaoList);
        const mediaEf = Number(
          ((efNaoList / r.qtdNaoListados / baseClt) * 100).toFixed(1)
        );
        lista.push({
          key: `${r.setor.id}_nao_listados`,
          setorId: r.setor.id,
          setorNome: r.setor.nome,
          liderNome: r.setor.liderNome,
          colaboradorNome: `Demais colaboradores da equipe (${r.qtdNaoListados} pessoas × ${r.setor.horasNormaisPadrao}h)`,
          isGrupoPadrao: true,
          horasNormais: normNaoList,
          horasExtras: 0,
          horasDescForm: 0,
          horasDescManual: descNaoList,
          horasAtestado: 0,
          minutosAtraso: 0,
          faltaLabel:
            r.setor.faltasExtrasSemNome > 0
              ? `${r.setor.faltasExtrasSemNome} pessoa(s)`
              : "Não",
          teveFalta: r.setor.faltasExtrasSemNome > 0,
          horasEfetivas: efNaoList,
          eficienciaIndivPct: mediaEf,
        });
      }
    }

    return lista;
  }, [resultadosSetores, filtroSetorColab, buscaColab]);

  const totaisColaboradores = useMemo(() => {
    return linhasColaboradores.reduce(
      (acc, l) => ({
        normais: acc.normais + l.horasNormais,
        extras: acc.extras + l.horasExtras,
        descForm: acc.descForm + l.horasDescForm,
        descManual: acc.descManual + l.horasDescManual,
        atestado: acc.atestado + l.horasAtestado,
        efetivas: acc.efetivas + l.horasEfetivas,
      }),
      { normais: 0, extras: 0, descForm: 0, descManual: 0, atestado: 0, efetivas: 0 }
    );
  }, [linhasColaboradores]);

  const hojeStr = new Date().toLocaleDateString("pt-BR");

  return (
    <div className="ppr-print-sheet space-y-6">
      {/* CABECALHO EXECUTIVO DO DEMONSTRATIVO CONSOLIDADO */}
      <section className="glow-card overflow-hidden border border-slate-200 dark:border-slate-800">
        <div className="h-1.5 w-full bg-[#009944]" />
        <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="bg-white rounded-xl px-3 py-1.5 border border-slate-200 shrink-0">
              <Image
                src="/agf-logo.png"
                alt="AGF Portas e Rodapés"
                width={213}
                height={122}
                unoptimized
                className="h-9 sm:h-10 w-auto object-contain block"
              />
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-heading font-extrabold uppercase tracking-wider bg-emerald-50 text-[#007a36] border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800">
                  Demonstrativo para Pagamento • Competência {state.competenciaAtual}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">
                  Emitido em {hojeStr}
                </span>
              </div>
              <h2 className="font-heading font-black text-lg sm:text-xl text-slate-900 dark:text-white mt-1">
                Resultado Consolidado &amp; Memória de Cálculo do PPR
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Composição transparente de cada centavo pago aos líderes e auditoria das horas individuais de cada equipe.
              </p>
            </div>
          </div>

          <div className="print:hidden flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={toggleExpandirTodos}
              className="h-10 px-3.5 rounded-full border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-heading font-bold text-slate-800 dark:text-slate-100 hover:border-cyan-500 flex items-center gap-1.5 cursor-pointer"
            >
              {todosExpandidos ? (
                <>
                  <ChevronUp className="w-3.5 h-3.5" />
                  <span>Recolher Memoriais</span>
                </>
              ) : (
                <>
                  <ChevronDown className="w-3.5 h-3.5" />
                  <span>Expandir Todos Memoriais</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={exportarConsolidadoDetalhadoCSV}
              className="h-10 px-4 rounded-full bg-[#009944] hover:bg-[#007d37] text-white text-xs font-heading font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Baixar Planilha (.csv)</span>
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="h-10 px-4 rounded-full bg-slate-900 dark:bg-white text-white dark:text-slate-950 text-xs font-heading font-bold flex items-center gap-1.5 hover:opacity-90 cursor-pointer shadow-sm"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir / PDF</span>
            </button>
          </div>
        </div>

        {/* FAIXA DE TOTALIZADORES EXECUTIVOS */}
        <div className="px-5 sm:px-6 pb-5 grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs tabular">
          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50 p-3.5">
            <span className="block text-[10px] font-heading font-bold uppercase text-slate-500 dark:text-slate-400">
              Prêmios Base (80%)
            </span>
            <strong className="font-heading font-black text-lg text-slate-900 dark:text-white">
              {formatBRL(totaisPagamento.somaBase)}
            </strong>
            <span className="block text-[11px] text-slate-500">
              {totaisPagamento.aprovados} de {beneficiarios.length} aprovados
            </span>
          </div>

          <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/70 bg-emerald-50/70 dark:bg-emerald-950/30 p-3.5">
            <span className="block text-[10px] font-heading font-bold uppercase text-emerald-800 dark:text-emerald-300">
              Total Bônus Fontes (+{state.tetoBonusFontesPct}% máx.)
            </span>
            <strong className="font-heading font-black text-lg text-emerald-700 dark:text-emerald-300">
              +{formatBRL(totaisPagamento.somaBonus)}
            </strong>
            <span className="block text-[11px] text-slate-600 dark:text-slate-400">
              Soma dos bônus conquistados
            </span>
          </div>

          <div className="rounded-2xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 p-3.5">
            <span className="block text-[10px] font-heading font-bold uppercase text-emerald-900 dark:text-emerald-200">
              Folha PPR Final a Pagar
            </span>
            <strong className="font-heading font-black text-xl text-[#007a36] dark:text-emerald-300">
              {formatBRL(totalFolhaMes)}
            </strong>
            <span className="block text-[11px] text-slate-600 dark:text-slate-300">
              {beneficiarios.length} líderes consolidados
            </span>
          </div>

          <div
            className={`rounded-2xl border p-3.5 ${
              totaisPagamento.anulados > 0
                ? "border-rose-300 bg-rose-50/80 dark:border-rose-800 dark:bg-rose-950/30"
                : "border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-950/50"
            }`}
          >
            <span className="block text-[10px] font-heading font-bold uppercase text-slate-600 dark:text-slate-300">
              Travas Mínimas / Equipe
            </span>
            <strong
              className={`font-heading font-black text-lg ${
                totaisPagamento.anulados > 0
                  ? "text-rose-700 dark:text-rose-300"
                  : "text-slate-900 dark:text-white"
              }`}
            >
              {totaisPagamento.anulados > 0
                ? `${totaisPagamento.anulados} anulado(s)`
                : "0 anulações"}
            </strong>
            <span className="block text-[11px] text-slate-500">
              {resultadoGeral.totalFuncionariosPlanta} colaboradores na planta
            </span>
          </div>
        </div>
      </section>

      {/* SECAO 1: TABELA CONSOLIDADA DE COMPOSICAO DO PREMIO (PAGAMENTO) */}
      <section className="glow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-[#009944]" />
            <div>
              <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
                1. Composição Detalhada do Prêmio a Pagar (Líderes)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Clique em &ldquo;Ver Memorial&rdquo; em qualquer linha para abrir a conta passo a passo e cada indicador que formou o valor.
              </p>
            </div>
          </div>
        </div>

        <div className="w-full overflow-x-auto custom-scrollbar">
          <table className="w-full min-w-[960px] text-xs text-left border-collapse">
            <thead className="ppr-print-keep-white bg-slate-900 text-white font-heading uppercase text-[10px]">
              <tr>
                <th className="py-3 px-4">Beneficiário · Perfil</th>
                <th className="py-3 px-3">Área / Setor</th>
                <th className="py-3 px-3 text-right">Índice Principal</th>
                <th className="py-3 px-3 text-center">Faixa</th>
                <th className="py-3 px-3 text-right">Prêmio Base</th>
                <th className="py-3 px-3 text-right">Bônus Fontes</th>
                <th className="py-3 px-3 text-right">Valor Bônus</th>
                <th className="py-3 px-3 text-center">Trava Mínima</th>
                <th className="py-3 px-4 text-right">PPR Final</th>
                <th className="print:hidden py-3 px-3 text-right">Memorial</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {beneficiarios.map((b) => {
                const aberto = Boolean(expandidos[b.id]);
                return (
                  <React.Fragment key={b.id}>
                    <tr
                      className={
                        b.anulouPorMinimo
                          ? "bg-rose-50/70 dark:bg-rose-950/25"
                          : "bg-white dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                      }
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-heading font-black text-sm text-slate-900 dark:text-white">
                            {b.beneficiarioNome}
                          </span>
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-heading font-bold border ${b.perfilBadgeClass}`}
                          >
                            {b.perfilLabel}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {b.equipeResumo}
                        </span>
                      </td>

                      <td className="py-3 px-3 font-semibold text-slate-800 dark:text-slate-200">
                        {b.areaNome}
                      </td>

                      <td className="py-3 px-3 text-right tabular">
                        <strong className="text-slate-900 dark:text-white">
                          {b.indicePct.toFixed(2).replace(".", ",")}%
                        </strong>
                        <span className="block text-[10px] text-slate-500">
                          {b.indiceLabel}
                        </span>
                      </td>

                      <td className="py-3 px-3 text-center">
                        <span className="px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-mono font-bold text-[11px] text-slate-800 dark:text-slate-200">
                          {b.faixaLabel}
                        </span>
                      </td>

                      <td
                        className={`py-3 px-3 text-right tabular font-bold ${
                          b.anulouPorMinimo
                            ? "line-through text-slate-400"
                            : "text-slate-900 dark:text-white"
                        }`}
                      >
                        {formatBRL(b.premioBase)}
                      </td>

                      <td className="py-3 px-3 text-right tabular">
                        {b.anulouPorMinimo ? (
                          <span className="text-rose-600 dark:text-rose-400 font-bold">
                            0,0%
                          </span>
                        ) : (
                          <div>
                            <strong className="text-emerald-700 dark:text-emerald-400">
                              +{b.bonusAplicadoPct.toFixed(1).replace(".", ",")}%
                            </strong>
                            {b.tetoAtingido && (
                              <span className="block text-[10px] text-slate-500">
                                bruto +{b.somaBrutaBonusPct.toFixed(1).replace(".", ",")}% (teto)
                              </span>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-3 text-right tabular font-bold text-emerald-700 dark:text-emerald-300">
                        {b.anulouPorMinimo ? "R$ 0,00" : `+${formatBRL(b.valorBonus)}`}
                      </td>

                      <td className="py-3 px-3 text-center">
                        {b.anulouPorMinimo ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300 text-[10px] font-heading font-bold">
                            <AlertTriangle className="w-3 h-3" />
                            Anulado
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-heading font-bold">
                            <CheckCircle2 className="w-3 h-3" />
                            Aprovado
                          </span>
                        )}
                      </td>

                      <td
                        className={`py-3 px-4 text-right tabular font-heading font-black text-sm whitespace-nowrap ${
                          b.anulouPorMinimo
                            ? "text-rose-600 dark:text-rose-400"
                            : "text-[#007a36] dark:text-emerald-300"
                        }`}
                      >
                        {formatBRL(b.premioFinal)}
                      </td>

                      <td className="print:hidden py-3 px-3 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            setExpandidos((prev) => ({
                              ...prev,
                              [b.id]: !prev[b.id],
                            }))
                          }
                          className="h-8 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-heading font-bold text-slate-800 dark:text-slate-200 hover:border-cyan-500 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                        >
                          <span>{aberto ? "Ocultar" : "Ver Memorial"}</span>
                          {aberto ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      </td>
                    </tr>

                    {/* MEMORIAL DE CALCULO EXPANDIDO */}
                    {aberto && (
                      <tr className="bg-slate-50/90 dark:bg-slate-950/60">
                        <td colSpan={10} className="p-4 sm:p-5 space-y-3">
                          <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                              <div className="flex items-center gap-2 font-heading font-extrabold text-xs text-slate-900 dark:text-white">
                                {b.id === "lider_geral" ? (
                                  <Crown className="w-4 h-4 text-violet-600" />
                                ) : b.id === "lider_qualidade" ? (
                                  <ShieldCheck className="w-4 h-4 text-cyan-600" />
                                ) : (
                                  <Users className="w-4 h-4 text-amber-600" />
                                )}
                                <span>
                                  Memorial de Cálculo — {b.beneficiarioNome} ({b.areaNome})
                                </span>
                              </div>
                              <span className="font-heading font-black text-sm tabular text-[#007a36] dark:text-emerald-300">
                                Final: {formatBRL(b.premioFinal)}
                              </span>
                            </div>

                            <div className="rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-200">
                              <strong className="text-slate-900 dark:text-white">
                                1. Índice Principal e Prêmio Base:
                              </strong>{" "}
                              {b.formulaMemoria} →{" "}
                              <strong className="tabular text-slate-900 dark:text-white">
                                {formatBRL(b.premioBase)}
                              </strong>
                            </div>

                            <div>
                              <p className="text-[11px] font-heading font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                                2. Apuração de cada Fonte de Bônus e Trava Mínima:
                              </p>
                              <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
                                <table className="w-full text-[11px] text-left">
                                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-heading uppercase text-[10px]">
                                    <tr>
                                      <th className="py-2 px-3">Fonte / Indicador</th>
                                      <th className="py-2 px-3 text-right">Apurado</th>
                                      <th className="py-2 px-3 text-right">Mínimo Aceitável</th>
                                      <th className="py-2 px-3 text-right">Meta Bônus</th>
                                      <th className="py-2 px-3 text-center">Situação</th>
                                      <th className="py-2 px-3 text-right">Bônus Ganho</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {b.avaliacoesFontes.map((av) => {
                                      const op = av.fonte.direcao === "menor" ? "≤" : "≥";
                                      return (
                                        <tr key={av.fonte.id}>
                                          <td className="py-2 px-3 font-semibold text-slate-900 dark:text-white">
                                            {av.fonte.nome}
                                          </td>
                                          <td className="py-2 px-3 text-right tabular font-bold text-slate-900 dark:text-white">
                                            {av.valorApurado}
                                            {av.fonte.unidade}
                                          </td>
                                          <td className="py-2 px-3 text-right tabular text-slate-600 dark:text-slate-300">
                                            {op} {av.fonte.minimoAceitavel}
                                            {av.fonte.unidade}
                                          </td>
                                          <td className="py-2 px-3 text-right tabular text-slate-600 dark:text-slate-300">
                                            {op} {av.fonte.metaBonus}
                                            {av.fonte.unidade}
                                          </td>
                                          <td className="py-2 px-3 text-center">
                                            {av.status === "anulou" ? (
                                              <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold text-[10px]">
                                                Abaixo do Mínimo (Zera)
                                              </span>
                                            ) : av.status === "meta" ? (
                                              <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                                                Bateu Meta
                                              </span>
                                            ) : (
                                              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold text-[10px]">
                                                Dentro do Mínimo
                                              </span>
                                            )}
                                          </td>
                                          <td className="py-2 px-3 text-right tabular font-bold text-emerald-700 dark:text-emerald-400">
                                            {av.status === "anulou"
                                              ? "ZERA"
                                              : `+${av.bonusGanhoPct}%`}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </div>

                            <div
                              className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
                                b.anulouPorMinimo
                                  ? "bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 border border-rose-200 dark:border-rose-800"
                                  : "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800"
                              }`}
                            >
                              {b.anulouPorMinimo ? (
                                <>
                                  <strong>3. Fechamento Monetário:</strong> Prêmio zerado pela trava mínima em{" "}
                                  <strong>{b.motivoAnulacao}</strong>. Valor a pagar: <strong>R$ 0,00</strong>.
                                </>
                              ) : (
                                <>
                                  <strong>3. Fechamento Monetário:</strong> Base{" "}
                                  <strong>{formatBRL(b.premioBase)}</strong> + Bônus de{" "}
                                  <strong>
                                    +{b.bonusAplicadoPct.toFixed(1).replace(".", ",")}% (
                                    {formatBRL(b.valorBonus)})
                                  </strong>
                                  {b.tetoAtingido
                                    ? ` [limitado ao teto global de +${state.tetoBonusFontesPct}%]`
                                    : ""}{" "}
                                  = <strong>{formatBRL(b.premioFinal)}</strong>.
                                </>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
            <tfoot className="bg-slate-100 dark:bg-slate-950 border-t-2 border-slate-300 dark:border-slate-700 font-heading">
              <tr>
                <td
                  colSpan={4}
                  className="py-3 px-4 text-right font-black text-xs uppercase text-slate-700 dark:text-slate-200"
                >
                  TOTAL CONSOLIDADO DA FOLHA PPR ({beneficiarios.length} LÍDERES):
                </td>
                <td className="py-3 px-3 text-right tabular font-black text-slate-900 dark:text-white">
                  {formatBRL(totaisPagamento.somaBase)}
                </td>
                <td className="py-3 px-3 text-right text-[11px] text-slate-500">
                  teto +{state.tetoBonusFontesPct}%
                </td>
                <td className="py-3 px-3 text-right tabular font-black text-emerald-700 dark:text-emerald-300">
                  +{formatBRL(totaisPagamento.somaBonus)}
                </td>
                <td />
                <td className="py-3 px-4 text-right tabular font-black text-base text-[#007a36] dark:text-emerald-300">
                  {formatBRL(totalFolhaMes)}
                </td>
                <td className="print:hidden" />
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* SECAO 2: AUDITORIA INDIVIDUAL DE HORAS POR COLABORADOR DAS EQUIPES */}
      <section className="glow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <div>
                <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
                  2. Detalhamento por Colaborador das Equipes (Composição das Horas)
                </h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  Mostra exatamente como as horas normais, extras, faltas, atrasos e atestados de cada funcionário compõem a eficiência do setor.
                </p>
              </div>
            </div>

            <div className="print:hidden relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={buscaColab}
                onChange={(e) => setBuscaColab(e.target.value)}
                placeholder="Filtrar colaborador..."
                className="h-9 pl-8 pr-3 rounded-full border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs text-slate-900 dark:text-white w-48 focus:outline-none focus:border-cyan-500"
              />
            </div>
          </div>

          <div className="print:hidden flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setFiltroSetorColab("todos")}
              className={`px-3 py-1.5 rounded-full text-xs font-heading font-bold cursor-pointer transition-all ${
                filtroSetorColab === "todos"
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
                onClick={() => setFiltroSetorColab(s.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-heading font-bold cursor-pointer transition-all ${
                  filtroSetorColab === s.id
                    ? "bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                {s.nome} ({s.liderNome})
              </button>
            ))}
          </div>
        </div>

        <div className="w-full overflow-x-auto custom-scrollbar">
          <table className="w-full min-w-[920px] text-xs text-left border-collapse">
            <thead className="ppr-print-keep-white bg-slate-900 text-white font-heading uppercase text-[10px]">
              <tr>
                <th className="py-3 px-4">Colaborador</th>
                <th className="py-3 px-3">Setor (Líder)</th>
                <th className="py-3 px-3 text-right">Normais (h)</th>
                <th className="py-3 px-3 text-right">H. Extras (+)</th>
                <th className="py-3 px-3 text-right">Desc. Passo 1 (-)</th>
                <th className="py-3 px-3 text-right">Ajuste Manual (-)</th>
                <th className="py-3 px-3 text-right">Atestados (Just.)</th>
                <th className="py-3 px-3 text-right">Atrasos/Saídas</th>
                <th className="py-3 px-3 text-center">Falta Injust.</th>
                <th className="py-3 px-3 text-right">Horas Efetivas</th>
                <th className="py-3 px-4 text-right">Efic. (/ 220h)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {linhasColaboradores.length === 0 ? (
                <tr>
                  <td
                    colSpan={11}
                    className="py-8 text-center text-slate-500 dark:text-slate-400"
                  >
                    Nenhum colaborador encontrado para este filtro.
                  </td>
                </tr>
              ) : (
                linhasColaboradores.map((l) => (
                  <tr
                    key={l.key}
                    className={
                      l.isGrupoPadrao
                        ? "bg-slate-50/90 dark:bg-slate-950/50 italic text-slate-600 dark:text-slate-300"
                        : l.teveFalta
                          ? "bg-rose-50/50 dark:bg-rose-950/20"
                          : "bg-white dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    }
                  >
                    <td className="py-2.5 px-4 font-semibold text-slate-900 dark:text-white">
                      {l.colaboradorNome}
                    </td>
                    <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                      <span className="font-semibold text-slate-800 dark:text-slate-200">
                        {l.setorNome}
                      </span>{" "}
                      <span className="text-[11px] text-slate-500">
                        ({l.liderNome})
                      </span>
                    </td>
                    <td className="py-2.5 px-3 text-right tabular">
                      {formatHorasDecimais(l.horasNormais)}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular font-bold text-cyan-700 dark:text-cyan-300">
                      {l.horasExtras > 0 ? `+${formatHorasDecimais(l.horasExtras)}` : "-"}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular text-rose-600 dark:text-rose-400 font-semibold">
                      {l.horasDescForm > 0 ? `-${formatHorasDecimais(l.horasDescForm)}` : "-"}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular text-slate-600 dark:text-slate-300">
                      {l.horasDescManual > 0
                        ? `-${formatHorasDecimais(l.horasDescManual)}`
                        : "-"}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular text-indigo-700 dark:text-indigo-300">
                      {l.horasAtestado > 0 ? formatHorasDecimais(l.horasAtestado) : "-"}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular text-amber-700 dark:text-amber-300">
                      {l.minutosAtraso > 0 ? `${l.minutosAtraso}m` : "-"}
                    </td>
                    <td className="py-2.5 px-3 text-center">
                      {l.teveFalta ? (
                        <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold">
                          {l.faltaLabel}
                        </span>
                      ) : (
                        <span className="text-slate-400">Não</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3 text-right tabular font-heading font-black text-slate-900 dark:text-white">
                      {formatHorasDecimais(l.horasEfetivas)}
                    </td>
                    <td className="py-2.5 px-4 text-right tabular font-bold text-slate-700 dark:text-slate-200">
                      {l.eficienciaIndivPct.toFixed(1).replace(".", ",")}%
                    </td>
                  </tr>
                ))
              )}
            </tbody>
            <tfoot className="bg-slate-100 dark:bg-slate-950 border-t border-slate-300 dark:border-slate-700 font-heading font-bold">
              <tr>
                <td colSpan={2} className="py-2.5 px-4 text-right text-[11px] uppercase text-slate-600 dark:text-slate-300">
                  Total do Recorte:
                </td>
                <td className="py-2.5 px-3 text-right tabular">
                  {formatHorasDecimais(totaisColaboradores.normais)}
                </td>
                <td className="py-2.5 px-3 text-right tabular text-cyan-700 dark:text-cyan-300">
                  +{formatHorasDecimais(totaisColaboradores.extras)}
                </td>
                <td className="py-2.5 px-3 text-right tabular text-rose-600 dark:text-rose-400">
                  -{formatHorasDecimais(totaisColaboradores.descForm)}
                </td>
                <td className="py-2.5 px-3 text-right tabular">
                  -{formatHorasDecimais(totaisColaboradores.descManual)}
                </td>
                <td className="py-2.5 px-3 text-right tabular text-indigo-700 dark:text-indigo-300">
                  {formatHorasDecimais(totaisColaboradores.atestado)}
                </td>
                <td colSpan={2} />
                <td className="py-2.5 px-3 text-right tabular font-black text-slate-900 dark:text-white">
                  {formatHorasDecimais(totaisColaboradores.efetivas)}
                </td>
                <td />
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* ASSINATURAS DE CONFERENCIA (SOMENTE NA IMPRESSAO / PDF) */}
      <div className="hidden print:grid grid-cols-3 gap-8 pt-10 text-center text-xs text-slate-800">
        <div className="border-t border-slate-400 pt-2">
          <p className="font-bold">Recursos Humanos / Conferência</p>
          <p className="text-[10px] text-slate-500">AGF Portas e Rodapés</p>
        </div>
        <div className="border-t border-slate-400 pt-2">
          <p className="font-bold">Coordenação Geral ({resultadoGeral.config.liderNome})</p>
          <p className="text-[10px] text-slate-500">Validação Operacional</p>
        </div>
        <div className="border-t border-slate-400 pt-2">
          <p className="font-bold">Diretoria / Financeiro</p>
          <p className="text-[10px] text-slate-500">Autorização de Pagamento</p>
        </div>
      </div>

      {/* RODAPE DE NAVEGACAO */}
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3 pt-1">
        <GlassCapsuleButton
          variant="porcelain"
          icon={<ArrowLeft className="w-4 h-4" />}
          onClick={onVoltarLideres}
        >
          Voltar ao Passo 3 (Líderes &amp; Geral)
        </GlassCapsuleButton>

        <GlassCapsuleButton
          variant="emerald"
          icon={<CheckCircle2 className="w-4 h-4" />}
          onClick={onAbrirFechamento}
        >
          Finalizar: Fechar Mês &amp; Salvar Histórico
        </GlassCapsuleButton>
      </div>
    </div>
  );
}
