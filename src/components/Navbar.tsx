"use client";

import React, { useState, useSyncExternalStore } from "react";
import Image from "next/image";
import {
  AlertCircle,
  CheckCircle2,
  Cloud,
  CloudOff,
  Download,
  FileText,
  Loader2,
  Menu,
  RefreshCw,
  RotateCcw,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import { usePPR } from "@/context/PPRContext";
import {
  isTactileSoundEnabled,
  playExecutiveClick,
  setTactileSoundEnabled,
} from "@/lib/tactileSound";
import { GlassCapsuleButton } from "./ui/glass-capsule-button";
import { InfoTooltip } from "./ui/info-tooltip";

interface NavbarProps {
  onOpenFechamento: () => void;
}

export function Navbar({ onOpenFechamento }: NavbarProps) {
  const {
    state,
    syncStatus,
    lastSyncedAt,
    syncError,
    sincronizarAgora,
    setCompetenciaAtual,
    exportarExcel,
    restaurarDadosIniciais,
  } = usePPR();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [soundVersion, setSoundVersion] = useState(0);

  const horaSalva = lastSyncedAt
    ? new Date(lastSyncedAt).toLocaleTimeString("pt-BR", {
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  const statusMeta = (() => {
    if (syncStatus === "loading") {
      return {
        label: "Sincronizando...",
        title: "Buscando dados atualizados na nuvem",
        className: "text-[#0F2B7B] bg-sky-50/90 border-sky-200/90",
        icon: <Loader2 className="w-3.5 h-3.5 animate-spin text-[#2563EB] shrink-0" />,
      };
    }
    if (syncStatus === "saving") {
      return {
        label: "Salvando...",
        title: "Gravando alterações no banco da nuvem",
        className: "text-[#0F2B7B] bg-cyan-50/90 border-cyan-200/90",
        icon: <Loader2 className="w-3.5 h-3.5 animate-spin text-cyan-600 shrink-0" />,
      };
    }
    if (syncStatus === "offline") {
      return {
        label: "Offline",
        title: syncError || "Sem conexão com a internet",
        className: "text-amber-800 bg-amber-50 border-amber-300",
        icon: <CloudOff className="w-3.5 h-3.5 text-amber-600 shrink-0" />,
      };
    }
    if (syncStatus === "error") {
      return {
        label: "Erro ao salvar",
        title: syncError || "Falha ao sincronizar com o banco da nuvem",
        className: "text-rose-800 bg-rose-50 border-rose-300",
        icon: <AlertCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />,
      };
    }
    return {
      label: horaSalva ? `Salvo às ${horaSalva}` : "Nuvem ativa",
      title: "Dados salvos na nuvem e compartilhados em tempo real",
      className: "text-emerald-800 bg-emerald-50/90 border-emerald-200/90",
      icon: <Cloud className="w-3.5 h-3.5 text-emerald-600 shrink-0" />,
    };
  })();

  const isClient = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false
  );
  const soundEnabled =
    isClient && soundVersion >= 0 ? isTactileSoundEnabled() : true;

  const handleToggleSound = () => {
    const next = !soundEnabled;
    setTactileSoundEnabled(next);
    setSoundVersion((v) => v + 1);
    if (next) {
      playExecutiveClick("down");
    }
  };

  return (
    <header className="glass-panel sticky top-0 z-40 print:hidden">
      <div className="max-w-[1440px] mx-auto px-3 sm:px-6 lg:px-8 min-h-[72px] py-2 flex items-center justify-between gap-2">
        {/* Marca e Identidade Visual Icy Daylight Executive */}
        <div className="flex items-center gap-2.5 sm:gap-3 shrink-0 min-w-0">
          <div className="bg-white/95 rounded-2xl px-2.5 py-1.5 border border-[#C4D5F2]/80 shadow-[0_6px_16px_-6px_rgba(15,43,123,0.18)] ring-1 ring-white shrink-0">
            <Image
              src="/agf-logo.png"
              alt="AGF Portas e Rodapés"
              width={213}
              height={122}
              unoptimized
              className="h-7 sm:h-8 w-auto object-contain block"
            />
          </div>
          <div className="min-w-0">
            <h1 className="font-heading font-extrabold text-sm sm:text-lg tracking-tight text-[#081940] truncate">
              Gestão <span className="text-[#2563EB]">PRR</span>
            </h1>
            <p className="text-[11px] font-semibold text-[#52658B] truncate">
              Desenvolvido por Akiom.AI
            </p>
          </div>
        </div>

        {/* Navegação Desktop (Acrílico Óptico 3D + Som Tátil Executivo) */}
        <nav
          className="hidden md:flex items-center gap-2 shrink-0"
          aria-label="Ações Principais"
        >
          <div
            className={`hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 min-h-[36px] rounded-full border text-[11px] font-heading font-bold whitespace-nowrap ${statusMeta.className}`}
            title={statusMeta.title}
            role="status"
            aria-live="polite"
          >
            {statusMeta.icon}
            <span>{statusMeta.label}</span>
          </div>

          <button
            type="button"
            onClick={() => void sincronizarAgora()}
            disabled={syncStatus === "loading" || syncStatus === "saving"}
            className="glossy-pill glossy-pill-white px-3 py-2 text-xs gap-1.5 min-h-[42px] disabled:opacity-60"
            title="Sincronizar agora com a nuvem"
            aria-label="Sincronizar agora com a nuvem"
          >
            <RefreshCw
              className={`w-4 h-4 text-[#0F2B7B] shrink-0 relative z-10 ${
                syncStatus === "loading" || syncStatus === "saving"
                  ? "animate-spin"
                  : ""
              }`}
            />
            <span className="hidden 2xl:inline relative z-10">Sincronizar</span>
          </button>

          <div
            data-no-tactile="true"
            className="glossy-pill glossy-pill-white px-3.5 py-1.5 min-h-[42px] gap-1.5 cursor-default overflow-visible"
          >
            <label
              htmlFor="competencia-mes"
              className="relative z-10 text-[11px] font-bold text-[#4B5D82] hidden sm:inline"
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
              className="relative z-10 bg-transparent text-xs font-heading font-extrabold text-[#081940] focus:outline-none cursor-pointer tabular-nums"
            />
            <div className="relative z-10">
              <InfoTooltip
                title="Mês de Apuração"
                text="Escolha o mês que você está calculando. Todos os lançamentos do formulário e os valores dos líderes ficam salvos para este mês."
                align="right"
              />
            </div>
          </div>

          <a
            href="/Manual_Passo_a_Passo_PRR_AGF.pdf"
            target="_blank"
            rel="noopener noreferrer"
            className="glossy-pill glossy-pill-white px-3.5 py-2 text-xs gap-1.5 min-h-[42px]"
            title="Abrir Manual Passo a Passo em PDF"
          >
            <FileText className="w-4 h-4 text-[#0F2B7B] shrink-0 relative z-10" />
            <span className="hidden lg:inline relative z-10">Manual PDF</span>
          </a>

          <button
            type="button"
            onClick={exportarExcel}
            className="glossy-pill glossy-pill-white px-3.5 py-2 text-xs gap-1.5 min-h-[42px]"
            title="Baixar planilha Excel (.xlsx) com o resultado consolidado dos líderes"
          >
            <Download className="w-4 h-4 text-sky-700 shrink-0 relative z-10" />
            <span className="hidden sm:inline relative z-10">Excel (.xlsx)</span>
          </button>

          <button
            type="button"
            onClick={restaurarDadosIniciais}
            className="glossy-pill glossy-pill-white px-3 py-2 text-xs gap-1.5 min-h-[42px]"
            title="Restaurar dados de exemplo"
            aria-label="Restaurar dados de exemplo"
          >
            <RotateCcw className="w-4 h-4 text-[#4B5D82] shrink-0 relative z-10" />
          </button>

          <button
            type="button"
            data-no-tactile="true"
            onClick={handleToggleSound}
            className="glossy-pill glossy-pill-white px-3 py-2 text-xs gap-1.5 min-h-[42px]"
            title={
              soundEnabled
                ? "Desativar som tátil dos botões"
                : "Ativar som tátil dos botões"
            }
            aria-label={
              soundEnabled
                ? "Desativar som tátil dos botões"
                : "Ativar som tátil dos botões"
            }
            aria-pressed={soundEnabled}
          >
            {soundEnabled ? (
              <Volume2 className="w-4 h-4 text-[#0F766E] shrink-0 relative z-10" />
            ) : (
              <VolumeX className="w-4 h-4 text-[#64748B] shrink-0 relative z-10" />
            )}
          </button>

          <GlassCapsuleButton
            variant="emerald"
            size="sm"
            icon={<CheckCircle2 className="w-4 h-4" />}
            onClick={onOpenFechamento}
          >
            Fechar Mês
          </GlassCapsuleButton>
        </nav>

        {/* Ações Mobile (Touch target 44px) */}
        <div className="flex md:hidden items-center gap-1.5 shrink-0">
          <GlassCapsuleButton
            variant="emerald"
            size="sm"
            icon={<CheckCircle2 className="w-4 h-4" />}
            onClick={onOpenFechamento}
          >
            Fechar
          </GlassCapsuleButton>
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="glossy-pill glossy-pill-white w-11 h-11 min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label={mobileMenuOpen ? "Fechar menu" : "Abrir menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? (
              <X className="w-5 h-5 relative z-10" />
            ) : (
              <Menu className="w-5 h-5 relative z-10" />
            )}
          </button>
        </div>
      </div>

      {/* Drawer Mobile */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white/95 backdrop-blur-xl px-4 py-4 space-y-2.5 shadow-lg">
          <div className="flex items-center justify-between gap-2">
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-full border text-xs font-heading font-bold ${statusMeta.className}`}
              title={statusMeta.title}
              role="status"
            >
              {statusMeta.icon}
              <span>{statusMeta.label}</span>
            </div>
            <button
              type="button"
              onClick={() => void sincronizarAgora()}
              disabled={syncStatus === "loading" || syncStatus === "saving"}
              className="glossy-pill glossy-pill-white px-3.5 py-2 text-xs gap-1.5 min-h-[40px] disabled:opacity-60"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 text-[#0F2B7B] relative z-10 ${
                  syncStatus === "loading" || syncStatus === "saving"
                    ? "animate-spin"
                    : ""
                }`}
              />
              <span className="relative z-10">Sincronizar</span>
            </button>
          </div>

          <div className="flex items-center justify-between gap-2 glass-cell rounded-2xl px-3.5 py-2.5 min-h-[44px]">
            <label
              htmlFor="competencia-mes-mobile"
              className="text-xs font-extrabold text-[#4B5D82]"
            >
              Mês de Apuração
            </label>
            <input
              id="competencia-mes-mobile"
              type="month"
              value={state.competenciaAtual}
              onChange={(e) => {
                if (e.target.value) setCompetenciaAtual(e.target.value);
              }}
              className="bg-transparent text-xs font-heading font-extrabold text-[#081940] focus:outline-none tabular-nums"
            />
          </div>

          <a
            href="/Manual_Passo_a_Passo_PRR_AGF.pdf"
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => setMobileMenuOpen(false)}
            className="glossy-pill glossy-pill-white w-full py-2.5 px-4 text-xs gap-2 min-h-[44px]"
          >
            <FileText className="w-4 h-4 text-[#0F2B7B] relative z-10" />
            <span className="relative z-10">Manual Passo a Passo (PDF)</span>
          </a>

          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                exportarExcel();
              }}
              className="glossy-pill glossy-pill-white w-full py-2.5 px-3 text-xs gap-1.5 min-h-[44px]"
            >
              <Download className="w-4 h-4 text-sky-700 relative z-10" />
              <span className="relative z-10">Excel</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                restaurarDadosIniciais();
              }}
              className="glossy-pill glossy-pill-white w-full py-2.5 px-3 text-xs gap-1.5 min-h-[44px]"
            >
              <RotateCcw className="w-4 h-4 text-[#4B5D82] relative z-10" />
              <span className="relative z-10">Restaurar</span>
            </button>

            <button
              type="button"
              data-no-tactile="true"
              onClick={handleToggleSound}
              className="glossy-pill glossy-pill-white w-full py-2.5 px-3 text-xs gap-1.5 min-h-[44px]"
            >
              {soundEnabled ? (
                <Volume2 className="w-4 h-4 text-[#0F766E] relative z-10" />
              ) : (
                <VolumeX className="w-4 h-4 text-[#64748B] relative z-10" />
              )}
              <span className="relative z-10">
                {soundEnabled ? "Som" : "Mudo"}
              </span>
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
