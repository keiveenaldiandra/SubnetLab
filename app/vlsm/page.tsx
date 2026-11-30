import type { Metadata } from "next";
import VlsmCalculatorContainer from "@/components/VlsmCalculatorContainer";

export const metadata: Metadata = {
  title: "Kalkulator VLSM | SubnetLab",
  description:
    "Alokasikan subnet Variable Length Subnet Masking (VLSM) secara otomatis tanpa overlap melalui backend API SubnetLab.",
};

export default function VlsmPage() {
  return (
    <main className="min-h-screen bg-paper py-12">
      <div className="mx-auto max-w-5xl px-5">
        <header className="mb-8">
          <h1 className="mb-3 text-3xl font-bold text-ink">Kalkulator VLSM</h1>
          <p className="max-w-2xl text-ink/70">
            Rencanakan pembagian subnet untuk beberapa segmen dengan kebutuhan host berbeda.
            Perhitungan diproses oleh backend API dengan urutan blok terbesar terlebih dahulu
            sehingga bebas overlap.
          </p>
        </header>
        <VlsmCalculatorContainer />
      </div>
    </main>
  );
}
