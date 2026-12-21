import { NextResponse } from "next/server";
import { ensureSeeded, getSql, WORKSPACE_ID } from "@/lib/db";
import type { PPRDatabaseState } from "@/types/ppr";

export const dynamic = "force-dynamic";

interface PutWorkspaceBody {
  workspace?: Partial<PPRDatabaseState>;
  removedSetorIds?: string[];
}

export async function PUT(req: Request) {
  try {
    const body = (await req.json()) as PutWorkspaceBody;
    const ws = body?.workspace;

    if (!ws || !Array.isArray(ws.setores) || !ws.liderQualidade || !ws.liderGeral) {
      return NextResponse.json(
        { error: "Configuração do workspace inválida." },
        { status: 400 }
      );
    }

    const sql = getSql();
    await ensureSeeded(sql);

    const removedSetorIds = Array.isArray(body.removedSetorIds)
      ? body.removedSetorIds.filter((s) => typeof s === "string" && s.length > 0)
      : [];

    const stmts = [
      sql`
        UPDATE prr_workspace_state
        SET
          meta_portas_mes = ${Math.max(1, Number(ws.metaPortasMes) || 1800)},
          portas_produzidas_mes = ${Math.max(0, Number(ws.portasProduzidasMes ?? 0))},
          dias_uteis_mes = ${Math.max(1, Math.min(31, Number(ws.diasUteisMes) || 22))},
          horas_padrao_dia = ${Math.max(1, Math.min(24, Number(ws.horasPadraoDia) || 8))},
          horas_normais_por_func_mes = ${Math.max(1, Number(ws.horasNormaisPorFuncionarioMes) || 176)},
          contar_saida_em_atrasos = ${ws.contarSaidaEmAtrasos ?? true},
          peso_eficiencia_principal_pct = ${Number(ws.pesoEficienciaPrincipalPct) || 80},
          orcamento_indicadores_pct = ${Number(ws.orcamentoIndicadoresPct) || 100},
          faixas_producao_setor = ${JSON.stringify(ws.faixasProducaoSetor ?? [])}::jsonb,
          faixas_producao_geral = ${JSON.stringify(ws.faixasProducaoGeral ?? [])}::jsonb,
          fontes = ${JSON.stringify(ws.fontes ?? [])}::jsonb,
          lider_qualidade = ${JSON.stringify(ws.liderQualidade)}::jsonb,
          lider_geral = ${JSON.stringify(ws.liderGeral)}::jsonb,
          setores = ${JSON.stringify(ws.setores)}::jsonb,
          fechamentos = ${JSON.stringify(ws.fechamentos ?? [])}::jsonb,
          updated_at = NOW()
        WHERE id = ${WORKSPACE_ID}
      `,
    ];

    for (const setorId of removedSetorIds) {
      stmts.push(sql`DELETE FROM prr_funcionarios WHERE setor_id = ${setorId}`);
      stmts.push(sql`DELETE FROM prr_apontamentos WHERE setor_id = ${setorId}`);
    }

    await sql.transaction(stmts);

    return NextResponse.json({
      ok: true,
      serverUpdatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[PUT /api/workspace] erro:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Falha ao salvar configurações no banco.",
      },
      { status: 500 }
    );
  }
}
