import { NextRequest, NextResponse } from "next/server";
import { LogLevel, createRequestId, logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

const VALID_LEVELS: ReadonlySet<LogLevel> = new Set(["DEBUG", "INFO", "WARN", "ERROR"]);

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawLevel = searchParams.get("level")?.toUpperCase();
  const level = rawLevel && VALID_LEVELS.has(rawLevel as LogLevel) ? (rawLevel as LogLevel) : undefined;
  const event = searchParams.get("event") ?? undefined;
  const rawLimit = Number(searchParams.get("limit") ?? 100);
  const limit = Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 200) : 100;

  const logs = logger.getLogs({ level, event, limit });
  const stats = logger.getStats();

  return NextResponse.json({
    ok: true,
    stats,
    logs,
  });
}

export async function DELETE() {
  const requestId = createRequestId();
  logger.clearLogs();
  logger.info("logs.cleared", "Buffer log dibersihkan melalui /api/logs", { requestId });
  return NextResponse.json({
    ok: true,
    requestId,
    stats: logger.getStats(),
  });
}
