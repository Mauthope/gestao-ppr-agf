import type {
  ApontamentoFormularioHoras,
  AvaliacaoFonteResultado,
  FaixaEficiencia,
  FonteMeta,
  FunilPortasResumo,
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
    tipo === "atraso" || tipo === "saida_expediente" || tipo === "falta"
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

export interface DetalheHorasApontamento {
  tipo: TipoApontamentoHoras;
  horasProgramadas: number;
  horasEfetivas: number;
  horasExtras: number;
  horasAusencia: number;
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
  const isSabado = dateObj ? dateObj.getDay() === 6 : false;

  const isHoraExtra = isTipoHoraExtra(tipo);
  const isAtestado = isTipoAtestado(tipo);
  const isFaltaInjustificada = tipo === "falta";
  const isSaidaExpediente = tipo === "saida_expediente";

  let horasProgramadas = 0;
  let horasEfetivas = 0;
  let atrasoMinutos = 0;

  const usarDias =
    tipo === "atestado_dias" || ap.modoLancamento === "dias";
  const usarHorasDiretas =
    !usarDias &&
    ap.modoLancamento === "horas" &&
    typeof ap.horasInformadas === "number";

  if (usarDias) {
    const dias = Math.max(0.5, ap.quantidadeDias ?? 1);
    const hDia = Math.max(0.5, ap.horasPorDia ?? horasPadraoDia);
    horasProgramadas = Number((dias * hDia).toFixed(2));
    horasEfetivas = horasProgramadas;
  } else if (usarHorasDiretas) {
    horasProgramadas = Number(Math.max(0, ap.horasInformadas ?? 0).toFixed(2));
    horasEfetivas = horasProgramadas;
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
    }
  }

  if (tipo === "atraso") {
    atrasoMinutos = Math.round(horasEfetivas * 60);
  }

  const foraRegraSemana =
    isHoraExtra &&
    !isSabado &&
    horasEfetivas > 0 &&
    (horasEfetivas < 1 || horasEfetivas > 2);

  return {
    tipo,
    horasProgramadas,
    horasEfetivas,
    horasExtras: isHoraExtra ? horasEfetivas : 0,
    horasAusencia: isHoraExtra ? 0 : horasEfetivas,
    isAtestado,
    isFaltaInjustificada,
    isSaidaExpediente,
    atrasoMinutos,
    teveAtraso: tipo === "atraso" || atrasoMinutos > 0,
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

/**
 * Avalia os indicadores complementares (20%):
 * - Se bater a metaAlvo: 0% de perda (não acrescenta nem tira valor)
 * - Se NÃO bater a metaAlvo: perde -penalidadePct% do prêmio base
 * Garante fechamento exato em R$ até o limite orcamentoIndicadoresPct (padrão 100% max desconto).
 */
export function avaliarConjuntoIndicadores(params: {
  entradas: Array<{
    fonte: FonteMeta;
    valorApurado: number;
    usandoAutomatico: boolean;
  }>;
  premioBase: number;
  tetoPenalidadePct: number;
}): {
  avaliacoes: AvaliacaoFonteResultado[];
  somaBrutaPenalidadePct: number;
  penalidadeAplicadaPct: number;
  tetoPenalidadeAtingido: boolean;
  valorPenalidadeTotal: number;
  premioFinal: number;
} {
  const { entradas, premioBase, tetoPenalidadePct } = params;
  const eps = 1e-6;
  const teto = Math.max(0, Math.min(100, tetoPenalidadePct));

  const preliminares = entradas.map(({ fonte, valorApurado, usandoAutomatico }) => {
    const atingiuMeta =
      fonte.direcao === "menor"
        ? valorApurado <= fonte.metaAlvo + eps
        : valorApurado >= fonte.metaAlvo - eps;
    const penalidadeBrutaPct = atingiuMeta
      ? 0
      : Math.max(0, Number(fonte.penalidadePct) || 0);
    return {
      fonte,
      valorApurado: Number(valorApurado.toFixed(2)),
      usandoAutomatico,
      atingiuMeta,
      penalidadeBrutaPct,
    };
  });

  const somaBrutaPenalidadePct = Number(
    preliminares
      .reduce((acc, item) => acc + item.penalidadeBrutaPct, 0)
      .toFixed(2)
  );
  const penalidadeAplicadaPct = Math.min(teto, somaBrutaPenalidadePct);
  const tetoPenalidadeAtingido = somaBrutaPenalidadePct > teto + eps;
  const fatorTeto =
    somaBrutaPenalidadePct > 0 && tetoPenalidadeAtingido
      ? penalidadeAplicadaPct / somaBrutaPenalidadePct
      : 1;

  const valorPenalidadeTotal = Number(
    (premioBase * (penalidadeAplicadaPct / 100)).toFixed(2)
  );

  const avaliacoes: AvaliacaoFonteResultado[] = preliminares.map((item) => {
    const pctEfetivo =
      item.penalidadeBrutaPct > 0
        ? Number((item.penalidadeBrutaPct * fatorTeto).toFixed(2))
        : 0;
    const valReais =
      pctEfetivo > 0 && premioBase > 0
        ? Number((premioBase * ((item.penalidadeBrutaPct * fatorTeto) / 100)).toFixed(2))
        : 0;

    return {
      fonte: item.fonte,
      valorApurado: item.valorApurado,
      usandoAutomatico: item.usandoAutomatico,
      atingiuMeta: item.atingiuMeta,
      penalidadeBrutaPct: item.penalidadeBrutaPct,
      penalidadeAplicadaPct: pctEfetivo,
      valorPenalidadeReais: valReais,
      status: item.atingiuMeta ? "ok" : "penalizado",
    };
  });

  // Ajuste de centavo residual para a soma das notas fechar exatamente com valorPenalidadeTotal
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
        avaliacoes[idxMaior] = {
          ...avaliacoes[idxMaior],
          valorPenalidadeReais: Number(
            (avaliacoes[idxMaior].valorPenalidadeReais + diff).toFixed(2)
          ),
        };
      }
    }
  }

  const premioFinal = Number(
    Math.max(0, premioBase - valorPenalidadeTotal).toFixed(2)
  );

  return {
    avaliacoes,
    somaBrutaPenalidadePct,
    penalidadeAplicadaPct,
    tetoPenalidadeAtingido,
    valorPenalidadeTotal,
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
      totalHorasExtrasDiario += det.horasExtras;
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

  // O limite máximo de desconto dos indicadores é a soma configurada (ex: 20%) ou até 100%
  const tetoIndicadores = Math.max(
    state.orcamentoIndicadoresPct || 20,
    state.fontes.reduce((acc, f) => acc + (f.penalidadePct || 0), 0)
  );

  const resInd = avaliarConjuntoIndicadores({
    entradas: entradasIndicadores,
    premioBase: premioBaseProducao,
    tetoPenalidadePct: Math.min(100, tetoIndicadores),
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
        origemDados: "manual",
      },
      valorApurado: cfg.faltasAtrasosPessoalPct,
      usandoAutomatico: false,
    },
  ];

  const somaPesosQual =
    cfg.penalidadeProducaoPct +
    cfg.penalidadeReclamacaoPct +
    cfg.penalidadeAuditoriasPct +
    cfg.penalidadeAssiduidadePct;

  const resInd = avaliarConjuntoIndicadores({
    entradas: entradasQualidade,
    premioBase: premioBaseQualidade,
    tetoPenalidadePct: Math.min(
      100,
      Math.max(state.orcamentoIndicadoresPct || 20, somaPesosQual)
    ),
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

  const tetoIndicadores = Math.max(
    state.orcamentoIndicadoresPct || 20,
    state.fontes.reduce((acc, f) => acc + (f.penalidadePct || 0), 0)
  );

  const resInd = avaliarConjuntoIndicadores({
    entradas: entradasPlanta,
    premioBase: premioBaseProducao,
    tetoPenalidadePct: Math.min(100, tetoIndicadores),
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
    premioFinal: resInd.premioFinal,
  };
}
