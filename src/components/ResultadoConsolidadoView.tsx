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
  Eye,
  EyeOff,
  FileSpreadsheet,
  Printer,
  ShieldCheck,
  Users,
} from "lucide-react";
import { usePPR } from "@/context/PPRContext";
import {
  formatHorasDecimais,
  formatPortasDecimais,
  formatPortasInt,
} from "@/services/pprCalculator";
import { formatBRL } from "@/lib/utils";
import type {
  AvaliacaoFonteResultado,
  NivelBonusIndicador,
  NivelSeveridadePenalidade,
} from "@/types/ppr";
import { GlassCapsuleButton } from "./ui/glass-capsule-button";

function fmtPct(v: number): string {
  return Number.isInteger(v) ? `${v}%` : `${v.toFixed(1).replace(".", ",")}%`;
}

function classeChipBonus(nivel: NivelBonusIndicador): string {
  switch (nivel) {
    case "neutro":
      return "ppr-print-chip-ok bg-white border-emerald-200 text-slate-800 dark:bg-slate-900 dark:border-emerald-800/70 dark:text-slate-200";
    case "bom":
      return "ppr-print-chip-ok bg-teal-50 border-teal-300 text-teal-950 dark:bg-teal-950/40 dark:border-teal-800 dark:text-teal-200";
    case "otimo":
      return "ppr-print-chip-ok bg-emerald-50 border-emerald-300 text-emerald-950 dark:bg-emerald-950/40 dark:border-emerald-800 dark:text-emerald-200";
    case "destaque":
      return "ppr-print-chip-ok bg-emerald-100 border-emerald-400 text-emerald-950 dark:bg-emerald-950/60 dark:border-emerald-700 dark:text-emerald-100";
    case "excelente":
      return "ppr-print-chip-ok bg-green-100 border-green-500 text-green-950 dark:bg-green-950/60 dark:border-green-700 dark:text-green-100";
    case "maximo":
      return "ppr-print-chip-ok bg-emerald-600 border-emerald-700 text-white dark:bg-emerald-700 dark:border-emerald-600 dark:text-white";
  }
}

function resolverClasseChip(av: AvaliacaoFonteResultado): string {
  if (av.status === "bonificado") return classeChipBonus(av.nivelBonus);
  return classeChipSeveridade(av.nivelSeveridade);
}

function classeChipSeveridade(nivel: NivelSeveridadePenalidade): string {
  switch (nivel) {
    case "ok":
      return "ppr-print-chip-ok bg-white border-emerald-200 text-slate-800 dark:bg-slate-900 dark:border-emerald-800/70 dark:text-slate-200";
    case "leve":
      return "ppr-print-chip-err bg-amber-50 border-amber-300 text-amber-950 dark:bg-amber-950/40 dark:border-amber-800 dark:text-amber-200";
    case "moderado":
      return "ppr-print-chip-err bg-yellow-50 border-yellow-400 text-yellow-950 dark:bg-yellow-950/40 dark:border-yellow-800 dark:text-yellow-200";
    case "atencao":
      return "ppr-print-chip-err bg-orange-50 border-orange-300 text-orange-950 dark:bg-orange-950/40 dark:border-orange-800 dark:text-orange-200";
    case "grave":
      return "ppr-print-chip-err bg-rose-50 border-rose-300 text-rose-900 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-200";
    case "critico":
      return "ppr-print-chip-err bg-red-600 border-red-700 text-white dark:bg-red-700 dark:border-red-600 dark:text-white";
  }
}

function nomeCurtoFonte(nome: string): string {
  const n = nome.toLowerCase();
  if (n.includes("retrabalho")) return "Retrabalho";
  if (n.includes("quadros")) return "Quadros";
  if (n.includes("5s")) return "5S";
  if (n.includes("faltas") && n.includes("pessoais")) return "Assiduidade";
  if (n.includes("faltas")) return "Faltas";
  if (n.includes("atrasos")) return "Atrasos";
  if (n.includes("eficiência líquida")) return "Efic. Fábrica";
  if (n.includes("reclamação")) return "Reclamação";
  if (n.includes("auditorias")) return "Auditorias";
  return nome;
}

interface ResultadoConsolidadoViewProps {
  onVoltarIndicadores: () => void;
  onAbrirFechamento: () => void;
}

interface BeneficiarioConsolidado {
  id: string;
  perfilLabel: string;
  perfilBadgeClass: string;
  beneficiarioNome: string;
  areaNome: string;
  equipeResumo: string;
  producaoBrutaTexto: string;
  penalidadeHETexto: string;
  temPenalidadeHE: boolean;
  producaoLiquidaTexto: string;
  atingimentoSubtexto: string;
  indicePct: number;
  faixaLabel: string;
  formulaMemoria: string;
  premioBase: number;
  penalidadeAplicadaPct: number;
  valorPenalidade: number;
  bonusAplicadoPct: number;
  valorBonus: number;
  saldoIndicadoresPct: number;
  valorSaldoIndicadores: number;
  premioFinal: number;
  avaliacoesFontes: AvaliacaoFonteResultado[];
}

