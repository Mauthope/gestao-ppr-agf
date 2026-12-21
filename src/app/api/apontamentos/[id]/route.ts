import { NextResponse } from "next/server";
import {
  getSql,
  mapApontamentoRow,
  parseNullableNumber,
  sanitizarModo,
  sanitizarTipo,
} from "@/lib/db";
import type { ApontamentoFormularioHoras } from "@/types/ppr";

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

    const patch = (await req.json()) as Partial<ApontamentoFormularioHoras>;
    const sql = getSql();

    const rows = (await sql`
      SELECT * FROM prr_apontamentos WHERE id = ${id} LIMIT 1
    `) as Array<Record<string, unknown>>;

    if (rows.length === 0) {
      return NextResponse.json(
        { error: "Lançamento não encontrado no banco." },
        { status: 404 }
      );
    }

    const atual = rows[0];
    const tipo =
      patch.tipo !== undefined
        ? sanitizarTipo(patch.tipo)
        : sanitizarTipo(atual.tipo);
    const modoLancamento =
      patch.modoLancamento !== undefined
        ? sanitizarModo(patch.modoLancamento)
        : sanitizarModo(atual.modo_lancamento);

    const competencia =
      typeof patch.competencia === "string" && patch.competencia
        ? patch.competencia
        : String(atual.competencia);
    const data =
      typeof patch.data === "string" && patch.data
        ? patch.data
        : String(atual.data);
    const setorId =
      typeof patch.setorId === "string" && patch.setorId
        ? patch.setorId
        : String(atual.setor_id);
    const funcionarioId =
      patch.funcionarioId !== undefined
        ? (patch.funcionarioId ?? null)
        : (atual.funcionario_id as string | null);
    const funcionarioNome =
      typeof patch.funcionarioNome === "string" && patch.funcionarioNome.trim()
        ? patch.funcionarioNome.trim()
        : String(atual.funcionario_nome);
    const autorizacaoLider =
      typeof patch.autorizacaoLider === "string"
        ? patch.autorizacaoLider.trim()
        : String(atual.autorizacao_lider);
    const horaInicio =
      typeof patch.horaInicio === "string"
        ? patch.horaInicio
        : String(atual.hora_inicio);
    const horaTermino =
      typeof patch.horaTermino === "string"
        ? patch.horaTermino
        : String(atual.hora_termino);
    const chegadaReal =
      patch.chegadaReal !== undefined
        ? (patch.chegadaReal || null)
        : (atual.chegada_real as string | null);
    const quantidadeDias =
      patch.quantidadeDias !== undefined
        ? parseNullableNumber(patch.quantidadeDias)
        : parseNullableNumber(atual.quantidade_dias);
    const horasPorDia =
      patch.horasPorDia !== undefined
        ? parseNullableNumber(patch.horasPorDia)
        : parseNullableNumber(atual.horas_por_dia);
    const horasInformadas =
      patch.horasInformadas !== undefined
        ? parseNullableNumber(patch.horasInformadas)
        : parseNullableNumber(atual.horas_informadas);
    const lanche =
      patch.lanche !== undefined ? Boolean(patch.lanche) : Boolean(atual.lanche);
    const observacao =
      patch.observacao !== undefined
        ? (patch.observacao?.trim() || null)
        : (atual.observacao as string | null);

    const updated = (await sql`
      UPDATE prr_apontamentos
      SET
        competencia = ${competencia},
        data = ${data},
        setor_id = ${setorId},
        funcionario_id = ${funcionarioId},
        funcionario_nome = ${funcionarioNome},
        tipo = ${tipo},
        modo_lancamento = ${modoLancamento},
        autorizacao_lider = ${autorizacaoLider},
        hora_inicio = ${horaInicio},
        hora_termino = ${horaTermino},
        chegada_real = ${chegadaReal},
        quantidade_dias = ${quantidadeDias},
        horas_por_dia = ${horasPorDia},
        horas_informadas = ${horasInformadas},
        lanche = ${lanche},
        observacao = ${observacao},
        updated_at = NOW()
      WHERE id = ${id}
      RETURNING *
    `) as Array<Parameters<typeof mapApontamentoRow>[0]>;

    return NextResponse.json({
      apontamento: mapApontamentoRow(updated[0]),
      serverUpdatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[PATCH /api/apontamentos/[id]] erro:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Falha ao atualizar lançamento no banco.",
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
    await sql`DELETE FROM prr_apontamentos WHERE id = ${id}`;

    return NextResponse.json({
      deletedId: id,
      serverUpdatedAt: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[DELETE /api/apontamentos/[id]] erro:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Falha ao excluir lançamento no banco.",
      },
      { status: 500 }
    );
  }
}
