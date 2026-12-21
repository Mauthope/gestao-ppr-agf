import { NextResponse } from "next/server";
import { getSql, mapFuncionarioRow } from "@/lib/db";
import type { FuncionarioSetor } from "@/types/ppr";

export const dynamic = "force-dynamic";

export async function PATCH(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: "ID inválido." }, { status: 400 });
    }

    const patch = (await req.json()) as Partial<FuncionarioSetor>;
    const sql = getSql();

    const rows = (await sql`
      SELECT * FROM prr_funcionarios WHERE id = ${id} LIMIT 1
    `) as Array<Record<string, unknown>>;

    if (rows.length === 0) {
      return NextResponse.json(
        { error: "Funcionário não encontrado no banco." },
        { status: 404 }
      );
    }

    const atual = rows[0];
    const setorId =
      typeof patch.setorId === "string" && patch.setorId
        ? patch.setorId
        : String(atual.setor_id);
    const nome =
      typeof patch.nome === "string" && patch.nome.trim()
        ? patch.nome.trim()
        : String(atual.nome);
    const horasNormaisMes =
      patch.horasNormaisMes !== undefined && Number.isFinite(Number(patch.horasNormaisMes))
        ? Number(patch.horasNormaisMes)
        : Number(atual.horas_normais_mes);
    const horasDescontoManual =
      patch.horasDescontoManual !== undefined && Number.isFinite(Number(patch.horasDescontoManual))
        ? Number(patch.horasDescontoManual)
        : Number(atual.horas_desconto_manual);
    const teveFaltaInjustificada =
      patch.teveFaltaInjustificada !== undefined
        ? Boolean(patch.teveFaltaInjustificada)
        : Boolean(atual.teve_falta_injustificada);

    const updated = (await sql`
      UPDATE prr_funcionarios
      SET
        setor_id = ${setorId},
        nome = ${nome},
        horas_normais_mes = ${horasNormaisMes},
        horas_desconto_manual = ${horasDescontoManual},
        teve_falta_injustificada = ${teveFaltaInjustificada},
        updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `) as Array<Parameters<typeof mapFuncionarioRow>[0]>;

    return NextResponse.json({
      funcionario: mapFuncionarioRow(updated[0]),
      serverUpdatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[PATCH /api/funcionarios/[id]] erro:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Falha ao atualizar funcionário no banco.",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await context.params;
    if (!id) {
      return NextResponse.json({ error: "ID inválido." }, { status: 400 });
    }

    const sql = getSql();
    await sql`DELETE FROM prr_funcionarios WHERE id = ${id}`;

    return NextResponse.json({
      deletedId: id,
      serverUpdatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[DELETE /api/funcionarios/[id]] erro:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Falha ao remover funcionário no banco.",
      },
      { status: 500 }
    );
  }
}
