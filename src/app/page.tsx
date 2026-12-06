"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  ClipboardCheck,
  ClipboardList,
  FileSpreadsheet,
  Scale,
  SlidersHorizontal,
  Users,
} from "lucide-react";
import { PPRProvider, usePPR } from "@/context/PPRContext";
import { formatHorasDecimais } from "@/services/pprCalculator";
import { formatBRL } from "@/lib/utils";
import { Navbar } from "@/components/Navbar";
import { SquircleKpiCard } from "@/components/ui/squircle-kpi-card";
import { ApuracaoLideresView } from "@/components/ApuracaoLideresView";
import { AvaliacaoQualidadeView } from "@/components/AvaliacaoQualidadeView";
import { FormularioHorasView } from "@/components/FormularioHorasView";
import { ResultadoConsolidadoView } from "@/components/ResultadoConsolidadoView";
import { RegrasFontesView } from "@/components/RegrasFontesView";
import { FechamentoPPRModal } from "@/components/FechamentoPPRModal";

type ActiveStep =
  | "formulario"
  | "qualidade"
  | "apuracao"
  | "consolidado"
  | "regras";

function DashboardContent() {
  const {
    state,
    resultadosSetores,
    resultadoQualidade,
    resultadoGeral,
    totalFolhaMes,
    totalFolhaColaboradores,
    totalFolhaGeral,
    toastMessage,
  } = usePPR();
  const [activeStep, setActiveStep] = useState<ActiveStep>("formulario");
  const [formularioSetorId, setFormularioSetorId] = useState<string | undefined>(
    undefined
  );
  const [fechamentoOpen, setFechamentoOpen] = useState(false);

  const totalHorasFormulario = resultadosSetores.reduce(
    (acc, r) => acc + r.totalHorasFormulario,
    0
  );
  const totalHorasDescontosForm = resultadosSetores.reduce(
    (acc, r) => acc + r.totalHorasDescontosFormulario,
    0
  );
  const totalHorasAtestadoForm = resultadosSetores.reduce(
    (acc, r) => acc + r.totalHorasAtestado,
    0
  );
  const totalRegistros = resultadosSetores.reduce(
    (acc, r) => acc + r.totalRegistrosFormulario,
    0
  );
  const totalLideres = state.setores.length + 2; // Setores + Qualidade + Geral

  const steps: Array<{
    id: ActiveStep;
    label: string;
    icon: React.ReactNode;
    accent: string;
  }> = [
    {
      id: "formulario",
      label: "1. Formulário de Horas",
      icon: <ClipboardList className="w-4 h-4" />,
      accent:
        "bg-gradient-to-b from-cyan-400 via-sky-500 to-blue-600 text-white shadow-[0_10px_22px_-4px_rgba(14,165,233,0.6)] border-cyan-300/60",
    },
    {
      id: "qualidade",
      label: `2. Qualidade (${state.liderQualidade.liderNome})`,
      icon: <ClipboardCheck className="w-4 h-4" />,
      accent:
        "bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 text-slate-950 shadow-[0_10px_22px_-4px_rgba(245,158,11,0.55)] border-amber-200/80",
    },
    {
      id: "apuracao",
      label: `3. Líderes & Geral (${state.liderGeral.liderNome})`,
      icon: <Users className="w-4 h-4" />,
      accent:
        "bg-gradient-to-b from-emerald-400 via-emerald-500 to-teal-600 text-white shadow-[0_10px_22px_-4px_rgba(16,185,129,0.55)] border-emerald-300/60",
    },
    {
      id: "consolidado",
      label: "4. Resultado Consolidado",
      icon: <FileSpreadsheet className="w-4 h-4" />,
      accent:
        "bg-gradient-to-b from-[#00b050] via-[#009944] to-emerald-800 text-white shadow-[0_10px_22px_-4px_rgba(0,153,68,0.55)] border-emerald-300/60",
    },
    {
      id: "regras",
      label: "5. Regras e Tabelas",
      icon: <SlidersHorizontal className="w-4 h-4" />,
      accent:
        "bg-gradient-to-b from-violet-500 via-purple-600 to-indigo-700 text-white shadow-[0_10px_22px_-4px_rgba(139,92,246,0.6)] border-violet-300/60",
    },
  ];

  const handleAbrirFormularioSetor = (setorId: string) => {
    setFormularioSetorId(setorId);
    setActiveStep("formulario");
  };

  return (
    <div className="ppr-print-root min-h-screen w-full max-w-full overflow-x-hidden print:overflow-visible flex flex-col">
      <Navbar onOpenFechamento={() => setFechamentoOpen(true)} />

      <main className="ppr-print-main flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* 4 SQUIRCLE KPI CARDS GUIADOS */}
        <section className="print:hidden grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <SquircleKpiCard
            badgeNumber={1}
            title="Passo 1 · Formulário"
            value={`+${formatHorasDecimais(totalHorasFormulario)}`}
            subtitle={
              totalHorasDescontosForm > 0 || totalHorasAtestadoForm > 0
                ? `${totalRegistros} lanç. • -${formatHorasDecimais(totalHorasDescontosForm)} ocorr. / ${formatHorasDecimais(totalHorasAtestadoForm)} atest.`
                : `${totalRegistros} lançamentos • ${resultadoGeral.totalFuncionariosPlanta} pessoas`
            }
            tooltip="Resumo da Central de Horas no mês: Horas Extras somadas (+), ocorrências de falta/atraso/saída (-) e atestados justificados."
            icon={ClipboardList}
            color="blue"
            active={activeStep === "formulario"}
            onClick={() => setActiveStep("formulario")}
          />
          <SquircleKpiCard
            badgeNumber={2}
            title={`Passo 2 · ${state.liderQualidade.liderNome}`}
            value={formatBRL(resultadoQualidade.premioFinal)}
            subtitle={`Índice Qualidade: ${resultadoQualidade.indiceQualidadePct.toFixed(1).replace(".", ",")}%`}
            tooltip={`Etapa onde ${state.liderQualidade.liderNome} avalia Retrabalho, Gestão de Quadros e 5S dos setores e calcula o próprio PPR da Qualidade.`}
            icon={ClipboardCheck}
            color="amber"
            active={activeStep === "qualidade"}
            onClick={() => setActiveStep("qualidade")}
          />
          <SquircleKpiCard
            badgeNumber={3}
            title={`Passo 3 · ${state.liderGeral.liderNome} & Setores`}
            value={formatBRL(resultadoGeral.premioFinal)}
            subtitle={`PPR ${state.liderGeral.liderNome} • ${totalLideres} líderes ativos`}
            tooltip={`Mostra o resultado automático da Líder Geral (${state.liderGeral.liderNome}), da Qualidade e dos ${state.setores.length} líderes de setor.`}
            icon={Users}
            color="violet"
            active={activeStep === "apuracao"}
            onClick={() => setActiveStep("apuracao")}
          />
          <SquircleKpiCard
            badgeNumber={4}
            title="Folha PPR Total"
            value={formatBRL(totalFolhaGeral)}
            subtitle={`Líderes: ${formatBRL(totalFolhaMes)} • Equipes: ${formatBRL(totalFolhaColaboradores)}`}
            tooltip="Soma final de toda a folha PPR (Líderes + Equipes Operacionais), já considerando a tabela Operacional AGF, bônus de até +20% e travas mínimas. Clique para abrir o demonstrativo consolidado."
            icon={Scale}
            color="emerald"
            active={activeStep === "consolidado"}
            onClick={() => setActiveStep("consolidado")}
          />
        </section>

        {/* STEPPER GUIADO (TACTILE PILL TABS) */}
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
        {activeStep === "formulario" && (
          <FormularioHorasView
            key={`${state.competenciaAtual}-${formularioSetorId ?? "default"}`}
            initialSetorId={formularioSetorId}
            onAvancarParaLideres={() => setActiveStep("qualidade")}
          />
        )}
        {activeStep === "qualidade" && (
          <AvaliacaoQualidadeView
            onVoltarFormulario={() => setActiveStep("formulario")}
            onAvancarParaLideres={() => setActiveStep("apuracao")}
          />
        )}
        {activeStep === "apuracao" && (
          <ApuracaoLideresView
            onAbrirFormularioSetor={handleAbrirFormularioSetor}
            onAbrirQualidade={() => setActiveStep("qualidade")}
            onAbrirFontes={() => setActiveStep("regras")}
            onAbrirFechamento={() => setFechamentoOpen(true)}
          />
        )}
        {activeStep === "consolidado" && (
          <ResultadoConsolidadoView
            onVoltarLideres={() => setActiveStep("apuracao")}
            onAbrirFechamento={() => setFechamentoOpen(true)}
          />
        )}
        {activeStep === "regras" && (
          <RegrasFontesView
            onVoltarParaLideres={() => setActiveStep("apuracao")}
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
