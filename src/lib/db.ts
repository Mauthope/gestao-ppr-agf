import { neon } from "@neondatabase/serverless";
import { AGF_SEED_STATE } from "@/data/agfSeedData";
import type {
  ApontamentoFormularioHoras,
  ConfigLiderGeral,
  ConfigLiderQualidade,
  FaixaEficiencia,
  FechamentoMensal,
  FonteMeta,
  FuncionarioSetor,
  ModoLancamentoHoras,
  PPRDatabaseState,
  SetorLider,
  TipoApontamentoHoras,
} from "@/types/ppr";

export const WORKSPACE_ID = "agf_default";

export const TIPOS_APONTAMENTO_VALIDOS = new Set<TipoApontamentoHoras>([
  "hora_extra",
  "atraso",
  "saida_expediente",
  "falta",
  "ausencia_nao_justificada",
  "suspensao",
  "atestado_horas",
  "atestado_dias",
]);

export const MODOS_LANCAMENTO_VALIDOS = new Set<ModoLancamentoHoras>([
  "horario",
  "dias",
  "horas",
  "ponto",
]);

export function getSql() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL não configurada. Configure a variável de ambiente do banco Neon Postgres."
    );
  }
  return neon(url);
}

type SqlClient = ReturnType<typeof getSql>;

interface WorkspaceRow {
  id: string;
  competencia_atual: string;
  meta_portas_mes: string | number;
  portas_produzidas_mes: string | number;
  dias_uteis_mes: string | number;
  horas_padrao_dia: string | number;
  horas_normais_por_func_mes: string | number;
  contar_saida_em_atrasos: boolean;
  peso_eficiencia_principal_pct: string | number;
  orcamento_indicadores_pct: string | number;
  faixas_producao_setor: FaixaEficiencia[];
  faixas_producao_geral: FaixaEficiencia[];
  fontes: FonteMeta[];
  lider_qualidade: ConfigLiderQualidade;
  lider_geral: ConfigLiderGeral;
  setores: SetorLider[];
  fechamentos: FechamentoMensal[];
  updated_at: string | Date;
}

interface FuncionarioRow {
  id: string;
  setor_id: string;
  nome: string;
  horas_normais_mes: string | number;
  horas_desconto_manual: string | number;
  teve_falta_injustificada: boolean;
}

interface ApontamentoRow {
  id: string;
  competencia: string;
  data: string;
  setor_id: string;
  funcionario_id: string | null;
  funcionario_nome: string;
  tipo: string;
  modo_lancamento: string;
  autorizacao_lider: string;
  hora_inicio: string;
  hora_termino: string;
  tem_intervalo: boolean | null;
  intervalo_inicio: string | null;
  intervalo_fim: string | null;
  descontar_jornada_normal: boolean | null;
  chegada_real: string | null;
  quantidade_dias: string | number | null;
  horas_por_dia: string | number | null;
  horas_informadas: string | number | null;
  lanche: boolean;
  observacao: string | null;
}

export function mapFuncionarioRow(row: FuncionarioRow): FuncionarioSetor {
  return {
    id: row.id,
    setorId: row.setor_id,
    nome: row.nome,
    horasNormaisMes: Number(row.horas_normais_mes),
    horasDescontoManual: Number(row.horas_desconto_manual),
    teveFaltaInjustificada: Boolean(row.teve_falta_injustificada),
  };
}

export function mapApontamentoRow(row: ApontamentoRow): ApontamentoFormularioHoras {
  const tipo = TIPOS_APONTAMENTO_VALIDOS.has(row.tipo as TipoApontamentoHoras)
    ? (row.tipo as TipoApontamentoHoras)
    : "hora_extra";
  const modoLancamento = MODOS_LANCAMENTO_VALIDOS.has(
    row.modo_lancamento as ModoLancamentoHoras
  )
    ? (row.modo_lancamento as ModoLancamentoHoras)
    : "horario";

  const out: ApontamentoFormularioHoras = {
    id: row.id,
    competencia: row.competencia,
    data: row.data,
    setorId: row.setor_id,
    funcionarioId: row.funcionario_id ?? undefined,
    funcionarioNome: row.funcionario_nome,
    tipo,
    modoLancamento,
    autorizacaoLider: row.autorizacao_lider,
    horaInicio: row.hora_inicio,
    horaTermino: row.hora_termino,
    lanche: Boolean(row.lanche),
  };

  if (row.tem_intervalo) out.temIntervalo = true;
  if (row.intervalo_inicio) out.horaSaidaIntervalo = row.intervalo_inicio;
  if (row.intervalo_fim) out.horaRetornoIntervalo = row.intervalo_fim;
  if (typeof row.descontar_jornada_normal === "boolean") {
    out.descontarJornadaNormal = row.descontar_jornada_normal;
  }
  if (row.chegada_real) out.chegadaReal = row.chegada_real;
  if (row.quantidade_dias !== null && row.quantidade_dias !== undefined) {
    out.quantidadeDias = Number(row.quantidade_dias);
  }
  if (row.horas_por_dia !== null && row.horas_por_dia !== undefined) {
    out.horasPorDia = Number(row.horas_por_dia);
  }
  if (row.horas_informadas !== null && row.horas_informadas !== undefined) {
    out.horasInformadas = Number(row.horas_informadas);
  }
  if (row.observacao) out.observacao = row.observacao;

  return out;
}

