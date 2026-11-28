import type {
  ApontamentoFormularioHoras,
  AvaliacaoFonteResultado,
  CalculoFuncionarioResumo,
  FaixaEficiencia,
  FonteMeta,
  PPRDatabaseState,
  ResultadoLiderGeral,
  ResultadoLiderQualidade,
  ResultadoSetorLider,
  SetorLider,
} from "@/types/ppr";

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

export interface DetalheHorasApontamento {
  horasProgramadas: number;
  horasEfetivas: number;
  atrasoMinutos: number;
  teveAtraso: boolean;
  isSabado: boolean;
  foraRegraSemana: boolean;
}

export function calcularHorasApontamento(
  ap: ApontamentoFormularioHoras
): DetalheHorasApontamento {
  const ini = parseHoraParaMinutos(ap.horaInicio);
  const fimRaw = parseHoraParaMinutos(ap.horaTermino);

  const dateObj = ap.data ? new Date(`${ap.data}T12:00:00`) : null;
  const isSabado = dateObj ? dateObj.getDay() === 6 : false;

  if (ini === null || fimRaw === null) {
    return {
      horasProgramadas: 0,
      horasEfetivas: 0,
      atrasoMinutos: 0,
      teveAtraso: false,
      isSabado,
      foraRegraSemana: false,
    };
  }

  const fim = fimRaw < ini ? fimRaw + 24 * 60 : fimRaw;
  const horasProgramadas = Number(((fim - ini) / 60).toFixed(2));

  let atrasoMinutos = 0;
  let inicioEfetivo = ini;

  if (ap.chegadaReal) {
    const chegadaRaw = parseHoraParaMinutos(ap.chegadaReal);
    if (chegadaRaw !== null) {
      const chegada =
        chegadaRaw < ini && fim >= 24 * 60 ? chegadaRaw + 24 * 60 : chegadaRaw;
      if (chegada > ini) {
        atrasoMinutos = chegada - ini;
        inicioEfetivo = Math.min(fim, chegada);
      }
    }
  }

  const horasEfetivas = Number(
    Math.max(0, (fim - inicioEfetivo) / 60).toFixed(2)
  );
  const foraRegraSemana =
    !isSabado &&
    horasProgramadas > 0 &&
    (horasProgramadas < 1 || horasProgramadas > 2);

  return {
    horasProgramadas,
    horasEfetivas,
    atrasoMinutos,
    teveAtraso: atrasoMinutos > 0,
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

export function avaliarFonte(
  fonte: FonteMeta,
  valorApurado: number,
  usandoAutomatico: boolean
): AvaliacaoFonteResultado {
  const eps = 1e-6;
  const atingiuMinimo =
    fonte.direcao === "menor"
      ? valorApurado <= fonte.minimoAceitavel + eps
      : valorApurado >= fonte.minimoAceitavel - eps;

  const atingiuMeta =
    fonte.direcao === "menor"
      ? valorApurado <= fonte.metaBonus + eps
      : valorApurado >= fonte.metaBonus - eps;

  if (!atingiuMinimo) {
    return {
      fonte,
      valorApurado,
      usandoAutomatico,
      atingiuMinimo: false,
      atingiuMeta: false,
      bonusGanhoPct: 0,
      status: "anulou",
    };
  }

  return {
    fonte,
    valorApurado,
    usandoAutomatico,
    atingiuMinimo: true,
    atingiuMeta,
    bonusGanhoPct: atingiuMeta ? fonte.bonusPct : 0,
    status: atingiuMeta ? "meta" : "minimo_ok",
  };
}

export function calcularSetorLider(
  setor: SetorLider,
  state: PPRDatabaseState
): ResultadoSetorLider {
  const funcionarios = state.funcionarios.filter(
    (f) => f.setorId === setor.id
  );
  const apontamentos = state.apontamentos.filter(
    (a) => a.setorId === setor.id && a.competencia === state.competenciaAtual
  );

  const normalize = (s: string) => s.trim().toLowerCase();

  let somaNormaisListados = 0;
  let totalHorasFormulario = 0;
  let somaDescontosListados = 0;
  let totalAtrasosFormulario = 0;

  const matchedApontamentoIds = new Set<string>();

  const detalhesFuncionarios: CalculoFuncionarioResumo[] = funcionarios.map(
    (func) => {
      const apsFunc = apontamentos.filter(
        (a) =>
          a.funcionarioId === func.id ||
          normalize(a.funcionarioNome) === normalize(func.nome)
      );

      let horasFormFunc = 0;
      let minutosAtrasoFunc = 0;

      for (const ap of apsFunc) {
        matchedApontamentoIds.add(ap.id);
        const det = calcularHorasApontamento(ap);
        horasFormFunc += det.horasEfetivas;
        minutosAtrasoFunc += det.atrasoMinutos;
        if (det.teveAtraso) totalAtrasosFormulario += 1;
      }

      const horasNormais = Math.max(0, func.horasNormaisMes);
      const horasDesconto = Math.max(0, func.horasDescontoManual);
      const horasEfetivas = Math.max(
        0,
        Number((horasNormais + horasFormFunc - horasDesconto).toFixed(2))
      );

      somaNormaisListados += horasNormais;
      totalHorasFormulario += horasFormFunc;
      somaDescontosListados += horasDesconto;

      return {
        funcionario: func,
        horasNormais,
        horasFormulario: Number(horasFormFunc.toFixed(2)),
        minutosAtrasoFormulario: minutosAtrasoFunc,
        horasDesconto,
        horasEfetivas,
        qtdRegistrosFormulario: apsFunc.length,
      };
    }
  );

  const nomesExtras = new Set<string>();
  for (const ap of apontamentos) {
    if (!matchedApontamentoIds.has(ap.id)) {
      const det = calcularHorasApontamento(ap);
      totalHorasFormulario += det.horasEfetivas;
      if (det.teveAtraso) totalAtrasosFormulario += 1;
      if (ap.funcionarioNome.trim()) {
        nomesExtras.add(normalize(ap.funcionarioNome));
      }
    }
  }

  const qtdListados = funcionarios.length + nomesExtras.size;
  const qtdEquipeAlvo = Math.max(1, setor.qtdEquipe || qtdListados || 1);
  const qtdFuncionarios = Math.max(qtdEquipeAlvo, qtdListados);
  const qtdNaoListados = Math.max(0, qtdFuncionarios - funcionarios.length);

  const padraoNormais = Math.max(0, setor.horasNormaisPadrao || 176);
  const totalHorasNormais = Number(
    (somaNormaisListados + qtdNaoListados * padraoNormais).toFixed(2)
  );
  const totalHorasDescontos = Number(
    (
      somaDescontosListados + Math.max(0, setor.horasDescontoExtrasSemNome || 0)
    ).toFixed(2)
  );

  const totalHorasEfetivas = Number(
    Math.max(
      0,
      totalHorasNormais + totalHorasFormulario - totalHorasDescontos
    ).toFixed(2)
  );

  const mediaHorasPorFunc =
    qtdFuncionarios > 0
      ? Number((totalHorasEfetivas / qtdFuncionarios).toFixed(2))
      : 0;

  const baseCLT = Math.max(1, setor.horasBaseCLT || 220);
  const eficienciaPct = Number(((mediaHorasPorFunc / baseCLT) * 100).toFixed(2));

  const { premio: premioProducao, label: faixaAtingidaLabel } =
    avaliarFaixaEficiencia(state.faixasProducaoSetor, eficienciaPct);

  // Taxas automáticas vindas do Formulário, da Equipe e da Qualidade (Gabriel)
  const heAutoPct =
    totalHorasNormais > 0
      ? Number(((totalHorasFormulario / totalHorasNormais) * 100).toFixed(2))
      : 0;

  const jornadasMes = Math.max(1, qtdFuncionarios * (state.diasUteisMes || 22));
  const atrasosAutoPct = Number(
    ((totalAtrasosFormulario / jornadasMes) * 100).toFixed(2)
  );

  const qtdComFaltaListados = funcionarios.filter(
    (f) => f.teveFaltaInjustificada
  ).length;
  const qtdComFaltaTotal = Math.min(
    qtdFuncionarios,
    qtdComFaltaListados + Math.max(0, setor.faltasExtrasSemNome || 0)
  );
  const faltasAutoPct =
    qtdFuncionarios > 0
      ? Number(((qtdComFaltaTotal / qtdFuncionarios) * 100).toFixed(2))
      : 0;

  const avaliacoesFontes: AvaliacaoFonteResultado[] = state.fontes.map(
    (fonte) => {
      const configSetor = setor.valoresFontes.find(
        (vf) => vf.fonteId === fonte.id
      );
      const podeAuto = fonte.origemDados !== "manual";
      const usarAuto =
        podeAuto && (configSetor ? configSetor.usarAutomatico : true);

      let valorApurado = configSetor?.valorManual ?? fonte.metaBonus;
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

      return avaliarFonte(fonte, valorApurado, usarAuto);
    }
  );

  const fontesQueAnularam = avaliacoesFontes.filter((a) => !a.atingiuMinimo);
  const anulouPorMinimo = fontesQueAnularam.length > 0;

  const somaBrutaBonusPct = Number(
    avaliacoesFontes.reduce((acc, a) => acc + a.bonusGanhoPct, 0).toFixed(2)
  );

  const teto = Math.max(0, state.tetoBonusFontesPct);
  const bonusAplicadoPct = anulouPorMinimo
    ? 0
    : Math.min(teto, somaBrutaBonusPct);
  const tetoAtingido = !anulouPorMinimo && somaBrutaBonusPct > teto;

  const valorBonusFontes = anulouPorMinimo
    ? 0
    : Number((premioProducao * (bonusAplicadoPct / 100)).toFixed(2));

  const premioFinal = anulouPorMinimo
    ? 0
    : Number((premioProducao + valorBonusFontes).toFixed(2));

  return {
    setor,
    qtdFuncionarios,
    qtdNaoListados,
    qtdComFaltaTotal,
    totalHorasNormais,
    totalHorasFormulario: Number(totalHorasFormulario.toFixed(2)),
    totalHorasDescontos,
    totalHorasEfetivas,
    mediaHorasPorFunc,
    eficienciaPct,
    faixaAtingidaLabel,
    premioProducao,
    avaliacoesFontes,
    somaBrutaBonusPct,
    bonusAplicadoPct,
    tetoAtingido,
    anulouPorMinimo,
    fontesQueAnularam,
    valorBonusFontes,
    premioFinal,
    detalhesFuncionarios,
    totalRegistrosFormulario: apontamentos.length,
    totalAtrasosFormulario,
  };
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

  // Conversão transparente para a escala 72%..93%+ (onde padrão AGF = 80,0%)
  // Retrabalho: 2,50% = 80%; cada -0,15% melhora +1 pt na escala
  const notaRetrabalhoEquiv = Number(
    Math.max(
      0,
      Math.min(95, 80 + (2.5 - mediaRetrabalhoSetores) / 0.15)
    ).toFixed(2)
  );
  // 5S e Gestão de Quadros: 90 pts = 80%; 100 pts = 93%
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

  // Produção média ponderada da fábrica
  const totalFunc = resultadosSetores.reduce(
    (acc, r) => acc + r.qtdFuncionarios,
    0
  );
  const totalHorasEfetivas = resultadosSetores.reduce(
    (acc, r) => acc + r.totalHorasEfetivas,
    0
  );
  const producaoMediaFabricaPct =
    totalFunc > 0
      ? Number(((totalHorasEfetivas / totalFunc / 220) * 100).toFixed(2))
      : 80;

  const fontesQualidade: Array<{
    fonte: FonteMeta;
    valor: number;
    auto: boolean;
  }> = [
    {
      fonte: {
        id: "gq_producao",
        nome: "Produção Média da Fábrica",
        unidade: "%",
        direcao: "maior",
        minimoAceitavel: cfg.minProducaoFabricaPct,
        metaBonus: cfg.metaProducaoFabricaPct,
        bonusPct: cfg.bonusProducaoPct,
        origemDados: "manual",
      },
      valor: producaoMediaFabricaPct,
      auto: true,
    },
    {
      fonte: {
        id: "gq_reclamacao_cliente",
        nome: "Reclamação / Devolução Cliente",
        unidade: "%",
        direcao: "menor",
        minimoAceitavel: cfg.minReclamacaoPct,
        metaBonus: cfg.metaReclamacaoPct,
        bonusPct: cfg.bonusReclamacaoPct,
        origemDados: "manual",
      },
      valor: cfg.reclamacaoClientePct,
      auto: false,
    },
    {
      fonte: {
        id: "gq_auditorias_rnc",
        nome: "Auditorias & RNCs em Dia",
        unidade: "%",
        direcao: "maior",
        minimoAceitavel: cfg.minAuditoriasPct,
        metaBonus: cfg.metaAuditoriasPct,
        bonusPct: cfg.bonusAuditoriasPct,
        origemDados: "manual",
      },
      valor: cfg.auditoriasRncPct,
      auto: false,
    },
    {
      fonte: {
        id: "gq_assiduidade",
        nome: "Faltas / Atrasos Pessoais",
        unidade: "%",
        direcao: "menor",
        minimoAceitavel: cfg.minAssiduidadePct,
        metaBonus: cfg.metaAssiduidadePct,
        bonusPct: cfg.bonusAssiduidadePct,
        origemDados: "manual",
      },
      valor: cfg.faltasAtrasosPessoalPct,
      auto: false,
    },
  ];

  const avaliacoesFontes = fontesQualidade.map((item) =>
    avaliarFonte(item.fonte, item.valor, item.auto)
  );

  const fontesQueAnularam = avaliacoesFontes.filter((a) => !a.atingiuMinimo);
  const anulouPorMinimo = fontesQueAnularam.length > 0;

  const somaBrutaBonusPct = Number(
    avaliacoesFontes.reduce((acc, a) => acc + a.bonusGanhoPct, 0).toFixed(2)
  );
  const teto = Math.max(0, state.tetoBonusFontesPct);
  const bonusAplicadoPct = anulouPorMinimo
    ? 0
    : Math.min(teto, somaBrutaBonusPct);
  const tetoAtingido = !anulouPorMinimo && somaBrutaBonusPct > teto;

  const valorBonusFontes = anulouPorMinimo
    ? 0
    : Number((premioBaseQualidade * (bonusAplicadoPct / 100)).toFixed(2));
  const premioFinal = anulouPorMinimo
    ? 0
    : Number((premioBaseQualidade + valorBonusFontes).toFixed(2));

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
    producaoMediaFabricaPct,
    avaliacoesFontes,
    somaBrutaBonusPct,
    bonusAplicadoPct,
    tetoAtingido,
    anulouPorMinimo,
    fontesQueAnularam,
    valorBonusFontes,
    premioFinal,
  };
}

export function calcularLiderGeral(
  state: PPRDatabaseState,
  resultadosSetores: ResultadoSetorLider[]
): ResultadoLiderGeral {
  const cfg = state.liderGeral;
  const qtdSetores = Math.max(1, resultadosSetores.length);

  const totalFuncionariosPlanta = resultadosSetores.reduce(
    (acc, r) => acc + r.qtdFuncionarios,
    0
  );
  const totalHorasNormaisPlanta = Number(
    resultadosSetores
      .reduce((acc, r) => acc + r.totalHorasNormais, 0)
      .toFixed(2)
  );
  const totalHorasFormularioPlanta = Number(
    resultadosSetores
      .reduce((acc, r) => acc + r.totalHorasFormulario, 0)
      .toFixed(2)
  );
  const totalHorasDescontosPlanta = Number(
    resultadosSetores
      .reduce((acc, r) => acc + r.totalHorasDescontos, 0)
      .toFixed(2)
  );
  const totalHorasEfetivasPlanta = Number(
    resultadosSetores
      .reduce((acc, r) => acc + r.totalHorasEfetivas, 0)
      .toFixed(2)
  );

  const mediaHorasPorFuncPlanta =
    totalFuncionariosPlanta > 0
      ? Number((totalHorasEfetivasPlanta / totalFuncionariosPlanta).toFixed(2))
      : 0;
  const eficienciaPlantaPct = Number(
    ((mediaHorasPorFuncPlanta / 220) * 100).toFixed(2)
  );

  const { premio: premioProducao, label: faixaAtingidaLabel } =
    avaliarFaixaEficiencia(state.faixasProducaoGeral, eficienciaPlantaPct);

  const totalAtrasosPlanta = resultadosSetores.reduce(
    (acc, r) => acc + r.totalAtrasosFormulario,
    0
  );
  const totalFaltasPlanta = resultadosSetores.reduce(
    (acc, r) => acc + r.qtdComFaltaTotal,
    0
  );

  const hePlantaPct =
    totalHorasNormaisPlanta > 0
      ? Number(
          ((totalHorasFormularioPlanta / totalHorasNormaisPlanta) * 100).toFixed(
            2
          )
        )
      : 0;
  const jornadasPlanta = Math.max(
    1,
    totalFuncionariosPlanta * (state.diasUteisMes || 22)
  );
  const atrasosPlantaPct = Number(
    ((totalAtrasosPlanta / jornadasPlanta) * 100).toFixed(2)
  );
  const faltasPlantaPct =
    totalFuncionariosPlanta > 0
      ? Number(((totalFaltasPlanta / totalFuncionariosPlanta) * 100).toFixed(2))
      : 0;

  const avaliacoesFontes: AvaliacaoFonteResultado[] = state.fontes.map(
    (fonte) => {
      let valorConsolidado = 0;
      if (fonte.origemDados === "formulario_he") {
        valorConsolidado = hePlantaPct;
      } else if (fonte.origemDados === "formulario_atrasos") {
        valorConsolidado = atrasosPlantaPct;
      } else if (fonte.origemDados === "equipe_faltas") {
        valorConsolidado = faltasPlantaPct;
      } else {
        // Média dos valores apurados nos setores para Qualidade, Quadros, 5S e fontes extras
        const soma = resultadosSetores.reduce((acc, r) => {
          const av = r.avaliacoesFontes.find((a) => a.fonte.id === fonte.id);
          return acc + (av ? av.valorApurado : fonte.metaBonus);
        }, 0);
        valorConsolidado = Number((soma / qtdSetores).toFixed(2));
      }

      return avaliarFonte(fonte, valorConsolidado, true);
    }
  );

  const fontesQueAnularam = avaliacoesFontes.filter((a) => !a.atingiuMinimo);
  const anulouPorMinimo = fontesQueAnularam.length > 0;

  const somaBrutaBonusPct = Number(
    avaliacoesFontes.reduce((acc, a) => acc + a.bonusGanhoPct, 0).toFixed(2)
  );
  const teto = Math.max(0, state.tetoBonusFontesPct);
  const bonusAplicadoPct = anulouPorMinimo
    ? 0
    : Math.min(teto, somaBrutaBonusPct);
  const tetoAtingido = !anulouPorMinimo && somaBrutaBonusPct > teto;

  const valorBonusFontes = anulouPorMinimo
    ? 0
    : Number((premioProducao * (bonusAplicadoPct / 100)).toFixed(2));
  const premioFinal = anulouPorMinimo
    ? 0
    : Number((premioProducao + valorBonusFontes).toFixed(2));

  return {
    config: cfg,
    totalFuncionariosPlanta,
    totalHorasNormaisPlanta,
    totalHorasFormularioPlanta,
    totalHorasDescontosPlanta,
    totalHorasEfetivasPlanta,
    mediaHorasPorFuncPlanta,
    eficienciaPlantaPct,
    faixaAtingidaLabel,
    premioProducao,
    avaliacoesFontes,
    somaBrutaBonusPct,
    bonusAplicadoPct,
    tetoAtingido,
    anulouPorMinimo,
    fontesQueAnularam,
    valorBonusFontes,
    premioFinal,
  };
}
