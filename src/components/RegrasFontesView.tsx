"use client";

import React, { useState } from "react";
import { ArrowLeft, CheckCircle2, Plus, Sliders, Trash2 } from "lucide-react";
import { usePPR } from "@/context/PPRContext";
import { formatBRL } from "@/lib/utils";
import type { DirecaoMeta, OrigemDadosFonte } from "@/types/ppr";
import { GlassCapsuleButton } from "./ui/glass-capsule-button";
import { InfoTooltip } from "./ui/info-tooltip";

interface RegrasFontesViewProps {
  onVoltarParaLideres: () => void;
  onAbrirFechamento: () => void;
}

export function RegrasFontesView({
  onVoltarParaLideres,
  onAbrirFechamento,
}: RegrasFontesViewProps) {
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
      {/* GUIA VISUAL DO PASSO 3 */}
      <div className="glow-card p-5 bg-gradient-to-r from-violet-50/80 via-white to-cyan-50/70 dark:from-slate-900 dark:via-slate-900 dark:to-violet-950/30 border-violet-200 dark:border-violet-800/60">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white font-heading font-black text-sm flex items-center justify-center shadow-md shrink-0">
              3
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="font-heading font-black text-base text-slate-900 dark:text-white">
                  Passo 3: Regras, Fontes (+20% máx.) e Tabela da Produção
                </h2>
                <InfoTooltip
                  title="Quando usar esta tela?"
                  text="Só precisa mexer aqui se quiser alterar o mínimo aceitável, mudar a meta de alguma fonte, adicionar uma nova fonte de bônus ou editar os valores em R$ da tabela de produção."
                />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Você pode adicionar quantas fontes quiser — o sistema soma os bônus de quem bate a meta e trava automaticamente no teto de <strong>+{state.tetoBonusFontesPct}%</strong>.
              </p>
            </div>
          </div>

          <GlassCapsuleButton
            variant="porcelain"
            size="sm"
            icon={<ArrowLeft className="w-4 h-4" />}
            onClick={onVoltarParaLideres}
          >
            Voltar aos Líderes
          </GlassCapsuleButton>
        </div>
      </div>

      {/* PARÂMETROS GERAIS */}
      <section className="glow-card p-5 flex flex-wrap items-center justify-between gap-4 text-xs">
        <div className="flex flex-wrap items-center gap-6">
          <label className="flex items-center gap-2">
            <span className="font-heading font-bold text-slate-700 dark:text-slate-200">
              Teto máximo das fontes (%):
            </span>
            <InfoTooltip
              title="Limite de +20%"
              text="Mesmo que você adicione 6, 7 ou mais fontes, o bônus somado nunca passa deste percentual sobre o valor da produção."
            />
            <input
              type="number"
              min={0}
              max={100}
              value={state.tetoBonusFontesPct}
              onChange={(e) => setTetoBonusFontesPct(Number(e.target.value) || 0)}
              className="w-20 h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center font-heading font-black tabular text-slate-900 dark:text-white"
            />
          </label>

          <label className="flex items-center gap-2">
            <span className="font-heading font-bold text-slate-700 dark:text-slate-200">
              Dias úteis no mês:
            </span>
            <InfoTooltip
              title="Base para calcular % de Atrasos"
              text="Usado para calcular quantas jornadas a equipe teve no mês (Funcionários × Dias úteis)."
            />
            <input
              type="number"
              min={1}
              max={31}
              value={state.diasUteisMes}
              onChange={(e) => setDiasUteisMes(Number(e.target.value) || 22)}
              className="w-20 h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center font-heading font-black tabular text-slate-900 dark:text-white"
            />
          </label>
        </div>

        <div className="tabular text-slate-600 dark:text-slate-300">
          Soma das {state.fontes.length} fontes:{" "}
          <strong className="text-slate-900 dark:text-white">
            {somaPotencial}%
          </strong>{" "}
          (limitado a{" "}
          <strong className="text-cyan-700 dark:text-cyan-300">
            +{state.tetoBonusFontesPct}%
          </strong>
          )
        </div>
      </section>

      {/* CONFIGURAÇÃO DAS FONTES */}
      <section className="glow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
              Fontes de Bônus e Trava Mínima
            </h3>
          </div>
          <span className="text-xs font-medium text-rose-600 dark:text-rose-400">
            Regra: se não atingir o Mínimo Aceitável, zera todo o PPR (inclusive produção)
          </span>
        </div>

        <div className="w-full overflow-x-auto custom-scrollbar">
          <table className="w-full min-w-[760px] text-xs text-left">
            <thead className="bg-slate-900 text-white font-heading uppercase text-[10px]">
              <tr>
                <th className="py-3 px-4">Fonte</th>
                <th className="py-3 px-3">Regra</th>
                <th className="py-3 px-3">
                  <span className="inline-flex items-center gap-1">
                    Mínimo Aceitável
                    <InfoTooltip
                      title="Trava Eliminatória"
                      text="Se o setor ficar pior que este número, todo o PPR do líder no mês é anulado (R$ 0,00)."
                    />
                  </span>
                </th>
                <th className="py-3 px-3">
                  <span className="inline-flex items-center gap-1">
                    Meta Bônus
                    <InfoTooltip
                      title="Meta para ganhar o bônus"
                      text="Se atingir este valor, ganha o % de bônus desta fonte. Entre o mínimo e a meta, ganha 0% nesta fonte sem zerar a produção."
                    />
                  </span>
                </th>
                <th className="py-3 px-3">Bônus (%)</th>
                <th className="py-3 px-3">Origem</th>
                <th className="py-3 px-3 w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.fontes.map((fonte) => (
                <tr
                  key={fonte.id}
                  className="bg-white dark:bg-slate-900/60"
                >
                  <td className="py-2.5 px-4">
                    <input
                      type="text"
                      value={fonte.nome}
                      onChange={(e) =>
                        atualizarFonte(fonte.id, { nome: e.target.value })
                      }
                      className="w-full h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-heading font-bold text-slate-900 dark:text-white"
                    />
                  </td>
                  <td className="py-2.5 px-3">
                    <select
                      value={fonte.direcao}
                      onChange={(e) =>
                        atualizarFonte(fonte.id, {
                          direcao: e.target.value as DirecaoMeta,
                        })
                      }
                      className="h-9 px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                    >
                      <option value="menor">Menor é melhor (≤)</option>
                      <option value="maior">Maior é melhor (≥)</option>
                    </select>
                  </td>
                  <td className="py-2.5 px-3">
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
                        className="w-20 h-9 px-2 rounded-xl border border-rose-200 dark:border-rose-800 bg-rose-50/50 dark:bg-slate-800 tabular text-right font-bold text-slate-900 dark:text-white"
                      />
                      <span className="text-slate-500">{fonte.unidade}</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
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
                        className="w-20 h-9 px-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-slate-800 tabular text-right font-bold text-slate-900 dark:text-white"
                      />
                      <span className="text-slate-500">{fonte.unidade}</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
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
                        className="w-16 h-9 px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular text-right font-heading font-black text-slate-900 dark:text-white"
                      />
                      <span className="text-slate-500">%</span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
                    <select
                      value={fonte.origemDados}
                      onChange={(e) =>
                        atualizarFonte(fonte.id, {
                          origemDados: e.target.value as OrigemDadosFonte,
                        })
                      }
                      className="h-9 px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white"
                    >
                      <option value="manual">Manual</option>
                      <option value="formulario_he">Formulário (HE)</option>
                      <option value="formulario_atrasos">
                        Formulário (Atrasos)
                      </option>
                      <option value="equipe_faltas">Equipe (Faltas)</option>
                    </select>
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    {!fonte.fixa && (
                      <button
                        type="button"
                        onClick={() => removerFonte(fonte.id)}
                        aria-label={`Remover ${fonte.nome}`}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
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
          className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 grid grid-cols-2 sm:grid-cols-12 gap-2.5 text-xs items-end"
        >
          <div className="col-span-2 sm:col-span-3">
            <label className="block font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
              Adicionar nova fonte
            </label>
            <input
              type="text"
              value={novaNome}
              onChange={(e) => setNovaNome(e.target.value)}
              placeholder="Ex: Segurança / Uso de EPI"
              required
              className="w-full h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
              Regra
            </label>
            <select
              value={novaDirecao}
              onChange={(e) => setNovaDirecao(e.target.value as DirecaoMeta)}
              className="w-full h-9 px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              <option value="menor">Menor melhor (≤)</option>
              <option value="maior">Maior melhor (≥)</option>
            </select>
          </div>

          <div className="sm:col-span-1">
            <label className="block font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
              Un.
            </label>
            <select
              value={novaUnidade}
              onChange={(e) =>
                setNovaUnidade(e.target.value as "%" | "pts" | "un")
              }
              className="w-full h-9 px-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white"
            >
              <option value="%">%</option>
              <option value="pts">pts</option>
              <option value="un">un</option>
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
              Mínimo aceitável
            </label>
            <input
              type="number"
              step="0.1"
              value={novaMinimo}
              onChange={(e) => setNovaMinimo(Number(e.target.value))}
              className="w-full h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular text-slate-900 dark:text-white"
            />
          </div>

          <div className="sm:col-span-1">
            <label className="block font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
              Meta
            </label>
            <input
              type="number"
              step="0.1"
              value={novaMeta}
              onChange={(e) => setNovaMeta(Number(e.target.value))}
              className="w-full h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular text-slate-900 dark:text-white"
            />
          </div>

          <div className="sm:col-span-1">
            <label className="block font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
              Bônus %
            </label>
            <input
              type="number"
              step="0.5"
              value={novaBonus}
              onChange={(e) => setNovaBonus(Number(e.target.value))}
              className="w-full h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular text-slate-900 dark:text-white"
            />
          </div>

          <div className="col-span-2 sm:col-span-2">
            <button
              type="submit"
              className="w-full h-9 px-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:brightness-110 text-white font-heading font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
            >
              <Plus className="w-3.5 h-3.5" />
              Adicionar
            </button>
          </div>
        </form>
      </section>

      {/* TABELA DE PRODUÇÃO (22 FAIXAS — 80% = R$ 900) */}
      <section className="glow-card p-5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
              Tabela de Valores da Produção (80% = R$ 900,00)
            </h3>
            <InfoTooltip
              title="Como funciona esta tabela?"
              text="A faixa de 80% (equivalente a 176h/220h) paga R$ 900,00. Conforme a média de horas da equipe sobe acima de 80%, o valor cresce até R$ 2.600,00. Depois disso ainda soma até +20% das fontes."
            />
          </div>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            Valores base antes do bônus de até +{state.tetoBonusFontesPct}%
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 text-xs">
          {state.faixasProducao.map((f) => (
            <div
              key={f.eficiencia}
              className={`rounded-2xl border p-2.5 flex items-center justify-between gap-2 ${
                f.destaque
                  ? "border-amber-400 bg-amber-50 dark:border-amber-600 dark:bg-amber-950/50"
                  : "border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60"
              }`}
            >
              <span className="font-heading font-black tabular text-slate-900 dark:text-white">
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
                className="w-20 h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-right tabular font-bold text-slate-900 dark:text-white"
              />
            </div>
          ))}
        </div>
      </section>

      {/* HISTÓRICO DE FECHAMENTOS */}
      {state.fechamentos.length > 0 && (
        <section className="glow-card p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
              Meses Fechados
            </h3>
            <button
              type="button"
              onClick={exportarJSON}
              className="text-xs font-heading font-bold text-cyan-700 dark:text-cyan-400 hover:underline cursor-pointer"
            >
              Baixar backup (.json)
            </button>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800 text-xs">
            {state.fechamentos.map((fech) => (
              <div
                key={fech.id}
                className="py-2.5 flex flex-wrap items-center justify-between gap-2"
              >
                <div>
                  <strong className="tabular text-slate-900 dark:text-white">
                    {fech.competencia}
                  </strong>
                  <span className="ml-2 text-slate-500 tabular">
                    fechado em {fech.fechadoEm.split("-").reverse().join("/")}
                  </span>
                </div>
                <strong className="tabular text-sm font-heading font-black text-emerald-700 dark:text-emerald-300">
                  {formatBRL(fech.totalFolhaPPR)}
                </strong>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* RODAPÉ DE CONDUÇÃO */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <GlassCapsuleButton
          variant="porcelain"
          icon={<ArrowLeft className="w-4 h-4" />}
          onClick={onVoltarParaLideres}
        >
          Voltar para Conferir Líderes
        </GlassCapsuleButton>

        <GlassCapsuleButton
          variant="emerald"
          icon={<CheckCircle2 className="w-4 h-4" />}
          onClick={onAbrirFechamento}
        >
          Finalizar: Fechar Mês &amp; Baixar Planilha
        </GlassCapsuleButton>
      </div>
    </div>
  );
}