export function sanitizarTipo(tipo: unknown): TipoApontamentoHoras {
  if (typeof tipo === "string" && TIPOS_APONTAMENTO_VALIDOS.has(tipo as TipoApontamentoHoras)) {
    return tipo as TipoApontamentoHoras;
  }
  return "hora_extra";
}

export function sanitizarModo(modo: unknown): ModoLancamentoHoras {
  if (typeof modo === "string" && MODOS_LANCAMENTO_VALIDOS.has(modo as ModoLancamentoHoras)) {
    return modo as ModoLancamentoHoras;
  }
  return "horario";
}

export function parseNullableNumber(val: unknown): number | null {
  if (val === null || val === undefined || val === "") return null;
  const num = Number(val);
  return Number.isFinite(num) ? num : null;
}

function buildSeedStatements(sql: SqlClient, onlyIfMissing: boolean) {
  const s = AGF_SEED_STATE;

  const funcStmts = s.funcionarios.map((f) =>
    onlyIfMissing
      ? sql`
          INSERT INTO prr_funcionarios (
            id, setor_id, nome, horas_normais_mes, horas_desconto_manual, teve_falta_injustificada
          )
          SELECT ${f.id}, ${f.setorId}, ${f.nome}, ${f.horasNormaisMes}, ${f.horasDescontoManual}, ${f.teveFaltaInjustificada}
          WHERE NOT EXISTS (SELECT 1 FROM prr_workspace_state WHERE id = ${WORKSPACE_ID})
          ON CONFLICT (id) DO NOTHING
        `
      : sql`
          INSERT INTO prr_funcionarios (
            id, setor_id, nome, horas_normais_mes, horas_desconto_manual, teve_falta_injustificada
          )
          VALUES (${f.id}, ${f.setorId}, ${f.nome}, ${f.horasNormaisMes}, ${f.horasDescontoManual}, ${f.teveFaltaInjustificada})
        `
  );

  const apStmts = s.apontamentos.map((ap) => {
    const tipo = sanitizarTipo(ap.tipo);
    const modo = sanitizarModo(ap.modoLancamento);
    return onlyIfMissing
      ? sql`
          INSERT INTO prr_apontamentos (
            id, competencia, data, setor_id, funcionario_id, funcionario_nome,
            tipo, modo_lancamento, autorizacao_lider, hora_inicio, hora_termino,
            chegada_real, quantidade_dias, horas_por_dia, horas_informadas, lanche, observacao
          )
          SELECT
            ${ap.id}, ${ap.competencia}, ${ap.data}, ${ap.setorId},
            ${ap.funcionarioId ?? null}, ${ap.funcionarioNome},
            ${tipo}, ${modo}, ${ap.autorizacaoLider}, ${ap.horaInicio}, ${ap.horaTermino},
            ${ap.chegadaReal ?? null}, ${ap.quantidadeDias ?? null},
            ${ap.horasPorDia ?? null}, ${ap.horasInformadas ?? null},
            ${Boolean(ap.lanche)}, ${ap.observacao ?? null}
          WHERE NOT EXISTS (SELECT 1 FROM prr_workspace_state WHERE id = ${WORKSPACE_ID})
          ON CONFLICT (id) DO NOTHING
        `
      : sql`
          INSERT INTO prr_apontamentos (
            id, competencia, data, setor_id, funcionario_id, funcionario_nome,
            tipo, modo_lancamento, autorizacao_lider, hora_inicio, hora_termino,
            chegada_real, quantidade_dias, horas_por_dia, horas_informadas, lanche, observacao
          )
          VALUES (
            ${ap.id}, ${ap.competencia}, ${ap.data}, ${ap.setorId},
            ${ap.funcionarioId ?? null}, ${ap.funcionarioNome},
            ${tipo}, ${modo}, ${ap.autorizacaoLider}, ${ap.horaInicio}, ${ap.horaTermino},
            ${ap.chegadaReal ?? null}, ${ap.quantidadeDias ?? null},
            ${ap.horasPorDia ?? null}, ${ap.horasInformadas ?? null},
            ${Boolean(ap.lanche)}, ${ap.observacao ?? null}
          )
        `;
  });

  const wsStmt = sql`
    INSERT INTO prr_workspace_state (
      id, competencia_atual, meta_portas_mes, portas_produzidas_mes,
      dias_uteis_mes, horas_padrao_dia, horas_normais_por_func_mes,
      contar_saida_em_atrasos, peso_eficiencia_principal_pct, orcamento_indicadores_pct,
      faixas_producao_setor, faixas_producao_geral, fontes,
      lider_qualidade, lider_geral, setores, fechamentos
    )
    VALUES (
      ${WORKSPACE_ID},
      ${s.competenciaAtual},
      ${s.metaPortasMes},
      ${s.portasProduzidasMes},
      ${s.diasUteisMes},
      ${s.horasPadraoDia},
      ${s.horasNormaisPorFuncionarioMes},
      ${s.contarSaidaEmAtrasos ?? true},
      ${s.pesoEficienciaPrincipalPct},
      ${s.orcamentoIndicadoresPct},
      ${JSON.stringify(s.faixasProducaoSetor)}::jsonb,
      ${JSON.stringify(s.faixasProducaoGeral)}::jsonb,
      ${JSON.stringify(s.fontes)}::jsonb,
      ${JSON.stringify(s.liderQualidade)}::jsonb,
      ${JSON.stringify(s.liderGeral)}::jsonb,
      ${JSON.stringify(s.setores)}::jsonb,
      ${JSON.stringify(s.fechamentos)}::jsonb
    )
    ON CONFLICT (id) DO NOTHING
  `;

  return [...funcStmts, ...apStmts, wsStmt];
}

