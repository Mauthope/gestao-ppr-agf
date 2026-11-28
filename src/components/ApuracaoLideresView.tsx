"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Plus,
  SlidersHorizontal,
  Trash2,
  UserPlus,
} from "lucide-react";
import { usePPR } from "@/context/PPRContext";
import { formatHorasDecimais } from "@/services/pprCalculator";
import { formatBRL } from "@/lib/utils";
import { GlassCapsuleButton } from "./ui/glass-capsule-button";
import { InfoTooltip } from "./ui/info-tooltip";

interface ApuracaoLideresViewProps {
  onAbrirFormularioSetor: (setorId: string) => void;
  onAbrirFontes: () => void;
  onAbrirFechamento: () => void;
}

export function ApuracaoLideresView({
  onAbrirFormularioSetor,
  onAbrirFontes,
  onAbrirFechamento,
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
    <div className="space-y-5">
      {/* GUIA VISUAL DO PASSO 2 */}
      <div className="glow-card p-5 bg-gradient-to-r from-amber-50/80 via-white to-emerald-50/70 dark:from-slate-900 dark:via-slate-900 dark:to-emerald-950/30 border-amber-200 dark:border-amber-800/60">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-orange-500 text-slate-950 font-heading font-black text-sm flex items-center justify-center shadow-md shrink-0">
              2
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <h2 className="font-heading font-black text-base text-slate-900 dark:text-white">
                  Passo 2: Preencha as metas manuais e confira o resultado de cada líder
                </h2>
                <InfoTooltip
                  title="O que fazer aqui?"
                  text="Os campos com rótulo 'Auto' já vêm calculados do Passo 1 (Formulário) e da equipe. Preencha apenas os campos em destaque amarelo (como Qualidade e 5S). Passe o mouse ou clique em '?' para ver de onde veio cada número."
                />
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                A Produção (80% = R$ 900) soma as horas do setor e divide pela equipe. As fontes somam até <strong>+{state.tetoBonusFontesPct}%</strong>, mas se qualquer fonte ficar abaixo do mínimo aceitável, o prêmio zera.
              </p>
            </div>
          </div>

          <GlassCapsuleButton
            variant="emerald"
            size="sm"
            icon={<CheckCircle2 className="w-4 h-4" />}
            onClick={onAbrirFechamento}
          >
            Fechar Mês Agora
          </GlassCapsuleButton>
        </div>
      </div>

      {resultadosSetores.map((res) => {
        const { setor } = res;
        const aberto = expandidoId === setor.id;

        const tooltipProducao = `Origem da Produção: Somamos ${formatHorasDecimais(res.totalHorasNormais)} normais + ${formatHorasDecimais(res.totalHorasFormulario)} do Formulário${res.totalHorasDescontos > 0 ? ` − ${formatHorasDecimais(res.totalHorasDescontos)} de descontos` : ""} = ${formatHorasDecimais(res.totalHorasEfetivas)}. Dividido por ${res.qtdFuncionarios} funcionários = ${formatHorasDecimais(res.mediaHorasPorFunc)} por pessoa. Comparando com ${setor.horasBaseCLT}h dá ${res.eficienciaPct.toFixed(1).replace(".", ",")}% (Faixa ${res.faixaAtingidaLabel} = ${formatBRL(res.premioProducao)}).`;

        const tooltipFontes = res.anulouPorMinimo
          ? `Motivo da anulação: A(s) fonte(s) ${res.fontesQueAnularam.map((f) => `${f.fonte.nome} (${f.valorApurado}${f.fonte.unidade})`).join(", ")} não atingiram o mínimo aceitável, zerando inclusive o valor da produção.`
          : `Origem do Bônus: A soma das fontes que bateram a meta foi +${res.somaBrutaBonusPct.toFixed(1).replace(".", ",")}%${res.tetoAtingido ? `, limitada ao teto máximo de +${state.tetoBonusFontesPct}%` : ""}. Aplicando +${res.bonusAplicadoPct.toFixed(1).replace(".", ",")}% sobre ${formatBRL(res.premioProducao)} = +${formatBRL(res.valorBonusFontes)}.`;

        const tooltipFinal = res.anulouPorMinimo
          ? `Valor Zerado: Como uma ou mais fontes ficaram abaixo do mínimo aceitável, o prêmio total do líder neste mês foi anulado (R$ 0,00).`
          : `Conta Final: Produção (${formatBRL(res.premioProducao)}) + Bônus das Fontes (+${formatBRL(res.valorBonusFontes)}) = ${formatBRL(res.premioFinal)}.`;

        return (
          <article
            key={setor.id}
            className="glow-card overflow-hidden"
          >
            {/* CABEÇALHO DO LÍDER / SETOR */}
            <div className="p-5 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
              {/* Identificação */}
              <div className="lg:col-span-3 space-y-1.5 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="px-2.5 py-0.5 rounded-full text-[10px] font-heading font-extrabold bg-cyan-100 text-cyan-900 dark:bg-cyan-950 dark:text-cyan-300 border border-cyan-300 dark:border-cyan-800">
                    {res.qtdFuncionarios} funcionários
                  </span>
                  <InfoTooltip
                    title={`Equipe de ${setor.nome}`}
                    text={`Total de funcionários considerados na divisão das horas deste setor. Clique em 'Equipe e Conta' para adicionar/editar pessoas ou marcar faltas.`}
                    align="left"
                  />
                </div>
                <h3 className="font-heading font-black text-lg text-slate-900 dark:text-white truncate">
                  {setor.nome}
                </h3>
                <div className="flex items-center gap-2 text-xs text-slate-600 dark:text-slate-300">
                  <span className="font-medium">Líder:</span>
                  <input
                    type="text"
                    value={setor.liderNome}
                    onChange={(e) =>
                      atualizarSetor(setor.id, { liderNome: e.target.value })
                    }
                    aria-label={`Líder do setor ${setor.nome}`}
                    className="h-7 px-2.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-heading font-bold text-slate-900 dark:text-white w-36 focus:outline-none focus:border-cyan-500"
                  />
                </div>
              </div>

              {/* Produção (80% base) */}
              <div className="lg:col-span-3 rounded-2xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex items-center gap-1 text-[11px] font-heading font-bold text-slate-500 dark:text-slate-400">
                    <span>Produção (80% base)</span>
                    <InfoTooltip title="Como saiu este valor?" text={tooltipProducao} />
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 tabular mt-1">
                    {formatHorasDecimais(res.mediaHorasPorFunc)} / {setor.horasBaseCLT}h ·{" "}
                    <strong className="text-slate-900 dark:text-white">
                      {res.eficienciaPct.toFixed(1).replace(".", ",")}%
                    </strong>
                  </div>
                </div>
                <div
                  className={`text-right tabular font-heading font-black text-base shrink-0 ${
                    res.anulouPorMinimo
                      ? "line-through text-slate-400"
                      : "text-slate-900 dark:text-white"
                  }`}
                >
                  {formatBRL(res.premioProducao)}
                </div>
              </div>

              {/* Bônus Fontes (até +20%) */}
              <div
                className={`lg:col-span-3 rounded-2xl border p-3.5 flex items-center justify-between gap-2 ${
                  res.anulouPorMinimo
                    ? "bg-rose-50/80 dark:bg-rose-950/40 border-rose-300 dark:border-rose-800"
                    : "bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/70"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-1 text-[11px] font-heading font-bold text-slate-600 dark:text-slate-300">
                    <span>Fontes (teto +{state.tetoBonusFontesPct}%)</span>
                    <InfoTooltip title="Bônus e Trava Mínima" text={tooltipFontes} />
                  </div>
                  {res.anulouPorMinimo ? (
                    <div className="text-xs font-heading font-bold text-rose-700 dark:text-rose-300 flex items-center gap-1 mt-1">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">
                        Anulou: {res.fontesQueAnularam.map((f) => f.fonte.nome).join(", ")}
                      </span>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-700 dark:text-slate-200 tabular mt-1">
                      Bônus:{" "}
                      <strong className="text-emerald-700 dark:text-emerald-400">
                        +{res.bonusAplicadoPct.toFixed(1).replace(".", ",")}%
                      </strong>
                      {res.tetoAtingido && (
                        <span className="ml-1 text-[10px] text-slate-500">
                          (teto)
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {!res.anulouPorMinimo && (
                  <div className="text-right tabular font-heading font-black text-base text-emerald-700 dark:text-emerald-300 shrink-0">
                    +{formatBRL(res.valorBonusFontes)}
                  </div>
                )}
              </div>

              {/* PPR Final + Ações */}
              <div className="lg:col-span-3 flex items-center justify-between lg:justify-end gap-3">
                <div className="text-left lg:text-right">
                  <div className="flex items-center lg:justify-end gap-1 text-[11px] font-heading font-bold text-slate-500 dark:text-slate-400">
                    <span>PPR Final</span>
                    <InfoTooltip
                      title="Valor Final a Receber"
                      text={tooltipFinal}
                      align="right"
                    />
                  </div>
                  <div
                    className={`font-heading font-black text-2xl tabular ${
                      res.anulouPorMinimo
                        ? "text-rose-600 dark:text-rose-400"
                        : "text-emerald-700 dark:text-emerald-300"
                    }`}
                  >
                    {formatBRL(res.premioFinal)}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => onAbrirFormularioSetor(setor.id)}
                    title="Lançar mais horas no formulário para este setor"
                    className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-heading font-bold text-slate-700 dark:text-slate-200 hover:border-cyan-500 flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <Clock className="w-3.5 h-3.5 text-cyan-600 dark:text-cyan-400" />
                    <span>+ Horas</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setExpandidoId(aberto ? null : setor.id)}
                    aria-expanded={aberto}
                    className="h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-900 dark:bg-slate-800 text-white text-xs font-heading font-bold hover:border-cyan-500 flex items-center gap-1 cursor-pointer transition-colors"
                  >
                    <span>{aberto ? "Ocultar" : "Equipe e Conta"}</span>
                    {aberto ? (
                      <ChevronUp className="w-3.5 h-3.5" />
                    ) : (
                      <ChevronDown className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* BARRA INLINE DAS 5+ FONTES */}
            <div className="px-5 pb-5 pt-1 space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <div className="flex items-center gap-1.5">
                  <span className="font-heading font-bold text-slate-700 dark:text-slate-200">
                    Fontes deste setor ({res.avaliacoesFontes.length})
                  </span>
                  <InfoTooltip
                    title="De onde vêm as 5+ fontes?"
                    text="Fontes com selo 'Auto' são calculadas sozinhas pelo Formulário de Horas e pela lista de faltas da equipe. Fontes em amarelo claro são digitadas manualmente por você."
                    align="left"
                  />
                </div>
                <button
                  type="button"
                  onClick={onAbrirFontes}
                  className="text-cyan-700 dark:text-cyan-400 font-heading font-bold hover:underline flex items-center gap-1 cursor-pointer"
                >
                  <SlidersHorizontal className="w-3 h-3" />
                  Adicionar ou editar fontes (Passo 3)
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5">
                {res.avaliacoesFontes.map((av) => {
                  const { fonte } = av;
                  const podeAuto = fonte.origemDados !== "manual";
                  const valorConfig = setor.valoresFontes.find(
                    (vf) => vf.fonteId === fonte.id
                  );

                  const cardTone =
                    av.status === "anulou"
                      ? "border-rose-400 bg-rose-50/90 dark:border-rose-700 dark:bg-rose-950/40"
                      : av.status === "meta"
                        ? "border-emerald-300 bg-emerald-50/70 dark:border-emerald-800 dark:bg-emerald-950/30"
                        : "border-slate-200 bg-slate-50/80 dark:border-slate-800 dark:bg-slate-900/60";

                  let origemTexto =
                    "Valor preenchido manualmente para este setor.";
                  if (av.usandoAutomatico) {
                    if (fonte.origemDados === "formulario_he") {
                      origemTexto = `Automático do Formulário: ${formatHorasDecimais(res.totalHorasFormulario)} extras ÷ ${formatHorasDecimais(res.totalHorasNormais)} normais = ${av.valorApurado}%.`;
                    } else if (fonte.origemDados === "formulario_atrasos") {
                      origemTexto = `Automático do Formulário: ${res.totalAtrasosFormulario} atraso(s) anotado(s) ÷ (${res.qtdFuncionarios} func. × ${state.diasUteisMes} dias) = ${av.valorApurado}%.`;
                    } else if (fonte.origemDados === "equipe_faltas") {
                      const qtdF = res.detalhesFuncionarios.filter(
                        (d) => d.funcionario.teveFaltaInjustificada
                      ).length;
                      origemTexto = `Automático da Equipe: ${qtdF} de ${res.qtdFuncionarios} funcionário(s) marcado(s) com falta injustificada = ${av.valorApurado}%.`;
                    }
                  }

                  const regraTexto = ` Meta para bônus (+${fonte.bonusPct}%): ${fonte.direcao === "menor" ? "até" : "pelo menos"} ${fonte.metaBonus}${fonte.unidade}. Mínimo aceitável (abaixo disso zera tudo): ${fonte.direcao === "menor" ? "até" : "pelo menos"} ${fonte.minimoAceitavel}${fonte.unidade}.`;

                  return (
                    <div
                      key={fonte.id}
                      className={`rounded-2xl border p-3 space-y-2 ${cardTone}`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex items-center gap-1 min-w-0">
                          <span className="text-xs font-heading font-extrabold text-slate-900 dark:text-white truncate">
                            {fonte.nome}
                          </span>
                          <InfoTooltip
                            title={fonte.nome}
                            text={origemTexto + regraTexto}
                          />
                        </div>
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-heading font-black tabular shrink-0 ${
                            av.status === "anulou"
                              ? "bg-rose-600 text-white"
                              : av.status === "meta"
                                ? "bg-emerald-600 text-white"
                                : "bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                          }`}
                        >
                          {av.status === "anulou"
                            ? "ZEROU"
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
                          className={`w-full h-9 px-2.5 rounded-xl border text-xs font-heading font-black tabular focus:outline-none focus:border-cyan-500 ${
                            av.usandoAutomatico
                              ? "border-cyan-200 dark:border-cyan-800 bg-cyan-50/70 dark:bg-cyan-950/40 text-cyan-950 dark:text-cyan-100 cursor-not-allowed"
                              : "border-amber-300 dark:border-amber-700 bg-amber-50/80 dark:bg-slate-800 text-slate-900 dark:text-white"
                          }`}
                        />
                        <span className="text-xs font-bold text-slate-500 dark:text-slate-400 shrink-0">
                          {fonte.unidade}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[10px] text-slate-600 dark:text-slate-400 tabular">
                        <span>
                          Meta {fonte.direcao === "menor" ? "≤" : "≥"}{" "}
                          {fonte.metaBonus} · Mín{" "}
                          {fonte.direcao === "menor" ? "≤" : "≥"}{" "}
                          {fonte.minimoAceitavel}
                        </span>
                        {podeAuto ? (
                          <button
                            type="button"
                            onClick={() =>
                              atualizarValorFonteSetor(setor.id, fonte.id, {
                                usarAutomatico: !av.usandoAutomatico,
                                valorManual: av.valorApurado,
                              })
                            }
                            className={`px-2 py-0.5 rounded-full font-heading font-bold border cursor-pointer ml-1 shrink-0 ${
                              av.usandoAutomatico
                                ? "bg-cyan-100 text-cyan-900 border-cyan-300 dark:bg-cyan-950 dark:text-cyan-300 dark:border-cyan-700"
                                : "bg-amber-100 text-amber-900 border-amber-300 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-700"
                            }`}
                            title="Clique para alternar entre cálculo automático e digitação manual"
                          >
                            {av.usandoAutomatico ? "Auto" : "Manual"}
                          </button>
                        ) : (
                          <span className="px-2 py-0.5 rounded-full font-heading font-bold bg-amber-100 text-amber-900 border border-amber-300 dark:bg-amber-950 dark:text-amber-300 dark:border-amber-700">
                            Preencha
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* DETALHAMENTO EXPANSÍVEL: MEMÓRIA DA CONTA + FUNCIONÁRIOS */}
            {aberto && (
              <div className="border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/50 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-1.5 flex-wrap tabular text-slate-600 dark:text-slate-300">
                    <span>Memória da conta:</span>
                    <strong className="text-slate-900 dark:text-white">
                      ({formatHorasDecimais(res.totalHorasNormais)} normais +{" "}
                      {formatHorasDecimais(res.totalHorasFormulario)} formulário
                      {res.totalHorasDescontos > 0
                        ? ` − ${formatHorasDecimais(res.totalHorasDescontos)} desc.`
                        : ""}
                      ) ÷ {res.qtdFuncionarios} func. ={" "}
                      {formatHorasDecimais(res.mediaHorasPorFunc)}
                    </strong>{" "}
                    ÷ {setor.horasBaseCLT}h ={" "}
                    <strong className="text-cyan-700 dark:text-cyan-300">
                      {res.eficienciaPct.toFixed(2).replace(".", ",")}%
                    </strong>
                    <InfoTooltip
                      title="Por que dividir por 220h?"
                      text="A jornada padrão CLT de 220h corresponde a ~176h trabalhadas no mês (22 dias × 8h). 176 ÷ 220 dá exatamente 80%, que é a meta base de R$ 900,00. Horas do formulário fazem essa média subir."
                    />
                  </div>

                  <div className="flex items-center gap-3">
                    <label className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300 font-medium">
                      <span>Base CLT (h):</span>
                      <input
                        type="number"
                        value={setor.horasBaseCLT}
                        onChange={(e) =>
                          atualizarSetor(setor.id, {
                            horasBaseCLT: Math.max(1, Number(e.target.value) || 220),
                          })
                        }
                        className="w-16 h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-bold tabular text-slate-900 dark:text-white"
                      />
                    </label>
                    {state.setores.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removerSetor(setor.id)}
                        className="text-rose-600 dark:text-rose-400 font-heading font-bold hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remover setor
                      </button>
                    )}
                  </div>
                </div>

                {/* Tabela da equipe */}
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 overflow-x-auto custom-scrollbar bg-white dark:bg-slate-900">
                  <table className="w-full min-w-[660px] text-xs text-left">
                    <thead className="bg-slate-900 text-white font-heading uppercase text-[10px]">
                      <tr>
                        <th className="py-2.5 px-3">Funcionário</th>
                        <th className="py-2.5 px-3 text-right">
                          <span className="inline-flex items-center gap-1">
                            Normais (h)
                            <InfoTooltip
                              title="Horas Normais do Mês"
                              text="Horas da jornada normal do funcionário no mês (padrão 176h = 22 dias úteis × 8h)."
                            />
                          </span>
                        </th>
                        <th className="py-2.5 px-3 text-right">
                          <span className="inline-flex items-center gap-1">
                            Formulário (h)
                            <InfoTooltip
                              title="Horas vindas do Passo 1"
                              text="Somado automaticamente dos lançamentos deste funcionário no Formulário de Horas."
                            />
                          </span>
                        </th>
                        <th className="py-2.5 px-3 text-right">
                          <span className="inline-flex items-center gap-1">
                            Falta / Desc. (h)
                            <InfoTooltip
                              title="Horas a descontar"
                              text="Digite aqui se o funcionário faltou ou saiu mais cedo fora do formulário (ex: 8h por um dia de falta)."
                            />
                          </span>
                        </th>
                        <th className="py-2.5 px-3 text-center">
                          <span className="inline-flex items-center gap-1">
                            Falta injust.
                            <InfoTooltip
                              title="Falta Injustificada"
                              text="Marque se esta pessoa teve falta injustificada no mês. Isso atualiza automaticamente a fonte 'Faltas' do setor."
                            />
                          </span>
                        </th>
                        <th className="py-2.5 px-3 text-right">Total (h)</th>
                        <th className="py-2.5 px-3 w-10" />
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {res.detalhesFuncionarios.map((det) => (
                        <tr key={det.funcionario.id}>
                          <td className="py-2 px-3 font-semibold text-slate-900 dark:text-white">
                            {det.funcionario.nome}
                            {det.minutosAtrasoFormulario > 0 && (
                              <span className="ml-2 px-1.5 py-0.5 rounded-full bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 text-[10px] font-bold tabular">
                                -{det.minutosAtrasoFormulario}m atraso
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
                              className="w-20 h-8 px-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-right tabular text-xs font-semibold text-slate-900 dark:text-white"
                            />
                          </td>
                          <td className="py-2 px-3 text-right tabular font-bold text-cyan-700 dark:text-cyan-300">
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
                              className="w-20 h-8 px-2 rounded-lg border border-amber-300 dark:border-amber-700 bg-amber-50/60 dark:bg-slate-800 text-right tabular text-xs font-semibold text-slate-900 dark:text-white"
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
                              className="w-4 h-4 accent-cyan-600 cursor-pointer"
                            />
                          </td>
                          <td className="py-2 px-3 text-right tabular font-heading font-black text-slate-900 dark:text-white">
                            {formatHorasDecimais(det.horasEfetivas)}
                          </td>
                          <td className="py-2 px-3 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                removerFuncionario(det.funcionario.id)
                              }
                              aria-label={`Remover ${det.funcionario.nome}`}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 cursor-pointer"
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
                    className="flex-1 h-9 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs text-slate-900 dark:text-white"
                  />
                  <button
                    type="submit"
                    className="h-9 px-3.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-xs font-heading font-bold text-slate-800 dark:text-slate-100 hover:border-cyan-500 flex items-center gap-1.5 cursor-pointer"
                  >
                    <UserPlus className="w-3.5 h-3.5 text-cyan-600" />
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
          className="glow-card p-4 flex flex-wrap items-center gap-3 text-xs"
        >
          <input
            type="text"
            value={novoSetorNome}
            onChange={(e) => setNovoSetorNome(e.target.value)}
            placeholder="Nome do setor (ex: Pintura)"
            required
            className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex-1 min-w-[180px] text-slate-900 dark:text-white"
            autoFocus
          />
          <input
            type="text"
            value={novoLiderNome}
            onChange={(e) => setNovoLiderNome(e.target.value)}
            placeholder="Nome do líder"
            required
            className="h-10 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 flex-1 min-w-[160px] text-slate-900 dark:text-white"
          />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setCriandoSetor(false)}
              className="h-10 px-3 rounded-xl text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer font-bold"
            >
              Cancelar
            </button>
            <button
              type="submit"
              className="h-10 px-4 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-600 text-white font-heading font-bold cursor-pointer"
            >
              Salvar setor
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setCriandoSetor(true)}
          className="w-full h-12 rounded-2xl border-2 border-dashed border-slate-300 dark:border-slate-700 text-xs font-heading font-bold text-slate-600 dark:text-slate-300 hover:text-cyan-700 dark:hover:text-cyan-300 hover:border-cyan-500 flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <Plus className="w-4 h-4" />
          Adicionar novo setor / líder
        </button>
      )}

      {/* RODAPÉ DE CONDUÇÃO */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <button
          type="button"
          onClick={onAbrirFontes}
          className="text-xs font-heading font-bold text-slate-600 dark:text-slate-300 hover:text-cyan-600 dark:hover:text-cyan-300 flex items-center gap-1.5 cursor-pointer"
        >
          <span>Passo 3: Ajustar regras, mínimos ou adicionar fontes</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>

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
