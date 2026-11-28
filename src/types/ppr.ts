export interface FaixaEficiencia {
  eficiencia: number; // 72 a 93+ (80 = Meta Base R$ 900)
  premio: number;
  destaque?: boolean;
}

export type DirecaoMeta = "menor" | "maior";

export type OrigemDadosFonte =
  | "manual"
  | "formulario_he"
  | "formulario_atrasos"
  | "equipe_faltas";

export interface FonteMeta {
  id: string;
  nome: string;
  unidade: "%" | "pts" | "un";
  direcao: DirecaoMeta;
  minimoAceitavel: number; // Se não atingir, zera inclusive o valor da produção
  metaBonus: number; // Ao atingir, soma o bônus desta fonte
  bonusPct: number; // Peso individual (ex: 4%)
  origemDados: OrigemDadosFonte;
  fixa?: boolean;
}

export interface ValorFonteSetor {
  fonteId: string;
  valorManual: number;
  usarAutomatico: boolean;
}

export interface SetorLider {
  id: string;
  nome: string;
  liderNome: string;
  horasBaseCLT: number; // Padrão 220h (176h / 220h = 80%)
  horasNormaisPadrao: number; // Padrão 176h (22 dias úteis x 8h)
  valoresFontes: ValorFonteSetor[];
}

export interface FuncionarioSetor {
  id: string;
  setorId: string;
  nome: string;
  horasNormaisMes: number; // Ex: 176h
  horasDescontoManual: number; // Faltas ou descontos em horas no mês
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
  chegadaReal?: string; // HH:mm opcional (ex: "05:14" quando início era "05:00")
  lanche: boolean;
  observacao?: string;
}

export interface ResumoSetorFechamento {
  setorId: string;
  setorNome: string;
  liderNome: string;
  qtdFuncionarios: number;
  mediaHorasPorFunc: number;
  eficienciaPct: number;
  premioProducao: number;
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
  resumoSetores: ResumoSetorFechamento[];
}

export interface PPRDatabaseState {
  competenciaAtual: string;
  diasUteisMes: number; // Padrão 22 dias (base para % de atrasos)
  tetoBonusFontesPct: number; // Trava máxima de 20%
  faixasProducao: FaixaEficiencia[];
  fontes: FonteMeta[];
  setores: SetorLider[];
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
