"use client";

import React, { useMemo, useState } from "react";
import { Clock, Plus, Trash2, Users } from "lucide-react";
import { usePPR } from "@/context/PPRContext";
import {
  calcularHorasApontamento,
  formatHorasDecimais,
} from "@/services/pprCalculator";

interface FormularioHorasViewProps {
  initialSetorId?: string;
}

export function FormularioHorasView({
  initialSetorId,
}: FormularioHorasViewProps) {
  const {
    state,
    adicionarApontamentos,
    atualizarApontamento,
    removerApontamento,
  } = usePPR();

  const defaultSetor =
    state.setores.find((s) => s.id === initialSetorId) ?? state.setores[0];

  const [modo, setModo] = useState<"individual" | "lote">("individual");
  const [setorId, setSetorId] = useState(defaultSetor?.id ?? "");
  const [autorizacaoLider, setAutorizacaoLider] = useState(
    defaultSetor?.liderNome ?? ""
  );
  const [data, setData] = useState(`${state.competenciaAtual}-28`);
  const [horaInicio, setHoraInicio] = useState("05:00");
  const [horaTermino, setHoraTermino] = useState("12:00");
  const [chegadaReal, setChegadaReal] = useState("");
  const [funcionarioNome, setFuncionarioNome] = useState("");
  const [lanche, setLanche] = useState(false);
  const [observacao, setObservacao] = useState("");
  const [selecionadosLote, setSelecionadosLote] = useState<string[]>([]);
  const [filtroSetor, setFiltroSetor] = useState<string>("todos");

  const setorAtual = useMemo(
    () => state.setores.find((s) => s.id === setorId) ?? state.setores[0],
    [state.setores, setorId]
  );

  const funcionariosDoSetor = useMemo(
    () => state.funcionarios.filter((f) => f.setorId === setorAtual?.id),
    [state.funcionarios, setorAtual]
  );

  const handleSetorChange = (novoSetorId: string) => {
    setSetorId(novoSetorId);
    const s = state.setores.find((item) => item.id === novoSetorId);
    if (s) setAutorizacaoLider(s.liderNome);
    setSelecionadosLote([]);
    setFuncionarioNome("");
  };

  const handleSubmitIndividual = (e: React.FormEvent) => {
    e.preventDefault();
    if (!setorAtual || !funcionarioNome.trim()) return;
    const funcMatch = funcionariosDoSetor.find(
      (f) => f.nome.toLowerCase() === funcionarioNome.trim().toLowerCase()
    );

    adicionarApontamentos([
      {
        competencia: data.slice(0, 7) || state.competenciaAtual,
        data,
        setorId: setorAtual.id,
        funcionarioId: funcMatch?.id,
        funcionarioNome: funcionarioNome.trim(),
        autorizacaoLider: autorizacaoLider.trim() || setorAtual.liderNome,
        horaInicio,
        horaTermino,
        chegadaReal: chegadaReal.trim() || undefined,
        lanche,
        observacao: observacao.trim() || undefined,
      },
    ]);

    setFuncionarioNome("");
    setChegadaReal("");
    setObservacao("");
  };

  const handleSubmitLote = () => {
    if (!setorAtual || selecionadosLote.length === 0) return;
    const itens = selecionadosLote
      .map((id) => funcionariosDoSetor.find((f) => f.id === id))
      .filter((f): f is NonNullable<typeof f> => Boolean(f))
      .map((func) => ({
        competencia: data.slice(0, 7) || state.competenciaAtual,
        data,
        setorId: setorAtual.id,
        funcionarioId: func.id,
        funcionarioNome: func.nome,
        autorizacaoLider: autorizacaoLider.trim() || setorAtual.liderNome,
        horaInicio,
        horaTermino,
        lanche,
      }));

    adicionarApontamentos(itens);
    setSelecionadosLote([]);
  };

  const apontamentosDoMes = useMemo(() => {
    return state.apontamentos
      .filter((a) => a.competencia === state.competenciaAtual)
      .filter((a) => filtroSetor === "todos" || a.setorId === filtroSetor)
      .sort((a, b) => b.data.localeCompare(a.data));
  }, [state.apontamentos, state.competenciaAtual, filtroSetor]);

  const totais = useMemo(() => {
    let horas = 0;
    let atrasos = 0;
    for (const ap of apontamentosDoMes) {
      const det = calcularHorasApontamento(ap);
      horas += det.horasEfetivas;
      if (det.teveAtraso) atrasos += 1;
    }
    return {
      registros: apontamentosDoMes.length,
      horas: Number(horas.toFixed(2)),
      atrasos,
    };
  }, [apontamentosDoMes]);

  return (
    <div className="space-y-6">
      {/* BLOCO DE LANÇAMENTO — ESPELHO DO FORMULÁRIO EM PAPEL */}
      <section className="rams-surface p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--hairline)]">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#ea580c]" />
            <h2 className="font-semibold text-sm text-[var(--ink-primary)]">
              Lançar Controle de Horas
            </h2>
          </div>

          <div className="rams-inset p-1 flex items-center gap-1 text-xs">
            <button
              type="button"
              onClick={() => setModo("individual")}
              className={`px-3 py-1.5 rounded-md font-medium transition-colors cursor-pointer ${
                modo === "individual"
                  ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              1 funcionário
            </button>
            <button
              type="button"
              onClick={() => setModo("lote")}
              className={`px-3 py-1.5 rounded-md font-medium flex items-center gap-1.5 transition-colors cursor-pointer ${
                modo === "lote"
                  ? "bg-[var(--bg-surface)] text-[var(--ink-primary)] shadow-xs"
                  : "text-[var(--ink-secondary)] hover:text-[var(--ink-primary)]"
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              Vários do setor
            </button>
          </div>
        </div>

        {/* CAMPOS BASE DO FORMULÁRIO */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 text-xs">
          <div>
            <label className="block font-medium text-[var(--ink-secondary)] mb-1">
              Data
            </label>
            <input
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
              className="rams-input w-full h-10 px-2.5 tabular"
            />
          </div>

          <div>
            <label className="block font-medium text-[var(--ink-secondary)] mb-1">
              Setor
            </label>
            <select
              value={setorAtual?.id ?? ""}
              onChange={(e) => handleSetorChange(e.target.value)}
              className="rams-input w-full h-10 px-2.5"
            >
              {state.setores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-medium text-[var(--ink-secondary)] mb-1">
              Autorização (Líder)
            </label>
            <input
              type="text"
              value={autorizacaoLider}
              onChange={(e) => setAutorizacaoLider(e.target.value)}
              placeholder="Nome do líder"
              className="rams-input w-full h-10 px-2.5"
            />
          </div>

          <div>
            <label className="block font-medium text-[var(--ink-secondary)] mb-1">
              Início
            </label>
            <input
              type="time"
              value={horaInicio}
              onChange={(e) => setHoraInicio(e.target.value)}
              className="rams-input w-full h-10 px-2.5 tabular"
            />
          </div>

          <div>
            <label className="block font-medium text-[var(--ink-secondary)] mb-1">
              Término
            </label>
            <input
              type="time"
              value={horaTermino}
              onChange={(e) => setHoraTermino(e.target.value)}
              className="rams-input w-full h-10 px-2.5 tabular"
            />
          </div>

          <div>
            <label className="block font-medium text-[var(--ink-secondary)] mb-1">
              Lanche
            </label>
            <div className="rams-inset h-10 p-1 grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => setLanche(true)}
                className={`rounded-md font-medium cursor-pointer transition-colors ${
                  lanche
                    ? "bg-[var(--bg-surface)] text-[var(--ink-primary)]"
                    : "text-[var(--ink-muted)]"
                }`}
              >
                Sim
              </button>
              <button
                type="button"
                onClick={() => setLanche(false)}
                className={`rounded-md font-medium cursor-pointer transition-colors ${
                  !lanche
                    ? "bg-[var(--bg-surface)] text-[var(--ink-primary)]"
                    : "text-[var(--ink-muted)]"
                }`}
              >
                Não
              </button>
            </div>
          </div>
        </div>

        {modo === "individual" ? (
          <form
            onSubmit={handleSubmitIndividual}
            className="grid grid-cols-1 sm:grid-cols-12 gap-3 text-xs pt-1"
          >
            <div className="sm:col-span-5">
              <label className="block font-medium text-[var(--ink-secondary)] mb-1">
                Nome do Funcionário
              </label>
              <input
                type="text"
                list={`func-list-${setorAtual?.id}`}
                value={funcionarioNome}
                onChange={(e) => setFuncionarioNome(e.target.value)}
                placeholder="Escolha ou digite um novo nome"
                required
                className="rams-input w-full h-10 px-3"
              />
              <datalist id={`func-list-${setorAtual?.id}`}>
                {funcionariosDoSetor.map((f) => (
                  <option key={f.id} value={f.nome} />
                ))}
              </datalist>
            </div>

            <div className="sm:col-span-2">
              <label className="block font-medium text-[var(--ink-secondary)] mb-1">
                Chegou às (se atrasou)
              </label>
              <input
                type="time"
                value={chegadaReal}
                onChange={(e) => setChegadaReal(e.target.value)}
                className="rams-input w-full h-10 px-2.5 tabular"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block font-medium text-[var(--ink-secondary)] mb-1">
                Observação
              </label>
              <input
                type="text"
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
                placeholder="Opcional"
                className="rams-input w-full h-10 px-3"
              />
            </div>

            <div className="sm:col-span-2 flex items-end">
              <button
                type="submit"
                className="w-full h-10 px-4 rounded-lg bg-[#ea580c] hover:bg-[#c2410c] text-white font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <Plus className="w-4 h-4" />
                Registrar
              </button>
            </div>
          </form>
        ) : (
          <div className="pt-2 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-[var(--ink-secondary)]">
                Selecione os funcionários de {setorAtual?.nome}:
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setSelecionadosLote(funcionariosDoSetor.map((f) => f.id))
                  }
                  className="text-[#ea580c] font-medium hover:underline cursor-pointer"
                >
                  Marcar todos
                </button>
                <button
                  type="button"
                  onClick={() => setSelecionadosLote([])}
                  className="text-[var(--ink-muted)] hover:underline cursor-pointer"
                >
                  Limpar
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {funcionariosDoSetor.map((func) => {
                const marcado = selecionadosLote.includes(func.id);
                return (
                  <button
                    key={func.id}
                    type="button"
                    onClick={() =>
                      setSelecionadosLote((prev) =>
                        marcado
                          ? prev.filter((id) => id !== func.id)
                          : [...prev, func.id]
                      )
                    }
                    className={`px-3 py-2 rounded-lg text-xs font-medium border transition-colors cursor-pointer ${
                      marcado
                        ? "bg-[#18181b] text-white border-[#18181b] dark:bg-[#f4f4f5] dark:text-[#18181b] dark:border-[#f4f4f5]"
                        : "bg-[var(--bg-surface)] text-[var(--ink-secondary)] border-[var(--hairline)] hover:border-[var(--ink-muted)]"
                    }`}
                  >
                    {func.nome}
                  </button>
                );
              })}
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                disabled={selecionadosLote.length === 0}
                onClick={handleSubmitLote}
                className="h-10 px-5 rounded-lg bg-[#ea580c] hover:bg-[#c2410c] disabled:opacity-40 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Plus className="w-4 h-4" />
                Registrar {selecionadosLote.length || ""} selecionado(s)
              </button>
            </div>
          </div>
        )}
      </section>

      {/* PLANILHA DO FORMULÁRIO NO MÊS */}
      <section className="rams-surface overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[var(--hairline)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={() => setFiltroSetor("todos")}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                filtroSetor === "todos"
                  ? "bg-[#18181b] text-white dark:bg-[#f4f4f5] dark:text-[#18181b]"
                  : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
              }`}
            >
              Todos
            </button>
            {state.setores.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setFiltroSetor(s.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors ${
                  filtroSetor === s.id
                    ? "bg-[#18181b] text-white dark:bg-[#f4f4f5] dark:text-[#18181b]"
                    : "text-[var(--ink-secondary)] hover:bg-[var(--bg-subtle)]"
                }`}
              >
                {s.nome}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4 text-xs tabular text-[var(--ink-secondary)]">
            <span>
              <strong className="text-[var(--ink-primary)]">
                {totais.registros}
              </strong>{" "}
              registros
            </span>
            <span>
              <strong className="text-[var(--ink-primary)]">
                {formatHorasDecimais(totais.horas)}
              </strong>{" "}
              somadas
            </span>
            <span>
              <strong className="text-[var(--ink-primary)]">
                {totais.atrasos}
              </strong>{" "}
              atraso(s)
            </span>
          </div>
        </div>

        <div className="w-full overflow-x-auto custom-scrollbar">
          <table className="w-full min-w-[780px] text-xs text-left">
            <thead className="bg-[var(--bg-subtle)] text-[var(--ink-secondary)] font-medium border-b border-[var(--hairline)]">
              <tr>
                <th className="py-2.5 px-4">Data</th>
                <th className="py-2.5 px-3">Setor</th>
                <th className="py-2.5 px-3">Funcionário</th>
                <th className="py-2.5 px-3">Início</th>
                <th className="py-2.5 px-3">Término</th>
                <th className="py-2.5 px-3">Chegada</th>
                <th className="py-2.5 px-3">Autorização</th>
                <th className="py-2.5 px-3 text-center">Lanche</th>
                <th className="py-2.5 px-3 text-right">Horas</th>
                <th className="py-2.5 px-3 w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--hairline)]">
              {apontamentosDoMes.length === 0 ? (
                <tr>
                  <td
                    colSpan={10}
                    className="py-10 text-center text-[var(--ink-muted)]"
                  >
                    Nenhum lançamento neste mês.
                  </td>
                </tr>
              ) : (
                apontamentosDoMes.map((ap) => {
                  const setor = state.setores.find((s) => s.id === ap.setorId);
                  const det = calcularHorasApontamento(ap);
                  return (
                    <tr
                      key={ap.id}
                      className="hover:bg-[var(--bg-subtle)]/40 transition-colors"
                    >
                      <td className="py-2 px-4 tabular text-[var(--ink-secondary)]">
                        {ap.data.split("-").reverse().join("/")}
                      </td>
                      <td className="py-2 px-3 font-medium text-[var(--ink-primary)]">
                        {setor?.nome ?? "-"}
                      </td>
                      <td className="py-2 px-3">
                        <span className="font-medium text-[var(--ink-primary)]">
                          {ap.funcionarioNome}
                        </span>
                        {ap.observacao && (
                          <span className="ml-1.5 text-[11px] text-[var(--ink-muted)]">
                            ({ap.observacao})
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="time"
                          value={ap.horaInicio}
                          onChange={(e) =>
                            atualizarApontamento(ap.id, {
                              horaInicio: e.target.value,
                            })
                          }
                          className="rams-input h-8 px-2 tabular text-xs"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <input
                          type="time"
                          value={ap.horaTermino}
                          onChange={(e) =>
                            atualizarApontamento(ap.id, {
                              horaTermino: e.target.value,
                            })
                          }
                          className="rams-input h-8 px-2 tabular text-xs"
                        />
                      </td>
                      <td className="py-2 px-3">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="time"
                            value={ap.chegadaReal ?? ""}
                            onChange={(e) =>
                              atualizarApontamento(ap.id, {
                                chegadaReal: e.target.value || undefined,
                              })
                            }
                            className="rams-input h-8 px-2 tabular text-xs"
                          />
                          {det.teveAtraso && (
                            <span className="text-[11px] font-medium text-[#b45309] dark:text-[#f59e0b] tabular">
                              -{det.atrasoMinutos}m
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2 px-3 text-[var(--ink-secondary)]">
                        {ap.autorizacaoLider}
                      </td>
                      <td className="py-2 px-3 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            atualizarApontamento(ap.id, { lanche: !ap.lanche })
                          }
                          className={`px-2.5 py-1 rounded-md text-[11px] font-medium border cursor-pointer transition-colors ${
                            ap.lanche
                              ? "border-[#15803d]/30 bg-[#15803d]/10 text-[#15803d] dark:text-[#4ade80]"
                              : "border-[var(--hairline)] text-[var(--ink-muted)]"
                          }`}
                        >
                          {ap.lanche ? "Sim" : "Não"}
                        </button>
                      </td>
                      <td className="py-2 px-3 text-right tabular font-semibold text-[var(--ink-primary)]">
                        {formatHorasDecimais(det.horasEfetivas)}
                        {det.foraRegraSemana && (
                          <span
                            title="Dia útil fora da faixa 1h–2h"
                            className="block text-[10px] font-normal text-[#b45309]"
                          >
                            fora 1–2h
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => removerApontamento(ap.id)}
                          aria-label="Excluir linha"
                          className="p-1.5 rounded-md text-[var(--ink-muted)] hover:text-[#dc2626] hover:bg-[#dc2626]/10 cursor-pointer transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
