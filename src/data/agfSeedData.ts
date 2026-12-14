import type {
  DirecaoMeta,
  FaixaEficiencia,
  FaixaPenalidadeIndicador,
  FonteMeta,
  PPRDatabaseState,
} from "@/types/ppr";

// Escala 22 Faixas — Líderes de Setor & Qualidade (80% = 100% da Meta de Portas = R$ 900, até R$ 2.600)
export const FAIXAS_PRODUCAO_LIDER_SETOR: FaixaEficiencia[] = [
  { eficiencia: 72, premio: 100 },
  { eficiencia: 73, premio: 200 },
  { eficiencia: 74, premio: 300 },
  { eficiencia: 75, premio: 400 },
  { eficiencia: 76, premio: 500 },
  { eficiencia: 77, premio: 600 },
  { eficiencia: 78, premio: 700 },
  { eficiencia: 79, premio: 800 },
  { eficiencia: 80, premio: 900, destaque: true },
  { eficiencia: 81, premio: 1031 },
  { eficiencia: 82, premio: 1162 },
  { eficiencia: 83, premio: 1293 },
  { eficiencia: 84, premio: 1424 },
  { eficiencia: 85, premio: 1555 },
  { eficiencia: 86, premio: 1686 },
  { eficiencia: 87, premio: 1817 },
  { eficiencia: 88, premio: 1948 },
  { eficiencia: 89, premio: 2079 },
  { eficiencia: 90, premio: 2210 },
  { eficiencia: 91, premio: 2341 },
  { eficiencia: 92, premio: 2472 },
  { eficiencia: 93, premio: 2600 },
];

// Escala 22 Faixas — Líder Geral Juceli (80% = 100% da Meta de Portas = R$ 1.200, até R$ 3.200)
export const FAIXAS_PRODUCAO_LIDER_GERAL: FaixaEficiencia[] = [
  { eficiencia: 72, premio: 150 },
  { eficiencia: 73, premio: 280 },
  { eficiencia: 74, premio: 410 },
  { eficiencia: 75, premio: 540 },
  { eficiencia: 76, premio: 670 },
  { eficiencia: 77, premio: 800 },
  { eficiencia: 78, premio: 930 },
  { eficiencia: 79, premio: 1060 },
  { eficiencia: 80, premio: 1200, destaque: true },
  { eficiencia: 81, premio: 1354 },
  { eficiencia: 82, premio: 1508 },
  { eficiencia: 83, premio: 1662 },
  { eficiencia: 84, premio: 1816 },
  { eficiencia: 85, premio: 1970 },
  { eficiencia: 86, premio: 2124 },
  { eficiencia: 87, premio: 2278 },
  { eficiencia: 88, premio: 2432 },
  { eficiencia: 89, premio: 2586 },
  { eficiencia: 90, premio: 2740 },
  { eficiencia: 91, premio: 2894 },
  { eficiencia: 92, premio: 3048 },
  { eficiencia: 93, premio: 3200 },
];

export const ESCALA_PENALIDADE_PADRAO_SETOR = [5, 7.5, 10, 15, 20] as const;
export const ESCALA_PENALIDADE_PADRAO_QUALIDADE = [5, 10, 15, 20, 25] as const;

function fmtValorFaixa(valor: number, unidade: "%" | "pts" | "un"): string {
  if (unidade === "pts" || unidade === "un") {
    const s = Number.isInteger(valor)
      ? String(valor)
      : valor.toFixed(1).replace(".", ",");
    return unidade === "pts" ? `${s} pts` : `${s} un`;
  }
  const s = Number.isInteger(valor)
    ? valor.toFixed(0)
    : valor.toFixed(2).replace(/0$/, "").replace(".", ",");
  return `${s}%`;
}

/**
 * Recalcula rótulos legíveis ("85 a 89 pts", "2,21% a 2,50%", "≤ 68 pts")
 * sempre que o usuário edita a meta ou algum limite de faixa.
 */
