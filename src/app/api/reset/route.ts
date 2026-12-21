import { NextResponse } from "next/server";
import { getSql, loadFullState, resetDatabaseToSeed } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function POST() {
  try {
    const sql = getSql();
    await resetDatabaseToSeed(sql);
    const payload = await loadFullState(sql);
    return NextResponse.json(payload, { status: 200 });
  } catch (error) {
    console.error("[POST /api/reset] erro:", error);
    return NextResponse.json(
      {
        error:
          error instanceof Error
            ? error.message
            : "Falha ao restaurar dados de exemplo.",
      },
      { status: 500 }
    );
  }
}
