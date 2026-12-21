"use client";

import React, { useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  CloudOff,
  DoorOpen,
  FileSpreadsheet,
  RefreshCw,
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
import { AppFooter } from "@/components/ui/footer";
import { ProducaoEHorasView } from "@/components/ProducaoEHorasView";
import { AvaliacaoQualidadeView } from "@/components/AvaliacaoQualidadeView";
import { ResultadoConsolidadoView } from "@/components/ResultadoConsolidadoView";
import { RegrasFontesView } from "@/components/RegrasFontesView";
import { FechamentoPPRModal } from "@/components/FechamentoPPRModal";

type ActiveStep = "regras" | "producao" | "indicadores" | "consolidado";

function DashboardContent() {
  const {
    state,
    syncStatus,
    syncError,
    sincronizarAgora,
    resultadosSetores,
    resultadoQualidade,
    resultadoGeral,
    totalFolhaMes,
    toastMessage,
    toastVariant,
  } = usePPR();
  const [activeStep, setActiveStep] = useState<ActiveStep>("regras");
  const [fechamentoOpen, setFechamentoOpen] = useState(false);

  const fp = resultadoGeral.funilPlanta;
  const totalLideres = state.setores.length + 2;

  const lideresComBonusOuOk = [
    resultadoGeral.saldoIndicadoresPct >= 0,
    resultadoQualidade.saldoIndicadoresPct >= 0,
    ...resultadosSetores.map((r) => r.saldoIndicadoresPct >= 0),
  ].filter(Boolean).length;

  const steps: Array<{
    id: ActiveStep;
    label: string;
    icon: React.ReactNode;
  }> = [
    {
      id: "regras",
      label: "1. Configuração & Regras",
      icon: <SlidersHorizontal className="w-4 h-4 shrink-0 relative z-10" />,
    },
    {
      id: "producao",
      label: "2. Produção & Horas",
      icon: <DoorOpen className="w-4 h-4 shrink-0 relative z-10" />,
    },
    {
      id: "indicadores",
      label: "3. Notas & Indicadores",
      icon: <ClipboardCheck className="w-4 h-4 shrink-0 relative z-10" />,
    },
    {
      id: "consolidado",
      label: `4. Resultado Consolidado (${totalLideres} Líderes)`,
      icon: <FileSpreadsheet className="w-4 h-4 shrink-0 relative z-10" />,
    },
  ];

  return (
    <div className="ppr-print-root min-h-screen w-full max-w-full overflow-x-clip print:overflow-visible flex flex-col">
      <Navbar onOpenFechamento={() => setFechamentoOpen(true)} />

      <main className="ppr-print-main flex-1 max-w-[1440px] w-full mx-auto px-3 sm:px-6 lg:px-8 py-6 space-y-6">
        {(syncStatus === "error" || syncStatus === "offline") && (
          <div
            role="alert"
            className={`print:hidden rounded-2xl border px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs font-heading font-bold ${
              syncStatus === "offline"
                ? "bg-amber-50 border-amber-300 text-amber-900"
                : "bg-rose-50 border-rose-300 text-rose-900"
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              {syncStatus === "offline" ? (
                <CloudOff className="w-4 h-4 text-amber-600 shrink-0" />
              ) : (
                <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              )}
              <span className="truncate">
                {syncStatus === "offline"
                  ? "Você está offline. As alterações não estão sendo enviadas para a nuvem."
                  : `Atenção: falha na sincronização com a nuvem (${syncError || "erro de rede"}).`}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void sincronizarAgora()}
              className="px-3 py-1.5 rounded-full bg-white border border-current/25 hover:bg-slate-50 inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              Tentar novamente
            </button>
          </div>
        )}

        {/* 4 EXECUTIVE METRIC CARDS GUIADOS */}
        <section
          data-tour="kpi-strip"
          className="print:hidden grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-5"
        >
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
            title="Indicadores Progressivos"
            value={`${lideresComBonusOuOk} / ${totalLideres} sem perda`}
            subtitle="-20% a +20% por item (-100% zera · +100% dobra)"
            tooltip="Escala simétrica progressiva: na meta exata = 0%. Abaixo da meta desconta (-5% até -20%, zera em -100%). Acima da meta bonifica (+5% até +20%, dobra em +100%)."
            icon={ClipboardCheck}
            color="violet"
            active={activeStep === "indicadores"}
            onClick={() => setActiveStep("indicadores")}
          />
          <SquircleKpiCard
            badgeNumber={4}
            title="Folha PRR Liderança"
            value={formatBRL(totalFolhaMes)}
            subtitle={`Soma dos ${totalLideres} líderes — ver demonstrativo`}
            tooltip="Soma final de todos os líderes (Geral + Qualidade + Setores) considerando portas líquidas e o saldo progressivo (descontos e bônus) dos indicadores."
            icon={Scale}
            color="emerald"
            active={activeStep === "consolidado"}
            onClick={() => setActiveStep("consolidado")}
          />
        </section>

        {/* STEPPER GUIADO (CÁPSULAS GLOSSY 3D) */}
        <div className="print:hidden flex flex-wrap items-center justify-between gap-2.5">
          <div
            role="tablist"
            data-tour="stepper-tabs"
            className="glass-panel p-1.5 rounded-3xl xl:rounded-full flex flex-wrap items-center gap-1.5"
          >
            {steps.map((step) => {
              const isActive = activeStep === step.id;
              return (
                <button
                  key={step.id}
                  data-tour={`tab-${step.id}`}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  onClick={() => setActiveStep(step.id)}
                  className={`glossy-pill min-h-[40px] px-3.5 sm:px-4 py-1.5 text-xs gap-1.5 whitespace-nowrap ${
                    isActive ? "glossy-pill-navy" : "glossy-pill-white"
                  }`}
                >
                  {step.icon}
                  <span className="relative z-10">{step.label}</span>
                </button>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setFechamentoOpen(true)}
            className="glossy-pill glossy-pill-emerald px-3.5 py-1.5 text-xs gap-1.5 min-h-[40px] whitespace-nowrap shrink-0"
          >
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0 relative z-10" />
            <span className="relative z-10">
              Siga 1 → 2 → 3 → 4 · Fechar Mês
            </span>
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

      <AppFooter />

      <FechamentoPPRModal
        open={fechamentoOpen}
        onClose={() => setFechamentoOpen(false)}
      />

      {toastMessage && (
        <div
          role={toastVariant === "error" ? "alert" : "status"}
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-2xl text-white shadow-2xl text-xs font-heading font-bold border max-w-md ${
            toastVariant === "error"
              ? "bg-rose-700 border-rose-300/60"
              : toastVariant === "success"
                ? "bg-emerald-700 border-emerald-300/60"
                : "glass-navy border-sky-300/35"
          }`}
        >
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
