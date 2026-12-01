import { NextRequest, NextResponse } from "next/server";
import { gradeAnswers } from "@/data/quizzes";
import { createRequestId, logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  const startedAt = Date.now();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    logger.error("quiz.parse_error", "Payload JSON tidak valid pada /api/quiz/submit", {
      requestId,
      durationMs: Date.now() - startedAt,
    });
    return NextResponse.json(
      { ok: false, requestId, error: "Payload JSON tidak valid." },
      { status: 400 }
    );
  }

  const answers = (body as { answers?: unknown } | null)?.answers;
  if (answers === null || typeof answers !== "object" || Array.isArray(answers)) {
    logger.warn("quiz.invalid_answers", "Payload answers harus berupa objek", {
      requestId,
      durationMs: Date.now() - startedAt,
    });
    return NextResponse.json(
      { ok: false, requestId, error: "Field answers harus berupa objek." },
      { status: 400 }
    );
  }

  try {
    const report = gradeAnswers(answers as Record<string, unknown>);
    const durationMs = Date.now() - startedAt;
    logger.info("quiz.submitted", "Jawaban kuis berhasil dinilai", {
      requestId,
      durationMs,
      context: {
        score: report.score,
        total: report.total,
        percent: report.percent,
        answered: report.answered,
      },
    });
    return NextResponse.json({ ok: true, requestId, report });
  } catch (err) {
    logger.error("quiz.unexpected_error", "Terjadi kesalahan internal saat menilai kuis", {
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