export function ResultadoConsolidadoView({
  onVoltarIndicadores,
  onAbrirFechamento,
}: ResultadoConsolidadoViewProps) {
  const {
    state,
    resultadosSetores,
    resultadoQualidade,
    resultadoGeral,
    totalFolhaMes,
    exportarConsolidadoXlsx,
  } = usePPR();

  const [expandidos, setExpandidos] = useState<Record<string, boolean>>({});
  const [mostrarNotas20, setMostrarNotas20] = useState(true);

  const beneficiarios: BeneficiarioConsolidado[] = useMemo(() => {
    const fp = resultadoGeral.funilPlanta;

    const lista: BeneficiarioConsolidado[] = [
      {
        id: "lider_geral",
        perfilLabel: "Líder Geral",
        perfilBadgeClass:
          "bg-violet-100 text-violet-900 border-violet-300 dark:bg-violet-950/60 dark:text-violet-200 dark:border-violet-700",
        beneficiarioNome: resultadoGeral.config.liderNome,
        areaNome: "Coordenação Geral (Planta)",
        equipeResumo: `${fp.qtdFuncionarios} pessoas · ${formatHorasDecimais(fp.horasNormaisTotais)} normais`,
        producaoBrutaTexto: `${formatPortasDecimais(fp.portasProduzidas)} / ${formatPortasDecimais(fp.metaPortas)} portas`,
        penalidadeHETexto:
          fp.portasPenalidadeHE > 0
            ? `-${formatPortasDecimais(fp.portasPenalidadeHE)} portas (${formatHorasDecimais(fp.horasExtrasConsideradas)} HE)`
            : "0 portas (0h HE)",
        temPenalidadeHE: fp.portasPenalidadeHE > 0,
        producaoLiquidaTexto: `${formatPortasDecimais(fp.portasLiquidasPPR)} portas`,
        atingimentoSubtexto: `${fp.eficienciaEscalaAgfPct.toFixed(1).replace(".", ",")}% da cap. (${formatPortasInt(fp.capacidadeMaximaPortas)} p.)`,
        indicePct: resultadoGeral.eficienciaPlantaPct,
        faixaLabel: resultadoGeral.faixaAtingidaLabel,
        formulaMemoria: `Meta ${formatPortasInt(fp.metaPortas)} portas (= 80% da capacidade de ${formatPortasInt(fp.capacidadeMaximaPortas)} portas) ÷ ${formatHorasDecimais(fp.horasNormaisTotais)} normais = ${fp.ritmoPadraoPortasPorHora.toFixed(2).replace(".", ",")} portas/hora. Com ${formatHorasDecimais(fp.horasExtrasConsideradas)} extras na planta → desconto de ${formatPortasDecimais(fp.portasPenalidadeHE)} portas. Saldo líquido: ${formatPortasDecimais(fp.portasProduzidas)} − ${formatPortasDecimais(fp.portasPenalidadeHE)} = ${formatPortasDecimais(fp.portasLiquidasPPR)} portas ÷ ${formatPortasInt(fp.capacidadeMaximaPortas)} = ${resultadoGeral.eficienciaPlantaPct.toFixed(2).replace(".", ",")}% (teto 100% → Faixa ${resultadoGeral.faixaAtingidaLabel} da Tabela Líder Geral).`,
        premioBase: resultadoGeral.premioBaseProducao,
        penalidadeAplicadaPct: resultadoGeral.penalidadeAplicadaPct,
        valorPenalidade: resultadoGeral.valorPenalidadeIndicadores,
        bonusAplicadoPct: resultadoGeral.bonusAplicadoPct,
        valorBonus: resultadoGeral.valorBonusIndicadores,
        saldoIndicadoresPct: resultadoGeral.saldoIndicadoresPct,
        valorSaldoIndicadores: resultadoGeral.valorSaldoIndicadores,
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
        equipeResumo: `${state.setores.length} setores auditados`,
        producaoBrutaTexto: "Média Qualidade",
        penalidadeHETexto: "Não se aplica",
        temPenalidadeHE: false,
        producaoLiquidaTexto: `Nota ${resultadoQualidade.indiceQualidadePct.toFixed(1).replace(".", ",")}%`,
        atingimentoSubtexto: `Retrab. ${resultadoQualidade.mediaRetrabalhoSetores}% · 5S ${resultadoQualidade.media5SSetores}`,
        indicePct: resultadoQualidade.indiceQualidadePct,
        faixaLabel: resultadoQualidade.faixaAtingidaLabel,
        formulaMemoria: `Retrabalho médio ${resultadoQualidade.mediaRetrabalhoSetores}% (equiv. ${resultadoQualidade.notaRetrabalhoEquiv}% × ${resultadoQualidade.config.pesoRetrabalho}%) + 5S médio ${resultadoQualidade.media5SSetores} pts (equiv. ${resultadoQualidade.nota5SEquiv}% × ${resultadoQualidade.config.peso5S}%) + Quadros médio ${resultadoQualidade.mediaQuadrosSetores} pts (equiv. ${resultadoQualidade.notaQuadrosEquiv}% × ${resultadoQualidade.config.pesoQuadros}%) = ${resultadoQualidade.indiceQualidadePct.toFixed(2).replace(".", ",")}% (Faixa ${resultadoQualidade.faixaAtingidaLabel}).`,
        premioBase: resultadoQualidade.premioBaseQualidade,
        penalidadeAplicadaPct: resultadoQualidade.penalidadeAplicadaPct,
        valorPenalidade: resultadoQualidade.valorPenalidadeIndicadores,
        bonusAplicadoPct: resultadoQualidade.bonusAplicadoPct,
        valorBonus: resultadoQualidade.valorBonusIndicadores,
        saldoIndicadoresPct: resultadoQualidade.saldoIndicadoresPct,
        valorSaldoIndicadores: resultadoQualidade.valorSaldoIndicadores,
        premioFinal: resultadoQualidade.premioFinal,
        avaliacoesFontes: resultadoQualidade.avaliacoesFontes,
      },
      ...resultadosSetores.map((r) => {
        const f = r.funil;
        return {
          id: r.setor.id,
          perfilLabel: "Líder Setor",
          perfilBadgeClass:
            "bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950/60 dark:text-amber-200 dark:border-amber-700",
          beneficiarioNome: r.setor.liderNome,
          areaNome: r.setor.nome,
          equipeResumo: `${f.qtdFuncionarios} func. · ${formatHorasDecimais(f.horasNormaisTotais)} (${f.ritmoPadraoPortasPorHora.toFixed(2).replace(".", ",")} p/h)`,
          producaoBrutaTexto: `${formatPortasDecimais(f.portasProduzidas)} / ${formatPortasDecimais(f.metaPortas)} portas`,
          penalidadeHETexto:
            f.portasPenalidadeHE > 0
              ? `-${formatPortasDecimais(f.portasPenalidadeHE)} portas (${formatHorasDecimais(f.horasExtrasConsideradas)} HE)`
              : "0 portas (0h HE)",
          temPenalidadeHE: f.portasPenalidadeHE > 0,
          producaoLiquidaTexto: `${formatPortasDecimais(f.portasLiquidasPPR)} portas`,
          atingimentoSubtexto: `${f.eficienciaEscalaAgfPct.toFixed(1).replace(".", ",")}% da cap. (${formatPortasInt(f.capacidadeMaximaPortas)} p.)`,
          indicePct: r.eficienciaPct,
          faixaLabel: r.faixaAtingidaLabel,
          formulaMemoria: `Meta ${formatPortasInt(f.metaPortas)} portas (= 80% da capacidade de ${formatPortasInt(f.capacidadeMaximaPortas)} portas) ÷ (${f.qtdFuncionarios} func. × ${f.horasNormaisPorFunc}h = ${formatHorasDecimais(f.horasNormaisTotais)}) = ${f.ritmoPadraoPortasPorHora.toFixed(2).replace(".", ",")} portas/hora. Com ${formatHorasDecimais(f.horasExtrasConsideradas)} extras → ${formatHorasDecimais(f.horasExtrasConsideradas)} × ${f.ritmoPadraoPortasPorHora.toFixed(2).replace(".", ",")} = -${formatPortasDecimais(f.portasPenalidadeHE)} portas. Saldo líquido: ${formatPortasDecimais(f.portasProduzidas)} − ${formatPortasDecimais(f.portasPenalidadeHE)} = ${formatPortasDecimais(f.portasLiquidasPPR)} portas ÷ ${formatPortasInt(f.capacidadeMaximaPortas)} = ${r.eficienciaPct.toFixed(2).replace(".", ",")}% (teto 100% → Faixa ${r.faixaAtingidaLabel}).`,
          premioBase: r.premioBaseProducao,
          penalidadeAplicadaPct: r.penalidadeAplicadaPct,
          valorPenalidade: r.valorPenalidadeIndicadores,
          bonusAplicadoPct: r.bonusAplicadoPct,
          valorBonus: r.valorBonusIndicadores,
          saldoIndicadoresPct: r.saldoIndicadoresPct,
          valorSaldoIndicadores: r.valorSaldoIndicadores,
          premioFinal: r.premioFinal,
          avaliacoesFontes: r.avaliacoesFontes,
        };
      }),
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

  const totais = useMemo(() => {
    const somaBase = Number(
      beneficiarios.reduce((acc, b) => acc + b.premioBase, 0).toFixed(2)
    );
    const somaPenalidades = Number(
      beneficiarios.reduce((acc, b) => acc + b.valorPenalidade, 0).toFixed(2)
    );
    const somaBonus = Number(
      beneficiarios.reduce((acc, b) => acc + b.valorBonus, 0).toFixed(2)
    );
    const somaSaldo = Number((somaBonus - somaPenalidades).toFixed(2));
    const positivos = beneficiarios.filter(
      (b) => b.saldoIndicadoresPct >= 0
    ).length;
    return { somaBase, somaPenalidades, somaBonus, somaSaldo, positivos };
  }, [beneficiarios]);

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
                <span className="ppr-print-chip-ok px-2.5 py-0.5 rounded-full text-[10px] font-heading font-extrabold uppercase tracking-wider bg-emerald-50 text-[#007a36] border border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800">
                  Demonstrativo de Pagamento · Liderança · {state.competenciaAtual}
                </span>
                <span className="ppr-print-muted text-[11px] text-slate-500 dark:text-slate-400">
                  Emitido em {hojeStr}
                </span>
              </div>
              <h2 className="font-heading font-black text-lg sm:text-xl text-slate-900 dark:text-white mt-1">
                Resultado Consolidado do PPR — Portas Líquidas &amp; Indicadores Progressivos
              </h2>
              <p className="ppr-print-muted text-xs text-slate-600 dark:text-slate-300">
                Prêmio Base (Portas Produzidas − Penalidade HE) somado ao Saldo dos Indicadores Progressivos (-20% até +20% cada · -100% zera · +100% dobra).
              </p>
            </div>
          </div>

          <div className="print:hidden flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setMostrarNotas20((v) => !v)}
              className={`h-10 px-3.5 rounded-full border text-xs font-heading font-bold flex items-center gap-1.5 cursor-pointer transition-colors ${
                mostrarNotas20
                  ? "border-emerald-300 bg-emerald-50 text-[#007a36] dark:border-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300"
                  : "border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200"
              }`}
            >
              {mostrarNotas20 ? (
                <>
                  <Eye className="w-3.5 h-3.5" />
                  <span>Indicadores: Visível</span>
                </>
              ) : (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Mostrar Indicadores</span>
                </>
              )}
            </button>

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
              onClick={exportarConsolidadoXlsx}
              className="h-10 px-4 rounded-full bg-[#009944] hover:bg-[#007d37] text-white text-xs font-heading font-bold flex items-center gap-1.5 cursor-pointer shadow-sm"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Baixar Excel (.xlsx)</span>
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

        {/* FAIXA DE TOTALIZADORES EXECUTIVOS (LIDERES) */}
        <div
          data-tour="consolidado-kpis"
          className="px-5 sm:px-6 pb-5 grid grid-cols-2 lg:grid-cols-4 print:grid-cols-4 gap-3 text-xs tabular"
        >
          <div className="ppr-print-card rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50 p-3.5">
            <span className="ppr-print-muted block text-[10px] font-heading font-bold uppercase text-slate-500 dark:text-slate-400">
              Produção Fábrica vs. Meta
            </span>
            <strong className="font-heading font-black text-lg text-slate-900 dark:text-white">
              {formatPortasDecimais(state.portasProduzidasMes)} /{" "}
              {formatPortasDecimais(state.metaPortasMes)}
            </strong>
            <span className="ppr-print-muted block text-[11px] text-slate-500">
              Líquido planta:{" "}
              {formatPortasDecimais(
                resultadoGeral.funilPlanta.portasLiquidasPPR
              )}{" "}
              portas
            </span>
          </div>

          <div className="ppr-print-card rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50 p-3.5">
            <span className="ppr-print-muted block text-[10px] font-heading font-bold uppercase text-slate-500 dark:text-slate-400">
              Soma Prêmios Base (Tabela)
            </span>
            <strong className="font-heading font-black text-lg text-slate-900 dark:text-white">
              {formatBRL(totais.somaBase)}
            </strong>
            <span className="ppr-print-muted block text-[11px] text-slate-500">
              Após desconto de HE em portas
            </span>
          </div>

          <div
            className={`ppr-print-card rounded-2xl border p-3.5 ${
              totais.somaSaldo < 0
                ? "border-rose-200 bg-rose-50/70 dark:border-rose-800/70 dark:bg-rose-950/30"
                : "border-emerald-200 bg-emerald-50/70 dark:border-emerald-800/70 dark:bg-emerald-950/30"
            }`}
          >
            <span className="ppr-print-muted block text-[10px] font-heading font-bold uppercase text-slate-600 dark:text-slate-300">
              Saldo Indicadores (Bônus / Desc.)
            </span>
            <strong
              className={`font-heading font-black text-lg ${
                totais.somaSaldo < 0
                  ? "ppr-print-rose text-rose-700 dark:text-rose-300"
                  : "ppr-print-green text-emerald-700 dark:text-emerald-300"
              }`}
            >
              {totais.somaSaldo > 0
                ? `+${formatBRL(totais.somaSaldo)}`
                : totais.somaSaldo < 0
                  ? `-${formatBRL(Math.abs(totais.somaSaldo))}`
                  : "R$ 0,00"}
            </strong>
            <span className="ppr-print-muted block text-[11px] text-slate-500">
              {totais.positivos} de {beneficiarios.length} líderes em 0% ou com bônus
            </span>
          </div>

          <div className="ppr-print-card-emerald rounded-2xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 p-3.5">
            <span className="ppr-print-green block text-[10px] font-heading font-bold uppercase text-emerald-900 dark:text-emerald-200">
              Folha PPR Final a Pagar
            </span>
            <strong className="ppr-print-green font-heading font-black text-xl text-[#007a36] dark:text-emerald-300">
              {formatBRL(totalFolhaMes)}
            </strong>
            <span className="ppr-print-muted block text-[11px] text-slate-600 dark:text-slate-300">
              {beneficiarios.length} líderes consolidados
            </span>
          </div>
        </div>
      </section>

      {/* COMPOSICAO DETALHADA DO PREMIO A PAGAR (LIDERES) */}
      <section
        data-tour="consolidado-tabela"
        className="glow-card overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <FileSpreadsheet className="w-4 h-4 text-[#009944]" />
            <div>
              <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
                Composição Detalhada do Prêmio a Pagar (Líderes)
              </h3>
              <p className="ppr-print-muted text-[11px] text-slate-500 dark:text-slate-400">
                Mostra as Portas Produzidas, o desconto de Hora Extra, o Prêmio Base da tabela e a faixa progressiva aplicada em cada indicador.
              </p>
            </div>
          </div>
        </div>

        <div className="w-full overflow-x-auto custom-scrollbar">
          <table className="w-full min-w-[920px] text-xs text-left border-collapse">
            <thead className="ppr-print-keep-white bg-slate-900 text-white font-heading uppercase text-[10px]">
              <tr>
                <th className="py-3 px-4">Líder · Área</th>
                <th className="py-3 px-2.5 text-right">Produção / Meta</th>
                <th className="py-3 px-2.5 text-right">Penalidade HE</th>
                <th className="py-3 px-2.5 text-right">Portas Líquidas</th>
                <th className="py-3 px-2.5 text-center">Faixa AGF</th>
                <th className="py-3 px-3 text-right">Prêmio Base</th>
                <th className="py-3 px-3 text-right">Saldo Indic.</th>
                <th className="py-3 px-4 text-right">PPR Final a Pagar</th>
                <th className="print:hidden py-3 px-3 text-right">Memorial</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {beneficiarios.map((b) => {
                const aberto = Boolean(expandidos[b.id]);
                const zerado = b.saldoIndicadoresPct <= -100 + 1e-6 && b.premioFinal <= 0;
                const dobrado = b.saldoIndicadoresPct >= 100 - 1e-6 && b.premioBase > 0;
                return (
                  <React.Fragment key={b.id}>
                    <tr
                      data-tour={`consolidado-row-${b.id}`}
                      className={`bg-white dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-800/50 ${
                        zerado
                          ? "bg-red-50/40 dark:bg-red-950/20"
                          : dobrado
                            ? "bg-emerald-50/40 dark:bg-emerald-950/20"
                            : ""
                      }`}
                    >
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-heading font-black text-sm text-slate-900 dark:text-white">
                            {b.beneficiarioNome}
                          </span>
                          <span
                            className={`ppr-print-chip px-2 py-0.5 rounded-full text-[10px] font-heading font-bold border ${b.perfilBadgeClass}`}
                          >
                            {b.perfilLabel}
                          </span>
                        </div>
                        <div className="font-semibold text-slate-700 dark:text-slate-300 text-[11px] mt-0.5">
                          {b.areaNome}
                        </div>
                        <span className="ppr-print-muted text-[10px] text-slate-500 dark:text-slate-400">
                          {b.equipeResumo}
                        </span>
                      </td>

                      <td className="py-3 px-2.5 text-right tabular font-semibold text-slate-800 dark:text-slate-200 whitespace-nowrap">
                        {b.producaoBrutaTexto}
                      </td>

                      <td className="py-3 px-2.5 text-right tabular whitespace-nowrap">
                        {b.temPenalidadeHE ? (
                          <span className="ppr-print-rose font-bold text-rose-600 dark:text-rose-400">
                            {b.penalidadeHETexto}
                          </span>
                        ) : (
                          <span className="ppr-print-muted text-slate-500">
                            {b.penalidadeHETexto}
                          </span>
                        )}
                      </td>

                      <td className="py-3 px-2.5 text-right tabular whitespace-nowrap">
                        <strong className="text-slate-900 dark:text-white">
                          {b.producaoLiquidaTexto}
                        </strong>
                        <span className="ppr-print-muted block text-[10px] text-slate-500">
                          {b.atingimentoSubtexto}
                        </span>
                      </td>

                      <td className="py-3 px-2.5 text-center">
                        <span className="ppr-print-chip px-2 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 font-mono font-bold text-[11px] text-slate-800 dark:text-slate-200">
                          {b.faixaLabel}
                        </span>
                        <span className="ppr-print-muted block text-[10px] text-slate-500 tabular mt-0.5">
                          ({b.indicePct.toFixed(1).replace(".", ",")}%)
                        </span>
                      </td>

                      <td className="py-3 px-3 text-right tabular font-bold text-slate-900 dark:text-white whitespace-nowrap">
                        {formatBRL(b.premioBase)}
                      </td>

                      <td className="py-3 px-3 text-right tabular whitespace-nowrap">
                        {b.valorSaldoIndicadores > 0 ? (
                          <div>
                            <strong className="ppr-print-green text-emerald-700 dark:text-emerald-300">
                              +{formatBRL(b.valorSaldoIndicadores)}
                            </strong>
                            <span className="ppr-print-green block text-[10px] font-semibold text-emerald-700 dark:text-emerald-400">
                              (+{fmtPct(b.saldoIndicadoresPct)}
                              {dobrado ? " · Dobrado" : ""})
                            </span>
                          </div>
                        ) : b.valorSaldoIndicadores < 0 ? (
                          <div>
                            <strong className="ppr-print-rose text-rose-600 dark:text-rose-400">
                              -{formatBRL(Math.abs(b.valorSaldoIndicadores))}
                            </strong>
                            <span className="ppr-print-rose block text-[10px] font-semibold text-rose-600 dark:text-rose-400">
                              ({fmtPct(b.saldoIndicadoresPct)}
                              {zerado ? " · Zerado" : ""})
                            </span>
                          </div>
                        ) : (
                          <div>
                            <strong className="ppr-print-green text-emerald-700 dark:text-emerald-400">
                              R$ 0,00
                            </strong>
                            <span className="ppr-print-muted block text-[10px] text-slate-500">
                              0% (meta exata)
                            </span>
                          </div>
                        )}
                      </td>

                      <td
                        className={`py-3 px-4 text-right tabular font-heading font-black text-sm whitespace-nowrap ${
                          zerado
                            ? "ppr-print-rose text-red-700 dark:text-red-400"
                            : "ppr-print-green text-[#007a36] dark:text-emerald-300"
                        }`}
                      >
                        {formatBRL(b.premioFinal)}
                      </td>

                      <td className="print:hidden py-3 px-3 text-right">
                        <button
                          type="button"
                          data-tour={`btn-memorial-${b.id}`}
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

                    {/* DETALHAMENTO INLINE DOS INDICADORES PROGRESSIVOS */}
                    {mostrarNotas20 && !aberto && (
                      <tr className="ppr-notes-row bg-slate-50/75 dark:bg-slate-950/40">
                        <td colSpan={9} className="px-4 py-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="ppr-print-muted text-[10px] font-heading font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-400 mr-1">
                              Indicadores Progressivos:
                            </span>
                            {b.avaliacoesFontes.map((av) => (
                              <div
                                key={av.fonte.id}
                                title={`Faixa: ${av.faixaAtingidaLabel}`}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] tabular ${resolverClasseChip(
                                  av
                                )}`}
                              >
                                <span className="font-semibold">
                                  {nomeCurtoFonte(av.fonte.nome)}
                                </span>
                                <span className="ppr-print-muted text-[10px] opacity-80">
                                  {av.valorApurado}
                                  {av.fonte.unidade}
                                </span>
                                {av.status === "bonificado" ? (
                                  <strong
                                    className={
                                      av.nivelBonus === "maximo"
                                        ? "text-white font-black"
                                        : "ppr-print-green text-[#007a36] dark:text-emerald-300"
                                    }
                                  >
                                    +{fmtPct(av.bonusAplicadoPct)} (+
                                    {formatBRL(av.valorBonusReais)})
                                  </strong>
                                ) : av.status === "ok" ? (
                                  <strong className="ppr-print-green text-[#007a36] dark:text-emerald-300 text-[10px]">
                                    Na meta (0%)
                                  </strong>
                                ) : (
                                  <strong
                                    className={
                                      av.nivelSeveridade === "critico"
                                        ? "text-white font-black"
                                        : "ppr-print-rose text-rose-700 dark:text-rose-300"
                                    }
                                  >
                                    -{fmtPct(av.penalidadeAplicadaPct)} (-
                                    {formatBRL(av.valorPenalidadeReais)})
                                  </strong>
                                )}
                              </div>
                            ))}
                          </div>
                        </td>
                      </tr>
                    )}

                    {/* MEMORIAL DE CALCULO EXPANDIDO */}
                    {aberto && (
                      <tr
                        data-tour={`memorial-${b.id}`}
                        className="bg-slate-50/90 dark:bg-slate-950/60"
                      >
                        <td colSpan={9} className="p-4 sm:p-5">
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
                              <span className="ppr-print-green font-heading font-black text-sm tabular text-[#007a36] dark:text-emerald-300">
                                Final a Pagar: {formatBRL(b.premioFinal)}
                              </span>
                            </div>

                            <div className="rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-200">
                              <strong className="text-slate-900 dark:text-white">
                                1. Eficiência Principal — Portas Líquidas e Penalidade de Hora Extra:
                              </strong>{" "}
                              {b.formulaMemoria} → Prêmio Base:{" "}
                              <strong className="tabular text-slate-900 dark:text-white">
                                {formatBRL(b.premioBase)}
                              </strong>
                              .
                            </div>

                            <div>
                              <p className="text-[11px] font-heading font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                                2. Indicadores Progressivos (Na Meta = 0% | Acima = bônus até +20% · teto +100% dobra | Abaixo = desconto até -20% · teto -100% zera):
                              </p>
                              <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
                                <table className="w-full text-[11px] text-left">
                                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-heading uppercase text-[10px]">
                                    <tr>
                                      <th className="py-2 px-3">Indicador</th>
                                      <th className="py-2 px-3 text-right">Apurado</th>
                                      <th className="py-2 px-3 text-right">Meta Esperada</th>
                                      <th className="py-2 px-3 text-center">Faixa Atingida</th>
                                      <th className="py-2 px-3 text-right">% Bônus / Desc.</th>
                                      <th className="py-2 px-3 text-right">Impacto em R$</th>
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
                                            {op} {av.fonte.metaAlvo}
                                            {av.fonte.unidade}
                                          </td>
                                          <td className="py-2 px-3 text-center">
                                            {av.status === "bonificado" ? (
                                              <span
                                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-bold text-[10px] ${classeChipBonus(
                                                  av.nivelBonus
                                                )}`}
                                              >
                                                <CheckCircle2 className="w-3 h-3" />
                                                {av.faixaAtingidaLabel}
                                              </span>
                                            ) : av.status === "ok" ? (
                                              <span className="ppr-print-chip-ok inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                                                <CheckCircle2 className="w-3 h-3" />
                                                Meta Exata (0%)
                                              </span>
                                            ) : (
                                              <span
                                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border font-bold text-[10px] ${classeChipSeveridade(
                                                  av.nivelSeveridade
                                                )}`}
                                              >
                                                <AlertTriangle className="w-3 h-3" />
                                                {av.faixaAtingidaLabel}
                                              </span>
                                            )}
                                          </td>
                                          <td className="py-2 px-3 text-right tabular font-bold">
                                            {av.status === "bonificado" ? (
                                              <span className="ppr-print-green text-emerald-700 dark:text-emerald-400">
                                                +{fmtPct(av.bonusAplicadoPct)}
                                              </span>
                                            ) : av.status === "ok" ? (
                                              <span className="text-slate-600 dark:text-slate-300">
                                                0,0%
                                              </span>
                                            ) : (
                                              <span className="ppr-print-rose text-rose-600 dark:text-rose-400">
                                                -{fmtPct(av.penalidadeAplicadaPct)}
                                              </span>
                                            )}
                                          </td>
                                          <td className="py-2 px-3 text-right tabular font-heading font-black whitespace-nowrap">
                                            {av.status === "bonificado" ? (
                                              <span className="ppr-print-green text-emerald-700 dark:text-emerald-400">
                                                +{formatBRL(av.valorBonusReais)}
                                              </span>
                                            ) : av.status === "ok" ? (
                                              <span className="text-slate-500">
                                                R$ 0,00
                                              </span>
                                            ) : (
                                              <span className="ppr-print-rose text-rose-600 dark:text-rose-400">
                                                -{formatBRL(av.valorPenalidadeReais)}
                                              </span>
                                            )}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                  <tfoot className="bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 font-heading font-bold">
                                    <tr>
                                      <td
                                        colSpan={4}
                                        className="py-2 px-3 text-right text-[10px] uppercase text-slate-600 dark:text-slate-300"
                                      >
                                        Saldo Líquido dos Indicadores (Bônus +{fmtPct(b.bonusAplicadoPct)} · Descontos -{fmtPct(b.penalidadeAplicadaPct)}):
                                      </td>
                                      <td
                                        className={`py-2 px-3 text-right tabular ${
                                          b.saldoIndicadoresPct > 0
                                            ? "text-emerald-700 dark:text-emerald-400"
                                            : b.saldoIndicadoresPct < 0
                                              ? "text-rose-600 dark:text-rose-400"
                                              : "text-slate-600 dark:text-slate-300"
                                        }`}
                                      >
                                        {b.saldoIndicadoresPct > 0
                                          ? `+${fmtPct(b.saldoIndicadoresPct)}`
                                          : b.saldoIndicadoresPct < 0
                                            ? `${fmtPct(b.saldoIndicadoresPct)}`
                                            : "0,0%"}
                                      </td>
                                      <td
                                        className={`py-2 px-3 text-right tabular font-black whitespace-nowrap ${
                                          b.valorSaldoIndicadores > 0
                                            ? "text-emerald-700 dark:text-emerald-400"
                                            : b.valorSaldoIndicadores < 0
                                              ? "text-rose-600 dark:text-rose-400"
                                              : "text-slate-600 dark:text-slate-300"
                                        }`}
                                      >
                                        {b.valorSaldoIndicadores > 0
                                          ? `+${formatBRL(b.valorSaldoIndicadores)}`
                                          : b.valorSaldoIndicadores < 0
                                            ? `-${formatBRL(Math.abs(b.valorSaldoIndicadores))}`
                                            : "R$ 0,00"}
                                      </td>
                                    </tr>
                                  </tfoot>
                                </table>
                              </div>
                            </div>

                            <div className="rounded-xl px-3.5 py-2.5 text-xs font-semibold bg-emerald-50 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800">
                              <strong>3. Fechamento Monetário:</strong> Prêmio Base{" "}
                              <strong>{formatBRL(b.premioBase)}</strong> + Bônus{" "}
                              <strong>
                                {b.valorBonus > 0
                                  ? `+${formatBRL(b.valorBonus)} (+${fmtPct(b.bonusAplicadoPct)})`
                                  : "R$ 0,00 (0%)"}
                              </strong>{" "}
                              − Descontos{" "}
                              <strong>
                                {b.valorPenalidade > 0
                                  ? `${formatBRL(b.valorPenalidade)} (-${fmtPct(b.penalidadeAplicadaPct)})`
                                  : "R$ 0,00 (0%)"}
                              </strong>{" "}
                              = <strong>{formatBRL(b.premioFinal)}</strong>.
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
                  colSpan={5}
                  className="py-3 px-4 text-right font-black text-xs uppercase text-slate-700 dark:text-slate-200"
                >
                  TOTAL CONSOLIDADO DA FOLHA PPR ({beneficiarios.length} LÍDERES):
                </td>
                <td className="py-3 px-3 text-right tabular font-black text-slate-900 dark:text-white whitespace-nowrap">
                  {formatBRL(totais.somaBase)}
                </td>
                <td
                  className={`py-3 px-3 text-right tabular font-black whitespace-nowrap ${
                    totais.somaSaldo > 0
                      ? "ppr-print-green text-[#007a36] dark:text-emerald-400"
                      : totais.somaSaldo < 0
                        ? "ppr-print-rose text-rose-600 dark:text-rose-400"
                        : "text-slate-700 dark:text-slate-300"
                  }`}
                >
                  {totais.somaSaldo > 0
                    ? `+${formatBRL(totais.somaSaldo)}`
                    : totais.somaSaldo < 0
                      ? `-${formatBRL(Math.abs(totais.somaSaldo))}`
                      : "R$ 0,00"}
                </td>
                <td className="ppr-print-green py-3 px-4 text-right tabular font-black text-base text-[#007a36] dark:text-emerald-300 whitespace-nowrap">
                  {formatBRL(totalFolhaMes)}
                </td>
                <td className="print:hidden" />
              </tr>
            </tfoot>
          </table>
        </div>
      </section>

      {/* ASSINATURAS DE CONFERENCIA (SOMENTE NA IMPRESSAO / PDF) */}
      <div className="hidden print:grid grid-cols-3 gap-8 pt-10 text-center text-xs text-slate-800">
        <div className="border-t border-slate-400 pt-2">
          <p className="font-bold">Recursos Humanos / Conferência</p>
          <p className="ppr-print-muted text-[10px] text-slate-500">AGF Portas e Rodapés</p>
        </div>
        <div className="border-t border-slate-400 pt-2">
          <p className="font-bold">Coordenação Geral ({resultadoGeral.config.liderNome})</p>
          <p className="ppr-print-muted text-[10px] text-slate-500">Validação Operacional</p>
        </div>
        <div className="border-t border-slate-400 pt-2">
          <p className="font-bold">Diretoria / Financeiro</p>
          <p className="ppr-print-muted text-[10px] text-slate-500">Autorização de Pagamento</p>
        </div>
      </div>

      {/* RODAPE DE NAVEGACAO */}
      <div className="print:hidden flex flex-wrap items-center justify-between gap-3 pt-1">
        <GlassCapsuleButton
          variant="porcelain"
          icon={<ArrowLeft className="w-4 h-4" />}
          onClick={onVoltarIndicadores}
        >
          Voltar ao Passo 3 (Notas &amp; Qualidade)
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
