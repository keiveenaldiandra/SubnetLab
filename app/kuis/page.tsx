import type { Metadata } from "next";
import QuizContainer from "@/components/QuizContainer";

export const metadata: Metadata = {
  title: "Kuis Interaktif | SubnetLab",
  description: "Uji pemahaman subnetting IPv4, subnet mask, dan VLSM melalui kuis interaktif.",
};

export default function QuizPage() {
  return (
    <main className="min-h-screen bg-paper py-12">
      <div className="mx-auto max-w-5xl px-5">
        <header className="mb-8">
          <h1 className="mb-3 text-3xl font-bold text-ink">Kuis Interaktif</h1>
          <p className="max-w-2xl text-ink/70">
            Uji pemahamanmu tentang IPv4, subnet mask, perhitungan alamat jaringan, dan VLSM.
            Pilih jawaban untuk setiap soal, lalu kirim untuk melihat skor dan pembahasannya.
          </p>
        </header>
        <QuizContainer />
      </div>
    </main>
  );
}
