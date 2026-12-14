"use client";

import React from "react";
import {
  CheckCircle2,
  Download,
  FileText,
  RotateCcw,
} from "lucide-react";
import { usePPR } from "@/context/PPRContext";
import { GlassCapsuleButton } from "./ui/glass-capsule-button";
import { ThemeToggle } from "./ui/theme-toggle";
import { InfoTooltip } from "./ui/info-tooltip";

interface NavbarProps {
  onOpenFechamento: () => void;
}

export function Navbar({ onOpenFechamento }: NavbarProps) {
  const {
    state,
    setCompetenciaAtual,
    exportarExcel,
    restaurarDadosIniciais,
  } = usePPR();

  return (
    <header className="print:hidden sticky top-0 z-40 w-full border-b border-slate-200/80 dark:border-slate-800/80 bg-white/85 dark:bg-slate-950/85 backdrop-blur-xl shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-cyan-500 via-sky-500 to-blue-600 text-white flex items-center justify-center font-heading font-black text-xs tracking-tight shadow-[0_10px_24px_-6px_rgba(6,182,212,0.55)] shrink-0">
            AGF
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h1 className="font-heading font-black text-base sm:text-lg text-slate-900 dark:text-white truncate">
                Gestão PPR
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-heading font-extrabold bg-cyan-100 text-cyan-900 dark:bg-cyan-950 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-800">
                Setores • Qualidade • Geral
              </span>
            </div>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
              1. Configuração &amp; Regras → 2. Produção &amp; Horas → 3. Notas &amp; Indicadores Progressivos → 4. Resultado Consolidado
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 min-h-[44px]">
            <label
              htmlFor="competencia-mes"
              className="text-[11px] font-heading font-bold text-slate-500 dark:text-slate-400 hidden sm:inline"
            >
              Mês:
            </label>
            <input
              id="competencia-mes"
              type="month"
              value={state.competenciaAtual}
              onChange={(e) => {
                if (e.target.value) setCompetenciaAtual(e.target.value);
              }}
              className="bg-transparent text-xs font-heading font-bold text-slate-800 dark:text-slate-100 focus:outline-none cursor-pointer tabular"
            />
            <InfoTooltip
              title="Mês de Apuração"
              text="Escolha o mês que você está calculando. Todos os lançamentos do formulário e os valores dos líderes ficam salvos para este mês."
              align="right"
            />
          </div>

          <a
            href="/Manual_Passo_a_Passo_PPR_AGF.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] px-3.5 py-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-heading font-bold text-slate-800 dark:text-slate-100 hover:border-cyan-500 flex items-center gap-1.5 transition-all"
            title="Abrir Manual Passo a Passo em PDF"
          >
            <FileText className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
            <span className="hidden md:inline">Manual PDF</span>
          </a>

          <button
            type="button"
            onClick={exportarExcel}
            className="min-h-[44px] px-3.5 py-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-heading font-bold text-slate-800 dark:text-slate-100 hover:border-cyan-500 flex items-center gap-1.5 cursor-pointer transition-all"
            title="Baixar planilha Excel (.xlsx) com o resultado consolidado dos líderes"
          >
            <Download className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
            <span className="hidden sm:inline">Excel (.xlsx)</span>
          </button>

          <button
            type="button"
            onClick={restaurarDadosIniciais}
            className="min-h-[44px] px-3 py-2 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-heading font-bold text-slate-600 dark:text-slate-300 hover:border-amber-500 flex items-center gap-1.5 cursor-pointer transition-all"
            title="Restaurar dados de exemplo"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>

          <GlassCapsuleButton
            variant="emerald"
            size="sm"
            icon={<CheckCircle2 className="w-4 h-4" />}
            onClick={onOpenFechamento}
          >
            Fechar Mês
          </GlassCapsuleButton>

          <ThemeToggle />
        </div>
      </div>
    </header>
  );
}
