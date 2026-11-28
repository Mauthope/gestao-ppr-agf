import type {
  ApontamentoFormularioHoras,
  AvaliacaoFonteResultado,
  CalculoFuncionarioResumo,
  FaixaEficiencia,
  FonteMeta,
  PPRDatabaseState,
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

export function formatMinutosParaHoras(minutos: number): string {
  const h = Math.floor(minutos / 60);
  const m = Math.round(minutos % 60);
  return `${String(h).padStart(2, "0")}h${String(m).padStart(2, "0")}`;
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

  let totalHorasNormais = 0;
  let totalHorasFormulario = 0;
  let totalHorasDescontos = 0;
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

      totalHorasNormais += horasNormais;
      totalHorasFormulario += horasFormFunc;
      totalHorasDescontos += horasDesconto;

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

  // Caso haja lançamentos no formulário com nome ainda não cadastrado na equipe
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

  const qtdFuncionarios = funcionarios.length + nomesExtras.size;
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
    avaliarFaixaEficiencia(state.faixasProducao, eficienciaPct);

  // Taxas automáticas vindas do Formulário de Horas e da Equipe
  const heAutoPct =
    totalHorasNormais > 0
      ? Number(((totalHorasFormulario / totalHorasNormais) * 100).toFixed(2))
      : 0;

  const jornadasMes = Math.max(1, qtdFuncionarios * (state.diasUteisMes || 22));
  const atrasosAutoPct = Number(
    ((totalAtrasosFormulario / jornadasMes) * 100).toFixed(2)
  );

  const qtdComFalta = funcionarios.filter((f) => f.teveFaltaInjustificada).length;
  const faltasAutoPct =
    qtdFuncionarios > 0
      ? Number(((qtdComFalta / qtdFuncionarios) * 100).toFixed(2))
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
    totalHorasNormais: Number(totalHorasNormais.toFixed(2)),
    totalHorasFormulario: Number(totalHorasFormulario.toFixed(2)),
    totalHorasDescontos: Number(totalHorasDescontos.toFixed(2)),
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
