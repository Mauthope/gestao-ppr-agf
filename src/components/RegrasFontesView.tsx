"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  Plus,
  Scale,
  Sliders,
  Trash2,
} from "lucide-react";
import { usePPR } from "@/context/PPRContext";
import {
  formatPortasInt,
  portasNecessariasParaFaixa,
} from "@/services/pprCalculator";
import { formatBRL } from "@/lib/utils";
import type { DirecaoMeta, OrigemDadosFonte } from "@/types/ppr";
import { GlassCapsuleButton } from "./ui/glass-capsule-button";
import { InfoTooltip } from "./ui/info-tooltip";

interface RegrasFontesViewProps {
  onVoltarParaConsolidado: () => void;
  onAbrirFechamento: () => void;
}

export function RegrasFontesView({
  onVoltarParaConsolidado,
  onAbrirFechamento,
}: RegrasFontesViewProps) {
  const {
    state,
    somaPesosIndicadoresPct,
    fechamento100Ok,
    setMetaPortasMes,
    setContarSaidaEmAtrasos,
    balancearIndicadoresPara20Pct,
    balancearIndicadoresQualidadePara20Pct,
    atualizarLiderQualidade,
    adicionarFonte,
    atualizarFonte,
    removerFonte,
    atualizarFaixaProducao,
    exportarJSON,
  } = usePPR();

  const [abaTabela, setAbaTabela] = useState<"setor" | "geral">("setor");
  const [novaNome, setNovaNome] = useState("");
  const [novaUnidade, setNovaUnidade] = useState<"%" | "pts" | "un">("pts");
  const [novaDirecao, setNovaDirecao] = useState<DirecaoMeta>("maior");
  const [novaMetaAlvo, setNovaMetaAlvo] = useState(90);
  const [novaPenalidade, setNovaPenalidade] = useState(4);
  const [autoBalancearAoCriar, setAutoBalancearAoCriar] = useState(true);

  const somaTotalComposicao = Number(
    (state.pesoEficienciaPrincipalPct + somaPesosIndicadoresPct).toFixed(1)
  );

  const lq = state.liderQualidade;
  const somaPesosQualidade = Number(
    (
      lq.penalidadeProducaoPct +
      lq.penalidadeReclamacaoPct +
      lq.penalidadeAuditoriasPct +
      lq.penalidadeAssiduidadePct
    ).toFixed(1)
  );
  const qualidadeFecha100 =
    Math.abs(state.pesoEficienciaPrincipalPct + somaPesosQualidade - 100) < 0.05;

  const handleAddFonte = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novaNome.trim()) return;
    adicionarFonte(
      {
        nome: novaNome.trim(),
        unidade: novaUnidade,
        direcao: novaDirecao,
        metaAlvo: novaMetaAlvo,
        penalidadePct: Math.max(0.5, novaPenalidade),
        origemDados: "manual",
      },
      autoBalancearAoCriar
    );
    setNovaNome("");
  };

  const faixasAtivas =
    abaTabela === "geral"
      ? state.faixasProducaoGeral
      : state.faixasProducaoSetor;

  return (
    <div className="space-y-6">
      {/* GUIA VISUAL DO PASSO 4 */}
      <div className="glow-card p-5 bg-gradient-to-r from-violet-50/80 via-white to-cyan-50/70 dark:from-slate-900 dark:via-slate-900 dark:to-violet-950/30 border-violet-200 dark:border-violet-800/60">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white font-heading font-black text-sm flex items-center justify-center shadow-md shrink-0">
              4
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="font-heading font-black text-base text-slate-900 dark:text-white">
                  Configuração de Indicadores (80% + 20% = 100%) e Tabelas de PPR
                </h2>
                <InfoTooltip
                  title="Como funciona o fechamento em 100%?"
                  text="80% do modelo é a Eficiência Principal (Portas Produzidas − Penalidade de Horas Extras). Os outros 20% são distribuídos entre os indicadores abaixo: se bater a meta não acrescenta nem tira (0%); se não bater, perde o percentual definido."
                />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Edite o percentual de perda de cada indicador, crie novos indicadores fechando sempre em{" "}
                <strong>100%</strong> e ajuste as tabelas de 22 faixas.
              </p>
            </div>
          </div>

          <GlassCapsuleButton
            variant="porcelain"
            size="sm"
            icon={<ArrowLeft className="w-4 h-4" />}
            onClick={onVoltarParaConsolidado}
          >
            Voltar ao Demonstrativo
          </GlassCapsuleButton>
        </div>
      </div>

      {/* MEDIDOR VISUAL DE FECHAMENTO 100% (80% PRODUÇÃO + 20% INDICADORES) */}
      <section
        className={`glow-card p-5 space-y-3 border-2 ${
          fechamento100Ok
            ? "border-emerald-300 dark:border-emerald-700"
            : "border-amber-400 dark:border-amber-600"
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Scale
              className={`w-5 h-5 ${
                fechamento100Ok ? "text-[#009944]" : "text-amber-600"
              }`}
            />
            <div>
              <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
                 Balanço da Composição do PPR dos Setores &amp; Líder Geral
              </h3>
              <p className="text-xs text-slate-600 dark:text-slate-300 tabular">
                <strong>{state.pesoEficienciaPrincipalPct}%</strong> Eficiência Principal (Portas − HE) +{" "}
                <strong>{somaPesosIndicadoresPct}%</strong> Indicadores de Penalização ={" "}
                <strong
                  className={
                    fechamento100Ok
                      ? "text-[#007a36] dark:text-emerald-300 text-sm"
                      : "text-amber-700 dark:text-amber-300 text-sm"
                  }
                >
                  {somaTotalComposicao}%
                </strong>
              </p>
            </div>
          </div>

          {fechamento100Ok ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200 text-xs font-heading font-extrabold">
              <CheckCircle2 className="w-4 h-4 text-[#009944]" />
              Fechado exatamente em 100% (80% + 20%)
            </span>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-200 text-xs font-heading font-bold">
                <AlertTriangle className="w-3.5 h-3.5" />
                Soma dos indicadores está em {somaPesosIndicadoresPct}% (ideal: 20%)
              </span>
              <button
                type="button"
                onClick={balancearIndicadoresPara20Pct}
                className="h-9 px-4 rounded-full bg-[#009944] hover:bg-[#007d37] text-white text-xs font-heading font-bold cursor-pointer shadow-sm"
              >
                Ajustar Pesos para Fechar 100%
              </button>
            </div>
          )}
        </div>

        {/* Barra de progresso visual 80 / 20 */}
        <div className="w-full h-3.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden flex">
          <div
            style={{ width: "80%" }}
            className="bg-[#009944] h-full flex items-center justify-center text-[9px] font-heading font-black text-white"
          >
            80% PORTAS LÍQUIDAS (META - HE)
          </div>
          <div
            style={{
              width: `${Math.min(20, somaPesosIndicadoresPct)}%`,
            }}
            className={`h-full flex items-center justify-center text-[9px] font-heading font-black text-white ${
              fechamento100Ok ? "bg-indigo-600" : "bg-amber-500"
            }`}
          >
            {somaPesosIndicadoresPct}%
          </div>
        </div>
      </section>

      {/* CONFIGURAÇÃO E CRIAÇÃO DE INDICADORES DE PENALIZAÇÃO (20%) */}
      <section className="glow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            <div>
              <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
                Indicadores de Penalização dos Setores e Líder Geral (Meta = 0% | Falha = -X%)
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Se o setor bater a meta esperada não acrescenta nem tira valor. Se não bater, perde o % configurado abaixo.
              </p>
            </div>
          </div>

          <label className="flex items-center gap-2 text-xs cursor-pointer">
            <input
              type="checkbox"
              checked={state.contarSaidaEmAtrasos ?? true}
              onChange={(e) => setContarSaidaEmAtrasos(e.target.checked)}
              className="w-4 h-4 accent-cyan-600 cursor-pointer"
            />
            <span className="font-heading font-bold text-slate-700 dark:text-slate-200">
              Contar Saída no Expediente em Atrasos (%)
            </span>
          </label>
        </div>

        <div className="w-full overflow-x-auto custom-scrollbar">
          <table className="w-full min-w-[760px] text-xs text-left">
            <thead className="bg-slate-900 text-white font-heading uppercase text-[10px]">
              <tr>
                <th className="py-3 px-4">Nome do Indicador</th>
                <th className="py-3 px-3">Regra</th>
                <th className="py-3 px-3">Meta Esperada (0% perda)</th>
                <th className="py-3 px-3">Perda se Não Bater (-%)</th>
                <th className="py-3 px-3">Origem dos Dados</th>
                <th className="py-3 px-3 w-12 text-right">Ação</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {state.fontes.map((fonte) => (
                <tr key={fonte.id} className="bg-white dark:bg-slate-900/60">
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
                      <option value="menor">Menor ou igual é melhor (≤)</option>
                      <option value="maior">Maior ou igual é melhor (≥)</option>
                    </select>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-1">
                      <input
                        type="number"
                        step="0.1"
                        value={fonte.metaAlvo}
                        onChange={(e) =>
                          atualizarFonte(fonte.id, {
                            metaAlvo: Number(e.target.value),
                          })
                        }
                        className="w-20 h-9 px-2 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50/50 dark:bg-slate-800 tabular text-right font-bold text-slate-900 dark:text-white"
                      />
                      <span className="text-slate-500 font-bold">
                        {fonte.unidade}
                      </span>
                    </div>
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="flex items-center gap-1">
                      <span className="font-bold text-rose-600">-</span>
                      <input
                        type="number"
                        step="0.5"
                        min={0}
                        max={20}
                        value={fonte.penalidadePct}
                        onChange={(e) =>
                          atualizarFonte(fonte.id, {
                            penalidadePct: Math.max(
                              0,
                              Number(e.target.value) || 0
                            ),
                          })
                        }
                        className="w-18 h-9 px-2 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50/50 dark:bg-slate-800 tabular text-right font-heading font-black text-rose-700 dark:text-rose-300"
                      />
                      <span className="text-slate-500 font-bold">%</span>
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
                      <option value="qualidade_retrabalho">
                        Passo 2 ({lq.liderNome} · Retrabalho)
                      </option>
                      <option value="qualidade_5s">
                        Passo 2 ({lq.liderNome} · 5S)
                      </option>
                      <option value="qualidade_quadros">
                        Passo 2 ({lq.liderNome} · Quadros)
                      </option>
                      <option value="equipe_faltas">Diário (Faltas %)</option>
                      <option value="formulario_atrasos">
                        Diário (Atrasos %)
                      </option>
                      <option value="manual">Digitação Manual no Passo 2</option>
                    </select>
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    {state.fontes.length > 1 && (
                      <button
                        type="button"
                        onClick={() =>
                          removerFonte(fonte.id, autoBalancearAoCriar)
                        }
                        aria-label={`Remover ${fonte.nome}`}
                        title="Remover indicador"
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

        {/* CRIAR NOVO INDICADOR */}
        <form
          onSubmit={handleAddFonte}
          className="p-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-950/60 space-y-3 text-xs"
        >
          <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5 items-end">
            <div className="col-span-2 sm:col-span-4">
              <label className="block font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
                Criar novo indicador de penalização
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
                <option value="maior">Maior melhor (≥)</option>
                <option value="menor">Menor melhor (≤)</option>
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
                <option value="pts">pts</option>
                <option value="%">%</option>
                <option value="un">un</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className="block font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
                Meta esperada
              </label>
              <input
                type="number"
                step="0.1"
                value={novaMetaAlvo}
                onChange={(e) => setNovaMetaAlvo(Number(e.target.value))}
                className="w-full h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 tabular text-slate-900 dark:text-white"
              />
            </div>

            <div className="sm:col-span-1">
              <label className="block font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
                Perda (-%)
              </label>
              <input
                type="number"
                step="0.5"
                min={0.5}
                value={novaPenalidade}
                onChange={(e) => setNovaPenalidade(Number(e.target.value))}
                className="w-full h-9 px-2.5 rounded-xl border border-rose-300 dark:border-rose-700 bg-white dark:bg-slate-800 tabular text-slate-900 dark:text-white"
              />
            </div>

            <div className="col-span-2 sm:col-span-2">
              <button
                type="submit"
                className="w-full h-9 px-3 rounded-xl bg-gradient-to-r from-violet-600 to-indigo-600 hover:brightness-110 text-white font-heading font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-md"
              >
                <Plus className="w-3.5 h-3.5" />
                Criar Indicador
              </button>
            </div>
          </div>

          <label className="inline-flex items-center gap-2 cursor-pointer text-[11px] text-slate-600 dark:text-slate-300">
            <input
              type="checkbox"
              checked={autoBalancearAoCriar}
              onChange={(e) => setAutoBalancearAoCriar(e.target.checked)}
              className="w-4 h-4 accent-[#009944] cursor-pointer"
            />
            <span>
              Rebalancear automaticamente todos os indicadores ao criar/excluir para manter o fechamento exato em{" "}
              <strong>20% (Total 100%)</strong>
            </span>
          </label>
        </form>
      </section>

      {/* PESOS DOS 4 INDICADORES DO LÍDER DE QUALIDADE (GABRIEL — 80% + 20% = 100%) */}
      <section className="glow-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
              Indicadores Específicos do Líder de Qualidade ({lq.liderNome}) — 80% + {somaPesosQualidade}% ={" "}
              {80 + somaPesosQualidade}%
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Percentuais de perda caso algum dos 4 indicadores próprios da Qualidade não atinja a meta.
            </p>
          </div>
          {!qualidadeFecha100 && (
            <button
              type="button"
              onClick={balancearIndicadoresQualidadePara20Pct}
              className="h-8 px-3.5 rounded-full bg-[#009944] text-white text-xs font-heading font-bold cursor-pointer"
            >
              Fechar Qualidade em 100%
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-2">
            <div className="font-heading font-bold">1. Eficiência da Fábrica (≥)</div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-slate-500">Meta (%):</label>
              <input
                type="number"
                step="1"
                value={lq.metaProducaoFabricaPct}
                onChange={(e) =>
                  atualizarLiderQualidade({
                    metaProducaoFabricaPct: Number(e.target.value) || 80,
                  })
                }
                className="w-20 h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-right font-bold tabular"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-rose-600 font-bold">Perda (-%):</label>
              <input
                type="number"
                step="0.5"
                min={0}
                value={lq.penalidadeProducaoPct}
                onChange={(e) =>
                  atualizarLiderQualidade({
                    penalidadeProducaoPct: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-20 h-8 px-2 rounded-lg border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-800 text-right font-black text-rose-600 tabular"
              />
            </div>
          </div>

          <div className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-2">
            <div className="font-heading font-bold">2. Reclamação Cliente (≤)</div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-slate-500">Meta (%):</label>
              <input
                type="number"
                step="0.1"
                value={lq.metaReclamacaoPct}
                onChange={(e) =>
                  atualizarLiderQualidade({
                    metaReclamacaoPct: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-20 h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-right font-bold tabular"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-rose-600 font-bold">Perda (-%):</label>
              <input
                type="number"
                step="0.5"
                min={0}
                value={lq.penalidadeReclamacaoPct}
                onChange={(e) =>
                  atualizarLiderQualidade({
                    penalidadeReclamacaoPct: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-20 h-8 px-2 rounded-lg border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-800 text-right font-black text-rose-600 tabular"
              />
            </div>
          </div>

          <div className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-2">
            <div className="font-heading font-bold">3. Auditorias em Dia (≥)</div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-slate-500">Meta (%):</label>
              <input
                type="number"
                step="5"
                value={lq.metaAuditoriasPct}
                onChange={(e) =>
                  atualizarLiderQualidade({
                    metaAuditoriasPct: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-20 h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-right font-bold tabular"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-rose-600 font-bold">Perda (-%):</label>
              <input
                type="number"
                step="0.5"
                min={0}
                value={lq.penalidadeAuditoriasPct}
                onChange={(e) =>
                  atualizarLiderQualidade({
                    penalidadeAuditoriasPct: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-20 h-8 px-2 rounded-lg border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-800 text-right font-black text-rose-600 tabular"
              />
            </div>
          </div>

          <div className="p-3 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60 space-y-2">
            <div className="font-heading font-bold">4. Faltas / Atrasos Dele (≤)</div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-slate-500">Meta (%):</label>
              <input
                type="number"
                step="0.5"
                value={lq.metaAssiduidadePct}
                onChange={(e) =>
                  atualizarLiderQualidade({
                    metaAssiduidadePct: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-20 h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-right font-bold tabular"
              />
            </div>
            <div className="flex items-center justify-between gap-2">
              <label className="text-rose-600 font-bold">Perda (-%):</label>
              <input
                type="number"
                step="0.5"
                min={0}
                value={lq.penalidadeAssiduidadePct}
                onChange={(e) =>
                  atualizarLiderQualidade({
                    penalidadeAssiduidadePct: Math.max(0, Number(e.target.value) || 0),
                  })
                }
                className="w-20 h-8 px-2 rounded-lg border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-800 text-right font-black text-rose-600 tabular"
              />
            </div>
          </div>
        </div>
      </section>

      {/* TABELAS DE 22 FAIXAS COM RÉGUA AUTOMÁTICA DE PORTAS LÍQUIDAS */}
      <section className="glow-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
              Tabelas de Valores Base (22 Faixas — 72% a 93%+) com Régua em Portas
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Cada faixa mostra quantas <strong>portas líquidas</strong> (já descontando Horas Extras) equivalem à Meta atual de{" "}
              <input
                type="number"
                min={1}
                value={state.metaPortasMes}
                onChange={(e) =>
                  setMetaPortasMes(Math.max(1, Number(e.target.value) || 1))
                }
                aria-label="Meta de portas"
                className="w-20 h-7 px-2 mx-1 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-slate-800 font-heading font-black tabular text-center text-slate-900 dark:text-white"
              />{" "}
              portas.
            </p>
          </div>

          <div className="p-1 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center gap-1 text-xs">
            <button
              type="button"
              onClick={() => setAbaTabela("setor")}
              className={`px-3.5 py-1.5 rounded-full font-heading font-bold cursor-pointer transition-all ${
                abaTabela === "setor"
                  ? "bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              Setores &amp; Qualidade (80% = R$ 900)
            </button>
            <button
              type="button"
              onClick={() => setAbaTabela("geral")}
              className={`px-3.5 py-1.5 rounded-full font-heading font-bold cursor-pointer transition-all ${
                abaTabela === "geral"
                  ? "bg-violet-600 text-white"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              Líder Geral · {state.liderGeral.liderNome} (80% = R$ 1.200)
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-2 text-xs">
          {faixasAtivas.map((f) => {
            const portasEq = portasNecessariasParaFaixa(
              f.eficiencia,
              state.metaPortasMes
            );
            return (
              <div
                key={`${abaTabela}-${f.eficiencia}`}
                className={`rounded-2xl border p-2.5 space-y-1.5 ${
                  f.destaque
                    ? "border-amber-400 bg-amber-50 dark:border-amber-600 dark:bg-amber-950/50"
                    : "border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-900/60"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className="font-heading font-black tabular text-slate-900 dark:text-white">
                    {f.eficiencia}%{f.eficiencia === 93 ? "+" : ""}
                    {f.destaque ? " (META)" : ""}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-500 tabular">
                    {formatPortasInt(portasEq)}
                    {f.eficiencia === 93 ? "+" : ""} p.
                  </span>
                </div>
                <div className="flex items-center gap-1">
                  <span className="text-[10px] text-slate-500 font-bold">R$</span>
                  <input
                    type="number"
                    value={f.premio}
                    onChange={(e) =>
                      atualizarFaixaProducao(
                        abaTabela,
                        f.eficiencia,
                        Number(e.target.value) || 0
                      )
                    }
                    aria-label={`Prêmio ${abaTabela} para ${f.eficiencia}%`}
                    className="w-full h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-right tabular font-bold text-slate-900 dark:text-white"
                  />
                </div>
              </div>
            );
          })}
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
                    Meta {fech.metaPortasMes} p. / Prod. {fech.portasProduzidasMes} p. • fechado em{" "}
                    {fech.fechadoEm.split("-").reverse().join("/")}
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
          onClick={onVoltarParaConsolidado}
        >
          Voltar ao Resultado Consolidado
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
