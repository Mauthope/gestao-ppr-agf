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
  Search,
  ShieldCheck,
  Users,
} from "lucide-react";
import { usePPR } from "@/context/PPRContext";
import {
  calcularDetalheBonusPorFonte,
  formatHorasDecimais,
} from "@/services/pprCalculator";
import { formatBRL } from "@/lib/utils";
import type { AvaliacaoFonteResultado, DetalheNotaBonus } from "@/types/ppr";
import { GlassCapsuleButton } from "./ui/glass-capsule-button";

function nomeCurtoFonte(nome: string): string {
  const n = nome.toLowerCase();
  if (n.includes("retrabalho")) return "Retrabalho";
  if (n.includes("quadros")) return "Quadros";
  if (n.includes("5s")) return "5S";
  if (n.includes("horas extras")) return "H. Extras";
  return nome.length > 14 ? `${nome.slice(0, 13)}…` : nome;
}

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
  notasBonus: DetalheNotaBonus[];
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
    totalFolhaColaboradores,
    totalFolhaGeral,
    exportarConsolidadoDetalhadoCSV,
  } = usePPR();

  const [expandidos, setExpandidos] = useState<Record<string, boolean>>({});
  const [expandidosColab, setExpandidosColab] = useState<Record<string, boolean>>({});
  const [mostrarNotas20, setMostrarNotas20] = useState(true);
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
        notasBonus: calcularDetalheBonusPorFonte({
          avaliacoesFontes: resultadoGeral.avaliacoesFontes,
          premioBase: resultadoGeral.premioProducao,
          somaBrutaBonusPct: resultadoGeral.somaBrutaBonusPct,
          bonusAplicadoPct: resultadoGeral.bonusAplicadoPct,
          valorBonusTotal: resultadoGeral.valorBonusFontes,
          anulou: resultadoGeral.anulouPorMinimo,
        }),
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
        notasBonus: calcularDetalheBonusPorFonte({
          avaliacoesFontes: resultadoQualidade.avaliacoesFontes,
          premioBase: resultadoQualidade.premioBaseQualidade,
          somaBrutaBonusPct: resultadoQualidade.somaBrutaBonusPct,
          bonusAplicadoPct: resultadoQualidade.bonusAplicadoPct,
          valorBonusTotal: resultadoQualidade.valorBonusFontes,
          anulou: resultadoQualidade.anulouPorMinimo,
        }),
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
        notasBonus: calcularDetalheBonusPorFonte({
          avaliacoesFontes: r.avaliacoesFontes,
          premioBase: r.premioProducao,
          somaBrutaBonusPct: r.somaBrutaBonusPct,
          bonusAplicadoPct: r.bonusAplicadoPct,
          valorBonusTotal: r.valorBonusFontes,
          anulou: r.anulouPorMinimo,
        }),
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

  const resumoOperacionalGlobal = useMemo(() => {
    const totalPagos = resultadosSetores.reduce(
      (acc, r) => acc + r.qtdColaboradoresPagos,
      0
    );
    const totalAnulados = resultadosSetores.reduce(
      (acc, r) => acc + r.qtdColaboradoresAnulados,
      0
    );
    const totalPessoas = resultadosSetores.reduce(
      (acc, r) => acc + r.qtdFuncionarios,
      0
    );
    return { totalPagos, totalAnulados, totalPessoas };
  }, [resultadosSetores]);

  interface LinhaColaboradorAuditoria {
    key: string;
    setorId: string;
    setorNome: string;
    liderNome: string;
    horasBaseCLT: number;
    colaboradorNome: string;
    isGrupoPadrao: boolean;
    qtdPessoasGrupo: number;
    qtdElegiveisGrupo: number;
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
    eficienciaUsadaPct: number;
    faixaLabel: string;
    premioBase: number;
    somaBrutaBonusPct: number;
    bonusPct: number;
    tetoAtingido: boolean;
    valorBonus: number;
    anulou: boolean;
    motivoAnulacao?: string;
    premioUnitario: number;
    premioFinal: number;
    notasBonus: DetalheNotaBonus[];
  }

  const baseEficienciaModo = state.baseEficienciaColaborador ?? "individual";
  const aplicarBonusColab = state.aplicarBonusSetorColaborador ?? true;
  const zerarPorFaltaIndiv = state.zerarColaboradorPorFaltaIndividual ?? true;

  const linhasColaboradores = useMemo(() => {
    const buscaNorm = buscaColab.trim().toLowerCase();
    const lista: LinhaColaboradorAuditoria[] = [];

    for (const r of resultadosSetores) {
      if (filtroSetorColab !== "todos" && r.setor.id !== filtroSetorColab) {
        continue;
      }

      for (const det of r.detalhesFuncionarios) {
        if (
          buscaNorm &&
          !det.funcionario.nome.toLowerCase().includes(buscaNorm)
        ) {
          continue;
        }
        const notasBonus = calcularDetalheBonusPorFonte({
          avaliacoesFontes: r.avaliacoesFontes,
          premioBase: det.premioBaseColaborador,
          somaBrutaBonusPct: r.somaBrutaBonusPct,
          bonusAplicadoPct: det.bonusColaboradorPct,
          valorBonusTotal: det.valorBonusColaborador,
          anulou: det.anulouColaborador,
          aplicarBonus: aplicarBonusColab,
        });
        lista.push({
          key: det.funcionario.id,
          setorId: r.setor.id,
          setorNome: r.setor.nome,
          liderNome: r.setor.liderNome,
          horasBaseCLT: r.setor.horasBaseCLT || 220,
          colaboradorNome: det.funcionario.nome,
          isGrupoPadrao: false,
          qtdPessoasGrupo: 1,
          qtdElegiveisGrupo: det.anulouColaborador ? 0 : 1,
          horasNormais: det.horasNormais,
          horasExtras: det.horasFormulario,
          horasDescForm: det.horasDescontoFormulario,
          horasDescManual: det.funcionario.horasDescontoManual,
          horasAtestado: det.horasAtestado,
          minutosAtraso: det.minutosAtrasoFormulario,
          faltaLabel: det.teveFaltaIndividual
            ? det.qtdFaltasInjustificadasForm > 0
              ? `Sim (${det.qtdFaltasInjustificadasForm}x P1)`
              : "Sim (Manual)"
            : "Não",
          teveFalta: det.teveFaltaIndividual,
          horasEfetivas: det.horasEfetivas,
          eficienciaIndivPct: det.eficienciaIndividualPct,
          eficienciaUsadaPct: det.eficienciaUsadaCalculoPct,
          faixaLabel: det.faixaColaboradorLabel,
          premioBase: det.premioBaseColaborador,
          somaBrutaBonusPct: r.somaBrutaBonusPct,
          bonusPct: det.bonusColaboradorPct,
          tetoAtingido: r.tetoAtingido && aplicarBonusColab && !det.anulouColaborador,
          valorBonus: det.valorBonusColaborador,
          anulou: det.anulouColaborador,
          motivoAnulacao: det.motivoAnulacaoColaborador,
          premioUnitario: det.premioFinalColaborador,
          premioFinal: det.premioFinalColaborador,
          notasBonus,
        });
      }

      if (r.resumoNaoListados && !buscaNorm) {
        const grp = r.resumoNaoListados;
        const notasBonus = calcularDetalheBonusPorFonte({
          avaliacoesFontes: r.avaliacoesFontes,
          premioBase: grp.premioBaseUnitario,
          somaBrutaBonusPct: r.somaBrutaBonusPct,
          bonusAplicadoPct: grp.bonusPct,
          valorBonusTotal: grp.valorBonusUnitario,
          anulou: grp.anulouPorSetor,
          aplicarBonus: aplicarBonusColab,
        });
        lista.push({
          key: `${r.setor.id}_nao_listados`,
          setorId: r.setor.id,
          setorNome: r.setor.nome,
          liderNome: r.setor.liderNome,
          horasBaseCLT: r.setor.horasBaseCLT || 220,
          colaboradorNome: `Demais colaboradores (${grp.qtdPessoas} pessoas × ${r.setor.horasNormaisPadrao}h)`,
          isGrupoPadrao: true,
          qtdPessoasGrupo: grp.qtdPessoas,
          qtdElegiveisGrupo: grp.qtdElegiveis,
          horasNormais: grp.horasNormais,
          horasExtras: grp.horasExtras,
          horasDescForm: grp.horasDescForm,
          horasDescManual: grp.horasDescManual,
          horasAtestado: grp.horasAtestado,
          minutosAtraso: 0,
          faltaLabel:
            grp.qtdComFalta > 0 ? `${grp.qtdComFalta} pessoa(s)` : "Não",
          teveFalta: grp.qtdComFalta > 0,
          horasEfetivas: grp.horasEfetivas,
          eficienciaIndivPct: grp.eficienciaMediaPct,
          eficienciaUsadaPct: grp.eficienciaUsadaCalculoPct,
          faixaLabel: grp.faixaLabel,
          premioBase: grp.premioBaseUnitario,
          somaBrutaBonusPct: r.somaBrutaBonusPct,
          bonusPct: grp.bonusPct,
          tetoAtingido: r.tetoAtingido && aplicarBonusColab && !grp.anulouPorSetor,
          valorBonus: grp.valorBonusUnitario,
          anulou: grp.anulouPorSetor,
          motivoAnulacao: grp.motivoAnulacao,
          premioUnitario: grp.premioFinalUnitario,
          premioFinal: grp.premioFinalTotalGrupo,
          notasBonus,
        });
      }
    }

    return lista;
  }, [resultadosSetores, filtroSetorColab, buscaColab, aplicarBonusColab]);

  const totaisColaboradores = useMemo(() => {
    const notasTotais: Record<string, number> = {};
    state.fontes.forEach((f) => {
      notasTotais[f.id] = 0;
    });

    const acc = linhasColaboradores.reduce(
      (sum, l) => {
        const mult = l.isGrupoPadrao ? l.qtdElegiveisGrupo : l.anulou ? 0 : 1;
        l.notasBonus.forEach((nb) => {
          notasTotais[nb.fonteId] = Number(
            ((notasTotais[nb.fonteId] ?? 0) + nb.valorEfetivoReais * mult).toFixed(2)
          );
        });
        return {
          pessoas: sum.pessoas + l.qtdPessoasGrupo,
          normais: sum.normais + l.horasNormais,
          extras: sum.extras + l.horasExtras,
          descForm: sum.descForm + l.horasDescForm,
          descManual: sum.descManual + l.horasDescManual,
          atestado: sum.atestado + l.horasAtestado,
          efetivas: sum.efetivas + l.horasEfetivas,
          baseTotal: Number((sum.baseTotal + l.premioBase * mult).toFixed(2)),
          bonusTotal: Number((sum.bonusTotal + l.valorBonus * mult).toFixed(2)),
          premioFinal: Number((sum.premioFinal + l.premioFinal).toFixed(2)),
        };
      },
      {
        pessoas: 0,
        normais: 0,
        extras: 0,
        descForm: 0,
        descManual: 0,
        atestado: 0,
        efetivas: 0,
        baseTotal: 0,
        bonusTotal: 0,
        premioFinal: 0,
      }
    );

    return { ...acc, notasTotais };
  }, [linhasColaboradores, state.fontes]);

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
                  <span>Notas 20% em R$: Visível</span>
                </>
              ) : (
                <>
                  <EyeOff className="w-3.5 h-3.5" />
                  <span>Mostrar Notas 20% em R$</span>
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
        <div className="px-5 sm:px-6 pb-5 grid grid-cols-2 lg:grid-cols-4 print:grid-cols-4 gap-3 text-xs tabular">
          <div className="ppr-print-card rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/50 p-3.5">
            <span className="ppr-print-muted block text-[10px] font-heading font-bold uppercase text-slate-500 dark:text-slate-400">
              Folha Líderes ({beneficiarios.length})
            </span>
            <strong className="font-heading font-black text-lg text-slate-900 dark:text-white">
              {formatBRL(totalFolhaMes)}
            </strong>
            <span className="ppr-print-muted block text-[11px] text-slate-500">
              Base {formatBRL(totaisPagamento.somaBase)} + Bônus {formatBRL(totaisPagamento.somaBonus)}
            </span>
          </div>

          <div className="ppr-print-card rounded-2xl border border-cyan-200 dark:border-cyan-800/70 bg-cyan-50/70 dark:bg-cyan-950/30 p-3.5">
            <span className="ppr-print-cyan block text-[10px] font-heading font-bold uppercase text-cyan-900 dark:text-cyan-300">
              Folha Colaboradores ({resumoOperacionalGlobal.totalPessoas} pessoas)
            </span>
            <strong className="ppr-print-cyan font-heading font-black text-lg text-cyan-800 dark:text-cyan-300">
              {formatBRL(totalFolhaColaboradores)}
            </strong>
            <span className="ppr-print-muted block text-[11px] text-slate-600 dark:text-slate-400">
              {resumoOperacionalGlobal.totalPagos} com prêmio · {resumoOperacionalGlobal.totalAnulados} anulado(s)
            </span>
          </div>

          <div className="ppr-print-card-emerald rounded-2xl border border-emerald-300 dark:border-emerald-700 bg-emerald-50 dark:bg-emerald-950/40 p-3.5">
            <span className="ppr-print-green block text-[10px] font-heading font-bold uppercase text-emerald-900 dark:text-emerald-200">
              Folha PPR Total Geral
            </span>
            <strong className="ppr-print-green font-heading font-black text-xl text-[#007a36] dark:text-emerald-300">
              {formatBRL(totalFolhaGeral)}
            </strong>
            <span className="ppr-print-muted block text-[11px] text-slate-600 dark:text-slate-300">
              Líderes + Equipes Operacionais
            </span>
          </div>

          <div
            className={`ppr-print-card rounded-2xl border p-3.5 ${
              totaisPagamento.anulados > 0 || resumoOperacionalGlobal.totalAnulados > 0
                ? "border-rose-300 bg-rose-50/80 dark:border-rose-800 dark:bg-rose-950/30"
                : "border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-950/50"
            }`}
          >
            <span className="ppr-print-muted block text-[10px] font-heading font-bold uppercase text-slate-600 dark:text-slate-300">
              Regra Operacional Ativa
            </span>
            <strong className="font-heading font-black text-sm text-slate-900 dark:text-white block mt-0.5">
              {baseEficienciaModo === "setor"
                ? "Eficiência do Setor"
                : "Eficiência Individual (/ 220h)"}
            </strong>
            <span className="ppr-print-muted block text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
              80% = R$ 450 · {aplicarBonusColab ? `Bônus +${state.tetoBonusFontesPct}%` : "Sem bônus"} ·{" "}
              {zerarPorFaltaIndiv ? "Falta zera" : "Falta não zera"}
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
                          ? "ppr-row-anulado bg-rose-50/70 dark:bg-rose-950/25"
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

                    {/* DETALHAMENTO INLINE DAS NOTAS QUE COMPOEM OS +20% (LIDERES) */}
                    {mostrarNotas20 && !aberto && (
                      <tr className="ppr-notes-row bg-slate-50/75 dark:bg-slate-950/40">
                        <td colSpan={10} className="px-4 py-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="ppr-print-muted text-[10px] font-heading font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-400 mr-1">
                              Notas +{state.tetoBonusFontesPct}%:
                            </span>
                            {b.notasBonus.map((nb) => (
                              <div
                                key={nb.fonteId}
                                className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] tabular ${
                                  nb.status === "anulou"
                                    ? "ppr-print-chip-err bg-rose-50 border-rose-300 text-rose-800 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-200"
                                    : nb.valorEfetivoReais > 0
                                      ? "ppr-print-chip-ok bg-white border-emerald-200 text-slate-800 dark:bg-slate-900 dark:border-emerald-800/70 dark:text-slate-200"
                                      : "ppr-print-chip bg-white/70 border-slate-200 text-slate-500 dark:bg-slate-900/60 dark:border-slate-800 dark:text-slate-400"
                                }`}
                              >
                                <span className="font-semibold">
                                  {nomeCurtoFonte(nb.fonteNome)}
                                </span>
                                <span className="ppr-print-muted text-[10px] opacity-80">
                                  {nb.valorApurado}
                                  {nb.unidade}
                                </span>
                                <span className="text-[10px] font-bold opacity-75">
                                  ({nb.status === "anulou"
                                    ? "ZERA"
                                    : `+${nb.bonusEfetivoPct.toFixed(nb.bonusEfetivoPct % 1 === 0 ? 0 : 1).replace(".", ",")}%`})
                                </span>
                                <strong
                                  className={
                                    nb.status === "anulou"
                                      ? "ppr-print-rose text-rose-700 dark:text-rose-300"
                                      : nb.valorEfetivoReais > 0
                                        ? "ppr-print-green text-[#007a36] dark:text-emerald-300"
                                        : "ppr-print-muted text-slate-400"
                                  }
                                >
                                  {nb.status === "anulou"
                                    ? "R$ 0,00"
                                    : `+${formatBRL(nb.valorEfetivoReais)}`}
                                </strong>
                              </div>
                            ))}
                            {b.tetoAtingido && (
                              <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                                (rateado ao teto +{state.tetoBonusFontesPct}%)
                              </span>
                            )}
                          </div>
                        </td>
                      </tr>
                    )}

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
                                2. Apuração e Valor em R$ de cada Nota que compõe os +{state.tetoBonusFontesPct}%:
                              </p>
                              <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
                                <table className="w-full text-[11px] text-left">
                                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-heading uppercase text-[10px]">
                                    <tr>
                                      <th className="py-2 px-3">Fonte / Nota</th>
                                      <th className="py-2 px-3 text-right">Apurado</th>
                                      <th className="py-2 px-3 text-right">Mínimo Aceitável</th>
                                      <th className="py-2 px-3 text-right">Meta Bônus</th>
                                      <th className="py-2 px-3 text-center">Situação</th>
                                      <th className="py-2 px-3 text-right">Peso Ganho (%)</th>
                                      <th className="py-2 px-3 text-right">Valor da Nota (R$)</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {b.notasBonus.map((nb) => {
                                      const op = nb.direcao === "menor" ? "≤" : "≥";
                                      return (
                                        <tr key={nb.fonteId}>
                                          <td className="py-2 px-3 font-semibold text-slate-900 dark:text-white">
                                            {nb.fonteNome}
                                          </td>
                                          <td className="py-2 px-3 text-right tabular font-bold text-slate-900 dark:text-white">
                                            {nb.valorApurado}
                                            {nb.unidade}
                                          </td>
                                          <td className="py-2 px-3 text-right tabular text-slate-600 dark:text-slate-300">
                                            {op} {nb.minimoAceitavel}
                                            {nb.unidade}
                                          </td>
                                          <td className="py-2 px-3 text-right tabular text-slate-600 dark:text-slate-300">
                                            {op} {nb.metaBonus}
                                            {nb.unidade}
                                          </td>
                                          <td className="py-2 px-3 text-center">
                                            {nb.status === "anulou" ? (
                                              <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold text-[10px]">
                                                Abaixo do Mínimo (Zera)
                                              </span>
                                            ) : nb.status === "meta" ? (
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
                                            {nb.status === "anulou" ? (
                                              <span className="text-rose-600">ZERA</span>
                                            ) : (
                                              <>
                                                +{nb.bonusEfetivoPct.toFixed(nb.bonusEfetivoPct % 1 === 0 ? 0 : 2).replace(".", ",")}%
                                                {b.tetoAtingido && nb.bonusNominalPct > nb.bonusEfetivoPct && (
                                                  <span className="block text-[9px] font-normal text-slate-400">
                                                    nom. +{nb.bonusNominalPct}%
                                                  </span>
                                                )}
                                              </>
                                            )}
                                          </td>
                                          <td
                                            className={`py-2 px-3 text-right tabular font-heading font-black whitespace-nowrap ${
                                              b.anulouPorMinimo
                                                ? "line-through text-slate-400"
                                                : nb.valorEfetivoReais > 0
                                                  ? "text-[#007a36] dark:text-emerald-300"
                                                  : "text-slate-400"
                                            }`}
                                          >
                                            {b.anulouPorMinimo
                                              ? formatBRL(nb.valorNominalReais)
                                              : `+${formatBRL(nb.valorEfetivoReais)}`}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                  <tfoot className="bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 font-heading font-bold">
                                    <tr>
                                      <td colSpan={5} className="py-2 px-3 text-right text-[10px] uppercase text-slate-600 dark:text-slate-300">
                                        Soma das Notas de Bônus{b.tetoAtingido ? ` (limitado ao teto de +${state.tetoBonusFontesPct}%)` : ""}:
                                      </td>
                                      <td className="py-2 px-3 text-right tabular text-emerald-700 dark:text-emerald-300">
                                        {b.anulouPorMinimo
                                          ? "0,0%"
                                          : `+${b.bonusAplicadoPct.toFixed(1).replace(".", ",")}%`}
                                      </td>
                                      <td className="py-2 px-3 text-right tabular font-black text-[#007a36] dark:text-emerald-300 whitespace-nowrap">
                                        {b.anulouPorMinimo
                                          ? "R$ 0,00"
                                          : `+${formatBRL(b.valorBonus)}`}
                                      </td>
                                    </tr>
                                  </tfoot>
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

      {/* SECAO 2: PAGAMENTO E AUDITORIA INDIVIDUAL POR COLABORADOR DAS EQUIPES */}
      <section className="ppr-print-break-before glow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <Users className="w-4 h-4 text-cyan-600 dark:text-cyan-400" />
              <div>
                <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
                  2. Pagamento &amp; Auditoria por Colaborador das Equipes (Tabela Operacional AGF)
                </h3>
                <p className="ppr-print-muted text-[11px] text-slate-500 dark:text-slate-400">
                  Faixa operacional (72% = R$ 50 até 93%+ = R$ 1.100 · Meta 80% = R$ 450) aplicada sobre a{" "}
                  <strong>
                    {baseEficienciaModo === "setor"
                      ? "eficiência do setor"
                      : "eficiência individual (/ 220h)"}
                  </strong>
                  {aplicarBonusColab
                    ? ` + bônus/trava das fontes do setor (até +${state.tetoBonusFontesPct}%)`
                    : ""}
                  {zerarPorFaltaIndiv
                    ? " · falta injustificada individual zera o prêmio."
                    : "."}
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

          <div className="hidden print:block text-[10px] font-semibold text-slate-600">
            Recorte impresso:{" "}
            {filtroSetorColab === "todos"
              ? "Todos os Setores"
              : state.setores.find((s) => s.id === filtroSetorColab)?.nome ?? "Todos os Setores"}
            {buscaColab.trim() ? ` · Busca: "${buscaColab.trim()}"` : ""}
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
          <table className="w-full min-w-[860px] text-xs text-left border-collapse">
            <thead className="ppr-print-keep-white bg-slate-900 text-white font-heading uppercase text-[10px]">
              <tr>
                <th className="py-3 px-4">Colaborador · Setor</th>
                <th className="py-3 px-2.5 text-right">Horas (Norm / Ext / Desc)</th>
                <th className="py-3 px-2.5 text-center">Falta / Atr.</th>
                <th className="py-3 px-2.5 text-right">Efetivas</th>
                <th className="py-3 px-2.5 text-right">Efic.</th>
                <th className="py-3 px-2.5 text-center">Faixa</th>
                <th className="py-3 px-2.5 text-right">Base (R$)</th>
                <th className="py-3 px-2.5 text-right">Bônus (+{state.tetoBonusFontesPct}%)</th>
                <th className="py-3 px-2.5 text-center">Situação</th>
                <th className="py-3 px-4 text-right">Valor a Pagar</th>
                <th className="print:hidden py-3 px-2.5 text-right">Memorial</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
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
                linhasColaboradores.map((l) => {
                  const totalDesc = Number(
                    (l.horasDescForm + l.horasDescManual).toFixed(2)
                  );
                  const abaixoFaixa = !l.anulou && l.premioBase <= 0;
                  const abertoColab = Boolean(expandidosColab[l.key]);

                  return (
                    <React.Fragment key={l.key}>
                      <tr
                        className={
                          l.anulou
                            ? "ppr-row-anulado bg-rose-50/60 dark:bg-rose-950/20"
                            : l.isGrupoPadrao
                              ? "bg-slate-50/90 dark:bg-slate-950/50 text-slate-700 dark:text-slate-300"
                              : "bg-white dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                        }
                      >
                        <td className="py-2.5 px-4">
                          <div
                            className={`font-semibold text-slate-900 dark:text-white ${
                              l.isGrupoPadrao ? "italic" : ""
                            }`}
                          >
                            {l.colaboradorNome}
                          </div>
                          <div className="ppr-print-muted text-[11px] text-slate-500 dark:text-slate-400">
                            {l.setorNome} ({l.liderNome})
                          </div>
                        </td>

                        <td className="py-2.5 px-2.5 text-right tabular">
                          <div className="flex flex-wrap items-center justify-end gap-x-2 gap-y-0.5">
                            <span className="text-slate-700 dark:text-slate-200 font-medium">
                              {formatHorasDecimais(l.horasNormais)}
                            </span>
                            {l.horasExtras > 0 && (
                              <span className="ppr-print-cyan font-bold text-cyan-700 dark:text-cyan-300">
                                +{formatHorasDecimais(l.horasExtras)}
                              </span>
                            )}
                            {totalDesc > 0 && (
                              <span
                                className="ppr-print-rose font-semibold text-rose-600 dark:text-rose-400"
                                title={
                                  l.horasDescForm > 0 && l.horasDescManual > 0
                                    ? `Passo 1: -${formatHorasDecimais(l.horasDescForm)} · Ajuste manual: -${formatHorasDecimais(l.horasDescManual)}`
                                    : l.horasDescManual > 0
                                      ? "Ajuste manual"
                                      : "Passo 1"
                                }
                              >
                                -{formatHorasDecimais(totalDesc)}
                              </span>
                            )}
                          </div>
                          {(totalDesc > 0 || l.horasAtestado > 0) && (
                            <div className="ppr-print-muted text-[10px] text-slate-500 flex flex-wrap justify-end gap-1.5">
                              {l.horasDescForm > 0 && (
                                <span>P1: -{formatHorasDecimais(l.horasDescForm)}</span>
                              )}
                              {l.horasDescManual > 0 && (
                                <span>Man: -{formatHorasDecimais(l.horasDescManual)}</span>
                              )}
                              {l.horasAtestado > 0 && (
                                <span className="text-indigo-700 dark:text-indigo-300">
                                  Atest: {formatHorasDecimais(l.horasAtestado)}
                                </span>
                              )}
                            </div>
                          )}
                        </td>

                        <td className="py-2.5 px-2.5 text-center">
                          <div className="flex flex-col items-center gap-0.5">
                            {l.teveFalta ? (
                              <span className="ppr-print-chip-err px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 text-[10px] font-bold">
                                Falta: {l.faltaLabel}
                              </span>
                            ) : (
                              <span className="ppr-print-muted text-slate-400">Não</span>
                            )}
                            {l.minutosAtraso > 0 && (
                              <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 tabular">
                                {l.minutosAtraso}m atraso
                              </span>
                            )}
                          </div>
                        </td>

                        <td className="py-2.5 px-2.5 text-right tabular font-heading font-black text-slate-900 dark:text-white whitespace-nowrap">
                          {formatHorasDecimais(l.horasEfetivas)}
                        </td>

                        <td className="py-2.5 px-2.5 text-right tabular font-bold text-slate-700 dark:text-slate-200 whitespace-nowrap">
                          {l.eficienciaIndivPct.toFixed(1).replace(".", ",")}%
                          {baseEficienciaModo === "setor" && (
                            <span className="ppr-print-muted block text-[10px] font-normal text-slate-500">
                              setor {l.eficienciaUsadaPct.toFixed(1).replace(".", ",")}%
                            </span>
                          )}
                        </td>

                        <td className="py-2.5 px-2.5 text-center">
                          <span
                            className={`ppr-print-chip px-2 py-0.5 rounded-md font-mono font-bold text-[11px] ${
                              abaixoFaixa
                                ? "bg-slate-200/80 dark:bg-slate-800 text-slate-500"
                                : "bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200"
                            }`}
                          >
                            {l.faixaLabel}
                          </span>
                        </td>

                        <td
                          className={`py-2.5 px-2.5 text-right tabular font-semibold whitespace-nowrap ${
                            l.anulou
                              ? "line-through text-slate-400"
                              : "text-slate-800 dark:text-slate-200"
                          }`}
                        >
                          {formatBRL(l.premioBase)}
                          {l.isGrupoPadrao && (
                            <span className="ppr-print-muted block text-[10px] font-normal text-slate-500">
                              por pessoa
                            </span>
                          )}
                        </td>

                        <td className="py-2.5 px-2.5 text-right tabular whitespace-nowrap">
                          {l.anulou || abaixoFaixa ? (
                            <span className="ppr-print-muted text-slate-400">-</span>
                          ) : l.bonusPct > 0 ? (
                            <div>
                              <span className="ppr-print-green font-bold text-emerald-700 dark:text-emerald-400">
                                +{formatBRL(l.valorBonus)}
                                {l.isGrupoPadrao ? "/p" : ""}
                              </span>
                              <span className="ppr-print-muted block text-[10px] text-slate-500">
                                +{l.bonusPct.toFixed(1).replace(".", ",")}%
                              </span>
                            </div>
                          ) : (
                            <span className="ppr-print-muted text-slate-500">R$ 0,00</span>
                          )}
                        </td>

                        <td className="py-2.5 px-2.5 text-center">
                          {l.anulou ? (
                            <div className="flex flex-col items-center">
                              <span className="ppr-print-chip-err inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 border border-rose-300 text-[10px] font-heading font-bold">
                                <AlertTriangle className="w-3 h-3" />
                                Anulado
                              </span>
                              {l.motivoAnulacao && (
                                <span className="ppr-print-rose text-[10px] text-rose-700 dark:text-rose-300 mt-0.5 max-w-[140px] leading-tight">
                                  {l.motivoAnulacao}
                                </span>
                              )}
                            </div>
                          ) : abaixoFaixa ? (
                            <span className="ppr-print-chip px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[10px] font-heading font-bold">
                              Abaixo 72%
                            </span>
                          ) : (
                            <span className="ppr-print-chip-ok inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[10px] font-heading font-bold">
                              <CheckCircle2 className="w-3 h-3" />
                              Aprovado
                            </span>
                          )}
                        </td>

                        <td
                          className={`py-2.5 px-4 text-right tabular font-heading font-black text-sm whitespace-nowrap ${
                            l.anulou
                              ? "ppr-print-rose text-rose-600 dark:text-rose-400"
                              : l.premioFinal > 0
                                ? "ppr-print-green text-[#007a36] dark:text-emerald-300"
                                : "ppr-print-muted text-slate-400 dark:text-slate-500"
                          }`}
                        >
                          {formatBRL(l.premioFinal)}
                          {l.isGrupoPadrao && l.premioUnitario > 0 && (
                            <span className="ppr-print-muted block text-[10px] font-sans font-semibold text-slate-500 dark:text-slate-400">
                              {l.qtdElegiveisGrupo} eleg. × {formatBRL(l.premioUnitario)}
                            </span>
                          )}
                        </td>

                        <td className="print:hidden py-2.5 px-2.5 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandidosColab((prev) => ({
                                ...prev,
                                [l.key]: !prev[l.key],
                              }))
                            }
                            className="h-7 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-[11px] font-heading font-bold text-slate-800 dark:text-slate-200 hover:border-cyan-500 inline-flex items-center gap-1 cursor-pointer whitespace-nowrap"
                          >
                            <span>{abertoColab ? "Ocultar" : "Ver"}</span>
                            {abertoColab ? (
                              <ChevronUp className="w-3 h-3" />
                            ) : (
                              <ChevronDown className="w-3 h-3" />
                            )}
                          </button>
                        </td>
                      </tr>

                      {/* FAIXA INLINE DE CADA NOTA DOS +20% EM R$ (ZERO SCROLL HORIZONTAL E 100% NITIDA NO PDF) */}
                      {mostrarNotas20 && !abertoColab && (
                        <tr className="ppr-notes-row bg-slate-50/75 dark:bg-slate-950/40">
                          <td colSpan={11} className="px-4 py-1.5">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="ppr-print-muted text-[10px] font-heading font-extrabold uppercase tracking-wide text-slate-500 dark:text-slate-400 mr-1">
                                Notas +{state.tetoBonusFontesPct}%{l.isGrupoPadrao ? " (/pess.)" : ""}:
                              </span>
                              {l.notasBonus.map((nb) => {
                                const valUnit = nb.valorEfetivoReais;
                                const isAnulouFonte = nb.status === "anulou";
                                const isGanhou =
                                  !l.anulou && !abaixoFaixa && valUnit > 0;
                                return (
                                  <div
                                    key={nb.fonteId}
                                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] tabular ${
                                      isAnulouFonte
                                        ? "ppr-print-chip-err bg-rose-50 border-rose-300 text-rose-800 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-200"
                                        : isGanhou
                                          ? "ppr-print-chip-ok bg-white border-emerald-200 text-slate-800 dark:bg-slate-900 dark:border-emerald-800/70 dark:text-slate-200"
                                          : "ppr-print-chip bg-white/70 border-slate-200 text-slate-500 dark:bg-slate-900/60 dark:border-slate-800 dark:text-slate-400"
                                    }`}
                                  >
                                    <span className="font-semibold">
                                      {nomeCurtoFonte(nb.fonteNome)}
                                    </span>
                                    <span className="ppr-print-muted text-[10px] opacity-80">
                                      ({isAnulouFonte
                                        ? "ZERA"
                                        : isGanhou
                                          ? `+${nb.bonusEfetivoPct.toFixed(nb.bonusEfetivoPct % 1 === 0 ? 0 : 1).replace(".", ",")}%`
                                          : "0%"})
                                    </span>
                                    <strong
                                      className={
                                        isAnulouFonte
                                          ? "ppr-print-rose text-rose-700 dark:text-rose-300"
                                          : isGanhou
                                            ? "ppr-print-green text-[#007a36] dark:text-emerald-300"
                                            : "ppr-print-muted text-slate-400"
                                      }
                                    >
                                      {isGanhou
                                        ? `+${formatBRL(valUnit)}`
                                        : "R$ 0,00"}
                                    </strong>
                                    {l.isGrupoPadrao && isGanhou && (
                                      <span className="ppr-print-muted text-[10px] text-slate-500">
                                        · grp {formatBRL(valUnit * l.qtdElegiveisGrupo)}
                                      </span>
                                    )}
                                  </div>
                                );
                              })}
                            </div>
                          </td>
                        </tr>
                      )}

                      {/* MEMORIAL DE CALCULO EXPANDIDO DO COLABORADOR */}
                      {abertoColab && (
                        <tr className="bg-slate-50/90 dark:bg-slate-950/60">
                          <td colSpan={11} className="p-4 sm:p-5">
                            <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-slate-200 dark:border-slate-800">
                                <div className="flex items-center gap-2 font-heading font-extrabold text-xs text-slate-900 dark:text-white">
                                  <Users className="w-4 h-4 text-cyan-600" />
                                  <span>
                                    Memorial Individual — {l.colaboradorNome} ({l.setorNome} · Líder {l.liderNome})
                                  </span>
                                </div>
                                <span className="ppr-print-green font-heading font-black text-sm tabular text-[#007a36] dark:text-emerald-300">
                                  A Pagar: {formatBRL(l.premioFinal)}
                                </span>
                              </div>

                              <div className="rounded-xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-xs text-slate-700 dark:text-slate-200">
                                <strong className="text-slate-900 dark:text-white">
                                  1. Eficiência e Prêmio Base (Tabela Operacional AGF):
                                </strong>{" "}
                                ({formatHorasDecimais(l.horasNormais)} normais +{" "}
                                {formatHorasDecimais(l.horasExtras)} extras −{" "}
                                {formatHorasDecimais(totalDesc)} descontos) ={" "}
                                <strong>{formatHorasDecimais(l.horasEfetivas)}</strong>
                                {l.isGrupoPadrao
                                  ? ` ÷ ${l.qtdPessoasGrupo} pessoas ÷ ${l.horasBaseCLT}h`
                                  : ` ÷ ${l.horasBaseCLT}h`}{" "}
                                = <strong>{l.eficienciaIndivPct.toFixed(2).replace(".", ",")}%</strong>
                                {baseEficienciaModo === "setor"
                                  ? ` (usando eficiência do setor: ${l.eficienciaUsadaPct.toFixed(2).replace(".", ",")}%)`
                                  : ""}{" "}
                                → Faixa <strong>{l.faixaLabel}</strong> → Base{" "}
                                <strong className="tabular text-slate-900 dark:text-white">
                                  {formatBRL(l.premioBase)}
                                  {l.isGrupoPadrao ? " por pessoa" : ""}
                                </strong>
                                .
                              </div>

                              <div>
                                <p className="text-[11px] font-heading font-bold text-slate-700 dark:text-slate-300 mb-1.5">
                                  2. Composição em R$ de cada Nota que forma os +{state.tetoBonusFontesPct}% (Fontes do Setor {l.setorNome}):
                                </p>
                                <div className="rounded-xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
                                  <table className="w-full text-[11px] text-left">
                                    <thead className="bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-heading uppercase text-[10px]">
                                      <tr>
                                        <th className="py-2 px-3">Fonte / Nota</th>
                                        <th className="py-2 px-3 text-right">Apurado no Setor</th>
                                        <th className="py-2 px-3 text-right">Mínimo</th>
                                        <th className="py-2 px-3 text-right">Meta Bônus</th>
                                        <th className="py-2 px-3 text-center">Situação</th>
                                        <th className="py-2 px-3 text-right">Peso Ganho (%)</th>
                                        <th className="py-2 px-3 text-right">
                                          Valor da Nota (R${l.isGrupoPadrao ? "/pess." : ""})
                                        </th>
                                      </tr>
                                    </thead>
                                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                                      {l.notasBonus.map((nb) => {
                                        const op = nb.direcao === "menor" ? "≤" : "≥";
                                        return (
                                          <tr key={nb.fonteId}>
                                            <td className="py-2 px-3 font-semibold text-slate-900 dark:text-white">
                                              {nb.fonteNome}
                                            </td>
                                            <td className="py-2 px-3 text-right tabular font-bold text-slate-900 dark:text-white">
                                              {nb.valorApurado}
                                              {nb.unidade}
                                            </td>
                                            <td className="py-2 px-3 text-right tabular text-slate-600 dark:text-slate-300">
                                              {op} {nb.minimoAceitavel}
                                              {nb.unidade}
                                            </td>
                                            <td className="py-2 px-3 text-right tabular text-slate-600 dark:text-slate-300">
                                              {op} {nb.metaBonus}
                                              {nb.unidade}
                                            </td>
                                            <td className="py-2 px-3 text-center">
                                              {nb.status === "anulou" ? (
                                                <span className="px-2 py-0.5 rounded-full bg-rose-100 text-rose-800 font-bold text-[10px]">
                                                  Abaixo do Mínimo (Zera)
                                                </span>
                                              ) : nb.status === "meta" ? (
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
                                              {nb.status === "anulou"
                                                ? "ZERA"
                                                : l.anulou || abaixoFaixa
                                                  ? "0%"
                                                  : `+${nb.bonusEfetivoPct.toFixed(nb.bonusEfetivoPct % 1 === 0 ? 0 : 2).replace(".", ",")}%`}
                                            </td>
                                            <td
                                              className={`py-2 px-3 text-right tabular font-heading font-black whitespace-nowrap ${
                                                l.anulou
                                                  ? "line-through text-slate-400"
                                                  : nb.valorEfetivoReais > 0
                                                    ? "ppr-print-green text-[#007a36] dark:text-emerald-300"
                                                    : "text-slate-400"
                                              }`}
                                            >
                                              {l.anulou
                                                ? formatBRL(nb.valorNominalReais)
                                                : `+${formatBRL(nb.valorEfetivoReais)}`}
                                            </td>
                                          </tr>
                                        );
                                      })}
                                    </tbody>
                                    <tfoot className="bg-slate-50 dark:bg-slate-900 border-t border-slate-200 dark:border-slate-700 font-heading font-bold">
                                      <tr>
                                        <td colSpan={5} className="py-2 px-3 text-right text-[10px] uppercase text-slate-600 dark:text-slate-300">
                                          Total Bônus das Notas{l.tetoAtingido ? ` (limitado ao teto +${state.tetoBonusFontesPct}%)` : ""}:
                                        </td>
                                        <td className="py-2 px-3 text-right tabular text-emerald-700 dark:text-emerald-300">
                                          {l.anulou || abaixoFaixa
                                            ? "0,0%"
                                            : `+${l.bonusPct.toFixed(1).replace(".", ",")}%`}
                                        </td>
                                        <td className="ppr-print-green py-2 px-3 text-right tabular font-black text-[#007a36] dark:text-emerald-300 whitespace-nowrap">
                                          {l.anulou || abaixoFaixa
                                            ? "R$ 0,00"
                                            : `+${formatBRL(l.valorBonus)}`}
                                        </td>
                                      </tr>
                                    </tfoot>
                                  </table>
                                </div>
                              </div>

                              <div
                                className={`rounded-xl px-3.5 py-2.5 text-xs font-semibold ${
                                  l.anulou
                                    ? "bg-rose-50 dark:bg-rose-950/40 text-rose-900 dark:text-rose-200 border border-rose-200 dark:border-rose-800"
                                    : abaixoFaixa
                                      ? "bg-slate-100 dark:bg-slate-800/70 text-slate-700 dark:text-slate-200 border border-slate-200 dark:border-slate-700"
                                      : "bg-emerald-50 dark:bg-emerald-950/30 text-emerald-950 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800"
                                }`}
                              >
                                {l.anulou ? (
                                  <>
                                    <strong>3. Fechamento Monetário:</strong> Prêmio zerado por{" "}
                                    <strong>{l.motivoAnulacao}</strong>. Valor a pagar: <strong>R$ 0,00</strong>.
                                  </>
                                ) : abaixoFaixa ? (
                                  <>
                                    <strong>3. Fechamento Monetário:</strong> Eficiência abaixo da faixa mínima de 72% da Tabela Operacional. Valor a pagar: <strong>R$ 0,00</strong>.
                                  </>
                                ) : l.isGrupoPadrao ? (
                                  <>
                                    <strong>3. Fechamento Monetário do Grupo:</strong> Base{" "}
                                    <strong>{formatBRL(l.premioBase)}</strong> + Bônus das Notas{" "}
                                    <strong>
                                      +{l.bonusPct.toFixed(1).replace(".", ",")}% ({formatBRL(l.valorBonus)})
                                    </strong>{" "}
                                    = <strong>{formatBRL(l.premioUnitario)} por pessoa</strong> ×{" "}
                                    <strong>{l.qtdElegiveisGrupo} elegível(is)</strong> ={" "}
                                    <strong>{formatBRL(l.premioFinal)}</strong>.
                                  </>
                                ) : (
                                  <>
                                    <strong>3. Fechamento Monetário:</strong> Base{" "}
                                    <strong>{formatBRL(l.premioBase)}</strong> + Bônus das Notas{" "}
                                    <strong>
                                      +{l.bonusPct.toFixed(1).replace(".", ",")}% ({formatBRL(l.valorBonus)})
                                    </strong>{" "}
                                    = <strong>{formatBRL(l.premioFinal)}</strong>.
                                  </>
                                )}
                              </div>
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })
              )}
            </tbody>
            <tfoot className="bg-slate-100 dark:bg-slate-950 border-t-2 border-slate-300 dark:border-slate-700 font-heading font-bold">
              <tr>
                <td className="py-3 px-4 text-right text-[11px] uppercase text-slate-700 dark:text-slate-200">
                  Total do Recorte ({totaisColaboradores.pessoas} pessoas):
                </td>
                <td className="py-3 px-2.5 text-right tabular text-[11px]">
                  <span>{formatHorasDecimais(totaisColaboradores.normais)}</span>
                  <span className="ppr-print-cyan ml-1.5 text-cyan-700 dark:text-cyan-300">
                    +{formatHorasDecimais(totaisColaboradores.extras)}
                  </span>
                  {totaisColaboradores.descForm + totaisColaboradores.descManual > 0 && (
                    <span className="ppr-print-rose ml-1.5 text-rose-600 dark:text-rose-400">
                      -{formatHorasDecimais(totaisColaboradores.descForm + totaisColaboradores.descManual)}
                    </span>
                  )}
                </td>
                <td />
                <td className="py-3 px-2.5 text-right tabular font-black text-slate-900 dark:text-white">
                  {formatHorasDecimais(totaisColaboradores.efetivas)}
                </td>
                <td colSpan={2} className="py-3 px-2.5 text-right text-[10px] uppercase text-slate-500">
                  Totais R$:
                </td>
                <td className="py-3 px-2.5 text-right tabular font-black text-slate-900 dark:text-white whitespace-nowrap">
                  {formatBRL(totaisColaboradores.baseTotal)}
                </td>
                <td className="ppr-print-green py-3 px-2.5 text-right tabular font-black text-emerald-700 dark:text-emerald-300 whitespace-nowrap">
                  +{formatBRL(totaisColaboradores.bonusTotal)}
                </td>
                <td />
                <td className="ppr-print-green py-3 px-4 text-right tabular font-black text-base text-[#007a36] dark:text-emerald-300 whitespace-nowrap">
                  {formatBRL(totaisColaboradores.premioFinal)}
                </td>
                <td className="print:hidden" />
              </tr>
              {mostrarNotas20 && (
                <tr className="ppr-notes-row bg-slate-50 dark:bg-slate-900/70 border-t border-slate-200 dark:border-slate-800">
                  <td colSpan={11} className="px-4 py-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-[11px] tabular">
                      <span className="ppr-print-muted text-[10px] font-heading font-extrabold uppercase text-slate-600 dark:text-slate-300">
                        Total Pago por Nota (Equipes):
                      </span>
                      {state.fontes.map((fonte) => (
                        <span
                          key={fonte.id}
                          className="ppr-print-chip-ok inline-flex items-center gap-1 px-2 py-0.5 rounded-md border border-emerald-200 dark:border-emerald-800 bg-white dark:bg-slate-900"
                        >
                          <span className="font-semibold text-slate-700 dark:text-slate-200">
                            {nomeCurtoFonte(fonte.nome)} (+{fonte.bonusPct}%):
                          </span>
                          <strong className="ppr-print-green text-[#007a36] dark:text-emerald-300">
                            +{formatBRL(totaisColaboradores.notasTotais[fonte.id] ?? 0)}
                          </strong>
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              )}
            </tfoot>
          </table>
        </div>

        {/* BARRA DE FECHAMENTO GERAL (LIDERES + COLABORADORES) */}
        <div className="ppr-print-card-emerald px-5 py-4 bg-emerald-50/70 dark:bg-emerald-950/30 border-t border-emerald-200 dark:border-emerald-800/70 flex flex-wrap items-center justify-between gap-4 text-xs">
          <div className="flex flex-wrap items-center gap-4 tabular">
            <div>
              <span className="ppr-print-muted text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-heading font-bold">
                Subtotal Líderes ({beneficiarios.length})
              </span>
              <strong className="font-heading font-black text-sm text-slate-900 dark:text-white">
                {formatBRL(totalFolhaMes)}
              </strong>
            </div>
            <span className="ppr-print-muted text-slate-400 font-bold">+</span>
            <div>
              <span className="ppr-print-muted text-slate-500 dark:text-slate-400 block text-[10px] uppercase font-heading font-bold">
                Subtotal Colaboradores ({resumoOperacionalGlobal.totalPessoas} pessoas)
              </span>
              <strong className="ppr-print-cyan font-heading font-black text-sm text-cyan-800 dark:text-cyan-300">
                {formatBRL(totalFolhaColaboradores)}
              </strong>
            </div>
          </div>

          <div className="text-right tabular">
            <span className="ppr-print-green block text-[10px] uppercase font-heading font-extrabold text-emerald-900 dark:text-emerald-200">
              Total Geral da Folha PPR ({state.competenciaAtual})
            </span>
            <strong className="ppr-print-green font-heading font-black text-xl text-[#007a36] dark:text-emerald-300">
              {formatBRL(totalFolhaGeral)}
            </strong>
          </div>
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
