"use client";

import React from "react";
import { CheckCircle2, Download, Lock, X } from "lucide-react";
import { usePPR } from "@/context/PPRContext";
import { formatBRL } from "@/lib/utils";
import { GlassCapsuleButton } from "./ui/glass-capsule-button";
import { InfoTooltip } from "./ui/info-tooltip";

interface FechamentoPPRModalProps {
  open: boolean;
  onClose: () => void;
}

export function FechamentoPPRModal({ open, onClose }: FechamentoPPRModalProps) {
  const {
    state,
    resultadosSetores,
    resultadoQualidade,
    resultadoGeral,
    totalFolhaMes,
    totalFolhaColaboradores,
    totalFolhaGeral,
    fecharMesAtual,
    exportarConsolidadoDetalhadoCSV,
    exportarJSON,
  } = usePPR();

  if (!open) return null;

  const linhas = [
    {
      id: "geral",
      badge: "Líder Geral",
      badgeClass:
        "bg-violet-100 text-violet-900 dark:bg-violet-950 dark:text-violet-200",
      area: `Geral (${resultadoGeral.totalFuncionariosPlanta} func.)`,
      lider: resultadoGeral.config.liderNome,
      indice: resultadoGeral.eficienciaPlantaPct,
      base: resultadoGeral.premioProducao,
      bonusPct: resultadoGeral.bonusAplicadoPct,
      anulou: resultadoGeral.anulouPorMinimo,
      motivos: resultadoGeral.fontesQueAnularam
        .map((f) => f.fonte.nome)
        .join(", "),
      final: resultadoGeral.premioFinal,
    },
    {
      id: "qualidade",
      badge: "Qualidade",
      badgeClass:
        "bg-cyan-100 text-cyan-900 dark:bg-cyan-950 dark:text-cyan-200",
      area: resultadoQualidade.config.setorNome,
      lider: resultadoQualidade.config.liderNome,
      indice: resultadoQualidade.indiceQualidadePct,
      base: resultadoQualidade.premioBaseQualidade,
      bonusPct: resultadoQualidade.bonusAplicadoPct,
      anulou: resultadoQualidade.anulouPorMinimo,
      motivos: resultadoQualidade.fontesQueAnularam
        .map((f) => f.fonte.nome)
        .join(", "),
      final: resultadoQualidade.premioFinal,
    },
    ...resultadosSetores.map((r) => ({
      id: r.setor.id,
      badge: "Setor",
      badgeClass:
        "bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200",
      area: `${r.setor.nome} (${r.qtdFuncionarios})`,
      lider: r.setor.liderNome,
      indice: r.eficienciaPct,
      base: r.premioProducao,
      bonusPct: r.bonusAplicadoPct,
      anulou: r.anulouPorMinimo,
      motivos: r.fontesQueAnularam.map((f) => f.fonte.nome).join(", "),
      final: r.premioFinal,
    })),
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-3xl glow-card p-6 bg-white dark:bg-slate-900 space-y-5 max-h-[90vh] overflow-y-auto custom-scrollbar">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white flex items-center justify-center shadow-lg">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-heading font-black text-lg text-slate-900 dark:text-white">
                Fechamento do Mês · {state.competenciaAtual}
              </h3>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Resumo consolidado da Líder Geral, Qualidade e Líderes de Setor.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto">
          <table className="w-full min-w-[620px] text-xs text-left">
            <thead className="bg-slate-900 text-white font-heading uppercase text-[10px]">
              <tr>
                <th className="py-3 px-3">Perfil</th>
                <th className="py-3 px-3">Área · Líder</th>
                <th className="py-3 px-3 text-right">Índice (80%)</th>
                <th className="py-3 px-3 text-right">Base</th>
                <th className="py-3 px-3 text-right">Bônus</th>
                <th className="py-3 px-3 text-right">PPR Final</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {linhas.map((l) => (
                <tr key={l.id} className="bg-white dark:bg-slate-900/60">
                  <td className="py-3 px-3">
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-heading font-extrabold ${l.badgeClass}`}
                    >
                      {l.badge}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-heading font-bold text-slate-900 dark:text-white">
                      {l.lider}
                    </div>
                    <div className="text-[11px] text-slate-500">{l.area}</div>
                  </td>
                  <td className="py-3 px-3 text-right tabular text-slate-600 dark:text-slate-300 font-semibold">
                    {l.indice.toFixed(1).replace(".", ",")}%
                  </td>
                  <td className="py-3 px-3 text-right tabular text-slate-600 dark:text-slate-300">
                    {formatBRL(l.base)}
                  </td>
                  <td className="py-3 px-3 text-right tabular">
                    {l.anulou ? (
                      <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-bold">
                        Anulado
                        <InfoTooltip
                          title="Por que zerou?"
                          text={`Abaixo do mínimo aceitável em: ${l.motivos}.`}
                          align="right"
                        />
                      </span>
                    ) : (
                      <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                        +{l.bonusPct.toFixed(1).replace(".", ",")}%
                      </span>
                    )}
                  </td>
                  <td
                    className={`py-3 px-3 text-right tabular font-heading font-black text-sm ${
                      l.anulou
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-emerald-700 dark:text-emerald-300"
                    }`}
                  >
                    {formatBRL(l.final)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800">
              <tr>
                <td
                  colSpan={5}
                  className="py-2.5 px-3 text-right font-heading font-bold text-slate-600 dark:text-slate-300"
                >
                  Subtotal Líderes ({linhas.length}):
                </td>
                <td className="py-2.5 px-3 text-right font-heading font-bold tabular text-slate-900 dark:text-white">
                  {formatBRL(totalFolhaMes)}
                </td>
              </tr>
              <tr>
                <td
                  colSpan={5}
                  className="py-2.5 px-3 text-right font-heading font-bold text-slate-600 dark:text-slate-300"
                >
                  Subtotal Equipes Operacionais ({resultadoGeral.totalFuncionariosPlanta} colaboradores):
                </td>
                <td className="py-2.5 px-3 text-right font-heading font-bold tabular text-cyan-700 dark:text-cyan-300">
                  {formatBRL(totalFolhaColaboradores)}
                </td>
              </tr>
              <tr className="border-t border-slate-200 dark:border-slate-800 bg-emerald-50/70 dark:bg-emerald-950/30">
                <td
                  colSpan={5}
                  className="py-3 px-3 text-right font-heading font-black text-slate-900 dark:text-white"
                >
                  TOTAL GERAL DA FOLHA PPR NO MÊS (LÍDERES + EQUIPES):
                </td>
                <td className="py-3 px-3 text-right font-heading font-black text-base tabular text-emerald-700 dark:text-emerald-300">
                  {formatBRL(totalFolhaGeral)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={exportarConsolidadoDetalhadoCSV}
              className="h-10 px-3.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-heading font-bold text-slate-800 dark:text-slate-100 hover:border-cyan-500 flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-cyan-600" />
              Planilha Consolidada (.csv)
            </button>
            <button
              type="button"
              onClick={exportarJSON}
              className="h-10 px-3.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-heading font-bold text-slate-600 dark:text-slate-300 hover:border-cyan-500 cursor-pointer"
            >
              Backup (.json)
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full text-xs font-heading font-bold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
            >
              Voltar
            </button>
            <GlassCapsuleButton
              variant="emerald"
              size="sm"
              icon={<CheckCircle2 className="w-4 h-4" />}
              onClick={() => {
                fecharMesAtual();
                onClose();
              }}
            >
              Confirmar Fechamento
            </GlassCapsuleButton>
          </div>
        </div>
      </div>
    </div>
  );
}
