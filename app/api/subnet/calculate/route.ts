import { NextRequest, NextResponse } from "next/server";
import { IPv4Address } from "@/lib/IPv4Address";
import { SubnetCalculator } from "@/lib/SubnetCalculator";
import { createRequestId, logger } from "@/lib/logger";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  const requestId = createRequestId();
  const startedAt = Date.now();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    logger.error("subnet.parse_error", "Body JSON tidak valid pada /api/subnet/calculate", {
      requestId,
      durationMs: Date.now() - startedAt,
    });
    return NextResponse.json(
      { ok: false, requestId, error: "Payload JSON tidak valid." },
      { status: 400 }
    );
  }

  const { ip, prefix } = (body ?? {}) as { ip?: unknown; prefix?: unknown };
  const parsedIp = typeof ip === "string" ? IPv4Address.parse(ip) : null;
  const parsedPrefix = Number(prefix);

  if (!parsedIp) {
    logger.warn("subnet.invalid_ip", "Validasi IPv4 gagal pada API kalkulator subnet", {
      requestId,
      durationMs: Date.now() - startedAt,
      context: { receivedIp: ip },
    });
    return NextResponse.json(
      {
        ok: false,
        requestId,
        error: "Alamat IPv4 tidak valid. Gunakan format seperti 192.168.10.77 tanpa angka nol di depan oktet.",
      },
      { status: 400 }
    );
  }

  if (!Number.isInteger(parsedPrefix) || parsedPrefix < 0 || parsedPrefix > 32) {
    logger.warn("subnet.invalid_prefix", "Prefix berada di luar rentang 0-32", {
      requestId,
      durationMs: Date.now() - startedAt,
      context: { ip: parsedIp.toString(), receivedPrefix: prefix },
    });
    return NextResponse.json(
      { ok: false, requestId, error: "Prefix harus berupa bilangan bulat antara 0 sampai 32." },
      { status: 400 }
    );
  }

  const result = new SubnetCalculator(parsedIp, parsedPrefix).calculate();
  const durationMs = Date.now() - startedAt;

  logger.info("subnet.calculated", `Kalkulasi subnet ${parsedIp.toString()}/${parsedPrefix} berhasil`, {
    requestId,
    durationMs,
    context: {
      ip: parsedIp.toString(),
      prefix: parsedPrefix,
      network: result.network,
      broadcast: result.broadcast,
      totalHosts: result.totalHosts,
    },
  });

  return NextResponse.json({
    ok: true,
    requestId,
    ip: parsedIp.toString(),
    prefix: parsedPrefix,
    result,
  });
}
