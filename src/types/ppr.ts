export interface FaixaEficiencia {
  eficiencia: number; // 72 a 93+ (80 = Meta Base)
  premio: number;
  destaque?: boolean;
}

export type DirecaoMeta = "menor" | "maior";

export type OrigemDadosFonte =
  | "manual"
  | "qualidade_retrabalho"
  | "qualidade_quadros"
  | "qualidade_5s"
  | "formulario_he"
  | "formulario_atrasos"
  | "equipe_faltas";

export interface FonteMeta {
  id: string;
  nome: string;
  unidade: "%" | "pts" | "un";
  direcao: DirecaoMeta;
  minimoAceitavel: number; // Se não atingir, zera inclusive o valor principal
  metaBonus: number; // Ao atingir, soma o bônus desta fonte
  bonusPct: number; // Peso individual (limitado ao teto global de +20%)
  origemDados: OrigemDadosFonte;
  fixa?: boolean;
}

export interface ValorFonteSetor {
  fonteId: string;
  valorManual: number;
  usarAutomatico: boolean;
}

export interface AvaliacaoQualidadeSetor {
  retrabalhoPct: number;
  gestaoQuadrosPts: number;
  organizacao5sPts: number;
  observacao?: string;
}

export interface SetorLider {
  id: string;
  nome: string;
  liderNome: string;
  qtdEquipe: number; // Ex: 12, 16, 22, 12
  horasBaseCLT: number; // Padrão 220h (176h / 220h = 80%)
  horasNormaisPadrao: number; // Padrão 176h (22 dias úteis x 8h)
  faltasExtrasSemNome: number; // Faltas de pessoas não listadas nominalmente
  horasDescontoExtrasSemNome: number; // Horas descontadas da equipe geral
  avaliacaoQualidade: AvaliacaoQualidadeSetor;
  valoresFontes: ValorFonteSetor[];
}

export interface ConfigLiderQualidade {
  liderNome: string;
  setorNome: string;
  pesoRetrabalho: number; // 40%
  peso5S: number; // 35%
  pesoQuadros: number; // 25%
  reclamacaoClientePct: number; // Indicador externo anti-conflito
  auditoriasRncPct: number; // Cumprimento das avaliações semanais e RNCs
  faltasAtrasosPessoalPct: number; // Assiduidade do próprio líder da qualidade
  minProducaoFabricaPct: number;
  metaProducaoFabricaPct: number;
  bonusProducaoPct: number;
  minReclamacaoPct: number;
  metaReclamacaoPct: number;
  bonusReclamacaoPct: number;
  minAuditoriasPct: number;
  metaAuditoriasPct: number;
  bonusAuditoriasPct: number;
  minAssiduidadePct: number;
  metaAssiduidadePct: number;
  bonusAssiduidadePct: number;
}

export interface ConfigLiderGeral {
  liderNome: string;
  cargoNome: string;
}

export interface FuncionarioSetor {
  id: string;
  setorId: string;
  nome: string;
  horasNormaisMes: number; // Ex: 176h
  horasDescontoManual: number;
  teveFaltaInjustificada: boolean;
}

export interface ApontamentoFormularioHoras {
  id: string;
  competencia: string; // Ex: "2026-11"
  data: string; // YYYY-MM-DD
  setorId: string;
  funcionarioId?: string;
  funcionarioNome: string;
  autorizacaoLider: string;
  horaInicio: string; // HH:mm
  horaTermino: string; // HH:mm
  chegadaReal?: string; // HH:mm opcional (atraso)
  lanche: boolean;
  observacao?: string;
}

export interface ResumoLiderFechamento {
  id: string;
  perfil: "lider_geral" | "lider_qualidade" | "lider_setor";
  areaNome: string;
  liderNome: string;
  indicePrincipalPct: number;
  premioBase: number;
  bonusFontesPct: number;
  anulouPorMinimo: boolean;
  motivoAnulacao?: string;
  premioFinal: number;
}

