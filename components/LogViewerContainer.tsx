"use client";

import { useCallback, useEffect, useState } from "react";
import type { LogEntry, LogLevel, LogStats } from "@/lib/logger";

const LEVEL_BADGE: Record<LogLevel, string> = {
  DEBUG: "bg-slate-100 text-slate-700 border-slate-300",
  INFO: "bg-blue-50 text-blue-700 border-blue-200",
  WARN: "bg-amber-50 text-amber-800 border-amber-200",
  ERROR: "bg-red-50 text-red-700 border-red-200",
};

export default function LogViewerContainer() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [stats, setStats] = useState<LogStats>({
    total: 0,
    byLevel: { DEBUG: 0, INFO: 0, WARN: 0, ERROR: 0 },
  });
  const [levelFilter, setLevelFilter] = useState<LogLevel | "ALL">("ALL");
  const [loading, setLoading] = useState(false);
  const [simulating, setSimulating] = useState<string | null>(null);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    try {
      const query = levelFilter === "ALL" ? "" : `?level=${levelFilter}`;
      const res = await fetch(`/api/logs${query}`, { cache: "no-store" });
      const data = await res.json();
      if (data.ok) {
        setLogs(data.logs);
        setStats(data.stats);
      }
    } finally {
      setLoading(false);
    }
  }, [levelFilter]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const clearLogs = async () => {
    await fetch("/api/logs", { method: "DELETE" });
    await fetchLogs();
  };

  const runDebugCase = async (caseType: "invalid-ip" | "vlsm-overflow" | "vlsm-success") => {
    setSimulating(caseType);
    try {
      if (caseType === "invalid-ip") {
        await fetch("/api/subnet/calculate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ip: "192.168.01.999", prefix: 24 }),
        });
      } else if (caseType === "vlsm-overflow") {
        await fetch("/api/vlsm/allocate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            baseIp: "192.168.10.0",
            basePrefix: 24,
            requirements: [
              { name: "Gedung Utama", hostsNeeded: 200 },
              { name: "Gedung Tambahan", hostsNeeded: 100 },
            ],
          }),
        });
      } else {
        await fetch("/api/vlsm/allocate", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            baseIp: "192.168.10.0",
            basePrefix: 24,
            requirements: [
              { name: "Lab Jaringan", hostsNeeded: 50 },
              { name: "Ruang Dosen", hostsNeeded: 25 },
              { name: "Server", hostsNeeded: 10 },
            ],
          }),
        });
      }
      await fetchLogs();
    } finally {
      setSimulating(null);
    }
  };

  return (
    <section className="space-y-6">
      <div className="grid gap-3 sm:grid-cols-5">
        <div className="rounded border border-line bg-white p-4">
          <p className="text-xs uppercase text-ink/60">Total Log</p>
          <p className="mt-1 font-mono text-2xl font-bold text-ink">{stats.total}</p>
        </div>
        {(["INFO", "WARN", "ERROR", "DEBUG"] as LogLevel[]).map((lvl) => (
          <div key={lvl} className="rounded border border-line bg-white p-4">
            <p className="text-xs uppercase text-ink/60">{lvl}</p>
            <p className="mt-1 font-mono text-2xl font-bold text-ink">{stats.byLevel[lvl]}</p>
          </div>
        ))}
      </div>

      <div className="rounded border border-line bg-white p-5">
        <h2 className="text-base font-semibold text-ink">Simulasi Kasus Debugging</h2>
        <p className="mt-1 text-sm text-ink/70">
          Picu request ke backend API untuk menghasilkan log terstruktur (JSON) secara langsung.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            disabled={simulating !== null}
            onClick={() => runDebugCase("invalid-ip")}
            className="rounded border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-900 hover:bg-amber-100 disabled:opacity-50"
          >
            Kasus 1: IP Tidak Valid (WARN)
          </button>
          <button
            type="button"
            disabled={simulating !== null}
            onClick={() => runDebugCase("vlsm-overflow")}
            className="rounded border border-red-300 bg-red-50 px-3 py-1.5 text-xs font-medium text-red-800 hover:bg-red-100 disabled:opacity-50"
          >
            Kasus 2: Kapasitas VLSM Penuh (ERROR)
          </button>
          <button
            type="button"
            disabled={simulating !== null}
            onClick={() => runDebugCase("vlsm-success")}
            className="rounded border border-blue-300 bg-blue-50 px-3 py-1.5 text-xs font-medium text-blue-800 hover:bg-blue-100 disabled:opacity-50"
          >
            Kasus 3: Alokasi VLSM Sukses (INFO)
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(["ALL", "INFO", "WARN", "ERROR", "DEBUG"] as const).map((lvl) => (
            <button
              key={lvl}
              type="button"
              onClick={() => setLevelFilter(lvl)}
              className={`rounded border px-3 py-1 text-xs font-medium transition-colors ${
                levelFilter === lvl
                  ? "border-ink bg-ink text-white"
                  : "border-line bg-white text-ink hover:border-net"
              }`}
            >
              {lvl}
            </button>
          ))}
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={fetchLogs}
            className="rounded border border-line bg-white px-3 py-1.5 text-xs font-medium text-ink hover:border-net"
          >
            {loading ? "Memuat..." : "Muat Ulang"}
          </button>
          <button
            type="button"
            onClick={clearLogs}
            className="rounded border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
          >
            Bersihkan Log
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {logs.length === 0 ? (
          <div className="rounded border border-line bg-white p-8 text-center text-sm text-ink/60">
            Belum ada log untuk filter ini. Gunakan Kalkulator VLSM atau klik salah satu tombol
            simulasi debugging di atas.
          </div>
        ) : (
          logs.map((entry) => (
            <article
              key={entry.id}
              className="rounded border border-line bg-white p-4 shadow-sm"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded border px-2 py-0.5 font-mono text-xs font-semibold ${LEVEL_BADGE[entry.level]}`}
                  >
                    {entry.level}
                  </span>
                  <span className="font-mono text-xs font-semibold text-net">
                    {entry.event}
                  </span>
                  {entry.requestId && (
                    <span className="font-mono text-xs text-ink/50">{entry.requestId}</span>
                  )}
                  {typeof entry.durationMs === "number" && (
                    <span className="font-mono text-xs text-ink/60">
                      {entry.durationMs}ms
                    </span>
                  )}
                </div>
                <time className="font-mono text-xs text-ink/50">{entry.timestamp}</time>
              </div>
              <p className="mt-2 text-sm text-ink">{entry.message}</p>
              {entry.context && (
                <pre className="mt-2 overflow-x-auto rounded bg-paper p-2.5 font-mono text-xs text-ink/80">
                  {JSON.stringify(entry.context, null, 2)}
                </pre>
              )}
            </article>
          ))
        )}
      </div>
    </section>
  );
}
