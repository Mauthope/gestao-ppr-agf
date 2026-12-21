import { NextResponse } from "next/server";
import {
  ensureSeeded,
  getSql,
  parseNullableNumber,
  sanitizarModo,
  sanitizarTipo,
} from "@/lib/db";
import type { ApontamentoFormularioHoras, FuncionarioSetor } from "@/types/ppr";

export const dynamic = "force-dynamic";

interface PostApontamentosBody {
  apontamentos?: ApontamentoFormularioHoras[];
  funcionarios?: FuncionarioSetor[];
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as PostApontamentosBody;
    const apontamentos = Array.isArray(body?.apontamentos)
      ? body.apontamentos
      : [];
    const funcionarios = Array.isArray(body?.funcionarios)
      ? body.funcionarios
      : [];

    if (apontamentos.length === 0) {
      return NextResponse.json(
        { error: "Nenhum lançamento enviado." },
        { status: 400 }
      );
    }

    for (const ap of apontamentos) {
      if (
        !ap?.id ||
        !ap?.competencia ||
        !ap?.data ||
        !ap?.setorId ||
        !ap?.funcionarioNome?.trim()
      ) {
        return NextResponse.json(
          { error: "Campos obrigatórios ausentes em um ou mais lançamentos." },
          { status: 400 }
        );
      }
    }

    const sql = getSql();
    await ensureSeeded(sql);

    const funcStmts = funcionarios
      .filter((f) => f?.id && f?.setorId && f?.nome?.trim())
      .map(
        (f) => sql`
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
          ON CONFLICT (id) DO NOTHING
        `
      );

    const apStmts = apontamentos.map((ap) => {
      const tipo = sanitizarTipo(ap.tipo);
      const modo = sanitizarModo(ap.modoLancamento);
      return sql`
        INSERT INTO prr_apontamentos (
          id, competencia, data, setor_id, funcionario_id, funcionario_nome,
          tipo, modo_lancamento, autorizacao_lider, hora_inicio, hora_termino,
          tem_intervalo, intervalo_inicio, intervalo_fim, descontar_jornada_normal,
          chegada_real, quantidade_dias, horas_por_dia, horas_informadas, lanche, observacao
        )
        VALUES (
          ${ap.id},
          ${ap.competencia},
          ${ap.data},
          ${ap.setorId},
          ${ap.funcionarioId ?? null},
          ${ap.funcionarioNome.trim()},
          ${tipo},
          ${modo},
          ${(ap.autorizacaoLider ?? "").trim()},
          ${ap.horaInicio ?? "00:00"},
          ${ap.horaTermino ?? "00:00"},
          ${Boolean(ap.temIntervalo)},
          ${ap.horaSaidaIntervalo ?? null},
          ${ap.horaRetornoIntervalo ?? null},
          ${typeof ap.descontarJornadaNormal === "boolean" ? ap.descontarJornadaNormal : null},
          ${ap.chegadaReal ?? null},
          ${parseNullableNumber(ap.quantidadeDias)},
          ${parseNullableNumber(ap.horasPorDia)},
          ${parseNullableNumber(ap.horasInformadas)},
          ${Boolean(ap.lanche)},
          ${ap.observacao?.trim() || null}
        )
        ON CONFLICT (id) DO NOTHING
      `;
    });

    await sql.transaction([...funcStmts, ...apStmts]);

    return NextResponse.json(
      {
        insertedIds: apontamentos.map((a) => a.id),
        count: apontamentos.length,
        serverUpdatedAt: new Date().toISOString(),
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("[POST /api/apontamentos] erro:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Falha ao salvar lançamento no banco.",
      },
      { status: 500 }
    );
  }
}
