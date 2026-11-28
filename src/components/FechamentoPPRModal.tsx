"use client";

import React from "react";
import { Check, Download, X } from "lucide-react";
import { usePPR } from "@/context/PPRContext";
import { formatBRL } from "@/lib/utils";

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
    <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-[2px] flex items-center justify-center p-4">
      <div className="rams-surface w-full max-w-2xl p-6 space-y-5 max-h-[90vh] overflow-y-auto custom-scrollbar shadow-xl">
        <div className="flex items-center justify-between pb-3 border-b border-[var(--hairline)]">
          <div>
            <h3 className="font-semibold text-base text-[var(--ink-primary)]">
              Fechamento · {state.competenciaAtual}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="p-1.5 rounded-lg text-[var(--ink-muted)] hover:text-[var(--ink-primary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="border border-[var(--hairline)] rounded-lg overflow-x-auto">
          <table className="w-full min-w-[540px] text-xs text-left">
            <thead className="bg-[var(--bg-subtle)] text-[var(--ink-secondary)] font-medium border-b border-[var(--hairline)]">
              <tr>
                <th className="py-2.5 px-3">Setor · Líder</th>
                <th className="py-2.5 px-3 text-right">Produção</th>
                <th className="py-2.5 px-3 text-right">Base</th>
                <th className="py-2.5 px-3 text-right">Bônus</th>
                <th className="py-2.5 px-3 text-right">PPR Final</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)]">
              {resultadosSetores.map((r) => (
                <tr key={r.setor.id}>
                  <td className="py-2.5 px-3">
                    <span className="font-semibold text-[var(--ink-primary)]">
                      {r.setor.nome}
                    </span>
                    <span className="ml-1.5 text-[var(--ink-muted)]">
                      · {r.setor.liderNome}
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right tabular text-[var(--ink-secondary)]">
                    {r.eficienciaPct.toFixed(1).replace(".", ",")}%
                  </td>
                  <td className="py-2.5 px-3 text-right tabular text-[var(--ink-secondary)]">
                    {formatBRL(r.premioProducao)}
                  </td>
                  <td className="py-2.5 px-3 text-right tabular">
                    {r.anulouPorMinimo ? (
                      <span className="text-[#dc2626] font-medium">
                        Anulado
                      </span>
                    ) : (
                      <span className="text-[#15803d] dark:text-[#4ade80] font-medium">
                        +{r.bonusAplicadoPct.toFixed(1).replace(".", ",")}%
                      </span>
                    )}
                  </td>
                  <td
                    className={`py-2.5 px-3 text-right tabular font-semibold ${
                      r.anulouPorMinimo
                        ? "text-[#dc2626]"
                        : "text-[var(--ink-primary)]"
                    }`}
                  >
                    {formatBRL(r.premioFinal)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-[var(--bg-subtle)] border-t border-[var(--hairline)]">
              <tr>
                <td
                  colSpan={4}
                  className="py-2.5 px-3 text-right font-medium text-[var(--ink-secondary)]"
                >
                  Total do mês
                </td>
                <td className="py-2.5 px-3 text-right font-bold text-sm tabular text-[var(--ink-primary)]">
                  {formatBRL(totalFolha)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={exportarCSV}
              className="h-10 px-3.5 rounded-lg border border-[var(--hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--ink-muted)] flex items-center gap-1.5 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Planilha (.csv)
            </button>
            <button
              type="button"
              onClick={exportarJSON}
              className="h-10 px-3.5 rounded-lg border border-[var(--hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer"
            >
              Backup (.json)
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-4 rounded-lg text-xs font-medium text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              onClick={() => {
                fecharMesAtual();
                onClose();
              }}
              className="h-10 px-4 rounded-lg bg-[#ea580c] hover:bg-[#c2410c] text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-4 h-4" />
              Confirmar fechamento
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