export interface FechamentoMensal {
  id: string;
  competencia: string;
  fechadoEm: string;
  totalFolhaPPR: number;
  resumoLideres: ResumoLiderFechamento[];
}

export interface PPRDatabaseState {
  competenciaAtual: string;
  diasUteisMes: number;
  tetoBonusFontesPct: number; // Trava máxima de +20%
  faixasProducaoSetor: FaixaEficiencia[]; // Base 80% = R$ 900
  faixasProducaoGeral: FaixaEficiencia[]; // Base 80% = R$ 1.200 (Líder Geral)
  fontes: FonteMeta[];
  setores: SetorLider[];
  liderQualidade: ConfigLiderQualidade;
  liderGeral: ConfigLiderGeral;
  funcionarios: FuncionarioSetor[];
  apontamentos: ApontamentoFormularioHoras[];
  fechamentos: FechamentoMensal[];
}

export interface AvaliacaoFonteResultado {
  fonte: FonteMeta;
  valorApurado: number;
  usandoAutomatico: boolean;
  atingiuMinimo: boolean;
  atingiuMeta: boolean;
  bonusGanhoPct: number;
  status: "meta" | "minimo_ok" | "anulou";
}

export interface CalculoFuncionarioResumo {
  funcionario: FuncionarioSetor;
  horasNormais: number;
  horasFormulario: number;
  minutosAtrasoFormulario: number;
  horasDesconto: number;
  horasEfetivas: number;
  qtdRegistrosFormulario: number;
}

export interface ResultadoSetorLider {
  setor: SetorLider;
  qtdFuncionarios: number;
  qtdNaoListados: number;
  qtdComFaltaTotal: number;
  totalHorasNormais: number;
  totalHorasFormulario: number;
  totalHorasDescontos: number;
  totalHorasEfetivas: number;
  mediaHorasPorFunc: number;
  eficienciaPct: number;
  faixaAtingidaLabel: string;
  premioProducao: number;
  avaliacoesFontes: AvaliacaoFonteResultado[];
  somaBrutaBonusPct: number;
  bonusAplicadoPct: number;
  tetoAtingido: boolean;
  anulouPorMinimo: boolean;
  fontesQueAnularam: AvaliacaoFonteResultado[];
  valorBonusFontes: number;
  premioFinal: number;
  detalhesFuncionarios: CalculoFuncionarioResumo[];
  totalRegistrosFormulario: number;
  totalAtrasosFormulario: number;
}

export interface ResultadoLiderQualidade {
  config: ConfigLiderQualidade;
  mediaRetrabalhoSetores: number;
  media5SSetores: number;
  mediaQuadrosSetores: number;
  notaRetrabalhoEquiv: number;
  nota5SEquiv: number;
  notaQuadrosEquiv: number;
  indiceQualidadePct: number;
  faixaAtingidaLabel: string;
  premioBaseQualidade: number;
  producaoMediaFabricaPct: number;
  avaliacoesFontes: AvaliacaoFonteResultado[];
  somaBrutaBonusPct: number;
  bonusAplicadoPct: number;
  tetoAtingido: boolean;
  anulouPorMinimo: boolean;
  fontesQueAnularam: AvaliacaoFonteResultado[];
  valorBonusFontes: number;
  premioFinal: number;
}

export interface ResultadoLiderGeral {
  config: ConfigLiderGeral;
  totalFuncionariosPlanta: number;
  totalHorasNormaisPlanta: number;
  totalHorasFormularioPlanta: number;
  totalHorasDescontosPlanta: number;
  totalHorasEfetivasPlanta: number;
  mediaHorasPorFuncPlanta: number;
  eficienciaPlantaPct: number;
  faixaAtingidaLabel: string;
  premioProducao: number;
  avaliacoesFontes: AvaliacaoFonteResultado[];
  somaBrutaBonusPct: number;
  bonusAplicadoPct: number;
  tetoAtingido: boolean;
  anulouPorMinimo: boolean;
  fontesQueAnularam: AvaliacaoFonteResultado[];
  valorBonusFontes: number;
  premioFinal: number;
}
