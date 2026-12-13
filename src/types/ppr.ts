export interface FaixaEficiencia {
  eficiencia: number; // 72 a 93+ (80 = Meta Base = 100% da meta de portas)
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
  metaAlvo: number; // Se atingir a meta = 0% de perda (mantém 100% do prêmio)
  penalidadePct: number; // Se NÃO atingir a meta = perde -X% do valor do PPR
  origemDados: OrigemDadosFonte;
  fixa?: boolean;
  // Campos legados opcionais para migração automática de dados antigos
  minimoAceitavel?: number;
  metaBonus?: number;
  bonusPct?: number;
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
  horasNormaisPadrao?: number; // Legado/opcional por setor
  horasBaseCLT?: number; // Legado
  usarProducaoFabrica: boolean; // Padrão true (usa metaPortasMes e portasProduzidasMes)
  metaPortasSetor?: number; // Opcional se usarProducaoFabrica === false
  portasProduzidasSetor?: number; // Opcional se usarProducaoFabrica === false
  usarHorasExtrasManuais: boolean; // Padrão false (soma do diário); se true usa horasExtrasManuaisMes
  horasExtrasManuaisMes: number; // Lançamento rápido do total de HE do setor no mês
  faltasExtrasSemNome: number; // Qtd pessoas com falta injustificada lançada rápido
  horasDescontoExtrasSemNome?: number;
  avaliacaoQualidade: AvaliacaoQualidadeSetor;
  valoresFontes: ValorFonteSetor[];
}

export interface ConfigLiderQualidade {
  liderNome: string;
  setorNome: string;
  pesoRetrabalho: number; // 40%
  peso5S: number; // 35%
  pesoQuadros: number; // 25%
  reclamacaoClientePct: number;
  auditoriasRncPct: number;
  faltasAtrasosPessoalPct: number;
  metaProducaoFabricaPct: number; // Padrão 80% (100% da meta líquida de portas)
  penalidadeProducaoPct: number; // Padrão 5%
  metaReclamacaoPct: number; // Padrão <= 0.5%
  penalidadeReclamacaoPct: number; // Padrão 5%
  metaAuditoriasPct: number; // Padrão >= 100%
  penalidadeAuditoriasPct: number; // Padrão 5%
  metaAssiduidadePct: number; // Padrão <= 0%
  penalidadeAssiduidadePct: number; // Padrão 5%
}

export interface ConfigLiderGeral {
  liderNome: string;
  cargoNome: string;
}

export interface FuncionarioSetor {
  id: string;
  setorId: string;
  nome: string;
  horasNormaisMes: number;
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
  tipo?: TipoApontamentoHoras;
  modoLancamento?: ModoLancamentoHoras;
  autorizacaoLider: string;
  horaInicio: string; // HH:mm
  horaTermino: string; // HH:mm
  quantidadeDias?: number;
  horasPorDia?: number;
  horasInformadas?: number;
  chegadaReal?: string;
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
  penalidadeIndicadoresPct: number;
  valorPenalidadeIndicadores: number;
  premioFinal: number;
}

export interface FechamentoMensal {
  id: string;
  competencia: string;
  fechadoEm: string;
  metaPortasMes: number;
  portasProduzidasMes: number;
  totalFolhaPPR: number;
  resumoLideres: ResumoLiderFechamento[];
}

export interface PPRDatabaseState {
  competenciaAtual: string;
  metaPortasMes: number; // Padrão 1800 portas (100% editável)
  portasProduzidasMes: number; // Padrão 1850 portas (100% editável)
  diasUteisMes: number; // Padrão 22 dias
  horasPadraoDia: number; // Padrão 8h/dia
  horasNormaisPorFuncionarioMes: number; // Ex: 176h (22x8) ou editável direto (ex: 100h)
  contarSaidaEmAtrasos?: boolean; // Padrão true
  pesoEficienciaPrincipalPct: number; // 80% (Produção de Portas - Penalidade HE)
  orcamentoIndicadoresPct: number; // 20% (Soma das penalidades máximas dos indicadores = 80% + 20% = 100%)
  faixasProducaoSetor: FaixaEficiencia[]; // 80% = R$ 900
  faixasProducaoGeral: FaixaEficiencia[]; // 80% = R$ 1.200
  fontes: FonteMeta[]; // Indicadores dos 20%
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
  atingiuMeta: boolean;
  penalidadeBrutaPct: number; // 0 se bateu meta, senão fonte.penalidadePct
  penalidadeAplicadaPct: number; // Ajustada caso a soma ultrapasse orcamentoIndicadoresPct
  valorPenalidadeReais: number; // Desconto exato em R$ no prêmio base
  status: "ok" | "penalizado";
}

export interface FunilPortasResumo {
  metaPortas: number; // Equivale a 80% da capacidade máxima
  capacidadeMaximaPortas: number; // Equivale a 100% da capacidade (metaPortas / 0.80)
  portasProduzidas: number;
  capacidadeBrutaPct: number; // (portasProduzidas / capacidadeMaximaPortas) * 100, travado em 100%
  qtdFuncionarios: number;
  horasNormaisPorFunc: number;
  horasNormaisTotais: number;
  ritmoPadraoPortasPorHora: number;
  horasExtrasDiario: number;
  horasExtrasConsideradas: number;
  usandoHorasExtrasManuais: boolean;
  portasPenalidadeHE: number;
  portasLiquidasPPR: number;
  eficienciaEscalaAgfPct: number; // (portasLiquidasPPR / capacidadeMaximaPortas) * 100, travado em 100% (Meta = 80%)
}

export interface ResultadoSetorLider {
  setor: SetorLider;
  funil: FunilPortasResumo;
  qtdFuncionarios: number;
  qtdComFaltaTotal: number;
  totalHorasExtrasDiario: number;
  totalHorasAusenciasDiario: number;
  totalHorasAtestadoDiario: number;
  totalAtrasosDiario: number;
  totalRegistrosDiario: number;
  eficienciaPct: number; // Igual a funil.eficienciaEscalaAgfPct
  faixaAtingidaLabel: string;
  premioBaseProducao: number;
  avaliacoesFontes: AvaliacaoFonteResultado[];
  somaBrutaPenalidadePct: number;
  penalidadeAplicadaPct: number;
  tetoPenalidadeAtingido: boolean;
  valorPenalidadeIndicadores: number;
  premioFinal: number;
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
  eficienciaLiquidaPlantaPct: number;
  avaliacoesFontes: AvaliacaoFonteResultado[];
  somaBrutaPenalidadePct: number;
  penalidadeAplicadaPct: number;
  tetoPenalidadeAtingido: boolean;
  valorPenalidadeIndicadores: number;
  premioFinal: number;
}

export interface ResultadoLiderGeral {
  config: ConfigLiderGeral;
  funilPlanta: FunilPortasResumo;
  eficienciaPlantaPct: number;
  faixaAtingidaLabel: string;
  premioBaseProducao: number;
  avaliacoesFontes: AvaliacaoFonteResultado[];
  somaBrutaPenalidadePct: number;
  penalidadeAplicadaPct: number;
  tetoPenalidadeAtingido: boolean;
  valorPenalidadeIndicadores: number;
  premioFinal: number;
}