export function recalcularLabelsFaixasPenalidade(
  faixas: FaixaPenalidadeIndicador[],
  direcao: DirecaoMeta,
  metaAlvo: number,
  unidade: "%" | "pts" | "un"
): FaixaPenalidadeIndicador[] {
  const passo = unidade === "%" ? 0.01 : 1;
  return faixas.map((fx, idx) => {
    const anterior = idx === 0 ? metaAlvo : faixas[idx - 1]?.limite;
    if (fx.limite === null) {
      if (anterior === null || anterior === undefined) {
        return { ...fx, label: "Crítico" };
      }
      if (direcao === "maior") {
        const teto = Number((anterior - passo).toFixed(2));
        return {
          ...fx,
          label:
            unidade === "%"
              ? `< ${fmtValorFaixa(anterior, unidade)}`
              : `≤ ${fmtValorFaixa(teto, unidade)}`,
        };
      }
      return {
        ...fx,
        label: `> ${fmtValorFaixa(anterior, unidade)}`,
      };
    }

    if (direcao === "maior") {
      const sup =
        anterior !== null && anterior !== undefined
          ? Number((anterior - (unidade === "%" ? 0.1 : 1)).toFixed(2))
          : fx.limite;
      const de = Number.isInteger(fx.limite)
        ? String(fx.limite)
        : fx.limite.toFixed(1).replace(".", ",");
      return {
        ...fx,
        label: `${de} a ${fmtValorFaixa(sup, unidade)}`,
      };
    }

    const inf =
      anterior !== null && anterior !== undefined
        ? Number((anterior + passo).toFixed(2))
        : fx.limite;
    return {
      ...fx,
      label: `${fmtValorFaixa(inf, unidade)} a ${fmtValorFaixa(fx.limite, unidade)}`,
    };
  });
}

/**
 * Gera automaticamente uma escala progressiva de 5 faixas para novos indicadores
 * ou para restaurar padrões de indicadores legados.
 */
export function gerarFaixasPenalidadePadrao(
  direcao: DirecaoMeta,
  metaAlvo: number,
  unidade: "%" | "pts" | "un",
  penalidades: readonly number[] = ESCALA_PENALIDADE_PADRAO_SETOR
): FaixaPenalidadeIndicador[] {
  const basePasso =
    unidade === "pts"
      ? 5
      : unidade === "un"
        ? Math.max(1, Math.round(Math.max(1, metaAlvo) * 0.15))
        : metaAlvo <= 1
          ? 0.5
          : metaAlvo <= 3
            ? 0.4
            : Math.max(1, Number((metaAlvo * 0.05).toFixed(1)));

  const multiplicadores = [1, 2, 3, 4];
  const brutas: FaixaPenalidadeIndicador[] = multiplicadores.map((m, i) => {
    const raw =
      direcao === "maior"
        ? Math.max(0, metaAlvo - basePasso * m)
        : metaAlvo + basePasso * m;
    const limite =
      unidade === "pts" || unidade === "un"
        ? Math.round(raw)
        : Number(raw.toFixed(2));
    return {
      limite,
      penalidadePct: penalidades[i] ?? 20,
      label: "",
    };
  });

  brutas.push({
    limite: null,
    penalidadePct: penalidades[4] ?? 20,
    label: "",
  });

  return recalcularLabelsFaixasPenalidade(brutas, direcao, metaAlvo, unidade);
}

