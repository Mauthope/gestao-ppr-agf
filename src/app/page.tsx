"use client";

import React, { useState } from "react";
import { ClipboardList, SlidersHorizontal, Table2 } from "lucide-react";
import { PPRProvider, usePPR } from "@/context/PPRContext";
import { formatHorasDecimais } from "@/services/pprCalculator";
import { formatBRL } from "@/lib/utils";
import { Navbar } from "@/components/Navbar";
import { ApuracaoLideresView } from "@/components/ApuracaoLideresView";
import { FormularioHorasView } from "@/components/FormularioHorasView";
import { RegrasFontesView } from "@/components/RegrasFontesView";
import { FechamentoPPRModal } from "@/components/FechamentoPPRModal";

type ActiveTab = "apuracao" | "formulario" | "regras";

function DashboardContent() {
  const { state, resultadosSetores, toastMessage } = usePPR();
  const [activeTab, setActiveTab] = useState<ActiveTab>("apuracao");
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

  const tabs: Array<{ id: ActiveTab; label: string; icon: React.ReactNode }> = [
    {
      id: "apuracao",
      label: "Apuração dos Líderes",
      icon: <Table2 className="w-4 h-4" />,
    },
    {
      id: "formulario",
      label: "Formulário de Horas",
      icon: <ClipboardList className="w-4 h-4" />,
    },
    {
      id: "regras",
      label: "Fontes e Regras",
      icon: <SlidersHorizontal className="w-4 h-4" />,
    },
  ];

  const handleAbrirFormularioSetor = (setorId: string) => {
    setFormularioSetorId(setorId);
    setActiveTab("formulario");
  };

  return (
    <div className="min-h-screen w-full flex flex-col">
      <Navbar onOpenFechamento={() => setFechamentoOpen(true)} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {/* RESUMO ESSENCIAL (3 NÚMEROS) */}
        <section className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="rams-surface px-4 py-3.5 flex items-baseline justify-between">
            <span className="text-xs font-medium text-[var(--ink-secondary)]">
              Líderes de Setor
            </span>
            <span className="text-xl font-bold tabular text-[var(--ink-primary)]">
              {state.setores.length}
            </span>
          </div>

          <div className="rams-surface px-4 py-3.5 flex items-baseline justify-between">
            <span className="text-xs font-medium text-[var(--ink-secondary)]">
              Horas no Formulário ({totalRegistros})
            </span>
            <span className="text-xl font-bold tabular text-[var(--ink-primary)]">
              {formatHorasDecimais(totalHorasFormulario)}
            </span>
          </div>

          <div className="rams-surface px-4 py-3.5 flex items-baseline justify-between">
            <span className="text-xs font-medium text-[var(--ink-secondary)]">
              Total PPR do Mês
            </span>
            <span className="text-xl font-bold tabular text-[#15803d] dark:text-[#4ade80]">
              {formatBRL(totalPagarMes)}
            </span>
          </div>
        </section>

        {/* NAVEGAÇÃO SEGMENTADA */}
        <div
          role="tablist"
          className="rams-inset p-1 inline-flex flex-wrap items-center gap-1"
        >
          {tabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                role="tab"
                type="button"
                aria-selected={active}
                onClick={() => setActiveTab(tab.id)}
                className={`h-10 px-4 rounded-md text-xs sm:text-sm font-medium flex items-center gap-2 transition-colors cursor-pointer ${
                  active
                    ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs"
                    : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
                }`}
              >
                {tab.icon}
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* CONTEÚDO */}
        {activeTab === "apuracao" && (
          <ApuracaoLideresView
            onAbrirFormularioSetor={handleAbrirFormularioSetor}
            onAbrirFontes={() => setActiveTab("regras")}
          />
        )}
        {activeTab === "formulario" && (
          <FormularioHorasView
            key={`${state.competenciaAtual}-${formularioSetorId ?? "default"}`}
            initialSetorId={formularioSetorId}
          />
        )}
        {activeTab === "regras" && <RegrasFontesView />}
      </main>

      <FechamentoPPRModal
        open={fechamentoOpen}
        onClose={() => setFechamentoOpen(false)}
      />

      {toastMessage && (
        <div className="fixed bottom-5 right-5 z-50 px-4 py-2.5 rounded-lg bg-[#18181b] text-white dark:bg-[#f4f4f5] dark:text-[#18181b] text-xs font-medium shadow-lg">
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
