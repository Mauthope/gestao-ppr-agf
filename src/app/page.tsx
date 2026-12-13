"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  Clock,
  DoorOpen,
  FileSpreadsheet,
  Scale,
  SlidersHorizontal,
} from "lucide-react";
import { PPRProvider, usePPR } from "@/context/PPRContext";
import {
  formatHorasDecimais,
  formatPortasDecimais,
  formatPortasInt,
} from "@/services/pprCalculator";
import { formatBRL } from "@/lib/utils";
import { Navbar } from "@/components/Navbar";
import { SquircleKpiCard } from "@/components/ui/squircle-kpi-card";
import { ProducaoEHorasView } from "@/components/ProducaoEHorasView";
import { AvaliacaoQualidadeView } from "@/components/AvaliacaoQualidadeView";
import { ResultadoConsolidadoView } from "@/components/ResultadoConsolidadoView";
import { RegrasFontesView } from "@/components/RegrasFontesView";
import { FechamentoPPRModal } from "@/components/FechamentoPPRModal";

type ActiveStep = "regras" | "producao" | "indicadores" | "consolidado";

function DashboardContent() {
  const {
    state,
    resultadosSetores,
    resultadoQualidade,
    resultadoGeral,
    totalFolhaMes,
    somaPesosIndicadoresPct,
    fechamento100Ok,
    toastMessage,
  } = usePPR();
  const [activeStep, setActiveStep] = useState<ActiveStep>("regras");
  const [fechamentoOpen, setFechamentoOpen] = useState(false);

  const fp = resultadoGeral.funilPlanta;
  const totalLideres = state.setores.length + 2;

  const lideresSemPerda = [
    resultadoGeral.penalidadeAplicadaPct <= 0,
    resultadoQualidade.penalidadeAplicadaPct <= 0,
    ...resultadosSetores.map((r) => r.penalidadeAplicadaPct <= 0),
  ].filter(Boolean).length;

  const steps: Array<{
    id: ActiveStep;
    label: string;
    icon: React.ReactNode;
    accent: string;
  }> = [
    {
      id: "regras",
      label: fechamento100Ok
        ? "1. Configuração & Regras (100%)"
        : `1. Configuração & Regras (${80 + somaPesosIndicadoresPct}%)`,
      icon: <SlidersHorizontal className="w-4 h-4" />,
      accent:
        "bg-gradient-to-b from-violet-500 via-purple-600 to-indigo-700 text-white shadow-[0_10px_22px_-4px_rgba(139,92,246,0.6)] border-violet-300/60",
    },
    {
      id: "producao",
      label: "2. Produção & Horas (80%)",
      icon: <DoorOpen className="w-4 h-4" />,
      accent:
        "bg-gradient-to-b from-cyan-400 via-sky-500 to-blue-600 text-white shadow-[0_10px_22px_-4px_rgba(14,165,233,0.6)] border-cyan-300/60",
    },
    {
      id: "indicadores",
      label: `3. Notas & Qualidade (${somaPesosIndicadoresPct}%)`,
      icon: <ClipboardCheck className="w-4 h-4" />,
      accent:
        "bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 text-slate-950 shadow-[0_10px_22px_-4px_rgba(245,158,11,0.55)] border-amber-200/80",
    },
    {
      id: "consolidado",
      label: "4. Resultado Consolidado (6 Líderes)",
      icon: <FileSpreadsheet className="w-4 h-4" />,
      accent:
        "bg-gradient-to-b from-[#00b050] via-[#009944] to-emerald-800 text-white shadow-[0_10px_22px_-4px_rgba(0,153,68,0.55)] border-emerald-300/60",
    },
  ];

  return (
    <div className="ppr-print-root min-h-screen w-full max-w-full overflow-x-hidden print:overflow-visible flex flex-col">
      <Navbar onOpenFechamento={() => setFechamentoOpen(true)} />

      <main className="ppr-print-main flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* 4 SQUIRCLE KPI CARDS GUIADOS */}
        <section className="print:hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <SquircleKpiCard
            badgeNumber={1}
            title="Capacidade Produtiva"
            value={`${fp.capacidadeBrutaPct.toFixed(1).replace(".", ",")}%`}
            subtitle={`${formatPortasDecimais(state.portasProduzidasMes)} p. · Meta 80% (${formatPortasInt(state.metaPortasMes)}) · Máx 100% (${formatPortasInt(fp.capacidadeMaximaPortas)})`}
            tooltip="Percentual da capacidade produtiva (0% a 100%). A Meta Padrão equivale a 80%, deixando margem crescente até 100%."
            icon={DoorOpen}
            color="blue"
            active={activeStep === "producao"}
            onClick={() => setActiveStep("producao")}
          />
          <SquircleKpiCard
            badgeNumber={2}
            title="Penalidade Horas Extras"
            value={
              fp.portasPenalidadeHE > 0
                ? `-${formatPortasDecimais(fp.portasPenalidadeHE)} portas`
                : "0 portas"
            }
            subtitle={`Líquido planta: ${formatPortasDecimais(fp.portasLiquidasPPR)} p. (${fp.eficienciaEscalaAgfPct.toFixed(1).replace(".", ",")}% · ${formatHorasDecimais(fp.horasExtrasConsideradas)} HE)`}
            tooltip="Quantidade equivalente de portas descontada da produção por uso de Horas Extras na fábrica."
            icon={Clock}
            color="amber"
            active={activeStep === "producao"}
            onClick={() => setActiveStep("producao")}
          />
          <SquircleKpiCard
            badgeNumber={3}
            title={`Indicadores (${somaPesosIndicadoresPct}%)`}
            value={`${lideresSemPerda} / ${totalLideres} sem perda`}
            subtitle={`80% Produção + ${somaPesosIndicadoresPct}% Indicadores = ${80 + somaPesosIndicadoresPct}%`}
            tooltip="Indicadores de penalização: bater a meta mantém 100% do prêmio (0% perda); não bater desconta o percentual configurado."
            icon={ClipboardCheck}
            color="violet"
            active={activeStep === "indicadores"}
            onClick={() => setActiveStep("indicadores")}
          />
          <SquircleKpiCard
            badgeNumber={4}
            title="Folha PPR Liderança"
            value={formatBRL(totalFolhaMes)}
            subtitle={`Soma dos ${totalLideres} líderes — ver demonstrativo`}
            tooltip="Soma final de todos os líderes (Geral + Qualidade + Setores) já considerando as portas líquidas e eventuais descontos de indicadores."
            icon={Scale}
            color="emerald"
            active={activeStep === "consolidado"}
            onClick={() => setActiveStep("consolidado")}
          />
        </section>

        {/* STEPPER GUIADO (4 ETAPAS PRÁTICAS) */}
        <div className="print:hidden flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            className="flex flex-wrap items-center gap-2 p-2 rounded-3xl bg-white/75 dark:bg-slate-900/75 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm"
          >
            {steps.map((step) => {
              const isActive = activeStep === step.id;
              return (
                <button
                  key={step.id}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  onClick={() => setActiveStep(step.id)}
                  className={`min-h-[44px] px-4 sm:px-5 py-2 rounded-full font-heading font-bold text-xs sm:text-sm transition-all duration-300 flex items-center gap-2 cursor-pointer border ${
                    isActive
                      ? step.accent
                      : "border-transparent bg-transparent text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800/60"
                  }`}
                >
                  {step.icon}
                  <span>{step.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setFechamentoOpen(true)}
            className="text-xs px-4 py-2 rounded-full bg-emerald-50/90 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 font-heading font-bold flex items-center gap-1.5 hover:border-emerald-500 cursor-pointer transition-colors"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Siga 1 → 2 → 3 → 4 e finalize em Fechar Mês</span>
          </button>
        </div>

        {/* CONTEÚDO DO PASSO ATIVO */}
        {activeStep === "regras" && (
          <RegrasFontesView
            onAvancarParaProducao={() => setActiveStep("producao")}
          />
        )}
        {activeStep === "producao" && (
          <ProducaoEHorasView
            onVoltarConfiguracao={() => setActiveStep("regras")}
            onAvancarParaIndicadores={() => setActiveStep("indicadores")}
          />
        )}
        {activeStep === "indicadores" && (
          <AvaliacaoQualidadeView
            onVoltarProducao={() => setActiveStep("producao")}
            onAvancarParaConsolidado={() => setActiveStep("consolidado")}
            onAbrirRegrasIndicadores={() => setActiveStep("regras")}
          />
        )}
        {activeStep === "consolidado" && (
          <ResultadoConsolidadoView
            onVoltarIndicadores={() => setActiveStep("indicadores")}
            onAbrirFechamento={() => setFechamentoOpen(true)}
          />
        )}
      </main>

      <FechamentoPPRModal
        open={fechamentoOpen}
        onClose={() => setFechamentoOpen(false)}
      />

      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl bg-slate-900 text-white border border-cyan-500/40 shadow-2xl text-xs font-heading font-bold">
          {toastMessage}
        </div>
      )}
    </div>
  );
}

export default function HomePage() {
  return (
    <PPRProvider>
      <DashboardContent />
    </PPRProvider>
  );
}