// Indicadores Complementares com Penalidade Progressiva (0% se bater a meta; -5% até -20% por indicador).
// Se o setor falhar criticamente em todos os 5 indicadores (5 × -20% = -100%), o prêmio é zerado (R$ 0,00).
export const FONTES_PADRAO_AGF: FonteMeta[] = [
  {
    id: "fonte_qualidade",
    nome: "Qualidade / Retrabalho",
    unidade: "%",
    direcao: "menor",
    metaAlvo: 2.2,
    penalidadePct: 20,
    faixasPenalidade: [
      { limite: 2.5, penalidadePct: 5, label: "2,21% a 2,50%" },
      { limite: 2.8, penalidadePct: 7.5, label: "2,51% a 2,80%" },
      { limite: 3.2, penalidadePct: 10, label: "2,81% a 3,20%" },
      { limite: 3.6, penalidadePct: 15, label: "3,21% a 3,60%" },
      { limite: null, penalidadePct: 20, label: "> 3,60%" },
    ],
    origemDados: "qualidade_retrabalho",
    fixa: true,
  },
  {
    id: "fonte_5s",
    nome: "Organização & 5S",
    unidade: "pts",
    direcao: "maior",
    metaAlvo: 90,
    penalidadePct: 20,
    faixasPenalidade: [
      { limite: 85, penalidadePct: 5, label: "85 a 89 pts" },
      { limite: 79, penalidadePct: 7.5, label: "79 a 84 pts" },
      { limite: 74, penalidadePct: 10, label: "74 a 78 pts" },
      { limite: 69, penalidadePct: 15, label: "69 a 73 pts" },
      { limite: null, penalidadePct: 20, label: "≤ 68 pts" },
    ],
    origemDados: "qualidade_5s",
    fixa: true,
  },
  {
    id: "fonte_quadros",
    nome: "Gestão de Quadros",
    unidade: "pts",
    direcao: "maior",
    metaAlvo: 90,
    penalidadePct: 20,
    faixasPenalidade: [
      { limite: 85, penalidadePct: 5, label: "85 a 89 pts" },
      { limite: 79, penalidadePct: 7.5, label: "79 a 84 pts" },
      { limite: 74, penalidadePct: 10, label: "74 a 78 pts" },
      { limite: 69, penalidadePct: 15, label: "69 a 73 pts" },
      { limite: null, penalidadePct: 20, label: "≤ 68 pts" },
    ],
    origemDados: "qualidade_quadros",
    fixa: true,
  },
  {
    id: "fonte_faltas",
    nome: "Faltas Injustificadas",
    unidade: "%",
    direcao: "menor",
    metaAlvo: 1.0,
    penalidadePct: 20,
    faixasPenalidade: [
      { limite: 2.0, penalidadePct: 5, label: "1,01% a 2,00%" },
      { limite: 3.5, penalidadePct: 7.5, label: "2,01% a 3,50%" },
      { limite: 5.0, penalidadePct: 10, label: "3,51% a 5,00%" },
      { limite: 7.0, penalidadePct: 15, label: "5,01% a 7,00%" },
      { limite: null, penalidadePct: 20, label: "> 7,00%" },
    ],
    origemDados: "equipe_faltas",
    fixa: true,
  },
  {
    id: "fonte_atrasos",
    nome: "Atrasos / Saídas",
    unidade: "%",
    direcao: "menor",
    metaAlvo: 1.5,
    penalidadePct: 20,
    faixasPenalidade: [
      { limite: 2.5, penalidadePct: 5, label: "1,51% a 2,50%" },
      { limite: 4.0, penalidadePct: 7.5, label: "2,51% a 4,00%" },
      { limite: 5.5, penalidadePct: 10, label: "4,01% a 5,50%" },
      { limite: 7.5, penalidadePct: 15, label: "5,51% a 7,50%" },
      { limite: null, penalidadePct: 20, label: "> 7,50%" },
    ],
    origemDados: "formulario_atrasos",
    fixa: true,
  },
];

// Escalas Progressivas da Qualidade — Gabriel (4 indicadores × até -25% = -100% teto)
export const FAIXAS_QUALIDADE_PRODUCAO: FaixaPenalidadeIndicador[] = [
  { limite: 78, penalidadePct: 5, label: "78% a 79,9%" },
  { limite: 76, penalidadePct: 10, label: "76% a 77,9%" },
  { limite: 74, penalidadePct: 15, label: "74% a 75,9%" },
  { limite: 72, penalidadePct: 20, label: "72% a 73,9%" },
  { limite: null, penalidadePct: 25, label: "< 72%" },
];

export const FAIXAS_QUALIDADE_RECLAMACAO: FaixaPenalidadeIndicador[] = [
  { limite: 0.8, penalidadePct: 5, label: "0,51% a 0,80%" },
  { limite: 1.1, penalidadePct: 10, label: "0,81% a 1,10%" },
  { limite: 1.5, penalidadePct: 15, label: "1,11% a 1,50%" },
  { limite: 2.0, penalidadePct: 20, label: "1,51% a 2,00%" },
  { limite: null, penalidadePct: 25, label: "> 2,00%" },
];

export const FAIXAS_QUALIDADE_AUDITORIAS: FaixaPenalidadeIndicador[] = [
  { limite: 95, penalidadePct: 5, label: "95% a 99%" },
  { limite: 90, penalidadePct: 10, label: "90% a 94%" },
  { limite: 85, penalidadePct: 15, label: "85% a 89%" },
  { limite: 80, penalidadePct: 20, label: "80% a 84%" },
  { limite: null, penalidadePct: 25, label: "< 80%" },
];

export const FAIXAS_QUALIDADE_ASSIDUIDADE: FaixaPenalidadeIndicador[] = [
  { limite: 1.0, penalidadePct: 5, label: "0,01% a 1,0%" },
  { limite: 2.0, penalidadePct: 10, label: "1,01% a 2,0%" },
  { limite: 3.5, penalidadePct: 15, label: "2,01% a 3,5%" },
  { limite: 5.0, penalidadePct: 20, label: "3,51% a 5,0%" },
  { limite: null, penalidadePct: 25, label: "> 5,0%" },
];

