import type { Metadata } from "next";
import LogViewerContainer from "@/components/LogViewerContainer";

export const metadata: Metadata = {
  title: "Monitoring Log | SubnetLab",
  description:
    "Pantau structured logs dari Custom Logger backend SubnetLab untuk keperluan observability dan debugging.",
};

export default function LogsPage() {
  return (
    <main className="min-h-screen bg-paper py-12">
      <div className="mx-auto max-w-5xl px-5">
        <header className="mb-8">
          <h1 className="mb-3 text-3xl font-bold text-ink">Monitoring Log</h1>
          <p className="max-w-2xl text-ink/70">
            Catatan terstruktur (JSON) dari Custom Logger di backend SubnetLab. Setiap request
            kalkulasi, kesalahan validasi, dan error kapasitas direkam beserta request ID dan
            durasi eksekusi.
          </p>
        </header>
        <LogViewerContainer />
      </div>
    </main>
  );
}
