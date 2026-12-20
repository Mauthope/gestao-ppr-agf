"use client";

import React from "react";
import { CheckCircle2, Download, Lock, X } from "lucide-react";
import { usePPR } from "@/context/PPRContext";
import { formatPortasDecimais } from "@/services/pprCalculator";
import { formatBRL } from "@/lib/utils";
import { GlassCapsuleButton } from "./ui/glass-capsule-button";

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
    fecharMesAtual,
    exportarConsolidadoXlsx,
    exportarJSON,
  } = usePPR();

  if (!open) return null;

  const linhas = [
    {
      id: "geral",
      badge: "Líder Geral",
      badgeClass:
        "bg-indigo-600/12 text-[#3730A3] border border-indigo-400/40",
      area: `Geral (${resultadoGeral.funilPlanta.qtdFuncionarios} func.)`,
      lider: resultadoGeral.config.liderNome,
      indice: resultadoGeral.eficienciaPlantaPct,
      base: resultadoGeral.premioBaseProducao,
      saldoPct: resultadoGeral.saldoIndicadoresPct,
      saldoReais: resultadoGeral.valorSaldoIndicadores,
      final: resultadoGeral.premioFinal,
    },
    {
      id: "qualidade",
      badge: "Qualidade",
      badgeClass:
        "bg-blue-600/12 text-[#1D4ED8] border border-blue-400/40",
      area: resultadoQualidade.config.setorNome,
      lider: resultadoQualidade.config.liderNome,
      indice: resultadoQualidade.indiceQualidadePct,
      base: resultadoQualidade.premioBaseQualidade,
      saldoPct: resultadoQualidade.saldoIndicadoresPct,
      saldoReais: resultadoQualidade.valorSaldoIndicadores,
      final: resultadoQualidade.premioFinal,
    },
    ...resultadosSetores.map((r) => ({
      id: r.setor.id,
      badge: "Setor",
      badgeClass:
        "bg-amber-500/15 text-amber-900 border border-amber-400/45",
      area: `${r.setor.nome} (${r.qtdFuncionarios})`,
      lider: r.setor.liderNome,
      indice: r.eficienciaPct,
      base: r.premioBaseProducao,
      saldoPct: r.saldoIndicadoresPct,
      saldoReais: r.valorSaldoIndicadores,
      final: r.premioFinal,
    })),
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/45 backdrop-blur-xs flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Fechamento do Mês"
    >
      <div className="chrome-card w-full max-w-3xl rounded-t-3xl sm:rounded-[1.625rem] p-5 sm:p-6 bg-white/95 space-y-5 max-h-[92vh] overflow-y-auto custom-scrollbar">
        <div className="flex items-start justify-between gap-3 pb-3 border-b border-[#0B1B3F]/10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl glossy-pill-navy text-white flex items-center justify-center shadow-lg shrink-0">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-heading font-extrabold text-lg text-[#081940]">
                Fechamento do Mês · {state.competenciaAtual}
              </h3>
              <p className="text-xs font-semibold text-[#52658B]">
                Meta:{" "}
                <strong className="text-[#081940]">{formatPortasDecimais(state.metaPortasMes)} portas</strong>{" "}
                • Produzido:{" "}
                <strong className="text-[#081940]">
                  {formatPortasDecimais(state.portasProduzidasMes)} portas
                </strong>{" "}
                • Líquido Planta:{" "}
                <strong className="text-[#081940]">
                  {formatPortasDecimais(
                    resultadoGeral.funilPlanta.portasLiquidasPPR
                  )}{" "}
                  portas
                </strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar janela"
            className="min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center text-[#4B5D82] hover:bg-blue-50/80 hover:text-[#081940] cursor-pointer transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="glass-cell rounded-2xl overflow-x-auto">
          <table className="w-full min-w-[620px] text-xs text-left">
            <thead className="bg-gradient-to-r from-[#07163E] via-[#0F2B7B] to-[#163B96] text-white font-heading uppercase text-[10px] tracking-wider">
              <tr>
                <th className="py-3 px-3">Perfil</th>
                <th className="py-3 px-3">Área · Líder</th>
                <th className="py-3 px-3 text-right">Índice</th>
                <th className="py-3 px-3 text-right">Prêmio Base</th>
                <th className="py-3 px-3 text-right">Saldo Indic.</th>
                <th className="py-3 px-3 text-right">PPR Final</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#0B1B3F]/[0.08]">
              {linhas.map((l) => (
                <tr key={l.id} className="bg-white/65 hover:bg-sky-50/60 transition-colors">
                  <td className="py-3 px-3 whitespace-nowrap">
                    <span
                      className={`inline-block whitespace-nowrap px-2.5 py-0.5 rounded-full text-[10px] font-heading font-extrabold ${l.badgeClass}`}
                    >
                      {l.badge}
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-heading font-extrabold text-[#081940]">
                      {l.lider}
                    </div>
                    <div className="text-[11px] font-semibold text-[#52658B]">{l.area}</div>
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums text-[#4B5D82] font-bold">
                    {l.indice.toFixed(1).replace(".", ",")}%
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums font-semibold text-[#0B1B3F]">
                    {formatBRL(l.base)}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums">
                    {l.saldoReais > 0 ? (
                      <span className="text-[#0F766E] font-bold">
                        +{l.saldoPct.toFixed(1).replace(".", ",")}% (+
                        {formatBRL(l.saldoReais)})
                      </span>
                    ) : l.saldoReais < 0 ? (
                      <span className="text-[#BE123C] font-bold">
                        {l.saldoPct.toFixed(1).replace(".", ",")}% (-
                        {formatBRL(Math.abs(l.saldoReais))})
                      </span>
                    ) : (
                      <span className="text-[#4B5D82] font-bold">
                        0% (R$ 0,00)
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-3 text-right tabular-nums font-heading font-extrabold text-sm text-[#0F766E]">
                    {formatBRL(l.final)}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot className="bg-gradient-to-r from-[#2563EB]/[0.08] via-[#00D2FF]/[0.06] to-white/60 border-t-2 border-[#0B1B3F]/12">
              <tr>
                <td
                  colSpan={5}
                  className="py-3 px-3 text-right font-heading font-extrabold text-[#081940]"
                >
                  TOTAL GERAL DA FOLHA PPR NO MÊS ({linhas.length} LÍDERES):
                </td>
                <td className="py-3 px-3 text-right font-heading font-extrabold text-base tabular-nums text-[#0F766E]">
                  {formatBRL(totalFolhaMes)}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={exportarConsolidadoXlsx}
              className="glossy-pill glossy-pill-white px-3.5 py-2 text-xs gap-1.5 min-h-[42px]"
            >
              <Download className="w-3.5 h-3.5 text-sky-700 relative z-10" />
              <span className="relative z-10">Excel Consolidado (.xlsx)</span>
            </button>
            <button
              type="button"
              onClick={exportarJSON}
              className="glossy-pill glossy-pill-white px-3.5 py-2 text-xs gap-1.5 min-h-[42px]"
            >
              <span className="relative z-10">Backup (.json)</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="glossy-pill glossy-pill-white px-4 py-2 text-xs min-h-[42px]"
            >
              <span className="relative z-10">Voltar</span>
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
