import { NextResponse } from "next/server";
import { ensureSeeded, getSql, mapFuncionarioRow } from "@/lib/db";
import type { FuncionarioSetor } from "@/types/ppr";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as { funcionario?: FuncionarioSetor };
    const f = body?.funcionario;

    if (!f?.id || !f?.setorId || !f?.nome?.trim()) {
      return NextResponse.json(
        { error: "Dados do funcionário incompletos." },
        { status: 400 }
      );
    }

    const sql = getSql();
    await ensureSeeded(sql);

    const rows = (await sql`
      INSERT INTO prr_funcionarios (
        id, setor_id, nome, horas_normais_mes, horas_desconto_manual, teve_falta_injustificada
      )
      VALUES (
        ${f.id},
        ${f.setorId},
        ${f.nome.trim()},
        ${Number.isFinite(Number(f.horasNormaisMes)) ? Number(f.horasNormaisMes) : 176},
        ${Number.isFinite(Number(f.horasDescontoManual)) ? Number(f.horasDescontoManual) : 0},
        ${Boolean(f.teveFaltaInjustificada)}
      )
      ON CONFLICT (id) DO UPDATE SET
        setor_id = EXCLUDED.setor_id,
        nome = EXCLUDED.nome,
        horas_normais_mes = EXCLUDED.horas_normais_mes,
        horas_desconto_manual = EXCLUDED.horas_desconto_manual,
        teve_falta_injustificada = EXCLUDED.teve_falta_injustificada,
        updated_at = NOW()
      RETURNING *
    `) as Array<Parameters<typeof mapFuncionarioRow>[0]>;

    return NextResponse.json(
      {
        funcionario: mapFuncionarioRow(rows[0]),
        serverUpdatedAt: new Date().toISOString(),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/funcionarios] erro:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Falha ao salvar funcionário no banco.",
      },
      { status: 500 }
    );
  }
}