const valoresIniciaisAuto = () =>
  FONTES_PADRAO_AGF.map((f) => ({
    fonteId: f.id,
    valorManual: f.metaAlvo,
    usarAutomatico: f.origemDados !== "manual",
  }));

export const AGF_SEED_STATE: PPRDatabaseState = {
  competenciaAtual: "2026-12",
  metaPortasMes: 1800,
  portasProduzidasMes: 1850,
  diasUteisMes: 22,
  horasPadraoDia: 8,
  horasNormaisPorFuncionarioMes: 176,
  contarSaidaEmAtrasos: true,
  pesoEficienciaPrincipalPct: 80,
  orcamentoIndicadoresPct: 100,
  faixasProducaoSetor: FAIXAS_PRODUCAO_LIDER_SETOR,
  faixasProducaoGeral: FAIXAS_PRODUCAO_LIDER_GERAL,
  fontes: FONTES_PADRAO_AGF,
  liderQualidade: {
    liderNome: "Gabriel",
    setorNome: "Qualidade",
    pesoRetrabalho: 40,
    peso5S: 35,
    pesoQuadros: 25,
    reclamacaoClientePct: 0.35,
    auditoriasRncPct: 100,
    faltasAtrasosPessoalPct: 0,
    metaProducaoFabricaPct: 80,
    penalidadeProducaoPct: 25,
    faixasProducao: FAIXAS_QUALIDADE_PRODUCAO,
    metaReclamacaoPct: 0.5,
    penalidadeReclamacaoPct: 25,
    faixasReclamacao: FAIXAS_QUALIDADE_RECLAMACAO,
    metaAuditoriasPct: 100,
    penalidadeAuditoriasPct: 25,
    faixasAuditorias: FAIXAS_QUALIDADE_AUDITORIAS,
    metaAssiduidadePct: 0,
    penalidadeAssiduidadePct: 25,
    faixasAssiduidade: FAIXAS_QUALIDADE_ASSIDUIDADE,
  },
  liderGeral: {
    liderNome: "Juceli",
    cargoNome: "Líder Geral",
  },
  setores: [
    {
      id: "setor_expedicao",
      nome: "Expedição",
      liderNome: "Andreia",
      qtdEquipe: 12,
      usarProducaoFabrica: true,
      usarHorasExtrasManuais: false,
      horasExtrasManuaisMes: 0,
      faltasExtrasSemNome: 0,
      avaliacaoQualidade: {
        retrabalhoPct: 1.9,
        gestaoQuadrosPts: 94,
        organizacao5sPts: 93,
      },
      valoresFontes: valoresIniciaisAuto(),
    },
    {
      id: "setor_preparacao_uv",
      nome: "Preparação / Pintura UV / Recobrimento",
      liderNome: "Wilmar",
      qtdEquipe: 16,
      usarProducaoFabrica: true,
      usarHorasExtrasManuais: false,
      horasExtrasManuaisMes: 0,
      faltasExtrasSemNome: 0,
      avaliacaoQualidade: {
        retrabalhoPct: 2.1,
        gestaoQuadrosPts: 92,
        organizacao5sPts: 88, // Exemplo prático: abaixo de 90 no 5S -> demonstra desconto -5%
      },
      valoresFontes: valoresIniciaisAuto(),
    },
    {
      id: "setor_lustracao_pintura",
      nome: "Lustração / Pintura",
      liderNome: "Tatiane",
      qtdEquipe: 22,
      usarProducaoFabrica: true,
      usarHorasExtrasManuais: false,
      horasExtrasManuaisMes: 0,
      faltasExtrasSemNome: 0,
      avaliacaoQualidade: {
        retrabalhoPct: 2.15,
        gestaoQuadrosPts: 91,
        organizacao5sPts: 92,
      },
      valoresFontes: valoresIniciaisAuto(),
    },
    {
      id: "setor_almox_usinagem",
      nome: "Almoxarifado / Usinagem",
      liderNome: "Adriano",
      qtdEquipe: 12,
      usarProducaoFabrica: true,
      usarHorasExtrasManuais: false,
      horasExtrasManuaisMes: 0,
      faltasExtrasSemNome: 0,
      avaliacaoQualidade: {
        retrabalhoPct: 1.85,
        gestaoQuadrosPts: 95,
        organizacao5sPts: 94,
      },
      valoresFontes: valoresIniciaisAuto(),
    },
  ],
  funcionarios: [
    { id: "f_exp_1", setorId: "setor_expedicao", nome: "Andrio", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_exp_2", setorId: "setor_expedicao", nome: "Rafael", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_exp_3", setorId: "setor_expedicao", nome: "Fabio", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_exp_4", setorId: "setor_expedicao", nome: "Ketlin", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_exp_5", setorId: "setor_expedicao", nome: "Jackson", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_exp_6", setorId: "setor_expedicao", nome: "Eliane", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_exp_7", setorId: "setor_expedicao", nome: "Erico", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_pre_1", setorId: "setor_preparacao_uv", nome: "Fabio", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_pre_2", setorId: "setor_preparacao_uv", nome: "Wilmara", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_pre_3", setorId: "setor_preparacao_uv", nome: "Valcir", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_pre_4", setorId: "setor_preparacao_uv", nome: "Alain", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_pre_5", setorId: "setor_preparacao_uv", nome: "Domingo", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_pre_6", setorId: "setor_preparacao_uv", nome: "Lidio", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_pre_7", setorId: "setor_preparacao_uv", nome: "Kleiton", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_lus_1", setorId: "setor_lustracao_pintura", nome: "Camila", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_lus_2", setorId: "setor_lustracao_pintura", nome: "Rodrigo", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_lus_3", setorId: "setor_lustracao_pintura", nome: "Vanessa", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_lus_4", setorId: "setor_lustracao_pintura", nome: "Leandro", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_lus_5", setorId: "setor_lustracao_pintura", nome: "Simone", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_lus_6", setorId: "setor_lustracao_pintura", nome: "Diego", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_usi_1", setorId: "setor_almox_usinagem", nome: "Luiz", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_usi_2", setorId: "setor_almox_usinagem", nome: "Marvim", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_usi_3", setorId: "setor_almox_usinagem", nome: "Wesley", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_usi_4", setorId: "setor_almox_usinagem", nome: "Juliane", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_usi_5", setorId: "setor_almox_usinagem", nome: "Elizabety", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_usi_6", setorId: "setor_almox_usinagem", nome: "Edvando", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_usi_7", setorId: "setor_almox_usinagem", nome: "Katia", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_usi_8", setorId: "setor_almox_usinagem", nome: "Taís", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
    { id: "f_usi_9", setorId: "setor_almox_usinagem", nome: "Juali", horasNormaisMes: 176, horasDescontoManual: 0, teveFaltaInjustificada: false },
  ],
  apontamentos: [
    // Expedição (Andreia) — exemplo de lançamento diário de Horas Extras
    { id: "ap_1", competencia: "2026-12", data: "2026-12-05", setorId: "setor_expedicao", funcionarioId: "f_exp_1", funcionarioNome: "Andrio", tipo: "hora_extra", autorizacaoLider: "Andreia", horaInicio: "05:00", horaTermino: "12:00", lanche: false },
    { id: "ap_2", competencia: "2026-12", data: "2026-12-05", setorId: "setor_expedicao", funcionarioId: "f_exp_2", funcionarioNome: "Rafael", tipo: "hora_extra", autorizacaoLider: "Andreia", horaInicio: "05:00", horaTermino: "12:00", lanche: false },
    { id: "ap_3", competencia: "2026-12", data: "2026-12-05", setorId: "setor_expedicao", funcionarioId: "f_exp_3", funcionarioNome: "Fabio", tipo: "hora_extra", autorizacaoLider: "Andreia", horaInicio: "05:00", horaTermino: "12:00", lanche: false },
    // Preparação UV (Wilmar)
    { id: "ap_4", competencia: "2026-12", data: "2026-12-05", setorId: "setor_preparacao_uv", funcionarioId: "f_pre_1", funcionarioNome: "Fabio", tipo: "hora_extra", autorizacaoLider: "Wilmar", horaInicio: "05:00", horaTermino: "12:00", lanche: false },
    { id: "ap_5", competencia: "2026-12", data: "2026-12-05", setorId: "setor_preparacao_uv", funcionarioId: "f_pre_2", funcionarioNome: "Wilmara", tipo: "hora_extra", autorizacaoLider: "Wilmar", horaInicio: "05:00", horaTermino: "12:00", lanche: false },
  ],
  fechamentos: [],
};
