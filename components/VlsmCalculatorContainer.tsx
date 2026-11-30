"use client";

import { useState } from "react";
import type { VlsmAllocationReport } from "@/lib/VlsmAllocator";

interface SegmentDraft {
  id: number;
  name: string;
  hostsNeeded: string;
}

const DEFAULT_SEGMENTS: SegmentDraft[] = [
  { id: 1, name: "Lab Jaringan", hostsNeeded: "50" },
  { id: 2, name: "Ruang Dosen", hostsNeeded: "25" },
  { id: 3, name: "Server Lokal", hostsNeeded: "10" },
  { id: 4, name: "Link Router", hostsNeeded: "2" },
];

export default function VlsmCalculatorContainer() {
  const [baseIp, setBaseIp] = useState("192.168.10.0");
  const [basePrefix, setBasePrefix] = useState(24);
  const [segments, setSegments] = useState<SegmentDraft[]>(DEFAULT_SEGMENTS);
  const [nextId, setNextId] = useState(5);
  const [report, setReport] = useState<VlsmAllocationReport | null>(null);
  const [requestId, setRequestId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const addSegment = () => {
    setSegments((prev) => [
      ...prev,
      { id: nextId, name: `Segmen ${nextId}`, hostsNeeded: "10" },
    ]);
    setNextId((id) => id + 1);
  };

  const removeSegment = (id: number) => {
    setSegments((prev) => prev.filter((item) => item.id !== id));
  };

  const updateSegment = (id: number, field: "name" | "hostsNeeded", value: string) => {
    setSegments((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item))
    );
  };

  const applyPreset = (preset: "kampus" | "kantor" | "overflow") => {
    setError(null);
    if (preset === "kampus") {
      setBaseIp("192.168.10.0");
      setBasePrefix(24);
      setSegments([
        { id: 1, name: "Lab Jaringan", hostsNeeded: "50" },
        { id: 2, name: "Ruang Dosen", hostsNeeded: "25" },
        { id: 3, name: "Server Lokal", hostsNeeded: "10" },
        { id: 4, name: "Link Router", hostsNeeded: "2" },
      ]);
      setNextId(5);
    } else if (preset === "kantor") {
      setBaseIp("10.10.0.0");
      setBasePrefix(22);
      setSegments([
        { id: 1, name: "Wi-Fi Karyawan", hostsNeeded: "250" },
        { id: 2, name: "Divisi Engineering", hostsNeeded: "120" },
        { id: 3, name: "Divisi Keuangan", hostsNeeded: "40" },
        { id: 4, name: "DMZ Server", hostsNeeded: "14" },
      ]);
      setNextId(5);
    } else {
      setBaseIp("192.168.10.0");
      setBasePrefix(24);
      setSegments([
        { id: 1, name: "Gedung Utama", hostsNeeded: "200" },
        { id: 2, name: "Gedung Tambahan", hostsNeeded: "100" },
      ]);
      setNextId(3);
    }
  };

  const handleCalculate = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const response = await fetch("/api/vlsm/allocate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          baseIp,
          basePrefix,
          requirements: segments.map((seg) => ({
            name: seg.name,
            hostsNeeded: Number(seg.hostsNeeded),
          })),
        }),
      });
      const data = await response.json();
      setRequestId(data.requestId ?? null);
      if (!response.ok || !data.ok) {
        setReport(null);
        setError(data.error ?? "Gagal menghitung alokasi VLSM.");
        return;
      }
      setReport(data.report);
    } catch {
      setReport(null);
      setError("Tidak dapat terhubung ke API backend /api/vlsm/allocate.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="space-y-8">
      <form
        onSubmit={handleCalculate}
        className="rounded border border-line bg-white p-6 shadow-sm"
      >
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-ink">Konfigurasi Jaringan Dasar</h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => applyPreset("kampus")}
              className="rounded border border-line bg-paper px-3 py-1 text-xs font-medium text-ink hover:border-net"
            >
              Preset Kampus (/24)
            </button>
            <button
              type="button"
              onClick={() => applyPreset("kantor")}
              className="rounded border border-line bg-paper px-3 py-1 text-xs font-medium text-ink hover:border-net"
            >
              Preset Kantor (/22)
            </button>
            <button
              type="button"
              onClick={() => applyPreset("overflow")}
              className="rounded border border-red-200 bg-red-50 px-3 py-1 text-xs font-medium text-red-700 hover:border-red-400"
            >
              Uji Kapasitas Penuh
            </button>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-[1fr_10rem]">
          <label className="block">
            <span className="mb-1 block text-sm font-medium">IP Jaringan Dasar</span>
            <input
              value={baseIp}
              onChange={(e) => setBaseIp(e.target.value)}
              inputMode="decimal"
              placeholder="192.168.10.0"
              className="w-full rounded border border-line bg-white px-3 py-2 font-mono text-base focus:outline-none focus-visible:ring-2 focus-visible:ring-net"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium">Prefix Dasar (/{basePrefix})</span>
            <input
              type="number"
              min={8}
              max={30}
              value={basePrefix}
              onChange={(e) => setBasePrefix(Number(e.target.value))}
              className="w-full rounded border border-line bg-white px-3 py-2 font-mono text-base focus:outline-none focus-visible:ring-2 focus-visible:ring-net"
            />
          </label>
        </div>

        <div className="mt-6">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-sm font-medium">Daftar Segmen & Kebutuhan Host</span>
            <button
              type="button"
              onClick={addSegment}
              className="rounded border border-net px-3 py-1 text-xs font-medium text-net hover:bg-net hover:text-white transition-colors"
            >
              + Tambah Segmen
            </button>
          </div>

          <div className="space-y-3">
            {segments.map((seg, index) => (
              <div
                key={seg.id}
                className="grid items-center gap-3 sm:grid-cols-[1fr_9rem_auto]"
              >
                <input
                  aria-label={`Nama segmen ${index + 1}`}
                  value={seg.name}
                  onChange={(e) => updateSegment(seg.id, "name", e.target.value)}
                  placeholder="Nama segmen"
                  className="rounded border border-line px-3 py-2 text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-net"
                />
                <input
                  aria-label={`Jumlah host ${index + 1}`}
                  type="number"
                  min={1}
                  value={seg.hostsNeeded}
                  onChange={(e) => updateSegment(seg.id, "hostsNeeded", e.target.value)}
                  placeholder="Host"
                  className="rounded border border-line px-3 py-2 font-mono text-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-net"
                />
                <button
                  type="button"
                  onClick={() => removeSegment(seg.id)}
                  disabled={segments.length <= 1}
                  className="rounded border border-line px-3 py-2 text-xs text-ink/70 hover:border-red-400 hover:text-red-700 disabled:opacity-40"
                >
                  Hapus
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="mt-6 flex flex-wrap items-center gap-4">
          <button
            type="submit"
            disabled={loading}
            className="rounded bg-net px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-60"
          >
            {loading ? "Menghitung via API..." : "Hitung Alokasi VLSM"}
          </button>
          {requestId && (
            <span className="font-mono text-xs text-ink/60">
              Request ID: {requestId}
            </span>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800"
          >
            {error}
          </div>
        )}
      </form>

      {report && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-4">
            <div className="rounded border border-line bg-white p-4">
              <p className="text-xs uppercase tracking-wide text-ink/60">Blok Dasar</p>
              <p className="mt-1 font-mono text-lg font-bold text-ink">{report.baseCidr}</p>
            </div>
            <div className="rounded border border-line bg-white p-4">
              <p className="text-xs uppercase tracking-wide text-ink/60">Teralokasi</p>
              <p className="mt-1 font-mono text-lg font-bold text-net">
                {report.allocatedAddresses} / {report.totalBlockAddresses} IP
              </p>
            </div>
            <div className="rounded border border-line bg-white p-4">
              <p className="text-xs uppercase tracking-wide text-ink/60">Sisa Alamat</p>
              <p className="mt-1 font-mono text-lg font-bold text-ink">
                {report.remainingAddresses} IP
              </p>
            </div>
            <div className="rounded border border-line bg-white p-4">
              <p className="text-xs uppercase tracking-wide text-ink/60">Utilisasi Host</p>
              <p className="mt-1 font-mono text-lg font-bold text-host">
                {report.overallUtilizationPercent}%
              </p>
            </div>
          </div>

          <div className="overflow-x-auto rounded border border-line bg-white">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-line bg-paper text-xs uppercase text-ink/70">
                <tr>
                  <th className="px-4 py-3">Segmen</th>
                  <th className="px-4 py-3">Butuh / Kapasitas</th>
                  <th className="px-4 py-3">CIDR</th>
                  <th className="px-4 py-3">Rentang Host</th>
                  <th className="px-4 py-3">Broadcast</th>
                  <th className="px-4 py-3">Subnet Mask</th>
                  <th className="px-4 py-3">Efisiensi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line font-mono text-xs sm:text-sm">
                {report.allocations.map((item) => (
                  <tr key={`${item.name}-${item.cidr}`} className="hover:bg-paper/50">
                    <td className="px-4 py-3 font-sans font-medium text-ink">{item.name}</td>
                    <td className="px-4 py-3">
                      {item.hostsNeeded} / {item.subnet.totalHosts}
                    </td>
                    <td className="px-4 py-3 font-semibold text-net">{item.cidr}</td>
                    <td className="px-4 py-3">
                      {item.subnet.firstHost} – {item.subnet.lastHost}
                    </td>
                    <td className="px-4 py-3">{item.subnet.broadcast}</td>
                    <td className="px-4 py-3">{item.subnet.mask}</td>
                    <td className="px-4 py-3">{item.utilizationPercent}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
}
