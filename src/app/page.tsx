"use client";

import React, { useState } from "react";
import {
  CheckCircle2,
  ClipboardList,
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
import { FormularioHorasView } from "@/components/FormularioHorasView";
import { RegrasFontesView } from "@/components/RegrasFontesView";
import { FechamentoPPRModal } from "@/components/FechamentoPPRModal";

type ActiveStep = "formulario" | "apuracao" | "regras";

function DashboardContent() {
  const { state, resultadosSetores, toastMessage } = usePPR();
  const [activeStep, setActiveStep] = useState<ActiveStep>("formulario");
  const [formularioSetorId, setFormularioSetorId] = useState<string | undefined>(
    undefined
  );
  const [fechamentoOpen, setFechamentoOpen] = useState(false);

  const totalPagarMes = resultadosSetores.reduce(
    (acc, r) => acc + r.premioFinal,
    0
  );
  const totalHorasFormulario = resultadosSetores.reduce(
    (acc, r) => acc + r.totalHorasFormulario,
    0
  );
  const totalRegistros = resultadosSetores.reduce(
    (acc, r) => acc + r.totalRegistrosFormulario,
    0
  );
  const totalFuncionarios = resultadosSetores.reduce(
    (acc, r) => acc + r.qtdFuncionarios,
    0
  );
  const setoresZerados = resultadosSetores.filter(
    (r) => r.anulouPorMinimo
  ).length;

  const steps: Array<{
    id: ActiveStep;
    stepNum: number;
    label: string;
    hint: string;
    icon: React.ReactNode;
    accent: string;
  }> = [
    {
      id: "formulario",
      stepNum: 1,
      label: "1. Lançar Formulário",
      hint: "Horários da folha",
      icon: <ClipboardList className="w-4 h-4" />,
      accent:
        "bg-gradient-to-b from-cyan-400 via-sky-500 to-blue-600 text-white shadow-[0_10px_22px_-4px_rgba(14,165,233,0.6)] border-cyan-300/60",
    },
    {
      id: "apuracao",
      stepNum: 2,
      label: "2. Conferir Líderes e Metas",
      hint: "Preencher metas e ver R$",
      icon: <Users className="w-4 h-4" />,
      accent:
        "bg-gradient-to-b from-amber-300 via-amber-400 to-orange-500 text-slate-950 shadow-[0_10px_22px_-4px_rgba(245,158,11,0.55)] border-amber-200/80",
    },
    {
      id: "regras",
      stepNum: 3,
      label: "3. Fontes e Regras",
      hint: "Mínimos, +20% e faixas",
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
    <div className="min-h-screen w-full max-w-full overflow-x-hidden flex flex-col">
      <Navbar onOpenFechamento={() => setFechamentoOpen(true)} />

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* 4 SQUIRCLE KPI CARDS CLICÁVEIS COM TOOLTIP */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <SquircleKpiCard
            badgeNumber={1}
            title="Passo 1 · Formulário"
            value={formatHorasDecimais(totalHorasFormulario)}
            subtitle={`${totalRegistros} lançamentos no mês`}
            tooltip="Soma de todas as horas lançadas no Formulário de Controle de Horas neste mês (já descontando atrasos). Clique no card para lançar."
            icon={ClipboardList}
            color="blue"
            active={activeStep === "formulario"}
            onClick={() => setActiveStep("formulario")}
          />
          <SquircleKpiCard
            badgeNumber={2}
            title="Passo 2 · Líderes"
            value={`${state.setores.length} setores`}
            subtitle={`${totalFuncionarios} funcionários na equipe`}
            tooltip="Cada setor tem um líder responsável. A produção divide o total de horas do setor pelo número de funcionários. Clique para conferir."
            icon={Users}
            color="amber"
            active={activeStep === "apuracao"}
            onClick={() => setActiveStep("apuracao")}
          />
          <SquircleKpiCard
            badgeNumber={3}
            title="Passo 3 · Fontes (+20%)"
            value={`${state.fontes.length} fontes`}
            subtitle={`Teto +${state.tetoBonusFontesPct}% • Trava mínima`}
            tooltip="Fontes como Qualidade, Horas Extras, Faltas, Atrasos e 5S somam até +20% sobre a produção. Se qualquer fonte falhar o mínimo aceitável, zera tudo."
            icon={SlidersHorizontal}
            color="violet"
            active={activeStep === "regras"}
            onClick={() => setActiveStep("regras")}
          />
          <SquircleKpiCard
            badgeNumber={4}
            title="Total PPR do Mês"
            value={formatBRL(totalPagarMes)}
            subtitle={
              setoresZerados > 0
                ? `${setoresZerados} setor(es) zerado(s) no mínimo`
                : "Atualizado ao vivo — clique p/ fechar"
            }
            tooltip="Soma do PPR final de todos os líderes de setor após aplicar o bônus de até +20% e verificar as travas mínimas. Clique para abrir o fechamento."
            icon={Scale}
            color="emerald"
            onClick={() => setFechamentoOpen(true)}
          />
        </section>

        {/* STEPPER GUIADO (TACTILE PILL TABS) */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div
            role="tablist"
            className="flex flex-wrap items-center gap-2.5 p-2 rounded-3xl bg-white/75 dark:bg-slate-900/75 backdrop-blur-xl border border-slate-200/80 dark:border-slate-800/80 shadow-sm"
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
                  className={`min-h-[44px] px-5 py-2 rounded-full font-heading font-bold text-xs sm:text-sm transition-all duration-300 flex items-center gap-2 cursor-pointer border ${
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
            <span>Siga 1 → 2 → 3 e finalize em Fechar Mês</span>
          </button>
        </div>

        {/* CONTEÚDO DO PASSO ATIVO */}
        {activeStep === "formulario" && (
          <FormularioHorasView
            key={`${state.competenciaAtual}-${formularioSetorId ?? "default"}`}
            initialSetorId={formularioSetorId}
            onAvancarParaLideres={() => setActiveStep("apuracao")}
          />
        )}
        {activeStep === "apuracao" && (
          <ApuracaoLideresView
            onAbrirFormularioSetor={handleAbrirFormularioSetor}
            onAbrirFontes={() => setActiveStep("regras")}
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
