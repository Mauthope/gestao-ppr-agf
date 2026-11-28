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
    fecharMesAtual,
    exportarCSV,
    exportarJSON,
  } = usePPR();

  if (!open) return null;

  const totalFolha = resultadosSetores.reduce((acc, r) => acc + r.premioFinal, 0);

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm flex items-center justify-center p-4">
      <div className="w-full max-w-2xl glow-card p-6 bg-white dark:bg-slate-900 space-y-5 max-h-[90vh] overflow-y-auto custom-scrollbar">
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
                Confira o valor final de cada líder, salve o fechamento ou baixe a planilha.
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
          <table className="w-full min-w-[540px] text-xs text-left">
            <thead className="bg-slate-900 text-white font-heading uppercase text-[10px]">
              <tr>
                <th className="py-3 px-3">Setor · Líder</th>
                <th className="py-3 px-3 text-right">Produção</th>
                <th className="py-3 px-3 text-right">Base</th>
                <th className="py-3 px-3 text-right">Bônus</th>
                <th className="py-3 px-3 text-right">PPR Final</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {resultadosSetores.map((r) => (
                <tr
                  key={r.setor.id}
                  className="bg-white dark:bg-slate-900/60"
                >
                  <td className="py-3 px-3">
                    <span className="font-heading font-bold text-slate-900 dark:text-white">
                      {r.setor.nome}
                    </span>
                    <span className="ml-1.5 text-slate-500">
                      · {r.setor.liderNome}
                    </span>
                  </td>
                  <td className="py-3 px-3 text-right tabular text-slate-600 dark:text-slate-300">
                    {r.eficienciaPct.toFixed(1).replace(".", ",")}%
                  </td>
                  <td className="py-3 px-3 text-right tabular text-slate-600 dark:text-slate-300">
                    {formatBRL(r.premioProducao)}
                  </td>
                  <td className="py-3 px-3 text-right tabular">
                    {r.anulouPorMinimo ? (
                      <span className="inline-flex items-center gap-1 text-rose-600 dark:text-rose-400 font-bold">
                        Anulado
                        <InfoTooltip
                          title="Por que zerou?"
                          text={`Não atingiu o mínimo aceitável em: ${r.fontesQueAnularam.map((f) => f.fonte.nome).join(", ")}.`}
                          align="right"
                        />
                      </span>
                    ) : (
                      <span className="text-emerald-700 dark:text-emerald-400 font-bold">
                        +{r.bonusAplicadoPct.toFixed(1).replace(".", ",")}%
                      </span>
                    )}
                  </td>
                  <td
                    className={`py-3 px-3 text-right tabular font-heading font-black text-sm ${
                      r.anulouPorMinimo
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-emerald-700 dark:text-emerald-300"
                    }`}
                  >
                    {formatBRL(r.premioFinal)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-slate-50 dark:bg-slate-950 border-t border-slate-200 dark:border-slate-800">
              <tr>
                <td
                  colSpan={4}
                  className="py-3 px-3 text-right font-heading font-bold text-slate-700 dark:text-slate-300"
                >
                  TOTAL A PAGAR NO MÊS:
                </td>
                <td className="py-3 px-3 text-right font-heading font-black text-base tabular text-emerald-700 dark:text-emerald-300">
                  {formatBRL(totalFolha)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={exportarCSV}
              className="h-10 px-3.5 rounded-full border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-heading font-bold text-slate-800 dark:text-slate-100 hover:border-cyan-500 flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5 text-cyan-600" />
              Planilha (.csv)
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
