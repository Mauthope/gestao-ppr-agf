import {
  FAIXAS_BONUS_QUALIDADE_ASSIDUIDADE,
  FAIXAS_BONUS_QUALIDADE_AUDITORIAS,
  FAIXAS_BONUS_QUALIDADE_PRODUCAO,
  FAIXAS_BONUS_QUALIDADE_RECLAMACAO,
  FAIXAS_QUALIDADE_ASSIDUIDADE,
  FAIXAS_QUALIDADE_AUDITORIAS,
  FAIXAS_QUALIDADE_PRODUCAO,
  FAIXAS_QUALIDADE_RECLAMACAO,
} from "@/data/agfSeedData";
import type {
  ApontamentoFormularioHoras,
  AvaliacaoFonteResultado,
  FaixaBonusIndicador,
  FaixaEficiencia,
  FaixaPenalidadeIndicador,
  FonteMeta,
  FunilPortasResumo,
  NivelBonusIndicador,
  NivelSeveridadePenalidade,
  PPRDatabaseState,
  ResultadoLiderGeral,
  ResultadoLiderQualidade,
  ResultadoSetorLider,
  SetorLider,
  TipoApontamentoHoras,
} from "@/types/ppr";

export function resolverTipoApontamento(
  ap: Pick<ApontamentoFormularioHoras, "tipo">
): TipoApontamentoHoras {
  return ap.tipo ?? "hora_extra";
}

export const LABELS_TIPO_APONTAMENTO: Record<TipoApontamentoHoras, string> = {
  hora_extra: "Hora Extra",
  atraso: "Atraso",
  saida_expediente: "Saída no Expediente",
  falta: "Falta",
  ausencia_nao_justificada: "Ausência Não Justificada",
  suspensao: "Suspensão",
  atestado_horas: "Atestado (Horas)",
  atestado_dias: "Atestado (Dias)",
};

export function isTipoHoraExtra(tipo: TipoApontamentoHoras): boolean {
  return tipo === "hora_extra";
}

export function isTipoAtestado(tipo: TipoApontamentoHoras): boolean {
  return tipo === "atestado_horas" || tipo === "atestado_dias";
}

export function isTipoHoraFaltaSemAtestado(
  tipo: TipoApontamentoHoras
): boolean {
  return (
    tipo === "atraso" ||
    tipo === "saida_expediente" ||
    tipo === "falta" ||
    tipo === "ausencia_nao_justificada" ||
    tipo === "suspensao"
  );
}

