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

export type TipoApontamentoHoras =
  | "hora_extra"
  | "atraso"
  | "saida_expediente"
  | "falta"
  | "atestado_horas"
  | "atestado_dias";

export type ModoLancamentoHoras = "horario" | "dias" | "horas";

export interface ApontamentoFormularioHoras {
  id: string;
  competencia: string; // Ex: "2026-11"
  data: string; // YYYY-MM-DD
  setorId: string;
  funcionarioId?: string;
  funcionarioNome: string;
  tipo?: TipoApontamentoHoras; // Default "hora_extra" para retrocompatibilidade
  modoLancamento?: ModoLancamentoHoras; // Default "horario"
  autorizacaoLider: string;
  horaInicio: string; // HH:mm
  horaTermino: string; // HH:mm
  quantidadeDias?: number; // Usado em Atestado (Dias) ou Falta em dias
  horasPorDia?: number; // Padrão 8h/dia quando lançado em dias
  horasInformadas?: number; // Entrada direta em horas (opcional)
  chegadaReal?: string; // Campo legado opcional (migrado para horaInicio real)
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

export type BaseEficienciaColaborador = "individual" | "setor";

export interface PPRDatabaseState {
  competenciaAtual: string;
  diasUteisMes: number;
  horasPadraoDia?: number; // Padrão 8h por dia útil (176h / 22d)
  descontarAtestadoNaProducao?: boolean; // Padrão true (desconta da produção sem contar na trava de faltas)
  contarSaidaEmAtrasos?: boolean; // Padrão true (saída no expediente pontua em Atrasos %)
  baseEficienciaColaborador?: BaseEficienciaColaborador; // Padrão "individual" (Horas Efetivas / 220h)
  aplicarBonusSetorColaborador?: boolean; // Padrão true (aplica bônus/trava do setor até +20%)
  zerarColaboradorPorFaltaIndividual?: boolean; // Padrão true (falta injustificada individual zera o prêmio do colaborador)
  tetoBonusFontesPct: number; // Trava máxima de +20%
  faixasProducaoOperacional?: FaixaEficiencia[]; // Base 80% = R$ 450 (72% = R$ 50 até 93%+ = R$ 1.100)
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

export interface DetalheNotaBonus {
  fonteId: string;
  fonteNome: string;
  unidade: FonteMeta["unidade"];
  direcao: DirecaoMeta;
  valorApurado: number;
  minimoAceitavel: number;
  metaBonus: number;
  pesoMaximoPct: number;
  status: AvaliacaoFonteResultado["status"];
  bonusNominalPct: number;
  valorNominalReais: number;
  bonusEfetivoPct: number;
  valorEfetivoReais: number;
}

export interface CalculoFuncionarioResumo {
  funcionario: FuncionarioSetor;
  horasNormais: number;
  horasFormulario: number; // Horas Extras
  horasDescontoFormulario: number; // Descontos vindos do Passo 1
  horasAtestado: number; // Total horas de atestado médico (justificadas)
  minutosAtrasoFormulario: number;
  qtdAtrasosSaidas: number;
  qtdFaltasInjustificadasForm: number;
  horasDesconto: number; // Passo 1 + ajuste manual
  horasEfetivas: number;
  qtdRegistrosFormulario: number;
  eficienciaIndividualPct: number;
  eficienciaUsadaCalculoPct: number;
  faixaColaboradorLabel: string;
  premioBaseColaborador: number;
  bonusColaboradorPct: number;
  valorBonusColaborador: number;
  teveFaltaIndividual: boolean;
  anulouColaborador: boolean;
  motivoAnulacaoColaborador?: string;
  premioFinalColaborador: number;
}

export interface ResumoNaoListadosSetor {
  qtdPessoas: number;
  qtdComFalta: number;
  qtdElegiveis: number;
  horasNormais: number;
  horasExtras: number;
  horasDescForm: number;
  horasDescManual: number;
  horasAtestado: number;
  horasEfetivas: number;
  eficienciaMediaPct: number;
  eficienciaUsadaCalculoPct: number;
  faixaLabel: string;
  premioBaseUnitario: number;
  bonusPct: number;
  valorBonusUnitario: number;
  premioFinalUnitario: number;
  premioFinalTotalGrupo: number;
  anulouPorSetor: boolean;
  motivoAnulacao?: string;
}

export interface ResultadoSetorLider {
  setor: SetorLider;
  qtdFuncionarios: number;
  qtdNaoListados: number;
  qtdComFaltaTotal: number;
  totalHorasNormais: number;
  totalHorasFormulario: number; // Total de Horas Extras
  totalHorasDescontosFormulario: number; // Total descontado via Passo 1
  totalHorasAtestado: number; // Total de horas de Atestado Médico
  totalHorasDescontos: number; // Total geral descontado na produção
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
  resumoNaoListados: ResumoNaoListadosSetor | null;
  totalPremioColaboradoresListados: number;
  totalPremioColaboradoresSetor: number;
  qtdColaboradoresPagos: number;
  qtdColaboradoresAnulados: number;
  totalRegistrosFormulario: number;
  totalRegistrosHoraExtra: number;
  totalRegistrosOcorrencias: number;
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
