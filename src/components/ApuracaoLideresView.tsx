"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  Clock,
  Plus,
  Trash2,
  UserPlus,
} from "lucide-react";
import { usePPR } from "@/context/PPRContext";
import { formatHorasDecimais } from "@/services/pprCalculator";
import { formatBRL } from "@/lib/utils";

interface ApuracaoLideresViewProps {
  onAbrirFormularioSetor: (setorId: string) => void;
  onAbrirFontes: () => void;
}

export function ApuracaoLideresView({
  onAbrirFormularioSetor,
  onAbrirFontes,
}: ApuracaoLideresViewProps) {
  const {
    state,
    resultadosSetores,
    adicionarSetor,
    atualizarSetor,
    removerSetor,
    adicionarFuncionario,
    atualizarFuncionario,
    removerFuncionario,
    atualizarValorFonteSetor,
  } = usePPR();

  const [expandidoId, setExpandidoId] = useState<string | null>(
    state.setores[0]?.id ?? null
  );
  const [novoFuncNome, setNovoFuncNome] = useState<Record<string, string>>({});
  const [criandoSetor, setCriandoSetor] = useState(false);
  const [novoSetorNome, setNovoSetorNome] = useState("");
  const [novoLiderNome, setNovoLiderNome] = useState("");

  const handleCriarSetor = (e: React.FormEvent) => {
    e.preventDefault();
    if (!novoSetorNome.trim()) return;
    const id = adicionarSetor(novoSetorNome, novoLiderNome);
    setNovoSetorNome("");
    setNovoLiderNome("");
    setCriandoSetor(false);
    setExpandidoId(id);
  };

  return (
    <div className="space-y-4">
      {resultadosSetores.map((res) => {
        const { setor } = res;
        const aberto = expandidoId === setor.id;

        return (
          <article
            key={setor.id}
            className="rams-surface overflow-hidden transition-colors"
          >
            {/* CABEÇALHO DO LÍDER / SETOR */}
            <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              {/* Identificação */}
              <div className="lg:col-span-3 space-y-1 min-w-0">
                <div className="flex items-center gap-2">
                  <h2 className="font-semibold text-base text-[var(--ink-primary)] truncate">
                    {setor.nome}
                  </h2>
                  <span className="text-xs text-[var(--ink-muted)] tabular">
                    {res.qtdFuncionarios} func.
                  </span>
                </div>
                <div className="flex items-center gap-2 text-xs text-[var(--ink-secondary)]">
                  <span>Líder:</span>
                  <input
                    type="text"
                    value={setor.liderNome}
                    onChange={(e) =>
                      atualizarSetor(setor.id, { liderNome: e.target.value })
                    }
                    aria-label={`Líder do setor ${setor.nome}`}
                    className="rams-input h-7 px-2 text-xs font-medium w-36"
                  />
                </div>
              </div>

              {/* Produção (80% base) */}
              <div className="lg:col-span-3 rams-inset p-3 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                    Produção (80% base)
                  </div>
                  <div className="text-xs text-[var(--ink-secondary)] tabular mt-0.5">
                    {formatHorasDecimais(res.mediaHorasPorFunc)} /{" "}
                    {setor.horasBaseCLT}h ·{" "}
                    <strong className="text-[var(--ink-primary)]">
                      {res.eficienciaPct.toFixed(1).replace(".", ",")}%
                    </strong>
                  </div>
                </div>
                <div
                  className={`text-right tabular font-semibold text-sm ${
                    res.anulouPorMinimo
                      ? "line-through text-[var(--ink-muted)]"
                      : "text-[var(--ink-primary)]"
                  }`}
                >
                  {formatBRL(res.premioProducao)}
                </div>
              </div>

              {/* Bônus Fontes (até +20%) */}
              <div className="lg:col-span-3 rams-inset p-3 flex items-center justify-between gap-3">
                <div>
                  <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                    Fontes (teto +{state.tetoBonusFontesPct}%)
                  </div>
                  {res.anulouPorMinimo ? (
                    <div className="text-xs font-medium text-[#dc2626] dark:text-[#ef4444] flex items-center gap-1 mt-0.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        Abaixo do mínimo:{" "}
                        {res.fontesQueAnularam.map((f) => f.fonte.nome).join(", ")}
                      </span>
                    </div>
                  ) : (
                    <div className="text-xs text-[var(--ink-secondary)] tabular mt-0.5">
                      Bônus:{" "}
                      <strong className="text-[#15803d] dark:text-[#4ade80]">
                        +{res.bonusAplicadoPct.toFixed(1).replace(".", ",")}%
                      </strong>
                      {res.tetoAtingido && (
                        <span className="ml-1 text-[11px] text-[var(--ink-muted)]">
                          (teto)
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {!res.anulouPorMinimo && (
                  <div className="text-right tabular font-semibold text-sm text-[#15803d] dark:text-[#4ade80]">
                    +{formatBRL(res.valorBonusFontes)}
                  </div>
                )}
              </div>

              {/* PPR Final + Ações */}
              <div className="lg:col-span-3 flex items-center justify-between lg:justify-end gap-3">
                <div className="text-left lg:text-right">
                  <div className="text-[11px] font-medium text-[var(--ink-muted)]">
                    PPR Final
                  </div>
                  <div
                    className={`text-xl font-bold tabular ${
                      res.anulouPorMinimo
                        ? "text-[#dc2626] dark:text-[#ef4444]"
                        : "text-[var(--ink-primary)]"
                    }`}
                  >
                    {formatBRL(res.premioFinal)}
                  </div>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onAbrirFormularioSetor(setor.id)}
                    title="Lançar horas no formulário"
                    className="h-9 px-2.5 rounded-lg border border-[var(--hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--ink-muted)] flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Clock className="w-3.5 h-3.5 text-[#ea580c]" />
                    <span className="hidden sm:inline">Horas</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setExpandidoId(aberto ? null : setor.id)}
                    aria-expanded={aberto}
                    className="h-9 px-2.5 rounded-lg border border-[var(--hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <span>{aberto ? "Ocultar" : "Detalhes"}</span>
                    {aberto ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* BARRA INLINE DAS 5+ FONTES (SEMPRE VISÍVEL PARA EDIÇÃO RÁPIDA) */}
            <div className="px-5 pb-4 pt-1 space-y-2">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-medium text-[var(--ink-muted)]">
                  Fontes de bônus ({res.avaliacoesFontes.length})
                </span>
                <button
                  type="button"
                  onClick={onAbrirFontes}
                  className="text-[var(--ink-secondary)] hover:text-[#ea580c] font-medium cursor-pointer transition-colors"
                >
                  + Gerenciar fontes
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
                {res.avaliacoesFontes.map((av) => {
                  const { fonte } = av;
                  const podeAuto = fonte.origemDados !== "manual";
                  const valorConfig = setor.valoresFontes.find(
                    (vf) => vf.fonteId === fonte.id
                  );

                  const borderSignal =
                    av.status === "anulou"
                      ? "border-[#dc2626] bg-[#dc2626]/5"
                      : av.status === "meta"
                        ? "border-[#15803d]/35 bg-[#15803d]/5"
                        : "border-[var(--hairline)] bg-[var(--bg-surface)]";

                  return (
                    <div
                      key={fonte.id}
                      className={`rounded-lg border p-2.5 space-y-1.5 ${borderSignal}`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <span className="text-[11px] font-medium text-[var(--ink-primary)] truncate">
                          {fonte.nome}
                        </span>
                        <span
                          className={`text-[11px] font-semibold tabular shrink-0 ${
                            av.status === "anulou"
                              ? "text-[#dc2626] dark:text-[#ef4444]"
                              : av.status === "meta"
                                ? "text-[#15803d] dark:text-[#4ade80]"
                                : "text-[var(--ink-muted)]"
                          }`}
                        >
                          {av.status === "anulou"
                            ? "Zera"
                            : av.status === "meta"
                              ? `+${av.bonusGanhoPct}%`
                              : "0%"}
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          step="0.05"
                          disabled={av.usandoAutomatico}
                          value={
                            av.usandoAutomatico
                              ? av.valorApurado
                              : (valorConfig?.valorManual ?? av.valorApurado)
                          }
                          onChange={(e) => {
                            const v = parseFloat(e.target.value);
                            if (!Number.isNaN(v)) {
                              atualizarValorFonteSetor(setor.id, fonte.id, {
                                valorManual: Math.max(0, v),
                                usarAutomatico: false,
                              });
                            }
                          }}
                          className="rams-input w-full h-8 px-2 text-xs font-semibold tabular disabled:opacity-75 disabled:bg-[var(--bg-subtle)]"
                        />
                        <span className="text-[11px] text-[var(--ink-muted)] shrink-0">
                          {fonte.unidade}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-[var(--ink-muted)] tabular">
                        <span>
                          Meta{" "}
                          {fonte.direcao === "menor" ? "≤" : "≥"}{" "}
                          {fonte.metaBonus} · Mín{" "}
                          {fonte.direcao === "menor" ? "≤" : "≥"}{" "}
                          {fonte.minimoAceitavel}
                        </span>
                        {podeAuto && (
                          <button
                            type="button"
                            onClick={() =>
                              atualizarValorFonteSetor(setor.id, fonte.id, {
                                usarAutomatico: !av.usandoAutomatico,
                                valorManual: av.valorApurado,
                              })
                            }
                            className="px-1.5 py-0.5 rounded border border-[var(--hairline)] bg-[var(--bg-surface)] text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] cursor-pointer ml-1 shrink-0"
                            title="Alternar entre valor do formulário e manual"
                          >
                            {av.usandoAutomatico ? "Auto" : "Manual"}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* DETALHAMENTO EXPANSÍVEL: MEMÓRIA DA CONTA + FUNCIONÁRIOS */}
            {aberto && (
              <div className="border-t border-[var(--hairline)] bg-[var(--bg-subtle)]/40 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="tabular text-[var(--ink-secondary)]">
                    Conta:{" "}
                    <strong className="text-[var(--ink-primary)]">
                      ({formatHorasDecimais(res.totalHorasNormais)} normais +{" "}
                      {formatHorasDecimais(res.totalHorasFormulario)} formulário
                      {res.totalHorasDescontos > 0
                        ? ` − ${formatHorasDecimais(res.totalHorasDescontos)} desc.`
                        : ""}
                      ) ÷ {res.qtdFuncionarios} func. ={" "}
                      {formatHorasDecimais(res.mediaHorasPorFunc)}
                    </strong>{" "}
                    ÷ {setor.horasBaseCLT}h ={" "}
                    <strong className="text-[var(--ink-primary)]">
                      {res.eficienciaPct.toFixed(2).replace(".", ",")}%
                    </strong>
                  </div>

                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1.5 text-[var(--ink-secondary)]">
                      <span>Base (h):</span>
                      <input
                        type="number"
                        value={setor.horasBaseCLT}
                        onChange={(e) =>
                          atualizarSetor(setor.id, {
                            horasBaseCLT: Math.max(1, Number(e.target.value) || 220),
                          })
                        }
                        className="rams-input w-16 h-7 px-2 text-xs tabular"
                      />
                    </label>
                    {state.setores.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removerSetor(setor.id)}
                        className="text-[#dc2626] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remover setor
                      </button>
                    )}
                  </div>
                </div>

                {/* Tabela da equipe */}
                <div className="rams-surface overflow-x-auto custom-scrollbar">
                  <table className="w-full min-w-[640px] text-xs text-left">
                    <thead className="bg-[var(--bg-subtle)] text-[var(--ink-secondary)] font-medium border-b border-[var(--hairline)]">
                      <tr>
                        <th className="py-2 px-3">Funcionário</th>
                        <th className="py-2 px-3 text-right">Normais (h)</th>
                        <th className="py-2 px-3 text-right">Formulário (h)</th>
                        <th className="py-2 px-3 text-right">Falta / Desc. (h)</th>
                        <th className="py-2 px-3 text-center">Falta injust.</th>
                        <th className="py-2 px-3 text-right">Total (h)</th>
                        <th className="py-2 px-3 w-10" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--hairline)]">
                      {res.detalhesFuncionarios.map((det) => (
                        <tr key={det.funcionario.id}>
                          <td className="py-2 px-3 font-medium text-[var(--ink-primary)]">
                            {det.funcionario.nome}
                            {det.minutosAtrasoFormulario > 0 && (
                              <span className="ml-2 text-[11px] text-[#b45309] tabular">
                                (-{det.minutosAtrasoFormulario}m atraso)
                              </span>
                            )}
                          </td>
                          <td className="py-2 px-3 text-right">
                            <input
                              type="number"
                              value={det.funcionario.horasNormaisMes}
                              onChange={(e) =>
                                atualizarFuncionario(det.funcionario.id, {
                                  horasNormaisMes: Math.max(
                                    0,
                                    Number(e.target.value) || 0
                                  ),
                                })
                              }
                              className="rams-input w-20 h-7 px-2 text-right tabular text-xs"
                            />
                          </td>
                          <td className="py-2 px-3 text-right tabular text-[var(--ink-secondary)]">
                            +{formatHorasDecimais(det.horasFormulario)}
                          </td>
                          <td className="py-2 px-3 text-right">
                            <input
                              type="number"
                              step="0.5"
                              value={det.funcionario.horasDescontoManual}
                              onChange={(e) =>
                                atualizarFuncionario(det.funcionario.id, {
                                  horasDescontoManual: Math.max(
                                    0,
                                    Number(e.target.value) || 0
                                  ),
                                })
                              }
                              className="rams-input w-20 h-7 px-2 text-right tabular text-xs"
                            />
                          </td>
                          <td className="py-2 px-3 text-center">
                            <input
                              type="checkbox"
                              checked={det.funcionario.teveFaltaInjustificada}
                              onChange={(e) =>
                                atualizarFuncionario(det.funcionario.id, {
                                  teveFaltaInjustificada: e.target.checked,
                                })
                              }
                              aria-label={`Falta injustificada de ${det.funcionario.nome}`}
                              className="w-4 h-4 accent-[#ea580c] cursor-pointer"
                            />
                          </td>
                          <td className="py-2 px-3 text-right tabular font-semibold text-[var(--ink-primary)]">
                            {formatHorasDecimais(det.horasEfetivas)}
                          </td>
                          <td className="py-2 px-3 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                removerFuncionario(det.funcionario.id)
                              }
                              aria-label={`Remover ${det.funcionario.nome}`}
                              className="p-1 rounded text-[var(--ink-muted)] hover:text-[#dc2626] cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Adicionar funcionário */}
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    const nome = novoFuncNome[setor.id]?.trim();
                    if (!nome) return;
                    adicionarFuncionario(setor.id, nome);
                    setNovoFuncNome((prev) => ({ ...prev, [setor.id]: "" }));
                  }}
                  className="flex items-center gap-2 max-w-sm"
                >
                  <input
                    type="text"
                    value={novoFuncNome[setor.id] ?? ""}
                    onChange={(e) =>
                      setNovoFuncNome((prev) => ({
                        ...prev,
                        [setor.id]: e.target.value,
                      }))
                    }
                    placeholder="Novo funcionário no setor..."
                    className="rams-input flex-1 h-9 px-3 text-xs"
                  />
                  <button
                    type="submit"
                    className="h-9 px-3 rounded-lg border border-[var(--hairline)] bg-[var(--bg-surface)] text-xs font-medium text-[var(--ink-primary)] hover:border-[var(--ink-muted)] flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5" />
                    Adicionar
                  </button>
                </form>
              </div>
            )}
          </article>
        );
      })}

      {/* ADICIONAR SETOR / LÍDER */}
      {criandoSetor ? (
        <form
          onSubmit={handleCriarSetor}
          className="rams-surface p-4 flex flex-wrap items-center gap-3 text-xs"
        >
          <input
            type="text"
            value={novoSetorNome}
            onChange={(e) => setNovoSetorNome(e.target.value)}
            placeholder="Nome do setor (ex: Pintura)"
            required
            className="rams-input h-9 px-3 flex-1 min-w-[180px]"
            autoFocus
          />
          <input
            type="text"
            value={novoLiderNome}
            onChange={(e) => setNovoLiderNome(e.target.value)}
            placeholder="Nome do líder"
            required
            className="rams-input h-9 px-3 flex-1 min-w-[160px]"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCriandoSetor(false)}
              className="h-9 px-3 rounded-lg text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="h-9 px-4 rounded-lg bg-[#ea580c] text-white font-semibold cursor-pointer"
            >
              Salvar setor
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setCriandoSetor(true)}
          className="w-full h-11 rounded-xl border border-dashed border-[var(--hairline)] text-xs font-medium text-[var(--ink-secondary)] hover:text-[var(--ink-primary)] hover:border-[var(--ink-muted)] flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4" />
          Adicionar setor / líder
        </button>
      )}
    </div>
  );
}
