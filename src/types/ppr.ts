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

export type NivelSeveridadePenalidade =
  | "ok"
  | "leve"
  | "moderado"
  | "atencao"
  | "grave"
  | "critico";

export type NivelBonusIndicador =
  | "neutro"
  | "bom"
  | "otimo"
  | "destaque"
  | "excelente"
  | "maximo";

export interface FaixaPenalidadeIndicador {
  /**
   * Limite da faixa:
   * - Para direcao "maior" (ex: 5S >= 90): valorApurado >= limite entra nesta faixa.
   * - Para direcao "menor" (ex: Retrabalho <= 2,2%): valorApurado <= limite entra nesta faixa.
   * - null representa a faixa crítica final (pior cenário, ex: <= 68 pts ou > 3,60%).
   */
  limite: number | null;
  penalidadePct: number; // Ex: 5, 7.5, 10, 15, 20 (ou 5, 10, 15, 20, 25 na Qualidade)
  label: string; // Ex: "85 a 89 pts" ou "≤ 68 pts"
}

export interface FaixaBonusIndicador {
  /**
   * Limite da faixa de aumento progressivo (ordenada do mais próximo da meta até o topo):
   * - Para direcao "maior" (ex: 5S meta 90): valorApurado > metaAlvo e <= limite entra nesta faixa.
   * - Para direcao "menor" (ex: Retrabalho meta 2,2%): valorApurado < metaAlvo e >= limite entra nesta faixa.
   * - null representa a faixa máxima final (excelência total, ex: 99 a 100 pts ou <= 0,39%).
   */
  limite: number | null;
  bonusPct: number; // Ex: 5, 7.5, 10, 15, 20 (ou 5, 10, 15, 20, 25 na Qualidade)
  label: string;
}

export interface FonteMeta {
  id: string;
  nome: string;
  unidade: "%" | "pts" | "un";
  direcao: DirecaoMeta;
  metaAlvo: number; // Na meta exata = 0% de variação (mantém 100% do prêmio)
  penalidadePct: number; // Penalidade máxima (faixa crítica) — ex: 20% por indicador
  faixasPenalidade?: FaixaPenalidadeIndicador[]; // Escala progressiva ordenada da perda leve até crítica
  bonusPct?: number; // Bônus máximo (faixa máxima) — ex: 20% por indicador
  faixasBonus?: FaixaBonusIndicador[]; // Escala progressiva ordenada do bônus inicial até o máximo
  origemDados: OrigemDadosFonte;
  fixa?: boolean;
  // Campos legados opcionais para migração automática de dados antigos
  minimoAceitavel?: number;
  metaBonus?: number;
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
  penalidadeProducaoPct: number; // Teto desconto do indicador (padrão 25% na faixa crítica)
  faixasProducao?: FaixaPenalidadeIndicador[];
  bonusProducaoPct?: number; // Teto bônus do indicador (padrão 25%)
  faixasBonusProducao?: FaixaBonusIndicador[];
  metaReclamacaoPct: number; // Padrão <= 0.5%
  penalidadeReclamacaoPct: number; // Teto desconto do indicador (padrão 25%)
  faixasReclamacao?: FaixaPenalidadeIndicador[];
  bonusReclamacaoPct?: number;
  faixasBonusReclamacao?: FaixaBonusIndicador[];
  metaAuditoriasPct: number; // Padrão 90%
  penalidadeAuditoriasPct: number; // Teto desconto do indicador (padrão 25%)
  faixasAuditorias?: FaixaPenalidadeIndicador[];
  bonusAuditoriasPct?: number;
  faixasBonusAuditorias?: FaixaBonusIndicador[];
  metaAssiduidadePct: number; // Padrão 1.0%
  penalidadeAssiduidadePct: number; // Teto desconto do indicador (padrão 25%)
  faixasAssiduidade?: FaixaPenalidadeIndicador[];
  bonusAssiduidadePct?: number;
  faixasBonusAssiduidade?: FaixaBonusIndicador[];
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
  | "ausencia_nao_justificada"
  | "suspensao"
  | "atestado_horas"
  | "atestado_dias";

export type ModoLancamentoHoras = "horario" | "dias" | "horas" | "ponto";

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
  horaInicio: string; // HH:mm (Entrada 1)
  horaTermino: string; // HH:mm (Saída 2 / Final)
  temIntervalo?: boolean; // Se true, usa 2 períodos (horaInicio→horaSaidaIntervalo e horaRetornoIntervalo→horaTermino)
  horaSaidaIntervalo?: string; // HH:mm (Saída 1 / Início do intervalo)
  horaRetornoIntervalo?: string; // HH:mm (Entrada 2 / Fim do intervalo)
  descontarJornadaNormal?: boolean; // Null/undefined = true em dias úteis, false em sáb/dom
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
  bonusIndicadoresPct?: number;
  valorBonusIndicadores?: number;
  saldoIndicadoresPct?: number;
  valorSaldoIndicadores?: number;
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
  orcamentoIndicadoresPct: number; // Teto global de desconto dos indicadores (100% na escala progressiva)
  faixasProducaoSetor: FaixaEficiencia[]; // 80% = R$ 900
  faixasProducaoGeral: FaixaEficiencia[]; // 80% = R$ 1.200
  fontes: FonteMeta[]; // Indicadores com penalidade progressiva (0% a -20% cada)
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
  faixaAtingidaLabel: string; // Ex: "Na meta (0%)", "85 a 89 pts", "99 a 100 pts"
  nivelSeveridade: NivelSeveridadePenalidade;
  nivelBonus: NivelBonusIndicador;
  penalidadeBrutaPct: number; // 0 se bateu/superou meta, ou faixa de desconto (-5%..-20%)
  penalidadeAplicadaPct: number; // Ajustada caso a soma ultrapasse teto global (100%)
  valorPenalidadeReais: number; // Desconto exato em R$ no prêmio base
  bonusBrutoPct: number; // 0 se não superou meta, ou faixa de bônus (+5%..+20%)
  bonusAplicadoPct: number; // Ajustado caso a soma ultrapasse teto global (+100%)
  valorBonusReais: number; // Acréscimo exato em R$ no prêmio base
  variacaoLiquidaPct: number; // +bonusAplicadoPct | -penalidadeAplicadaPct | 0
  valorVariacaoLiquidaReais: number; // +valorBonusReais | -valorPenalidadeReais | 0
  status: "bonificado" | "ok" | "penalizado";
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
  somaBrutaBonusPct: number;
  bonusAplicadoPct: number;
  tetoBonusAtingido: boolean;
  valorBonusIndicadores: number;
  saldoIndicadoresPct: number;
  valorSaldoIndicadores: number;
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
  somaBrutaBonusPct: number;
  bonusAplicadoPct: number;
  tetoBonusAtingido: boolean;
  valorBonusIndicadores: number;
  saldoIndicadoresPct: number;
  valorSaldoIndicadores: number;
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
  somaBrutaBonusPct: number;
  bonusAplicadoPct: number;
  tetoBonusAtingido: boolean;
  valorBonusIndicadores: number;
  saldoIndicadoresPct: number;
  valorSaldoIndicadores: number;
  premioFinal: number;
}
