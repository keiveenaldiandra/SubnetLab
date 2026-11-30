import { NextRequest, NextResponse } from "next/server";
import { VlsmAllocationError, VlsmAllocator, VlsmRequirement } from "@/lib/VlsmAllocator";
import { createRequestId, logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  const startedAt = Date.now();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    logger.error("vlsm.parse_error", "Payload JSON tidak valid pada /api/vlsm/allocate", {
      requestId,
      durationMs: Date.now() - startedAt,
    });
    return NextResponse.json(
      { ok: false, requestId, error: "Payload JSON tidak valid." },
      { status: 400 }
    );
  }

  const { baseIp, basePrefix, requirements } = (body ?? {}) as {
    baseIp?: string;
    basePrefix?: number;
    requirements?: VlsmRequirement[];
  };

  try {
    const report = VlsmAllocator.allocate(
      baseIp ?? "",
      Number(basePrefix),
      Array.isArray(requirements) ? requirements : []
    );
    const durationMs = Date.now() - startedAt;

    logger.info("vlsm.allocated", `Alokasi VLSM ${report.baseCidr} berhasil untuk ${report.allocations.length} segmen`, {
      requestId,
      durationMs,
      context: {
        baseCidr: report.baseCidr,
        segments: report.allocations.length,
        allocatedAddresses: report.allocatedAddresses,
        remainingAddresses: report.remainingAddresses,
        overallUtilizationPercent: report.overallUtilizationPercent,
      },
    });

    return NextResponse.json({ ok: true, requestId, report });
  } catch (err) {
    const durationMs = Date.now() - startedAt;
    if (err instanceof VlsmAllocationError) {
      const logLevel = err.code === "CAPACITY_EXCEEDED" ? "error" : "warn";
      logger[logLevel](`vlsm.${err.code.toLowerCase()}`, err.message, {
        requestId,
        durationMs,
        context: {
          code: err.code,
          baseIp,
          basePrefix,
          ...(err.details ?? {}),
        },
      });
      return NextResponse.json(
        {
          ok: false,
          requestId,
          code: err.code,
          error: err.message,
          details: err.details,
        },
        { status: err.code === "CAPACITY_EXCEEDED" ? 422 : 400 }
      );
    }

    logger.error("vlsm.unexpected_error", "Terjadi kesalahan internal saat menghitung VLSM", {
      requestId,
      durationMs,
      context: { error: err instanceof Error ? err.message : String(err) },
    });
    return NextResponse.json(
      { ok: false, requestId, error: "Terjadi kesalahan internal pada server." },
      { status: 500 }
    );
  }
}
