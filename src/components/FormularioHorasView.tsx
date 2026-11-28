"use client";

import React, { useMemo, useState } from "react";
import {
  ArrowRight,
  ClipboardList,
  Clock,
  Plus,
  Trash2,
  Users,
} from "lucide-react";
import { usePPR } from "@/context/PPRContext";
import {
  calcularHorasApontamento,
  formatHorasDecimais,
} from "@/services/pprCalculator";
import { GlassCapsuleButton } from "./ui/glass-capsule-button";
import { InfoTooltip } from "./ui/info-tooltip";

interface FormularioHorasViewProps {
  initialSetorId?: string;
  onAvancarParaLideres: () => void;
}

export function FormularioHorasView({
  initialSetorId,
  onAvancarParaLideres,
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
      {/* GUIA VISUAL DO PASSO 1 */}
      <div className="glow-card p-5 bg-gradient-to-r from-cyan-50/90 via-white to-blue-50/80 dark:from-slate-900 dark:via-slate-900 dark:to-cyan-950/40 border-cyan-200 dark:border-cyan-800/60">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white font-heading font-black text-sm flex items-center justify-center shadow-md shrink-0">
              1
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="font-heading font-black text-base text-slate-900 dark:text-white">
                  Passo 1: Passe os horários da folha de papel para cá
                </h2>
                <InfoTooltip
                  title="Como funciona este passo?"
                  text="Copie exatamente o que está no Controle de Horas Extras em papel. O sistema soma essas horas na produção do setor e também calcula sozinho o % de Horas Extras e o % de Atrasos."
                />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                Preencha os campos destacados abaixo. Se várias pessoas fizeram o mesmo horário, use o botão <strong>&ldquo;Vários do setor&rdquo;</strong> para lançar todas de uma vez.
              </p>
            </div>
          </div>

          <GlassCapsuleButton
            variant="primary"
            size="sm"
            icon={<ArrowRight className="w-4 h-4" />}
            onClick={onAvancarParaLideres}
          >
            Ir para o Passo 2
          </GlassCapsuleButton>
        </div>
      </div>

      {/* BLOCO DE LANÇAMENTO — ESPELHO DO FORMULÁRIO EM PAPEL */}
      <section className="glow-card p-5 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-cyan-100 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300 flex items-center justify-center">
              <Clock className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-heading font-black text-sm text-slate-900 dark:text-white">
                Novo Lançamento de Horário
              </h3>
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Campos em destaque claro são os que você precisa preencher
              </p>
            </div>
          </div>

          <div className="p-1 rounded-full bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center gap-1 text-xs">
            <button
              type="button"
              onClick={() => setModo("individual")}
              className={`px-3.5 py-1.5 rounded-full font-heading font-bold transition-all cursor-pointer ${
                modo === "individual"
                  ? "bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950 shadow-sm"
                  : "text-slate-600 dark:text-slate-300"
              }`}
            >
              1 funcionário
            </button>
            <button
              type="button"
              onClick={() => setModo("lote")}
              className={`px-3.5 py-1.5 rounded-full font-heading font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                modo === "lote"
                  ? "bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950 shadow-sm"
                  : "text-slate-600 dark:text-slate-300"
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
            <label className="flex items-center gap-1 font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
              <span>Data</span>
              <InfoTooltip
                title="Data da folha"
                text="Data escrita no topo da folha de Controle de Horas Extras. Em dias de semana (segunda a sexta), horas fora de 1h–2h geram um aviso."
                align="left"
              />
            </label>
            <input
              type="date"
              value={data}
              onChange={(e) => setData(e.target.value)}
              className="w-full h-10 px-2.5 rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50/50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold tabular focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div>
            <label className="flex items-center gap-1 font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
              <span>Setor</span>
              <InfoTooltip
                title="Setor do funcionário"
                text="As horas somam automaticamente para o líder responsável por este setor."
              />
            </label>
            <select
              value={setorAtual?.id ?? ""}
              onChange={(e) => handleSetorChange(e.target.value)}
              className="w-full h-10 px-2.5 rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50/50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold focus:outline-none focus:border-cyan-500"
            >
              {state.setores.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nome}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="flex items-center gap-1 font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
              <span>Autorização</span>
              <InfoTooltip
                title="Líder que autorizou"
                text="Nome do líder que assinou a coluna 'Autorização' na folha de papel."
              />
            </label>
            <input
              type="text"
              value={autorizacaoLider}
              onChange={(e) => setAutorizacaoLider(e.target.value)}
              placeholder="Nome do líder"
              className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div>
            <label className="flex items-center gap-1 font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
              <span>Início</span>
              <InfoTooltip
                title="Horário de Início"
                text="Horário previsto para começar (ex: 05:00). Se o funcionário chegou depois, informe no campo 'Chegou às'."
              />
            </label>
            <input
              type="time"
              value={horaInicio}
              onChange={(e) => setHoraInicio(e.target.value)}
              className="w-full h-10 px-2.5 rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50/50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold tabular focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div>
            <label className="flex items-center gap-1 font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
              <span>Término</span>
              <InfoTooltip
                title="Horário de Término"
                text="Horário que encerrou o turno na folha (ex: 12:00)."
              />
            </label>
            <input
              type="time"
              value={horaTermino}
              onChange={(e) => setHoraTermino(e.target.value)}
              className="w-full h-10 px-2.5 rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50/50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold tabular focus:outline-none focus:border-cyan-500"
            />
          </div>

          <div>
            <label className="flex items-center gap-1 font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
              <span>Lanche</span>
              <InfoTooltip
                title="Controle de Lanche"
                text="Marque Sim ou Não conforme assinalado na última coluna da folha."
                align="right"
              />
            </label>
            <div className="h-10 p-1 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 grid grid-cols-2 gap-1">
              <button
                type="button"
                onClick={() => setLanche(true)}
                className={`rounded-lg font-heading font-bold cursor-pointer transition-all ${
                  lanche
                    ? "bg-emerald-500 text-white shadow-sm"
                    : "text-slate-500 dark:text-slate-400"
                }`}
              >
                Sim
              </button>
              <button
                type="button"
                onClick={() => setLanche(false)}
                className={`rounded-lg font-heading font-bold cursor-pointer transition-all ${
                  !lanche
                    ? "bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm"
                    : "text-slate-500 dark:text-slate-400"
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
              <label className="flex items-center gap-1 font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
                <span>Nome do Funcionário</span>
                <InfoTooltip
                  title="Quem trabalhou?"
                  text="Escolha um nome já cadastrado ou digite um nome novo — ele será adicionado automaticamente à equipe do setor."
                  align="left"
                />
              </label>
              <input
                type="text"
                list={`func-list-${setorAtual?.id}`}
                value={funcionarioNome}
                onChange={(e) => setFuncionarioNome(e.target.value)}
                placeholder="Escolha ou digite o nome..."
                required
                className="w-full h-10 px-3 rounded-xl border border-amber-300 dark:border-amber-700/70 bg-amber-50/50 dark:bg-slate-800 text-slate-900 dark:text-white font-semibold focus:outline-none focus:border-cyan-500"
              />
              <datalist id={`func-list-${setorAtual?.id}`}>
                {funcionariosDoSetor.map((f) => (
                  <option key={f.id} value={f.nome} />
                ))}
              </datalist>
            </div>

            <div className="sm:col-span-2">
              <label className="flex items-center gap-1 font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
                <span>Chegou às</span>
                <InfoTooltip
                  title="Atraso anotado na folha"
                  text="Deixe vazio se chegou no horário. Se houver anotação como 'Chegou 05:14', digite 05:14 — o sistema desconta os minutos e conta na meta de Atrasos."
                />
              </label>
              <input
                type="time"
                value={chegadaReal}
                onChange={(e) => setChegadaReal(e.target.value)}
                className="w-full h-10 px-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white font-medium tabular focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="sm:col-span-3">
              <label className="block font-heading font-bold text-slate-700 dark:text-slate-300 mb-1">
                Observação (opcional)
              </label>
              <input
                type="text"
                value={observacao}
                onChange={(e) => setObservacao(e.target.value)}
                placeholder="Ex: Confirmar"
                className="w-full h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:border-cyan-500"
              />
            </div>

            <div className="sm:col-span-2 flex items-end">
              <button
                type="submit"
                className="w-full h-10 px-4 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:brightness-110 text-white font-heading font-bold flex items-center justify-center gap-1.5 cursor-pointer shadow-md transition-all"
              >
                <Plus className="w-4 h-4" />
                Salvar linha
              </button>
            </div>
          </form>
        ) : (
          <div className="pt-2 space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-heading font-bold text-slate-700 dark:text-slate-300">
                Clique nos funcionários de {setorAtual?.nome} que trabalharam neste horário:
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setSelecionadosLote(funcionariosDoSetor.map((f) => f.id))
                  }
                  className="text-cyan-700 dark:text-cyan-400 font-heading font-bold hover:underline cursor-pointer"
                >
                  Marcar todos
                </button>
                <button
                  type="button"
                  onClick={() => setSelecionadosLote([])}
                  className="text-slate-500 hover:underline cursor-pointer"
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
                    className={`px-3.5 py-2 rounded-xl text-xs font-heading font-bold border transition-all cursor-pointer ${
                      marcado
                        ? "bg-gradient-to-r from-cyan-600 to-blue-600 text-white border-cyan-400 shadow-sm"
                        : "bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-cyan-500"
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
                className="h-10 px-5 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 hover:brightness-110 disabled:opacity-40 text-white text-xs font-heading font-bold flex items-center gap-1.5 cursor-pointer shadow-md transition-all"
              >
                <Plus className="w-4 h-4" />
                Salvar {selecionadosLote.length || ""} selecionado(s)
              </button>
            </div>
          </div>
        )}
      </section>

      {/* PLANILHA DO FORMULÁRIO NO MÊS */}
      <section className="glow-card overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-wrap">
            <ClipboardList className="w-4 h-4 text-cyan-600 dark:text-cyan-400 mr-1" />
            <button
              type="button"
              onClick={() => setFiltroSetor("todos")}
              className={`px-3 py-1.5 rounded-full text-xs font-heading font-bold cursor-pointer transition-all ${
                filtroSetor === "todos"
                  ? "bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950"
                  : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
              }`}
            >
              Todos
            </button>
            {state.setores.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setFiltroSetor(s.id)}
                className={`px-3 py-1.5 rounded-full text-xs font-heading font-bold cursor-pointer transition-all ${
                  filtroSetor === s.id
                    ? "bg-slate-900 text-white dark:bg-cyan-500 dark:text-slate-950"
                    : "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800"
                }`}
              >
                {s.nome}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-4 text-xs tabular text-slate-600 dark:text-slate-300">
            <span>
              <strong className="text-slate-900 dark:text-white">
                {totais.registros}
              </strong>{" "}
              registros
            </span>
            <span className="flex items-center gap-1">
              <strong className="text-cyan-700 dark:text-cyan-300">
                {formatHorasDecimais(totais.horas)}
              </strong>{" "}
              somadas
              <InfoTooltip
                title="Total de Horas do Formulário"
                text="Soma da diferença entre Início e Término de cada linha, já descontando os minutos de atraso quando houver horário em 'Chegou às'."
                align="right"
              />
            </span>
            <span>
              <strong className="text-amber-600 dark:text-amber-400">
                {totais.atrasos}
              </strong>{" "}
              atraso(s)
            </span>
          </div>
        </div>

        <div className="w-full overflow-x-auto custom-scrollbar">
          <table className="w-full min-w-[780px] text-xs text-left">
            <thead className="bg-slate-900 text-white font-heading uppercase text-[10px]">
              <tr>
                <th className="py-3 px-4">Data</th>
                <th className="py-3 px-3">Setor</th>
                <th className="py-3 px-3">Funcionário</th>
                <th className="py-3 px-3">Início</th>
                <th className="py-3 px-3">Término</th>
                <th className="py-3 px-3">Chegou às</th>
                <th className="py-3 px-3">Autorização</th>
                <th className="py-3 px-3 text-center">Lanche</th>
                <th className="py-3 px-3 text-right">Horas</th>
                <th className="py-3 px-3 w-10" />
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {apontamentosDoMes.length === 0 ? (
                <tr>
                  <td
                    colSpan={10}
                    className="py-10 text-center text-slate-500 dark:text-slate-400"
                  >
                    Nenhum lançamento neste mês. Use o formulário acima para registrar.
                  </td>
                </tr>
              ) : (
                apontamentosDoMes.map((ap) => {
                  const setor = state.setores.find((s) => s.id === ap.setorId);
                  const det = calcularHorasApontamento(ap);
                  return (
                    <tr
                      key={ap.id}
                      className="bg-white dark:bg-slate-900/60 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition-colors"
                    >
                      <td className="py-2.5 px-4 tabular text-slate-600 dark:text-slate-300">
                        {ap.data.split("-").reverse().join("/")}
                      </td>
                      <td className="py-2.5 px-3 font-heading font-bold text-slate-900 dark:text-white">
                        {setor?.nome ?? "-"}
                      </td>
                      <td className="py-2.5 px-3">
                        <span className="font-semibold text-slate-900 dark:text-white">
                          {ap.funcionarioNome}
                        </span>
                        {ap.observacao && (
                          <span className="ml-1.5 text-[11px] text-slate-500">
                            ({ap.observacao})
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="time"
                          value={ap.horaInicio}
                          onChange={(e) =>
                            atualizarApontamento(ap.id, {
                              horaInicio: e.target.value,
                            })
                          }
                          className="h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular text-xs text-slate-900 dark:text-white"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <input
                          type="time"
                          value={ap.horaTermino}
                          onChange={(e) =>
                            atualizarApontamento(ap.id, {
                              horaTermino: e.target.value,
                            })
                          }
                          className="h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular text-xs text-slate-900 dark:text-white"
                        />
                      </td>
                      <td className="py-2.5 px-3">
                        <div className="flex items-center gap-1.5">
                          <input
                            type="time"
                            value={ap.chegadaReal ?? ""}
                            onChange={(e) =>
                              atualizarApontamento(ap.id, {
                                chegadaReal: e.target.value || undefined,
                              })
                            }
                            className="h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 tabular text-xs text-slate-900 dark:text-white"
                          />
                          {det.teveAtraso && (
                            <span className="px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 text-[10px] font-bold tabular">
                              -{det.atrasoMinutos}m
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 px-3 text-slate-600 dark:text-slate-300">
                        {ap.autorizacaoLider}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <button
                          type="button"
                          onClick={() =>
                            atualizarApontamento(ap.id, { lanche: !ap.lanche })
                          }
                          className={`px-2.5 py-1 rounded-full text-[11px] font-heading font-bold border cursor-pointer transition-colors ${
                            ap.lanche
                              ? "border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : "border-slate-200 dark:border-slate-700 text-slate-500"
                          }`}
                        >
                          {ap.lanche ? "Sim" : "Não"}
                        </button>
                      </td>
                      <td className="py-2.5 px-3 text-right tabular font-heading font-black text-slate-900 dark:text-white">
                        {formatHorasDecimais(det.horasEfetivas)}
                        {det.foraRegraSemana && (
                          <span
                            title="Dia útil fora da faixa 1h–2h"
                            className="block text-[10px] font-sans font-semibold text-amber-600 dark:text-amber-400"
                          >
                            fora 1–2h
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        <button
                          type="button"
                          onClick={() => removerApontamento(ap.id)}
                          aria-label="Excluir linha"
                          className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer transition-colors"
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

      {/* RODAPÉ DE CONDUÇÃO */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Tudo salvo automaticamente no navegador. Quando terminar de digitar as folhas, avance para o próximo passo.
        </span>
        <GlassCapsuleButton
          variant="cyan"
          icon={<ArrowRight className="w-4 h-4" />}
          onClick={onAvancarParaLideres}
        >
          Próximo Passo: Avaliação da Qualidade (Gabriel)
        </GlassCapsuleButton>
      </div>
    </div>
  );
}
