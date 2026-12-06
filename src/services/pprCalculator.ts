import { FAIXAS_PRODUCAO_OPERACIONAL } from "@/data/agfSeedData";
import type {
  ApontamentoFormularioHoras,
  AvaliacaoFonteResultado,
  CalculoFuncionarioResumo,
  DetalheNotaBonus,
  FaixaEficiencia,
  FonteMeta,
  PPRDatabaseState,
  ResultadoLiderGeral,
  ResultadoLiderQualidade,
  ResultadoSetorLider,
  ResumoNaoListadosSetor,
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

export interface DetalheHorasApontamento {
  tipo: TipoApontamentoHoras;
  horasProgramadas: number;
  horasEfetivas: number; // Duração do lançamento (HE ou duração da ocorrência)
  horasExtras: number; // > 0 apenas em hora_extra
  horasAusencia: number; // > 0 apenas em atraso/saída/falta/atestado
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

export function calcularDetalheBonusPorFonte(params: {
  avaliacoesFontes: AvaliacaoFonteResultado[];
  premioBase: number;
  somaBrutaBonusPct: number;
  bonusAplicadoPct: number;
  valorBonusTotal: number;
  anulou: boolean;
  aplicarBonus?: boolean;
}): DetalheNotaBonus[] {
  const {
    avaliacoesFontes,
    premioBase,
    somaBrutaBonusPct,
    bonusAplicadoPct,
    valorBonusTotal,
    anulou,
    aplicarBonus = true,
  } = params;

  const fatorTeto =
    !anulou &&
    aplicarBonus &&
    somaBrutaBonusPct > 0 &&
    bonusAplicadoPct > 0 &&
    somaBrutaBonusPct > bonusAplicadoPct
      ? bonusAplicadoPct / somaBrutaBonusPct
      : 1;

  const itens: DetalheNotaBonus[] = avaliacoesFontes.map((av) => {
    const bonusNominalPct = aplicarBonus ? av.bonusGanhoPct : 0;
    const valorNominalReais = Number(
      (premioBase * (bonusNominalPct / 100)).toFixed(2)
    );

    const zerado =
      anulou || !aplicarBonus || bonusAplicadoPct <= 0 || bonusNominalPct <= 0;
    const bonusEfetivoPct = zerado
      ? 0
      : Number((bonusNominalPct * fatorTeto).toFixed(2));
    const valorEfetivoReais = zerado
      ? 0
      : Number((premioBase * ((bonusNominalPct * fatorTeto) / 100)).toFixed(2));

    return {
      fonteId: av.fonte.id,
      fonteNome: av.fonte.nome,
      unidade: av.fonte.unidade,
      direcao: av.fonte.direcao,
      valorApurado: av.valorApurado,
      minimoAceitavel: av.fonte.minimoAceitavel,
      metaBonus: av.fonte.metaBonus,
      pesoMaximoPct: av.fonte.bonusPct,
      status: av.status,
      bonusNominalPct,
      valorNominalReais,
      bonusEfetivoPct,
      valorEfetivoReais,
    };
  });

  // Garante que a soma das notas feche no centavo exato com valorBonusTotal
  if (!anulou && aplicarBonus && valorBonusTotal > 0) {
    const soma = Number(
      itens.reduce((acc, i) => acc + i.valorEfetivoReais, 0).toFixed(2)
    );
    const diff = Number((valorBonusTotal - soma).toFixed(2));
    if (diff !== 0 && Math.abs(diff) <= 0.1) {
      let idxMaior = -1;
      let maiorVal = -1;
      itens.forEach((item, idx) => {
        if (item.valorEfetivoReais > maiorVal) {
          maiorVal = item.valorEfetivoReais;
          idxMaior = idx;
        }
      });
      if (idxMaior >= 0) {
        itens[idxMaior] = {
          ...itens[idxMaior],
          valorEfetivoReais: Number(
            (itens[idxMaior].valorEfetivoReais + diff).toFixed(2)
          ),
        };
      }
    }
  }

  return itens;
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

  const horasPadraoDia = Math.max(0.5, state.horasPadraoDia ?? 8);
  const descontarAtestadoNaProducao = state.descontarAtestadoNaProducao ?? true;
  const contarSaidaEmAtrasos = state.contarSaidaEmAtrasos ?? true;
  const normalize = (s: string) => s.trim().toLowerCase();

  let somaNormaisListados = 0;
  let totalHorasFormulario = 0;
  let totalHorasDescontosFormulario = 0;
  let totalHorasAtestado = 0;
  let somaDescontosListados = 0;
  let totalAtrasosFormulario = 0;
  let totalRegistrosHoraExtra = 0;
  let totalRegistrosOcorrencias = 0;

  interface AcumuladorPessoa {
    horasExtras: number;
    horasDescontoForm: number;
    horasAtestado: number;
    minutosAtraso: number;
    qtdAtrasosSaidas: number;
    qtdFaltas: number;
  }

  const processarApontamentosPessoa = (
    aps: ApontamentoFormularioHoras[]
  ): AcumuladorPessoa => {
    const acc: AcumuladorPessoa = {
      horasExtras: 0,
      horasDescontoForm: 0,
      horasAtestado: 0,
      minutosAtraso: 0,
      qtdAtrasosSaidas: 0,
      qtdFaltas: 0,
    };

    for (const ap of aps) {
      const det = calcularHorasApontamento(ap, horasPadraoDia);
      if (isTipoHoraExtra(det.tipo)) {
        acc.horasExtras += det.horasExtras;
        totalRegistrosHoraExtra += 1;
        if (det.teveAtraso) {
          acc.minutosAtraso += det.atrasoMinutos;
          acc.qtdAtrasosSaidas += 1;
          totalAtrasosFormulario += 1;
        }
        continue;
      }

      totalRegistrosOcorrencias += 1;
      if (det.isAtestado) {
        acc.horasAtestado += det.horasAusencia;
        if (descontarAtestadoNaProducao) {
          acc.horasDescontoForm += det.horasAusencia;
        }
      } else {
        acc.horasDescontoForm += det.horasAusencia;
        if (
          det.tipo === "atraso" ||
          (det.isSaidaExpediente && contarSaidaEmAtrasos)
        ) {
          acc.minutosAtraso += Math.round(det.horasAusencia * 60);
          acc.qtdAtrasosSaidas += 1;
          totalAtrasosFormulario += 1;
        }
        if (det.isFaltaInjustificada) {
          acc.qtdFaltas += 1;
        }
      }
    }

    return acc;
  };

  const matchedApontamentoIds = new Set<string>();
  let qtdComFaltaListados = 0;

  interface BaseFuncionarioCalculo {
    funcionario: (typeof funcionarios)[number];
    horasNormais: number;
    horasFormulario: number;
    horasDescontoFormulario: number;
    horasAtestado: number;
    minutosAtrasoFormulario: number;
    qtdAtrasosSaidas: number;
    qtdFaltasInjustificadasForm: number;
    horasDesconto: number;
    horasEfetivas: number;
    qtdRegistrosFormulario: number;
    teveFaltaIndividual: boolean;
  }

  const detalhesBaseFuncionarios: BaseFuncionarioCalculo[] = funcionarios.map(
    (func) => {
      const apsFunc = apontamentos.filter(
        (a) =>
          a.funcionarioId === func.id ||
          normalize(a.funcionarioNome) === normalize(func.nome)
      );
      apsFunc.forEach((a) => matchedApontamentoIds.add(a.id));

      const acc = processarApontamentosPessoa(apsFunc);
      const horasNormais = Math.max(0, func.horasNormaisMes);
      const horasDescontoForm = Number(acc.horasDescontoForm.toFixed(2));
      const horasDesconto = Number(
        (horasDescontoForm + Math.max(0, func.horasDescontoManual)).toFixed(2)
      );
      const horasExtras = Number(acc.horasExtras.toFixed(2));
      const horasAtestado = Number(acc.horasAtestado.toFixed(2));
      const horasEfetivas = Math.max(
        0,
        Number((horasNormais + horasExtras - horasDesconto).toFixed(2))
      );
      const teveFaltaIndividual =
        func.teveFaltaInjustificada || acc.qtdFaltas > 0;

      if (teveFaltaIndividual) {
        qtdComFaltaListados += 1;
      }

      somaNormaisListados += horasNormais;
      totalHorasFormulario += horasExtras;
      totalHorasDescontosFormulario += horasDescontoForm;
      totalHorasAtestado += horasAtestado;
      somaDescontosListados += horasDesconto;

      return {
        funcionario: func,
        horasNormais,
        horasFormulario: horasExtras,
        horasDescontoFormulario: horasDescontoForm,
        horasAtestado,
        minutosAtrasoFormulario: acc.minutosAtraso,
        qtdAtrasosSaidas: acc.qtdAtrasosSaidas,
        qtdFaltasInjustificadasForm: acc.qtdFaltas,
        horasDesconto,
        horasEfetivas,
        qtdRegistrosFormulario: apsFunc.length,
        teveFaltaIndividual,
      };
    }
  );

  const apontamentosNaoListados = apontamentos.filter(
    (ap) => !matchedApontamentoIds.has(ap.id)
  );
  const accExtras = processarApontamentosPessoa(apontamentosNaoListados);
  totalHorasFormulario += accExtras.horasExtras;
  totalHorasDescontosFormulario += accExtras.horasDescontoForm;
  totalHorasAtestado += accExtras.horasAtestado;

  const nomesExtras = new Set<string>();
  const nomesComFaltaExtra = new Set<string>();
  for (const ap of apontamentosNaoListados) {
    const normNome = normalize(ap.funcionarioNome);
    if (normNome) {
      nomesExtras.add(normNome);
      if (resolverTipoApontamento(ap) === "falta") {
        nomesComFaltaExtra.add(normNome);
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
      somaDescontosListados +
      accExtras.horasDescontoForm +
      Math.max(0, setor.horasDescontoExtrasSemNome || 0)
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

  const qtdComFaltaTotal = Math.min(
    qtdFuncionarios,
    qtdComFaltaListados +
      nomesComFaltaExtra.size +
      Math.max(0, setor.faltasExtrasSemNome || 0)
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

  // Cálculo do Prêmio Operacional (Colaboradores da Equipe)
  const faixasOperacional =
    state.faixasProducaoOperacional && state.faixasProducaoOperacional.length > 0
      ? state.faixasProducaoOperacional
      : FAIXAS_PRODUCAO_OPERACIONAL;
  const baseEficienciaColab = state.baseEficienciaColaborador ?? "individual";
  const aplicarBonusColab = state.aplicarBonusSetorColaborador ?? true;
  const zerarPorFaltaIndiv = state.zerarColaboradorPorFaltaIndividual ?? true;
  const motivoSetorAnulacao = fontesQueAnularam
    .map((f) => `${f.fonte.nome} (${f.valorApurado}${f.fonte.unidade})`)
    .join(", ");

  const detalhesFuncionarios: CalculoFuncionarioResumo[] =
    detalhesBaseFuncionarios.map((det) => {
      const eficienciaIndividualPct = Number(
        ((det.horasEfetivas / baseCLT) * 100).toFixed(2)
      );
      const eficienciaUsadaCalculoPct =
        baseEficienciaColab === "setor"
          ? eficienciaPct
          : eficienciaIndividualPct;
      const faixaColab = avaliarFaixaEficiencia(
        faixasOperacional,
        eficienciaUsadaCalculoPct
      );

      const motivos: string[] = [];
      if (anulouPorMinimo) {
        motivos.push(`Trava do setor: ${motivoSetorAnulacao}`);
      }
      if (zerarPorFaltaIndiv && det.teveFaltaIndividual) {
        motivos.push("Falta injustificada individual");
      }

      const anulouColaborador = motivos.length > 0;
      const bonusColaboradorPct =
        anulouColaborador || !aplicarBonusColab ? 0 : bonusAplicadoPct;
      const valorBonusColaborador = anulouColaborador
        ? 0
        : Number((faixaColab.premio * (bonusColaboradorPct / 100)).toFixed(2));
      const premioFinalColaborador = anulouColaborador
        ? 0
        : Number((faixaColab.premio + valorBonusColaborador).toFixed(2));

      return {
        funcionario: det.funcionario,
        horasNormais: det.horasNormais,
        horasFormulario: det.horasFormulario,
        horasDescontoFormulario: det.horasDescontoFormulario,
        horasAtestado: det.horasAtestado,
        minutosAtrasoFormulario: det.minutosAtrasoFormulario,
        qtdAtrasosSaidas: det.qtdAtrasosSaidas,
        qtdFaltasInjustificadasForm: det.qtdFaltasInjustificadasForm,
        horasDesconto: det.horasDesconto,
        horasEfetivas: det.horasEfetivas,
        qtdRegistrosFormulario: det.qtdRegistrosFormulario,
        eficienciaIndividualPct,
        eficienciaUsadaCalculoPct,
        faixaColaboradorLabel: faixaColab.label,
        premioBaseColaborador: faixaColab.premio,
        bonusColaboradorPct,
        valorBonusColaborador,
        teveFaltaIndividual: det.teveFaltaIndividual,
        anulouColaborador,
        motivoAnulacaoColaborador:
          motivos.length > 0 ? motivos.join(" | ") : undefined,
        premioFinalColaborador,
      };
    });

  let resumoNaoListados: ResumoNaoListadosSetor | null = null;
  if (qtdNaoListados > 0) {
    const horasNormaisGrupo = Number((qtdNaoListados * padraoNormais).toFixed(2));
    const horasExtrasGrupo = Number(accExtras.horasExtras.toFixed(2));
    const horasDescFormGrupo = Number(accExtras.horasDescontoForm.toFixed(2));
    const horasDescManualGrupo = Number(
      Math.max(0, setor.horasDescontoExtrasSemNome || 0).toFixed(2)
    );
    const horasAtestadoGrupo = Number(accExtras.horasAtestado.toFixed(2));
    const horasEfetivasGrupo = Number(
      Math.max(
        0,
        horasNormaisGrupo +
          horasExtrasGrupo -
          horasDescFormGrupo -
          horasDescManualGrupo
      ).toFixed(2)
    );
    const eficienciaMediaPct = Number(
      ((horasEfetivasGrupo / qtdNaoListados / baseCLT) * 100).toFixed(2)
    );
    const eficienciaUsadaCalculoPct =
      baseEficienciaColab === "setor" ? eficienciaPct : eficienciaMediaPct;
    const faixaGrupo = avaliarFaixaEficiencia(
      faixasOperacional,
      eficienciaUsadaCalculoPct
    );
    const qtdComFaltaGrupo = Math.min(
      qtdNaoListados,
      nomesComFaltaExtra.size + Math.max(0, setor.faltasExtrasSemNome || 0)
    );
    const qtdElegiveisGrupo = anulouPorMinimo
      ? 0
      : zerarPorFaltaIndiv
        ? Math.max(0, qtdNaoListados - qtdComFaltaGrupo)
        : qtdNaoListados;
    const bonusGrupoPct =
      anulouPorMinimo || !aplicarBonusColab ? 0 : bonusAplicadoPct;
    const valorBonusUnitario = anulouPorMinimo
      ? 0
      : Number((faixaGrupo.premio * (bonusGrupoPct / 100)).toFixed(2));
    const premioFinalUnitario = anulouPorMinimo
      ? 0
      : Number((faixaGrupo.premio + valorBonusUnitario).toFixed(2));
    const premioFinalTotalGrupo = Number(
      (premioFinalUnitario * qtdElegiveisGrupo).toFixed(2)
    );

    resumoNaoListados = {
      qtdPessoas: qtdNaoListados,
      qtdComFalta: qtdComFaltaGrupo,
      qtdElegiveis: qtdElegiveisGrupo,
      horasNormais: horasNormaisGrupo,
      horasExtras: horasExtrasGrupo,
      horasDescForm: horasDescFormGrupo,
      horasDescManual: horasDescManualGrupo,
      horasAtestado: horasAtestadoGrupo,
      horasEfetivas: horasEfetivasGrupo,
      eficienciaMediaPct,
      eficienciaUsadaCalculoPct,
      faixaLabel: faixaGrupo.label,
      premioBaseUnitario: faixaGrupo.premio,
      bonusPct: bonusGrupoPct,
      valorBonusUnitario,
      premioFinalUnitario,
      premioFinalTotalGrupo,
      anulouPorSetor: anulouPorMinimo,
      motivoAnulacao: anulouPorMinimo
        ? `Trava do setor: ${motivoSetorAnulacao}`
        : undefined,
    };
  }

  const totalPremioColaboradoresListados = Number(
    detalhesFuncionarios
      .reduce((acc, d) => acc + d.premioFinalColaborador, 0)
      .toFixed(2)
  );
  const totalPremioColaboradoresSetor = Number(
    (
      totalPremioColaboradoresListados +
      (resumoNaoListados?.premioFinalTotalGrupo ?? 0)
    ).toFixed(2)
  );
  const qtdColaboradoresPagos =
    detalhesFuncionarios.filter((d) => d.premioFinalColaborador > 0).length +
    (resumoNaoListados && resumoNaoListados.premioFinalUnitario > 0
      ? resumoNaoListados.qtdElegiveis
      : 0);
  const qtdColaboradoresAnulados =
    detalhesFuncionarios.filter((d) => d.anulouColaborador).length +
    (resumoNaoListados
      ? resumoNaoListados.anulouPorSetor
        ? resumoNaoListados.qtdPessoas
        : zerarPorFaltaIndiv
          ? resumoNaoListados.qtdComFalta
          : 0
      : 0);

  return {
    setor,
    qtdFuncionarios,
    qtdNaoListados,
    qtdComFaltaTotal,
    totalHorasNormais,
    totalHorasFormulario: Number(totalHorasFormulario.toFixed(2)),
    totalHorasDescontosFormulario: Number(
      totalHorasDescontosFormulario.toFixed(2)
    ),
    totalHorasAtestado: Number(totalHorasAtestado.toFixed(2)),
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
    resumoNaoListados,
    totalPremioColaboradoresListados,
    totalPremioColaboradoresSetor,
    qtdColaboradoresPagos,
    qtdColaboradoresAnulados,
    totalRegistrosFormulario: apontamentos.length,
    totalRegistrosHoraExtra,
    totalRegistrosOcorrencias,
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