export function parseHoraParaMinutos(hora?: string): number | null {
  if (!hora) return null;
  const match = /^(\d{1,2}):(\d{2})$/.exec(hora.trim());
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (Number.isNaN(h) || Number.isNaN(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return null;
  }
  return h * 60 + m;
}

export function formatHorasDecimais(horas: number): string {
  return `${horas.toFixed(1).replace(".", ",")}h`;
}

export function formatPortasInt(portas: number): string {
  return Math.round(portas).toLocaleString("pt-BR");
}

export function formatPortasDecimais(portas: number): string {
  const arred = Number(portas.toFixed(1));
  if (Number.isInteger(arred)) {
    return arred.toLocaleString("pt-BR");
  }
  return arred.toLocaleString("pt-BR", {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

/**
 * Capacidade máxima (100%) correspondente à Meta Padrão (80%).
 * Ex: Meta de 1.800 portas (80%) -> Capacidade 100% = 2.250 portas.
 */
export function calcularCapacidadeMaximaPortas(metaPortas: number): number {
  if (metaPortas <= 0) return 0;
  return Math.round(metaPortas / 0.8);
}

/**
 * Calcula quantas portas líquidas (após desconto de horas extras) são necessárias
 * para atingir determinada faixa da escala AGF (onde 80% = Meta Padrão e 100% = Capacidade Máxima).
 */
export function portasNecessariasParaFaixa(
  eficienciaFaixa: number,
  metaPortas: number
): number {
  if (metaPortas <= 0) return 0;
  return Math.max(0, Math.ceil((metaPortas * eficienciaFaixa) / 80 - 1e-6));
}

export const TOLERANCIA_PONTO_MINUTOS = 10;

export function formatMinutosDuracao(minutos: number): string {
  const abs = Math.max(0, Math.round(Math.abs(minutos)));
  const h = Math.floor(abs / 60);
  const m = abs % 60;
  return `${h}h${String(m).padStart(2, "0")}`;
}

export interface DetalheHorasApontamento {
  tipo: TipoApontamentoHoras;
  modoPonto: boolean;
  horasProgramadas: number;
  horasEfetivas: number;
  horasExtras: number;
  horasAusencia: number;
  minutosTrabalhados: number;
  minutosIntervalo: number;
  minutosJornadaEsperada: number;
  saldoPontoMinutos: number;
  dentroTolerancia: boolean;
  aplicandoJornadaNormal: boolean;
  statusPonto: "extra" | "tolerancia" | "falta" | null;
  isAtestado: boolean;
  isFaltaInjustificada: boolean;
  isSaidaExpediente: boolean;
  atrasoMinutos: number;
  teveAtraso: boolean;
  isSabado: boolean;
  foraRegraSemana: boolean;
}

export function calcularHorasApontamento(
  ap: ApontamentoFormularioHoras,
  horasPadraoDia = 8
): DetalheHorasApontamento {
  const tipo = resolverTipoApontamento(ap);
  const dateObj = ap.data ? new Date(`${ap.data}T12:00:00`) : null;
  const dayOfWeek = dateObj ? dateObj.getDay() : null;
  const isSabado = dayOfWeek === 6;
  const isFimDeSemana = dayOfWeek === 0 || dayOfWeek === 6;

  const isHoraExtra = isTipoHoraExtra(tipo);
  const isAtestado = isTipoAtestado(tipo);
  const isFaltaInjustificada =
    tipo === "falta" ||
    tipo === "ausencia_nao_justificada" ||
    tipo === "suspensao";
  const isSaidaExpediente = tipo === "saida_expediente";
  const modoPonto = isHoraExtra && ap.modoLancamento === "ponto";

  let horasProgramadas = 0;
  let horasEfetivas = 0;
  let horasExtras = 0;
  let horasAusencia = 0;
  let atrasoMinutos = 0;
  let minutosTrabalhados = 0;
  let minutosIntervalo = 0;
  let minutosJornadaEsperada = 0;
  let saldoPontoMinutos = 0;
  let dentroTolerancia = false;
  let aplicandoJornadaNormal = false;
  let statusPonto: "extra" | "tolerancia" | "falta" | null = null;

  const usarDias =
    tipo === "atestado_dias" || ap.modoLancamento === "dias";
  const usarHorasDiretas =
    !usarDias &&
    ap.modoLancamento === "horas" &&
    typeof ap.horasInformadas === "number";

  if (modoPonto) {
    if (ap.temIntervalo && ap.horaSaidaIntervalo && ap.horaRetornoIntervalo) {
      const m1Ini = parseHoraParaMinutos(ap.horaInicio);
      const m1FimRaw = parseHoraParaMinutos(ap.horaSaidaIntervalo);
      const m2IniRaw = parseHoraParaMinutos(ap.horaRetornoIntervalo);
      const m2FimRaw = parseHoraParaMinutos(ap.horaTermino);

      if (m1Ini !== null && m1FimRaw !== null && m2IniRaw !== null && m2FimRaw !== null) {
        const m1Fim = m1FimRaw < m1Ini ? m1FimRaw + 24 * 60 : m1FimRaw;
        const m2Ini = m2IniRaw < m1Fim ? m2IniRaw + 24 * 60 : m2IniRaw;
        const m2Fim = m2FimRaw < m2Ini ? m2FimRaw + 24 * 60 : m2FimRaw;
        const p1 = Math.max(0, m1Fim - m1Ini);
        const p2 = Math.max(0, m2Fim - m2Ini);
        minutosIntervalo = Math.max(0, m2Ini - m1Fim);
        minutosTrabalhados = p1 + p2;
      }
    } else {
      const mIni = parseHoraParaMinutos(ap.horaInicio);
      const mFimRaw = parseHoraParaMinutos(ap.horaTermino);
      if (mIni !== null && mFimRaw !== null) {
        const mFim = mFimRaw < mIni ? mFimRaw + 24 * 60 : mFimRaw;
        minutosTrabalhados = Math.max(0, mFim - mIni);
      }
    }

    aplicandoJornadaNormal =
      typeof ap.descontarJornadaNormal === "boolean"
        ? ap.descontarJornadaNormal
        : !isFimDeSemana;
    minutosJornadaEsperada = aplicandoJornadaNormal
      ? Math.round(Math.max(0.5, horasPadraoDia) * 60)
      : 0;

    horasProgramadas = Number((minutosTrabalhados / 60).toFixed(2));
    const diffMin = minutosTrabalhados - minutosJornadaEsperada;

    if (Math.abs(diffMin) <= TOLERANCIA_PONTO_MINUTOS) {
      dentroTolerancia = true;
      saldoPontoMinutos = 0;
      horasExtras = 0;
      horasAusencia = 0;
      horasEfetivas = 0;
      statusPonto = "tolerancia";
    } else if (diffMin > TOLERANCIA_PONTO_MINUTOS) {
      saldoPontoMinutos = diffMin;
      horasExtras = Number((diffMin / 60).toFixed(2));
      horasAusencia = 0;
      horasEfetivas = horasExtras;
      statusPonto = "extra";
    } else {
      saldoPontoMinutos = diffMin;
      horasExtras = 0;
      horasAusencia = Number((Math.abs(diffMin) / 60).toFixed(2));
      horasEfetivas = horasAusencia;
      atrasoMinutos = Math.abs(diffMin);
      statusPonto = "falta";
    }
  } else if (usarDias) {
    const dias = Math.max(0.5, ap.quantidadeDias ?? 1);
    const hDia = Math.max(0.5, ap.horasPorDia ?? horasPadraoDia);
    horasProgramadas = Number((dias * hDia).toFixed(2));
    horasEfetivas = horasProgramadas;
    horasExtras = isHoraExtra ? horasEfetivas : 0;
    horasAusencia = isHoraExtra ? 0 : horasEfetivas;
  } else if (usarHorasDiretas) {
    horasProgramadas = Number(Math.max(0, ap.horasInformadas ?? 0).toFixed(2));
    horasEfetivas = horasProgramadas;
    horasExtras = isHoraExtra ? horasEfetivas : 0;
    horasAusencia = isHoraExtra ? 0 : horasEfetivas;
  } else {
    const ini = parseHoraParaMinutos(ap.horaInicio);
    const fimRaw = parseHoraParaMinutos(ap.horaTermino);
    if (ini !== null && fimRaw !== null) {
      const fim = fimRaw < ini ? fimRaw + 24 * 60 : fimRaw;
      horasProgramadas = Number(((fim - ini) / 60).toFixed(2));

      let inicioEfetivo = ini;
      if (isHoraExtra && ap.chegadaReal) {
        const chegadaRaw = parseHoraParaMinutos(ap.chegadaReal);
        if (chegadaRaw !== null) {
          const chegada =
            chegadaRaw < ini && fim >= 24 * 60
              ? chegadaRaw + 24 * 60
              : chegadaRaw;
          if (chegada > ini) {
            atrasoMinutos = chegada - ini;
            inicioEfetivo = Math.min(fim, chegada);
          }
        }
      }
      horasEfetivas = Number(
        Math.max(0, (fim - inicioEfetivo) / 60).toFixed(2)
      );
      horasExtras = isHoraExtra ? horasEfetivas : 0;
      horasAusencia = isHoraExtra ? 0 : horasEfetivas;
    }
  }

  if (tipo === "atraso") {
    atrasoMinutos = Math.round(horasEfetivas * 60);
  }

  const foraRegraSemana =
    isHoraExtra &&
    !isFimDeSemana &&
    horasExtras > 0 &&
    (horasExtras < 1 || horasExtras > 2);

  return {
    tipo,
    modoPonto,
    horasProgramadas,
    horasEfetivas,
    horasExtras,
    horasAusencia,
    minutosTrabalhados,
    minutosIntervalo,
    minutosJornadaEsperada,
    saldoPontoMinutos,
    dentroTolerancia,
    aplicandoJornadaNormal,
    statusPonto,
    isAtestado,
    isFaltaInjustificada,
    isSaidaExpediente,
    atrasoMinutos,
    teveAtraso:
      tipo === "atraso" || atrasoMinutos > 0 || statusPonto === "falta",
    isSabado,
    foraRegraSemana,
  };
}

export function avaliarFaixaEficiencia(
  faixas: FaixaEficiencia[],
  eficienciaPct: number
): { premio: number; label: string } {
  const ordenadas = [...faixas].sort((a, b) => a.eficiencia - b.eficiencia);
  if (ordenadas.length === 0) {
    return { premio: 0, label: "Sem tabela" };
  }

  const efFloor = Math.floor(eficienciaPct + 1e-6);
  if (efFloor < ordenadas[0].eficiencia) {
    return {
      premio: 0,
      label: `< ${ordenadas[0].eficiencia}%`,
    };
  }

  let matched = ordenadas[0];
  for (const faixa of ordenadas) {
    if (efFloor >= faixa.eficiencia) {
      matched = faixa;
    }
  }
  const isTop =
    matched.eficiencia === ordenadas[ordenadas.length - 1].eficiencia;

  return {
    premio: matched.premio,
    label: `${matched.eficiencia}%${isTop ? "+" : ""}`,
  };
}

export function calcularFunilPortas(params: {
  metaPortas: number;
  portasProduzidas: number;
  qtdFuncionarios: number;
  horasNormaisPorFunc: number;
  horasExtrasDiario: number;
  usarHorasExtrasManuais: boolean;
  horasExtrasManuaisMes: number;
}): FunilPortasResumo {
  const metaPortas = Math.max(1, Number(params.metaPortas) || 1800);
  const capacidadeMaximaPortas = calcularCapacidadeMaximaPortas(metaPortas);
  const portasProduzidas = Math.max(0, Number(params.portasProduzidas) || 0);
  const qtdFuncionarios = Math.max(1, Math.round(params.qtdFuncionarios) || 1);
  const horasNormaisPorFunc = Math.max(
    1,
    Number(params.horasNormaisPorFunc) || 176
  );

  const horasNormaisTotais = Number(
    (qtdFuncionarios * horasNormaisPorFunc).toFixed(2)
  );
  // Ritmo padrão: quantas portas o setor precisa entregar por cada 1h normal trabalhada
  const ritmoPadraoRaw =
    horasNormaisTotais > 0 ? metaPortas / horasNormaisTotais : 0;
  const ritmoPadraoPortasPorHora = Number(ritmoPadraoRaw.toFixed(4));

  const horasExtrasDiario = Number(
    Math.max(0, params.horasExtrasDiario).toFixed(2)
  );
  const horasExtrasConsideradas = params.usarHorasExtrasManuais
    ? Number(Math.max(0, params.horasExtrasManuaisMes || 0).toFixed(2))
    : horasExtrasDiario;

  // Penalidade exata em portas equivalentes: Horas Extras * Ritmo Padrão (portas/h)
  const portasPenalidadeHE = Number(
    (horasExtrasConsideradas * ritmoPadraoRaw).toFixed(2)
  );
  const portasLiquidasPPR = Number(
    Math.max(0, portasProduzidas - portasPenalidadeHE).toFixed(2)
  );

  // Escala unificada 0% a 100% da Capacidade Produtiva (Meta Padrão = 80,0%; nunca excede 100%)
  const capacidadeBrutaPct = Number(
    Math.min(100, (portasProduzidas / metaPortas) * 80).toFixed(2)
  );
  const eficienciaEscalaAgfPct = Number(
    Math.min(100, (portasLiquidasPPR / metaPortas) * 80).toFixed(2)
  );

  return {
    metaPortas,
    capacidadeMaximaPortas,
    portasProduzidas,
    capacidadeBrutaPct,
    qtdFuncionarios,
    horasNormaisPorFunc,
    horasNormaisTotais,
    ritmoPadraoPortasPorHora,
    horasExtrasDiario,
    horasExtrasConsideradas,
    usandoHorasExtrasManuais: params.usarHorasExtrasManuais,
    portasPenalidadeHE,
    portasLiquidasPPR,
    eficienciaEscalaAgfPct,
  };
}

export function obterPenalidadeMaximaFonte(fonte: Pick<FonteMeta, "penalidadePct" | "faixasPenalidade">): number {
  if (fonte.faixasPenalidade && fonte.faixasPenalidade.length > 0) {
    const maxFaixa = Math.max(
      ...fonte.faixasPenalidade.map((f) => Math.max(0, Number(f.penalidadePct) || 0))
    );
    return Number(maxFaixa.toFixed(2));
  }
  return Number(Math.max(0, Number(fonte.penalidadePct) || 0).toFixed(2));
}

export function obterBonusMaximoFonte(
  fonte: Pick<FonteMeta, "bonusPct" | "faixasBonus"> & { penalidadePct?: number }
): number {
  if (fonte.faixasBonus && fonte.faixasBonus.length > 0) {
    const maxFaixa = Math.max(
      ...fonte.faixasBonus.map((f) => Math.max(0, Number(f.bonusPct) || 0))
    );
    return Number(maxFaixa.toFixed(2));
  }
  return Number(
    Math.max(0, Number(fonte.bonusPct ?? fonte.penalidadePct ?? 20) || 0).toFixed(2)
  );
}

function severidadePorIndice(
  idx: number,
  total: number,
  penalidadePct: number
): NivelSeveridadePenalidade {
  if (penalidadePct <= 0) return "ok";
  if (total >= 5) {
    if (idx === 0) return "leve";
    if (idx === 1) return "moderado";
    if (idx === 2) return "atencao";
    if (idx === 3) return "grave";
    return "critico";
  }
  if (penalidadePct <= 5) return "leve";
  if (penalidadePct <= 8) return "moderado";
  if (penalidadePct <= 12) return "atencao";
  if (penalidadePct <= 18) return "grave";
  return "critico";
}

function nivelBonusPorIndice(
  idx: number,
  total: number,
  bonusPct: number
): NivelBonusIndicador {
  if (bonusPct <= 0) return "neutro";
  if (total >= 5) {
    if (idx === 0) return "bom";
    if (idx === 1) return "otimo";
    if (idx === 2) return "destaque";
    if (idx === 3) return "excelente";
    return "maximo";
  }
  if (bonusPct <= 5) return "bom";
  if (bonusPct <= 8) return "otimo";
  if (bonusPct <= 12) return "destaque";
  if (bonusPct <= 18) return "excelente";
  return "maximo";
}

/**
 * Avalia um indicador na escala simétrica progressiva:
 * - Na meta exata (valorApurado === metaAlvo): 0% de variação ("Na meta (0%)")
 * - Pior que a meta: percorre faixasPenalidade da mais branda até a crítica (-5% -> -20% / -25%)
 * - Melhor que a meta: percorre faixasBonus da inicial até a máxima (+5% -> +20% / +25%)
 */
export function avaliarIndicadorProgressivo(
  fonte: FonteMeta,
  valorApurado: number
): {
  atingiuMeta: boolean;
  status: "bonificado" | "ok" | "penalizado";
  penalidadePct: number;
  bonusPct: number;
  faixaAtingidaLabel: string;
  nivelSeveridade: NivelSeveridadePenalidade;
  nivelBonus: NivelBonusIndicador;
} {
  const eps = 1e-6;
  const atingiuMeta =
    fonte.direcao === "menor"
      ? valorApurado <= fonte.metaAlvo + eps
      : valorApurado >= fonte.metaAlvo - eps;

  if (!atingiuMeta) {
    const faixas = fonte.faixasPenalidade;
    if (!faixas || faixas.length === 0) {
      const pct = Math.max(0, Number(fonte.penalidadePct) || 0);
      return {
        atingiuMeta: false,
        status: pct > 0 ? "penalizado" : "ok",
        penalidadePct: pct,
        bonusPct: 0,
        faixaAtingidaLabel: pct > 0 ? "Fora da meta" : "Na meta (0%)",
        nivelSeveridade: severidadePorIndice(0, 1, pct),
        nivelBonus: "neutro",
      };
    }

    const comLimite: FaixaPenalidadeIndicador[] = faixas
      .filter((f) => f.limite !== null)
      .sort((a, b) =>
        fonte.direcao === "maior"
          ? (b.limite as number) - (a.limite as number)
          : (a.limite as number) - (b.limite as number)
      );
    const semLimite = faixas.filter((f) => f.limite === null);
    const ordenadas = [...comLimite, ...semLimite];

    for (let idx = 0; idx < ordenadas.length; idx++) {
      const fx = ordenadas[idx];
      const entrou =
        fx.limite === null
          ? true
          : fonte.direcao === "maior"
            ? valorApurado >= fx.limite - eps
            : valorApurado <= fx.limite + eps;

      if (entrou) {
        const pct = Math.max(0, Number(fx.penalidadePct) || 0);
        return {
          atingiuMeta: false,
          status: pct > 0 ? "penalizado" : "ok",
          penalidadePct: pct,
          bonusPct: 0,
          faixaAtingidaLabel: fx.label || "Fora da meta",
          nivelSeveridade: severidadePorIndice(idx, ordenadas.length, pct),
          nivelBonus: "neutro",
        };
      }
    }

    const ultima = ordenadas[ordenadas.length - 1];
    const pct = Math.max(0, Number(ultima?.penalidadePct ?? fonte.penalidadePct) || 0);
    return {
      atingiuMeta: false,
      status: pct > 0 ? "penalizado" : "ok",
      penalidadePct: pct,
      bonusPct: 0,
      faixaAtingidaLabel: ultima?.label || "Crítico",
      nivelSeveridade: "critico",
      nivelBonus: "neutro",
    };
  }

  const superouMeta =
    fonte.direcao === "maior"
      ? valorApurado > fonte.metaAlvo + eps
      : valorApurado < fonte.metaAlvo - eps;

  if (!superouMeta || !fonte.faixasBonus || fonte.faixasBonus.length === 0) {
    return {
      atingiuMeta: true,
      status: "ok",
      penalidadePct: 0,
      bonusPct: 0,
      faixaAtingidaLabel: "Na meta (0%)",
      nivelSeveridade: "ok",
      nivelBonus: "neutro",
    };
  }

  const comLimiteBonus: FaixaBonusIndicador[] = fonte.faixasBonus
    .filter((f) => f.limite !== null)
    .sort((a, b) =>
      fonte.direcao === "maior"
        ? (a.limite as number) - (b.limite as number)
        : (b.limite as number) - (a.limite as number)
    );
  const semLimiteBonus = fonte.faixasBonus.filter((f) => f.limite === null);
  const ordenadasBonus = [...comLimiteBonus, ...semLimiteBonus];

  for (let idx = 0; idx < ordenadasBonus.length; idx++) {
    const fx = ordenadasBonus[idx];
    const entrou =
      fx.limite === null
        ? true
        : fonte.direcao === "maior"
          ? valorApurado <= fx.limite + eps
          : valorApurado >= fx.limite - eps;

    if (entrou) {
      const pct = Math.max(0, Number(fx.bonusPct) || 0);
      return {
        atingiuMeta: true,
        status: pct > 0 ? "bonificado" : "ok",
        penalidadePct: 0,
        bonusPct: pct,
        faixaAtingidaLabel: fx.label || "Acima da meta",
        nivelSeveridade: "ok",
        nivelBonus: nivelBonusPorIndice(idx, ordenadasBonus.length, pct),
      };
    }
  }

  const ultimaBonus = ordenadasBonus[ordenadasBonus.length - 1];
  const pctBonus = Math.max(
    0,
    Number(ultimaBonus?.bonusPct ?? fonte.bonusPct ?? 0) || 0
  );
  return {
    atingiuMeta: true,
    status: pctBonus > 0 ? "bonificado" : "ok",
    penalidadePct: 0,
    bonusPct: pctBonus,
    faixaAtingidaLabel: ultimaBonus?.label || "Máximo",
    nivelSeveridade: "ok",
    nivelBonus: pctBonus > 0 ? "maximo" : "neutro",
  };
}

export function avaliarFaixaPenalidadeIndicador(
  fonte: FonteMeta,
  valorApurado: number
) {
  return avaliarIndicadorProgressivo(fonte, valorApurado);
}

/**
 * Avalia o conjunto de indicadores na escala simétrica progressiva (-100% zera até +100% dobra):
 * - Meta exata: 0%
 * - Pior que a meta: soma descontos com teto global (padrão -100% -> R$ 0,00)
 * - Melhor que a meta: soma bônus com teto global (padrão +100% -> 2 × Prêmio Base)
 */
export function avaliarConjuntoIndicadores(params: {
  entradas: Array<{
    fonte: FonteMeta;
    valorApurado: number;
    usandoAutomatico: boolean;
  }>;
  premioBase: number;
  tetoPenalidadePct: number;
  tetoBonusPct?: number;
}): {
  avaliacoes: AvaliacaoFonteResultado[];
  somaBrutaPenalidadePct: number;
  penalidadeAplicadaPct: number;
  tetoPenalidadeAtingido: boolean;
  valorPenalidadeTotal: number;
  somaBrutaBonusPct: number;
  bonusAplicadoPct: number;
  tetoBonusAtingido: boolean;
  valorBonusTotal: number;
  saldoIndicadoresPct: number;
  valorSaldoIndicadores: number;
  premioFinal: number;
} {
  const { entradas, premioBase, tetoPenalidadePct, tetoBonusPct = 100 } = params;
  const eps = 1e-6;
  const tetoPen = Math.max(0, Math.min(100, tetoPenalidadePct));
  const tetoBon = Math.max(0, Math.min(100, tetoBonusPct));

  const preliminares = entradas.map(({ fonte, valorApurado, usandoAutomatico }) => {
    const valorArred = Number(valorApurado.toFixed(2));
    const resFaixa = avaliarIndicadorProgressivo(fonte, valorArred);
    return {
      fonte,
      valorApurado: valorArred,
      usandoAutomatico,
      atingiuMeta: resFaixa.atingiuMeta,
      status: resFaixa.status,
      faixaAtingidaLabel: resFaixa.faixaAtingidaLabel,
      nivelSeveridade: resFaixa.nivelSeveridade,
      nivelBonus: resFaixa.nivelBonus,
      penalidadeBrutaPct: resFaixa.penalidadePct,
      bonusBrutoPct: resFaixa.bonusPct,
    };
  });

  const somaBrutaPenalidadePct = Number(
    preliminares
      .reduce((acc, item) => acc + item.penalidadeBrutaPct, 0)
      .toFixed(2)
  );
  const penalidadeAplicadaPct = Math.min(tetoPen, somaBrutaPenalidadePct);
  const tetoPenalidadeAtingido = somaBrutaPenalidadePct > tetoPen + eps;
  const fatorTetoPen =
    somaBrutaPenalidadePct > 0 && tetoPenalidadeAtingido
      ? penalidadeAplicadaPct / somaBrutaPenalidadePct
      : 1;
  const valorPenalidadeTotal = Number(
    (premioBase * (penalidadeAplicadaPct / 100)).toFixed(2)
  );

  const somaBrutaBonusPct = Number(
    preliminares
      .reduce((acc, item) => acc + item.bonusBrutoPct, 0)
      .toFixed(2)
  );
  const bonusAplicadoPct = Math.min(tetoBon, somaBrutaBonusPct);
  const tetoBonusAtingido = somaBrutaBonusPct > tetoBon + eps;
  const fatorTetoBon =
    somaBrutaBonusPct > 0 && tetoBonusAtingido
      ? bonusAplicadoPct / somaBrutaBonusPct
      : 1;
  const valorBonusTotal = Number(
    (premioBase * (bonusAplicadoPct / 100)).toFixed(2)
  );

  const avaliacoes: AvaliacaoFonteResultado[] = preliminares.map((item) => {
    const penPctEfetivo =
      item.penalidadeBrutaPct > 0
        ? Number((item.penalidadeBrutaPct * fatorTetoPen).toFixed(2))
        : 0;
    const penValReais =
      penPctEfetivo > 0 && premioBase > 0
        ? Number(
            (premioBase * ((item.penalidadeBrutaPct * fatorTetoPen) / 100)).toFixed(2)
          )
        : 0;

    const bonPctEfetivo =
      item.bonusBrutoPct > 0
        ? Number((item.bonusBrutoPct * fatorTetoBon).toFixed(2))
        : 0;
    const bonValReais =
      bonPctEfetivo > 0 && premioBase > 0
        ? Number(
            (premioBase * ((item.bonusBrutoPct * fatorTetoBon) / 100)).toFixed(2)
          )
        : 0;

    const variacaoLiquidaPct = Number((bonPctEfetivo - penPctEfetivo).toFixed(2));
    const valorVariacaoLiquidaReais = Number((bonValReais - penValReais).toFixed(2));

    return {
      fonte: item.fonte,
      valorApurado: item.valorApurado,
      usandoAutomatico: item.usandoAutomatico,
      atingiuMeta: item.atingiuMeta,
      faixaAtingidaLabel: item.faixaAtingidaLabel,
      nivelSeveridade: item.nivelSeveridade,
      nivelBonus: item.nivelBonus,
      penalidadeBrutaPct: item.penalidadeBrutaPct,
      penalidadeAplicadaPct: penPctEfetivo,
      valorPenalidadeReais: penValReais,
      bonusBrutoPct: item.bonusBrutoPct,
      bonusAplicadoPct: bonPctEfetivo,
      valorBonusReais: bonValReais,
      variacaoLiquidaPct,
      valorVariacaoLiquidaReais,
      status: item.status,
    };
  });

  if (valorPenalidadeTotal > 0) {
    const somaNotas = Number(
      avaliacoes.reduce((acc, a) => acc + a.valorPenalidadeReais, 0).toFixed(2)
    );
    const diff = Number((valorPenalidadeTotal - somaNotas).toFixed(2));
    if (diff !== 0 && Math.abs(diff) <= 0.1) {
      let idxMaior = -1;
      let maior = -1;
      avaliacoes.forEach((a, idx) => {
        if (a.valorPenalidadeReais > maior) {
          maior = a.valorPenalidadeReais;
          idxMaior = idx;
        }
      });
      if (idxMaior >= 0) {
        const novoPen = Number((avaliacoes[idxMaior].valorPenalidadeReais + diff).toFixed(2));
        avaliacoes[idxMaior] = {
          ...avaliacoes[idxMaior],
          valorPenalidadeReais: novoPen,
          valorVariacaoLiquidaReais: Number(
            (avaliacoes[idxMaior].valorBonusReais - novoPen).toFixed(2)
          ),
        };
      }
    }
  }

  if (valorBonusTotal > 0) {
    const somaBonus = Number(
      avaliacoes.reduce((acc, a) => acc + a.valorBonusReais, 0).toFixed(2)
    );
    const diff = Number((valorBonusTotal - somaBonus).toFixed(2));
    if (diff !== 0 && Math.abs(diff) <= 0.1) {
      let idxMaior = -1;
      let maior = -1;
      avaliacoes.forEach((a, idx) => {
        if (a.valorBonusReais > maior) {
          maior = a.valorBonusReais;
          idxMaior = idx;
        }
      });
      if (idxMaior >= 0) {
        const novoBon = Number((avaliacoes[idxMaior].valorBonusReais + diff).toFixed(2));
        avaliacoes[idxMaior] = {
          ...avaliacoes[idxMaior],
          valorBonusReais: novoBon,
          valorVariacaoLiquidaReais: Number(
            (novoBon - avaliacoes[idxMaior].valorPenalidadeReais).toFixed(2)
          ),
        };
      }
    }
  }

  const saldoIndicadoresPct = Number(
    (bonusAplicadoPct - penalidadeAplicadaPct).toFixed(2)
  );
  const valorSaldoIndicadores = Number(
    (valorBonusTotal - valorPenalidadeTotal).toFixed(2)
  );
  const premioFinal = Number(
    Math.max(0, premioBase + valorBonusTotal - valorPenalidadeTotal).toFixed(2)
  );

  return {
    avaliacoes,
    somaBrutaPenalidadePct,
    penalidadeAplicadaPct,
    tetoPenalidadeAtingido,
    valorPenalidadeTotal,
    somaBrutaBonusPct,
    bonusAplicadoPct,
    tetoBonusAtingido,
    valorBonusTotal,
    saldoIndicadoresPct,
    valorSaldoIndicadores,
    premioFinal,
  };
}

export function resolverHorasNormaisPorFunc(state: PPRDatabaseState): number {
  if (
    typeof state.horasNormaisPorFuncionarioMes === "number" &&
    state.horasNormaisPorFuncionarioMes > 0
  ) {
    return state.horasNormaisPorFuncionarioMes;
  }
  return Math.max(1, (state.diasUteisMes || 22) * (state.horasPadraoDia || 8));
}

export function calcularSetorLider(
  setor: SetorLider,
  state: PPRDatabaseState
): ResultadoSetorLider {
  const apontamentos = state.apontamentos.filter(
    (a) => a.setorId === setor.id && a.competencia === state.competenciaAtual
  );
  const funcionarios = state.funcionarios.filter((f) => f.setorId === setor.id);

  const horasPadraoDia = Math.max(0.5, state.horasPadraoDia ?? 8);
  const contarSaidaEmAtrasos = state.contarSaidaEmAtrasos ?? true;
  const normalize = (s: string) => s.trim().toLowerCase();

  let totalHorasExtrasDiario = 0;
  let totalHorasAusenciasDiario = 0;
  let totalHorasAtestadoDiario = 0;
  let totalAtrasosDiario = 0;
  const pessoasComFaltaNoDiario = new Set<string>();

  for (const ap of apontamentos) {
    const det = calcularHorasApontamento(ap, horasPadraoDia);
    if (isTipoHoraExtra(det.tipo)) {
      if (det.horasExtras > 0) {
        totalHorasExtrasDiario += det.horasExtras;
      }
      if (det.horasAusencia > 0) {
        totalHorasAusenciasDiario += det.horasAusencia;
      }
      if (det.teveAtraso) {
        totalAtrasosDiario += 1;
      }
      continue;
    }

    if (det.isAtestado) {
      totalHorasAtestadoDiario += det.horasAusencia;
    } else {
      totalHorasAusenciasDiario += det.horasAusencia;
      if (
        det.tipo === "atraso" ||
        (det.isSaidaExpediente && contarSaidaEmAtrasos)
      ) {
        totalAtrasosDiario += 1;
      }
      if (det.isFaltaInjustificada) {
        const key = ap.funcionarioId || normalize(ap.funcionarioNome);
        if (key) pessoasComFaltaNoDiario.add(key);
      }
    }
  }

  for (const func of funcionarios) {
    if (func.teveFaltaInjustificada) {
      pessoasComFaltaNoDiario.add(func.id);
    }
  }

  const qtdFuncionarios = Math.max(1, setor.qtdEquipe || funcionarios.length || 1);
  const horasNormaisPorFunc = resolverHorasNormaisPorFunc(state);

  const usarFabrica = setor.usarProducaoFabrica ?? true;
  const metaPortas = usarFabrica
    ? state.metaPortasMes
    : (setor.metaPortasSetor ?? state.metaPortasMes);
  const portasProduzidas = usarFabrica
    ? state.portasProduzidasMes
    : (setor.portasProduzidasSetor ?? state.portasProduzidasMes);

  const funil = calcularFunilPortas({
    metaPortas,
    portasProduzidas,
    qtdFuncionarios,
    horasNormaisPorFunc,
    horasExtrasDiario: totalHorasExtrasDiario,
    usarHorasExtrasManuais: Boolean(setor.usarHorasExtrasManuais),
    horasExtrasManuaisMes: setor.horasExtrasManuaisMes ?? 0,
  });

  const { premio: premioBaseProducao, label: faixaAtingidaLabel } =
    avaliarFaixaEficiencia(state.faixasProducaoSetor, funil.eficienciaEscalaAgfPct);

  // Indicadores automáticos vindos das horas/equipe/qualidade
  const heAutoPct =
    funil.horasNormaisTotais > 0
      ? Number(
          (
            (funil.horasExtrasConsideradas / funil.horasNormaisTotais) *
            100
          ).toFixed(2)
        )
      : 0;

  const jornadasMes = Math.max(1, qtdFuncionarios * (state.diasUteisMes || 22));
  const atrasosAutoPct = Number(
    ((totalAtrasosDiario / jornadasMes) * 100).toFixed(2)
  );

  const qtdComFaltaTotal = Math.min(
    qtdFuncionarios,
    pessoasComFaltaNoDiario.size + Math.max(0, setor.faltasExtrasSemNome || 0)
  );
  const faltasAutoPct = Number(
    ((qtdComFaltaTotal / qtdFuncionarios) * 100).toFixed(2)
  );

  const entradasIndicadores = state.fontes.map((fonte) => {
    const configSetor = setor.valoresFontes.find(
      (vf) => vf.fonteId === fonte.id
    );
    const podeAuto = fonte.origemDados !== "manual";
    const usarAuto =
      podeAuto && (configSetor ? configSetor.usarAutomatico : true);

    let valorApurado = configSetor?.valorManual ?? fonte.metaAlvo;
    if (usarAuto) {
      if (fonte.origemDados === "formulario_he") valorApurado = heAutoPct;
      else if (fonte.origemDados === "formulario_atrasos")
        valorApurado = atrasosAutoPct;
      else if (fonte.origemDados === "equipe_faltas")
        valorApurado = faltasAutoPct;
      else if (fonte.origemDados === "qualidade_retrabalho")
        valorApurado = setor.avaliacaoQualidade.retrabalhoPct;
      else if (fonte.origemDados === "qualidade_quadros")
        valorApurado = setor.avaliacaoQualidade.gestaoQuadrosPts;
      else if (fonte.origemDados === "qualidade_5s")
        valorApurado = setor.avaliacaoQualidade.organizacao5sPts;
    }

    return { fonte, valorApurado, usandoAutomatico: usarAuto };
  });

  // Na escala simétrica progressiva (-20% a +20% por indicador), pode zerar (-100%) ou dobrar (+100%)
  const resInd = avaliarConjuntoIndicadores({
    entradas: entradasIndicadores,
    premioBase: premioBaseProducao,
    tetoPenalidadePct: 100,
    tetoBonusPct: 100,
  });

  return {
    setor,
    funil,
    qtdFuncionarios,
    qtdComFaltaTotal,
    totalHorasExtrasDiario: Number(totalHorasExtrasDiario.toFixed(2)),
    totalHorasAusenciasDiario: Number(totalHorasAusenciasDiario.toFixed(2)),
    totalHorasAtestadoDiario: Number(totalHorasAtestadoDiario.toFixed(2)),
    totalAtrasosDiario,
    totalRegistrosDiario: apontamentos.length,
    eficienciaPct: funil.eficienciaEscalaAgfPct,
    faixaAtingidaLabel,
    premioBaseProducao,
    avaliacoesFontes: resInd.avaliacoes,
    somaBrutaPenalidadePct: resInd.somaBrutaPenalidadePct,
    penalidadeAplicadaPct: resInd.penalidadeAplicadaPct,
    tetoPenalidadeAtingido: resInd.tetoPenalidadeAtingido,
    valorPenalidadeIndicadores: resInd.valorPenalidadeTotal,
    somaBrutaBonusPct: resInd.somaBrutaBonusPct,
    bonusAplicadoPct: resInd.bonusAplicadoPct,
    tetoBonusAtingido: resInd.tetoBonusAtingido,
    valorBonusIndicadores: resInd.valorBonusTotal,
    saldoIndicadoresPct: resInd.saldoIndicadoresPct,
    valorSaldoIndicadores: resInd.valorSaldoIndicadores,
    premioFinal: resInd.premioFinal,
  };
}

export function calcularFunilConsolidadoPlanta(
  state: PPRDatabaseState,
  resultadosSetores: ResultadoSetorLider[]
): FunilPortasResumo {
  const totalFuncionarios = resultadosSetores.reduce(
    (acc, r) => acc + r.qtdFuncionarios,
    0
  );
  const horasNormaisPorFunc = resolverHorasNormaisPorFunc(state);
  const totalHEDiario = resultadosSetores.reduce(
    (acc, r) => acc + r.totalHorasExtrasDiario,
    0
  );
  const totalHEConsideradas = resultadosSetores.reduce(
    (acc, r) => acc + r.funil.horasExtrasConsideradas,
    0
  );
  const algumManual = resultadosSetores.some(
    (r) => r.funil.usandoHorasExtrasManuais
  );

  return calcularFunilPortas({
    metaPortas: state.metaPortasMes,
    portasProduzidas: state.portasProduzidasMes,
    qtdFuncionarios: Math.max(1, totalFuncionarios),
    horasNormaisPorFunc,
    horasExtrasDiario: totalHEDiario,
    usarHorasExtrasManuais: algumManual,
    horasExtrasManuaisMes: totalHEConsideradas,
  });
}

export function calcularLiderQualidade(
  state: PPRDatabaseState,
  resultadosSetores: ResultadoSetorLider[]
): ResultadoLiderQualidade {
  const cfg = state.liderQualidade;
  const qtdSetores = Math.max(1, resultadosSetores.length);

  const mediaRetrabalhoSetores = Number(
    (
      resultadosSetores.reduce(
        (acc, r) => acc + r.setor.avaliacaoQualidade.retrabalhoPct,
        0
      ) / qtdSetores
    ).toFixed(2)
  );
  const media5SSetores = Number(
    (
      resultadosSetores.reduce(
        (acc, r) => acc + r.setor.avaliacaoQualidade.organizacao5sPts,
        0
      ) / qtdSetores
    ).toFixed(1)
  );
  const mediaQuadrosSetores = Number(
    (
      resultadosSetores.reduce(
        (acc, r) => acc + r.setor.avaliacaoQualidade.gestaoQuadrosPts,
        0
      ) / qtdSetores
    ).toFixed(1)
  );

  // Escala equivalente 72%..93%+ (onde padrão AGF = 80,0%)
  const notaRetrabalhoEquiv = Number(
    Math.max(
      0,
      Math.min(95, 80 + (2.5 - mediaRetrabalhoSetores) / 0.15)
    ).toFixed(2)
  );
  const nota5SEquiv = Number(
    Math.max(0, Math.min(95, 80 + (media5SSetores - 90) * 1.3)).toFixed(2)
  );
  const notaQuadrosEquiv = Number(
    Math.max(0, Math.min(95, 80 + (mediaQuadrosSetores - 90) * 1.3)).toFixed(2)
  );

  const somaPesos = Math.max(
    1,
    cfg.pesoRetrabalho + cfg.peso5S + cfg.pesoQuadros
  );
  const indiceQualidadePct = Number(
    (
      (notaRetrabalhoEquiv * cfg.pesoRetrabalho +
        nota5SEquiv * cfg.peso5S +
        notaQuadrosEquiv * cfg.pesoQuadros) /
      somaPesos
    ).toFixed(2)
  );

  const { premio: premioBaseQualidade, label: faixaAtingidaLabel } =
    avaliarFaixaEficiencia(state.faixasProducaoSetor, indiceQualidadePct);

  const funilPlanta = calcularFunilConsolidadoPlanta(state, resultadosSetores);
  const eficienciaLiquidaPlantaPct = funilPlanta.eficienciaEscalaAgfPct;

  const entradasQualidade: Array<{
    fonte: FonteMeta;
    valorApurado: number;
    usandoAutomatico: boolean;
  }> = [
    {
      fonte: {
        id: "gq_producao",
        nome: "Eficiência Líquida da Fábrica",
        unidade: "%",
        direcao: "maior",
        metaAlvo: cfg.metaProducaoFabricaPct,
        penalidadePct: cfg.penalidadeProducaoPct,
        faixasPenalidade: cfg.faixasProducao ?? FAIXAS_QUALIDADE_PRODUCAO,
        bonusPct: cfg.bonusProducaoPct ?? 25,
        faixasBonus: cfg.faixasBonusProducao ?? FAIXAS_BONUS_QUALIDADE_PRODUCAO,
        origemDados: "manual",
      },
      valorApurado: eficienciaLiquidaPlantaPct,
      usandoAutomatico: true,
    },
    {
      fonte: {
        id: "gq_reclamacao_cliente",
        nome: "Reclamação / Devolução Cliente",
        unidade: "%",
        direcao: "menor",
        metaAlvo: cfg.metaReclamacaoPct,
        penalidadePct: cfg.penalidadeReclamacaoPct,
        faixasPenalidade: cfg.faixasReclamacao ?? FAIXAS_QUALIDADE_RECLAMACAO,
        bonusPct: cfg.bonusReclamacaoPct ?? 25,
        faixasBonus: cfg.faixasBonusReclamacao ?? FAIXAS_BONUS_QUALIDADE_RECLAMACAO,
        origemDados: "manual",
      },
      valorApurado: cfg.reclamacaoClientePct,
      usandoAutomatico: false,
    },
    {
      fonte: {
        id: "gq_auditorias_rnc",
        nome: "Auditorias & RNCs em Dia",
        unidade: "%",
        direcao: "maior",
        metaAlvo: cfg.metaAuditoriasPct,
        penalidadePct: cfg.penalidadeAuditoriasPct,
        faixasPenalidade: cfg.faixasAuditorias ?? FAIXAS_QUALIDADE_AUDITORIAS,
        bonusPct: cfg.bonusAuditoriasPct ?? 25,
        faixasBonus: cfg.faixasBonusAuditorias ?? FAIXAS_BONUS_QUALIDADE_AUDITORIAS,
        origemDados: "manual",
      },
      valorApurado: cfg.auditoriasRncPct,
      usandoAutomatico: false,
    },
    {
      fonte: {
        id: "gq_assiduidade",
        nome: "Faltas / Atrasos Pessoais",
        unidade: "%",
        direcao: "menor",
        metaAlvo: cfg.metaAssiduidadePct,
        penalidadePct: cfg.penalidadeAssiduidadePct,
        faixasPenalidade: cfg.faixasAssiduidade ?? FAIXAS_QUALIDADE_ASSIDUIDADE,
        bonusPct: cfg.bonusAssiduidadePct ?? 25,
        faixasBonus: cfg.faixasBonusAssiduidade ?? FAIXAS_BONUS_QUALIDADE_ASSIDUIDADE,
        origemDados: "manual",
      },
      valorApurado: cfg.faltasAtrasosPessoalPct,
      usandoAutomatico: false,
    },
  ];

  const resInd = avaliarConjuntoIndicadores({
    entradas: entradasQualidade,
    premioBase: premioBaseQualidade,
    tetoPenalidadePct: 100,
    tetoBonusPct: 100,
  });

  return {
    config: cfg,
    mediaRetrabalhoSetores,
    media5SSetores,
    mediaQuadrosSetores,
    notaRetrabalhoEquiv,
    nota5SEquiv,
    notaQuadrosEquiv,
    indiceQualidadePct,
    faixaAtingidaLabel,
    premioBaseQualidade,
    eficienciaLiquidaPlantaPct,
    avaliacoesFontes: resInd.avaliacoes,
    somaBrutaPenalidadePct: resInd.somaBrutaPenalidadePct,
    penalidadeAplicadaPct: resInd.penalidadeAplicadaPct,
    tetoPenalidadeAtingido: resInd.tetoPenalidadeAtingido,
    valorPenalidadeIndicadores: resInd.valorPenalidadeTotal,
    somaBrutaBonusPct: resInd.somaBrutaBonusPct,
    bonusAplicadoPct: resInd.bonusAplicadoPct,
    tetoBonusAtingido: resInd.tetoBonusAtingido,
    valorBonusIndicadores: resInd.valorBonusTotal,
    saldoIndicadoresPct: resInd.saldoIndicadoresPct,
    valorSaldoIndicadores: resInd.valorSaldoIndicadores,
    premioFinal: resInd.premioFinal,
  };
}

export function calcularLiderGeral(
  state: PPRDatabaseState,
  resultadosSetores: ResultadoSetorLider[]
): ResultadoLiderGeral {
  const cfg = state.liderGeral;
  const qtdSetores = Math.max(1, resultadosSetores.length);
  const funilPlanta = calcularFunilConsolidadoPlanta(state, resultadosSetores);
  const eficienciaPlantaPct = funilPlanta.eficienciaEscalaAgfPct;

  const { premio: premioBaseProducao, label: faixaAtingidaLabel } =
    avaliarFaixaEficiencia(state.faixasProducaoGeral, eficienciaPlantaPct);

  const totalAtrasosPlanta = resultadosSetores.reduce(
    (acc, r) => acc + r.totalAtrasosDiario,
    0
  );
  const totalFaltasPlanta = resultadosSetores.reduce(
    (acc, r) => acc + r.qtdComFaltaTotal,
    0
  );

  const hePlantaPct =
    funilPlanta.horasNormaisTotais > 0
      ? Number(
          (
            (funilPlanta.horasExtrasConsideradas /
              funilPlanta.horasNormaisTotais) *
            100
          ).toFixed(2)
        )
      : 0;

  const jornadasPlanta = Math.max(
    1,
    funilPlanta.qtdFuncionarios * (state.diasUteisMes || 22)
  );
  const atrasosPlantaPct = Number(
    ((totalAtrasosPlanta / jornadasPlanta) * 100).toFixed(2)
  );
  const faltasPlantaPct =
    funilPlanta.qtdFuncionarios > 0
      ? Number(
          ((totalFaltasPlanta / funilPlanta.qtdFuncionarios) * 100).toFixed(2)
        )
      : 0;

  const entradasPlanta = state.fontes.map((fonte) => {
    let valorConsolidado = 0;
    if (fonte.origemDados === "formulario_he") {
      valorConsolidado = hePlantaPct;
    } else if (fonte.origemDados === "formulario_atrasos") {
      valorConsolidado = atrasosPlantaPct;
    } else if (fonte.origemDados === "equipe_faltas") {
      valorConsolidado = faltasPlantaPct;
    } else {
      const soma = resultadosSetores.reduce((acc, r) => {
        const av = r.avaliacoesFontes.find((a) => a.fonte.id === fonte.id);
        return acc + (av ? av.valorApurado : fonte.metaAlvo);
      }, 0);
      valorConsolidado = Number((soma / qtdSetores).toFixed(2));
    }

    return {
      fonte,
      valorApurado: valorConsolidado,
      usandoAutomatico: true,
    };
  });

  const resInd = avaliarConjuntoIndicadores({
    entradas: entradasPlanta,
    premioBase: premioBaseProducao,
    tetoPenalidadePct: 100,
    tetoBonusPct: 100,
  });

  return {
    config: cfg,
    funilPlanta,
    eficienciaPlantaPct,
    faixaAtingidaLabel,
    premioBaseProducao,
    avaliacoesFontes: resInd.avaliacoes,
    somaBrutaPenalidadePct: resInd.somaBrutaPenalidadePct,
    penalidadeAplicadaPct: resInd.penalidadeAplicadaPct,
    tetoPenalidadeAtingido: resInd.tetoPenalidadeAtingido,
    valorPenalidadeIndicadores: resInd.valorPenalidadeTotal,
    somaBrutaBonusPct: resInd.somaBrutaBonusPct,
    bonusAplicadoPct: resInd.bonusAplicadoPct,
    tetoBonusAtingido: resInd.tetoBonusAtingido,
    valorBonusIndicadores: resInd.valorBonusTotal,
    saldoIndicadoresPct: resInd.saldoIndicadoresPct,
    valorSaldoIndicadores: resInd.valorSaldoIndicadores,
    premioFinal: resInd.premioFinal,
  };
}
