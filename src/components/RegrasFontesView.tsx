"use client";

import React, { useState } from "react";
import { ArrowLeft, CheckCircle2, Plus, Sliders, Trash2 } from "lucide-react";
import { FAIXAS_PRODUCAO_OPERACIONAL } from "@/data/agfSeedData";
import { usePPR } from "@/context/PPRContext";
import { formatBRL } from "@/lib/utils";
import type {
  BaseEficienciaColaborador,
  DirecaoMeta,
  OrigemDadosFonte,
} from "@/types/ppr";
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
    setHorasPadraoDia,
    setDescontarAtestadoNaProducao,
    setContarSaidaEmAtrasos,
    setBaseEficienciaColaborador,
    setAplicarBonusSetorColaborador,
    setZerarColaboradorPorFaltaIndividual,
    adicionarFonte,
    atualizarFonte,
    removerFonte,
    atualizarFaixaProducao,
    exportarJSON,
  } = usePPR();

  const [abaTabela, setAbaTabela] = useState<"operacional" | "setor" | "geral">(
    "operacional"
  );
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

  const faixasAtivas =
    abaTabela === "operacional"
      ? state.faixasProducaoOperacional && state.faixasProducaoOperacional.length > 0
        ? state.faixasProducaoOperacional
        : FAIXAS_PRODUCAO_OPERACIONAL
      : abaTabela === "geral"
        ? state.faixasProducaoGeral
        : state.faixasProducaoSetor;

  return (
    <div className="space-y-6">
      {/* GUIA VISUAL DO PASSO 4 */}
      <div className="glow-card p-5 bg-gradient-to-r from-violet-50/80 via-white to-cyan-50/70 dark:from-slate-900 dark:via-slate-900 dark:to-violet-950/30 border-violet-200 dark:border-violet-800/60">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-violet-500 to-indigo-600 text-white font-heading font-black text-sm flex items-center justify-center shadow-md shrink-0">
              5
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="font-heading font-black text-base text-slate-900 dark:text-white">
                  Regras, Fontes (+20% máx.) e Tabelas (Operacional, Setor e Líder Geral)
                </h2>
                <InfoTooltip
                  title="Configurações Gerais"
                  text="Aqui você pode adicionar novas fontes de bônus, ajustar os mínimos aceitáveis, definir as regras dos colaboradores e editar os valores em R$ da tabela Operacional (80% = R$ 450), Líderes de Setor/Qualidade (80% = R$ 900) e Líder Geral (80% = R$ 1.200)."
                />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Mesmo adicionando mais fontes, o bônus somado trava automaticamente em <strong>+{state.tetoBonusFontesPct}%</strong>.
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
      <section className="glow-card p-5 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6">
            <label className="flex items-center gap-2">
              <span className="font-heading font-bold text-slate-700 dark:text-slate-200">
                Teto máximo das fontes (%):
              </span>
              <InfoTooltip
                title="Limite de +20%"
                text="O bônus somado nunca ultrapassa este percentual sobre o valor base."
              />
              <input
                type="number"
                min={0}
                max={100}
                value={state.tetoBonusFontesPct}
                onChange={(e) =>
                  setTetoBonusFontesPct(Number(e.target.value) || 0)
                }
                className="w-20 h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center font-heading font-black tabular text-slate-900 dark:text-white"
              />
            </label>

            <label className="flex items-center gap-2">
              <span className="font-heading font-bold text-slate-700 dark:text-slate-200">
                Dias úteis no mês:
              </span>
              <input
                type="number"
                min={1}
                max={31}
                value={state.diasUteisMes}
                onChange={(e) => setDiasUteisMes(Number(e.target.value) || 22)}
                className="w-20 h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-center font-heading font-black tabular text-slate-900 dark:text-white"
              />
            </label>

            <label className="flex items-center gap-2">
              <span className="font-heading font-bold text-slate-700 dark:text-slate-200">
                Horas padrão por dia:
              </span>
              <InfoTooltip
                title="Conversão de Dias para Horas"
                text="Valor padrão usado ao lançar Falta de dia inteiro ou Atestado em Dias (ex: 8h = 176h ÷ 22 dias)."
              />
              <input
                type="number"
                min={1}
                max={24}
                step="0.5"
                value={state.horasPadraoDia ?? 8}
                onChange={(e) => setHorasPadraoDia(Number(e.target.value) || 8)}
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
        </div>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-6">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={state.descontarAtestadoNaProducao ?? true}
              onChange={(e) => setDescontarAtestadoNaProducao(e.target.checked)}
              className="w-4 h-4 accent-cyan-600 cursor-pointer"
            />
            <span className="font-heading font-bold text-slate-700 dark:text-slate-200">
              Descontar horas de Atestado na produção efetiva do setor
            </span>
            <InfoTooltip
              title="Regra de Atestado Médico"
              text="Atestado médico nunca entra na trava de Faltas Injustificadas. Com esta opção marcada, as horas ausentes reduzem as horas reais trabalhadas pelo setor no mês; se desmarcada, o atestado é abonado na meta de produção."
            />
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={state.contarSaidaEmAtrasos ?? true}
              onChange={(e) => setContarSaidaEmAtrasos(e.target.checked)}
              className="w-4 h-4 accent-cyan-600 cursor-pointer"
            />
            <span className="font-heading font-bold text-slate-700 dark:text-slate-200">
              Contar Saída no Expediente na meta de Atrasos (%)
            </span>
            <InfoTooltip
              title="Saídas durante o horário de trabalho"
              text="Quando marcado, saídas antecipadas sem atestado somam junto com os atrasos no cálculo automático do indicador de Atrasos (%) do setor."
            />
          </label>
        </div>

        <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex flex-wrap items-center gap-6">
          <label className="flex items-center gap-2">
            <span className="font-heading font-bold text-slate-700 dark:text-slate-200">
              Eficiência do colaborador:
            </span>
            <select
              value={state.baseEficienciaColaborador ?? "individual"}
              onChange={(e) =>
                setBaseEficienciaColaborador(
                  e.target.value as BaseEficienciaColaborador
                )
              }
              className="h-9 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-heading font-bold text-slate-900 dark:text-white"
            >
              <option value="individual">
                Individual (Horas Efetivas ÷ 220h)
              </option>
              <option value="setor">Eficiência Geral do Setor</option>
            </select>
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={state.aplicarBonusSetorColaborador ?? true}
              onChange={(e) =>
                setAplicarBonusSetorColaborador(e.target.checked)
              }
              className="w-4 h-4 accent-emerald-600 cursor-pointer"
            />
            <span className="font-heading font-bold text-slate-700 dark:text-slate-200">
              Aplicar bônus (+{state.tetoBonusFontesPct}%) e trava das fontes do setor nos colaboradores
            </span>
          </label>

          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={state.zerarColaboradorPorFaltaIndividual ?? true}
              onChange={(e) =>
                setZerarColaboradorPorFaltaIndividual(e.target.checked)
              }
              className="w-4 h-4 accent-rose-600 cursor-pointer"
            />
            <span className="font-heading font-bold text-slate-700 dark:text-slate-200">
              Falta injustificada individual zera o prêmio do colaborador
            </span>
          </label>
        </div>
      </section>

      {/* CONFIGURAÇÃO DAS FONTES */}
      <section className="glow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Sliders className="w-4 h-4 text-violet-600 dark:text-violet-400" />
            <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
              Fontes dos Setores e da Líder Geral
            </h3>
          </div>
          <span className="text-xs font-medium text-rose-600 dark:text-rose-400">
            Abaixo do Mínimo Aceitável = zera todo o PPR
          </span>
        </div>

        <div className="w-full overflow-x-auto custom-scrollbar">
          <table className="w-full min-w-[760px] text-xs text-left">
            <thead className="bg-slate-900 text-white font-heading uppercase text-[10px]">
              <tr>
                <th className="py-3 px-4">Fonte</th>
                <th className="py-3 px-3">Regra</th>
                <th className="py-3 px-3">Mínimo Aceitável</th>
                <th className="py-3 px-3">Meta Bônus</th>
                <th className="py-3 px-3">Bônus (%)</th>
                <th className="py-3 px-3">Origem Automática</th>
                <th className="py-3 px-3 w-10" />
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
                      <option value="qualidade_retrabalho">
                        Qualidade ({state.liderQualidade.liderNome} · Retrabalho)
                      </option>
                      <option value="qualidade_quadros">
                        Qualidade ({state.liderQualidade.liderNome} · Quadros)
                      </option>
                      <option value="qualidade_5s">
                        Qualidade ({state.liderQualidade.liderNome} · 5S)
                      </option>
                      <option value="formulario_he">Formulário (HE)</option>
                      <option value="formulario_atrasos">
                        Formulário (Atrasos)
                      </option>
                      <option value="equipe_faltas">Equipe (Faltas)</option>
                      <option value="manual">Manual</option>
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
              placeholder="Ex: Segurança / EPI"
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

      {/* TABELAS DE 22 FAIXAS: OPERACIONAL (R$ 450) vs SETOR/QUALIDADE (R$ 900) vs LÍDER GERAL (R$ 1.200) */}
      <section className="glow-card p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
              Tabelas de Valores Base (22 Faixas)
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Edite livremente os valores em R$ de cada faixa para Colaboradores (Operacional), Líderes de Setor e Líder Geral ({state.liderGeral.liderNome}).
            </p>
          </div>

          <div className="p-1 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex flex-wrap items-center gap-1 text-xs">
            <button
              type="button"
              onClick={() => setAbaTabela("operacional")}
              className={`px-3.5 py-1.5 rounded-full font-heading font-bold cursor-pointer transition-all ${
                abaTabela === "operacional"
                  ? "bg-[#009944] text-white"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              Operacional · Colaboradores (80% = R$ 450)
            </button>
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
          {faixasAtivas.map((f) => (
            <div
              key={`${abaTabela}-${f.eficiencia}`}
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
                    abaTabela,
                    f.eficiencia,
                    Number(e.target.value) || 0
                  )
                }
                aria-label={`Prêmio ${abaTabela} para ${f.eficiencia}%`}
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
          Voltar ao Resultado dos Líderes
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
