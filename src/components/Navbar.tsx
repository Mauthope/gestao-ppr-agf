"use client";

import React from "react";
import { Check, Download, RotateCcw } from "lucide-react";
import { usePPR } from "@/context/PPRContext";
import { ThemeToggle } from "./ui/theme-toggle";

interface NavbarProps {
  onOpenFechamento: () => void;
}

export function Navbar({ onOpenFechamento }: NavbarProps) {
  const {
    state,
    setCompetenciaAtual,
    exportarCSV,
    restaurarDadosIniciais,
  } = usePPR();

  return (
    <header className="sticky top-0 z-40 w-full border-b border-[var(--hairline)] bg-[var(--bg-surface)]/95 backdrop-blur-sm">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#18181b] dark:bg-[#f4f4f5] text-[#f4f3ee] dark:text-[#18181b] flex items-center justify-center font-bold text-xs tracking-tight shrink-0">
            AGF
          </div>
          <div className="flex items-baseline gap-2.5 min-w-0">
            <h1 className="font-semibold text-base text-[var(--ink-primary)] truncate">
              PPR Líderes
            </h1>
            <span className="hidden sm:inline text-xs text-[var(--ink-muted)]">
              Setores
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="competencia-mes">
            Mês de referência
          </label>
          <input
            id="competencia-mes"
            type="month"
            value={state.competenciaAtual}
            onChange={(e) => {
              if (e.target.value) setCompetenciaAtual(e.target.value);
            }}
            className="rams-input h-10 px-3 text-xs font-medium tabular cursor-pointer"
          />

          <button
            type="button"
            onClick={exportarCSV}
            title="Baixar planilha (.csv)"
            className="h-10 px-3 rounded-lg border border-[var(--hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--ink-muted)] flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Planilha</span>
          </button>

          <button
            type="button"
            onClick={restaurarDadosIniciais}
            title="Restaurar exemplo inicial"
            className="w-10 h-10 rounded-lg border border-[var(--hairline)] bg-[var(--bg-surface)] text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:border-[var(--ink-muted)] flex items-center justify-center cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onOpenFechamento}
            className="h-10 px-4 rounded-lg bg-[#ea580c] hover:bg-[#c2410c] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Fechar mês</span>
          </button>

          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