export async function ensureSeeded(sql: SqlClient): Promise<void> {
  const existing = (await sql`
    SELECT id FROM prr_workspace_state WHERE id = ${WORKSPACE_ID} LIMIT 1
  `) as Array<{ id: string }>;

  if (existing.length > 0) return;

  await sql.transaction(buildSeedStatements(sql, true));
}

export async function resetDatabaseToSeed(sql: SqlClient): Promise<void> {
  await sql.transaction([
    sql`DELETE FROM prr_apontamentos`,
    sql`DELETE FROM prr_funcionarios`,
    sql`DELETE FROM prr_workspace_state WHERE id = ${WORKSPACE_ID}`,
    ...buildSeedStatements(sql, false),
  ]);
}

export async function loadFullState(sql: SqlClient): Promise<{
  state: PPRDatabaseState;
  serverUpdatedAt: string;
}> {
  await ensureSeeded(sql);

  const [wsRows, funcRows, apRows] = await Promise.all([
    sql`SELECT * FROM prr_workspace_state WHERE id = ${WORKSPACE_ID} LIMIT 1`,
    sql`SELECT * FROM prr_funcionarios ORDER BY setor_id ASC, nome ASC`,
    sql`SELECT * FROM prr_apontamentos ORDER BY data DESC, created_at DESC`,
  ]);

  const ws = (wsRows as WorkspaceRow[])[0];
  if (!ws) {
    throw new Error("Estado principal não encontrado após inicialização.");
  }

  const state: PPRDatabaseState = {
    competenciaAtual: ws.competencia_atual,
    metaPortasMes: Number(ws.meta_portas_mes),
    portasProduzidasMes: Number(ws.portas_produzidas_mes),
    diasUteisMes: Number(ws.dias_uteis_mes),
    horasPadraoDia: Number(ws.horas_padrao_dia),
    horasNormaisPorFuncionarioMes: Number(ws.horas_normais_por_func_mes),
    contarSaidaEmAtrasos: Boolean(ws.contar_saida_em_atrasos),
    pesoEficienciaPrincipalPct: Number(ws.peso_eficiencia_principal_pct),
    orcamentoIndicadoresPct: Number(ws.orcamento_indicadores_pct),
    faixasProducaoSetor: ws.faixas_producao_setor ?? AGF_SEED_STATE.faixasProducaoSetor,
    faixasProducaoGeral: ws.faixas_producao_geral ?? AGF_SEED_STATE.faixasProducaoGeral,
    fontes: ws.fontes ?? AGF_SEED_STATE.fontes,
    liderQualidade: ws.lider_qualidade ?? AGF_SEED_STATE.liderQualidade,
    liderGeral: ws.lider_geral ?? AGF_SEED_STATE.liderGeral,
    setores: ws.setores ?? AGF_SEED_STATE.setores,
    funcionarios: (funcRows as FuncionarioRow[]).map(mapFuncionarioRow),
    apontamentos: (apRows as ApontamentoRow[]).map(mapApontamentoRow),
    fechamentos: ws.fechamentos ?? [],
  };

  return {
    state,
    serverUpdatedAt: new Date().toISOString(),
  };
}
