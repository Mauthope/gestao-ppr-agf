"use client";

import React, { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { usePPR } from "@/context/PPRContext";
import { formatBRL } from "@/lib/utils";
import type { DirecaoMeta, OrigemDadosFonte } from "@/types/ppr";

export function RegrasFontesView() {
  const {
    state,
    setTetoBonusFontesPct,
    setDiasUteisMes,
    adicionarFonte,
    atualizarFonte,
    removerFonte,
    atualizarFaixaProducao,
    exportarJSON,
  } = usePPR();

  const [novaNome, setNovaNome] = useState("");
  const [novaUnidade, setNovaUnidade] = useState<"%" | "pts" | "un">("%");
  const [novaDirecao, setNovaDirecao] = useState<DirecaoMeta>("menor");
  const [novaMinimo, setNovaMinimo] = useState(5);
  const [novaMeta, setNovaMeta] = useState(2);
  const [novaBonus, setNovaBonus] = useState(4);

  const somaPotencial = state.fontes.reduce((acc, f) => acc + f.bonusPct, 0);

  const handleAddFonte = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novaNome.trim()) return;
    adicionarFonte({
      nome: novaNome.trim(),
      unidade: novaUnidade,
      direcao: novaDirecao,
      minimoAceitavel: novaMinimo,
      metaBonus: novaMeta,
      bonusPct: Math.max(0, novaBonus),
      origemDados: "manual",
    });
    setNovaNome("");
  };

  return (
    <div className="space-y-6">
      {/* PARÂMETROS GERAIS */}
      <section className="rams-surface p-5 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-6">
          <label className="flex items-center gap-2">
            <span className="font-medium text-[var(--ink-secondary)]">
              Teto máximo das fontes (%):
            </span>
            <input
              type="number"
              min={0}
              max={100}
              value={state.tetoBonusFontesPct}
              onChange={(e) => setTetoBonusFontesPct(Number(e.target.value) || 0)}
              className="rams-input w-20 h-9 px-2.5 text-center font-semibold tabular"
            />
          </label>

          <label className="flex items-center gap-2">
            <span className="font-medium text-[var(--ink-secondary)]">
              Dias úteis no mês:
            </span>
            <input
              type="number"
              min={1}
              max={31}
              value={state.diasUteisMes}
              onChange={(e) => setDiasUteisMes(Number(e.target.value) || 22)}
              className="rams-input w-20 h-9 px-2.5 text-center font-semibold tabular"
            />
          </label>
        </div>

        <div className="tabular text-[var(--ink-secondary)]">
          Soma das {state.fontes.length} fontes:{" "}
          <strong className="text-[var(--ink-primary)]">{somaPotencial}%</strong>{" "}
          (limitado a{" "}
          <strong className="text-[#ea580c]">
            +{state.tetoBonusFontesPct}%
          </strong>
          )
        </div>
      </section>

      {/* CONFIGURAÇÃO DAS FONTES */}
      <section className="rams-surface overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--hairline)] flex items-center justify-between">
          <h2 className="font-semibold text-sm text-[var(--ink-primary)]">
            Fontes de Bônus e Trava Mínima
          </h2>
          <span className="text-xs text-[var(--ink-muted)]">
            Abaixo do mínimo aceitável, zera todo o PPR
          </span>
        </div>

        <div className="w-full overflow-x-auto custom-scrollbar">
          <table className="w-full min-w-[760px] text-xs text-left">
            <thead className="bg-[var(--bg-subtle)] text-[var(--ink-secondary)] font-medium border-b border-[var(--hairline)]">
              <tr>
                <th className="py-2.5 px-4">Fonte</th>
                <th className="py-2.5 px-3">Regra</th>
                <th className="py-2.5 px-3">Mínimo Aceitável</th>
                <th className="py-2.5 px-3">Meta Bônus</th>
                <th className="py-2.5 px-3">Bônus (%)</th>
                <th className="py-2.5 px-3">Origem</th>
                <th className="py-2.5 px-3 w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)]">
              {state.fontes.map((fonte) => (
                <tr key={fonte.id}>
                  <td className="py-2 px-4">
                    <input
                      type="text"
                      value={fonte.nome}
                      onChange={(e) =>
                        atualizarFonte(fonte.id, { nome: e.target.value })
                      }
                      className="rams-input w-full h-8 px-2.5 font-medium"
                    />
                  </td>
                  <td className="py-2 px-3">
                    <select
                      value={fonte.direcao}
                      onChange={(e) =>
                        atualizarFonte(fonte.id, {
                          direcao: e.target.value as DirecaoMeta,
                        })
                      }
                      className="rams-input h-8 px-2"
                    >
                      <option value="menor">Menor é melhor (≤)</option>
                      <option value="maior">Maior é melhor (≥)</option>
                    </select>
                  </td>
                  <td className="py-2 px-3">
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        step="0.1"
                        value={fonte.minimoAceitavel}
                        onChange={(e) =>
                          atualizarFonte(fonte.id, {
                            minimoAceitavel: Number(e.target.value),
                          })
                        }
                        className="rams-input w-20 h-8 px-2 tabular text-right"
                      />
                      <span className="text-[var(--ink-muted)]">
                        {fonte.unidade}
                      </span>
                    </div>
                  </td>
                  <td className="py-2 px-3">
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        step="0.1"
                        value={fonte.metaBonus}
                        onChange={(e) =>
                          atualizarFonte(fonte.id, {
                            metaBonus: Number(e.target.value),
                          })
                        }
                        className="rams-input w-20 h-8 px-2 tabular text-right"
                      />
                      <span className="text-[var(--ink-muted)]">
                        {fonte.unidade}
                      </span>
                    </div>
                  </td>
                  <td className="py-2 px-3">
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        step="0.5"
                        value={fonte.bonusPct}
                        onChange={(e) =>
                          atualizarFonte(fonte.id, {
                            bonusPct: Math.max(0, Number(e.target.value) || 0),
                          })
                        }
                        className="rams-input w-16 h-8 px-2 tabular text-right font-semibold"
                      />
                      <span className="text-[var(--ink-muted)]">%</span>
                    </div>
                  </td>
                  <td className="py-2 px-3">
                    <select
                      value={fonte.origemDados}
                      onChange={(e) =>
                        atualizarFonte(fonte.id, {
                          origemDados: e.target.value as OrigemDadosFonte,
                        })
                      }
                      className="rams-input h-8 px-2"
                    >
                      <option value="manual">Manual</option>
                      <option value="formulario_he">Formulário (HE)</option>
                      <option value="formulario_atrasos">
                        Formulário (Atrasos)
                      </option>
                      <option value="equipe_faltas">Equipe (Faltas)</option>
                    </select>
                  </td>
                  <td className="py-2 px-3 text-right">
                    {!fonte.fixa && (
                      <button
                        type="button"
                        onClick={() => removerFonte(fonte.id)}
                        aria-label={`Remover ${fonte.nome}`}
                        className="p-1.5 rounded text-[var(--ink-muted)] hover:text-[#dc2626] cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* ADICIONAR NOVA FONTE */}
        <form
          onSubmit={handleAddFonte}
          className="p-4 border-t border-[var(--hairline)] bg-[var(--bg-subtle)]/40 grid grid-cols-2 sm:grid-cols-12 gap-2.5 text-xs items-end"
        >
          <div className="col-span-2 sm:col-span-3">
            <label className="block text-[11px] text-[var(--ink-secondary)] mb-1">
              Nova fonte
            </label>
            <input
              type="text"
              value={novaNome}
              onChange={(e) => setNovaNome(e.target.value)}
              placeholder="Ex: Segurança / EPI"
              required
              className="rams-input w-full h-9 px-2.5"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] text-[var(--ink-secondary)] mb-1">
              Regra
            </label>
            <select
              value={novaDirecao}
              onChange={(e) => setNovaDirecao(e.target.value as DirecaoMeta)}
              className="rams-input w-full h-9 px-2"
            >
              <option value="menor">Menor melhor (≤)</option>
              <option value="maior">Maior melhor (≥)</option>
            </select>
          </div>

          <div className="sm:col-span-1">
            <label className="block text-[11px] text-[var(--ink-secondary)] mb-1">
              Un.
            </label>
            <select
              value={novaUnidade}
              onChange={(e) =>
                setNovaUnidade(e.target.value as "%" | "pts" | "un")
              }
              className="rams-input w-full h-9 px-2"
            >
              <option value="%">%</option>
              <option value="pts">pts</option>
              <option value="un">un</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block text-[11px] text-[var(--ink-secondary)] mb-1">
              Mínimo aceitável
            </label>
            <input
              type="number"
              step="0.1"
              value={novaMinimo}
              onChange={(e) => setNovaMinimo(Number(e.target.value))}
              className="rams-input w-full h-9 px-2.5 tabular"
            />
          </div>

          <div className="sm:col-span-1">
            <label className="block text-[11px] text-[var(--ink-secondary)] mb-1">
              Meta
            </label>
            <input
              type="number"
              step="0.1"
              value={novaMeta}
              onChange={(e) => setNovaMeta(Number(e.target.value))}
              className="rams-input w-full h-9 px-2.5 tabular"
            />
          </div>

          <div className="sm:col-span-1">
            <label className="block text-[11px] text-[var(--ink-secondary)] mb-1">
              Bônus %
            </label>
            <input
              type="number"
              step="0.5"
              value={novaBonus}
              onChange={(e) => setNovaBonus(Number(e.target.value))}
              className="rams-input w-full h-9 px-2.5 tabular"
            />
          </div>

          <div className="col-span-2 sm:col-span-2">
            <button
              type="submit"
              className="w-full h-9 px-3 rounded-lg bg-[#ea580c] hover:bg-[#c2410c] text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Adicionar
            </button>
          </div>
        </form>
      </section>

      {/* TABELA DE PRODUÇÃO (22 FAIXAS — 80% = R$ 900) */}
      <section className="rams-surface p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold text-sm text-[var(--ink-primary)]">
            Tabela da Produção (80% = R$ 900,00)
          </h2>
          <span className="text-xs text-[var(--ink-muted)]">
            Valores base antes do bônus de até +{state.tetoBonusFontesPct}%
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 text-xs">
          {state.faixasProducao.map((f) => (
            <div
              key={f.eficiencia}
              className={`rounded-lg border p-2.5 flex items-center justify-between gap-2 ${
                f.destaque
                  ? "border-[#ea580c] bg-[#ea580c]/5"
                  : "border-[var(--hairline)] bg-[var(--bg-surface)]"
              }`}
            >
              <span className="font-semibold tabular text-[var(--ink-primary)]">
                {f.eficiencia}%{f.eficiencia === 93 ? "+" : ""}
              </span>
              <input
                type="number"
                value={f.premio}
                onChange={(e) =>
                  atualizarFaixaProducao(
                    f.eficiencia,
                    Number(e.target.value) || 0
                  )
                }
                aria-label={`Prêmio para ${f.eficiencia}%`}
                className="rams-input w-20 h-7 px-1.5 text-right tabular font-medium"
              />
            </div>
          ))}
        </div>
      </section>

      {/* HISTÓRICO DE FECHAMENTOS */}
      {state.fechamentos.length > 0 && (
        <section className="rams-surface p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-sm text-[var(--ink-primary)]">
              Meses Fechados
            </h2>
            <button
              type="button"
              onClick={exportarJSON}
              className="text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] underline cursor-pointer"
            >
              Baixar backup (.json)
            </button>
          </div>

          <div className="divide-y divide-[var(--hairline)] text-xs">
            {state.fechamentos.map((fech) => (
              <div
                key={fech.id}
                className="py-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <strong className="tabular text-[var(--ink-primary)]">
                    {fech.competencia}
                  </strong>
                  <span className="ml-2 text-[var(--ink-muted)] tabular">
                    fechado em {fech.fechadoEm.split("-").reverse().join("/")}
                  </span>
                </div>
                <strong className="tabular text-sm text-[var(--ink-primary)]">
                  {formatBRL(fech.totalFolhaPPR)}
                </strong>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
