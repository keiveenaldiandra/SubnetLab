import { NextResponse } from "next/server";
import { createRequestId, logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function GET() {
  const requestId = createRequestId();
  const startedAt = Date.now();
  const stats = logger.getStats();

  logger.debug("health.check", "Healthcheck endpoint dipanggil", {
    requestId,
    durationMs: Date.now() - startedAt,
    context: { logCount: stats.total },
  });

  return NextResponse.json({
    ok: true,
    service: "subnetlab-api",
    status: "healthy",
    timestamp: new Date().toISOString(),
    uptimeSeconds: Math.floor(process.uptime()),
    logs: stats,
  });
}
