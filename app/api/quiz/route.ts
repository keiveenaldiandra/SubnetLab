import { NextResponse } from "next/server";
import { getPublicQuestions } from "@/data/quizzes";
import { createRequestId, logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = createRequestId();
  const startedAt = Date.now();
  try {
    const questions = getPublicQuestions();
    logger.info("quiz.questions_served", "Soal kuis publik berhasil disajikan", {
      requestId,
      durationMs: Date.now() - startedAt,
      context: { total: questions.length },
    });
    return NextResponse.json({ ok: true, requestId, total: questions.length, questions });
  } catch (err) {
    logger.error("quiz.questions_error", "Gagal menyajikan soal kuis", {
      requestId,
      durationMs: Date.now() - startedAt,
      context: { error: err instanceof Error ? err.message : String(err) },
    });
    return NextResponse.json(
      { ok: false, requestId, error: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
