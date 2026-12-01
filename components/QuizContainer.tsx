"use client";

import { useCallback, useEffect, useState } from "react";

interface QuizQuestion {
  id: string;
  question: string;
  options: string[];
}

interface QuizResult {
  id: string;
  question: string;
  options: string[];
  selectedIndex: number | null;
  correctIndex: number;
  isCorrect: boolean;
  explanation: string;
}

interface QuizReport {
  score: number;
  total: number;
  percent: number;
  answered: number;
  results: QuizResult[];
}

export default function QuizContainer() {
  const [questions, setQuestions] = useState<QuizQuestion[]>([]);
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [report, setReport] = useState<QuizReport | null>(null);
  const [requestId, setRequestId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    setError(null);
    setQuestions([]);
    setAnswers({});
    setReport(null);
    try {
      const response = await fetch("/api/quiz");
      const data = await response.json();
      setRequestId(data.requestId ?? null);
      if (!response.ok || !data.ok) {
        setError(data.error ?? "Gagal memuat soal kuis.");
        return;
      }
      setQuestions(data.questions);
    } catch {
      setError("Tidak dapat terhubung ke API backend /api/quiz.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadQuestions();
  }, [loadQuestions]);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const response = await fetch("/api/quiz/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answers }),
      });
      const data = await response.json();
      setRequestId(data.requestId ?? null);
      if (!response.ok || !data.ok) {
        setReport(null);
        setError(data.error ?? "Gagal mengirim jawaban kuis.");
        return;
      }
      setReport(data.report);
    } catch {
      setReport(null);
      setError("Tidak dapat terhubung ke API backend /api/quiz/submit.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="space-y-8">
      {loading ? (
        <div role="status" className="rounded border border-line bg-white p-6 text-ink/70">
          Memuat soal kuis...
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="rounded border border-line bg-white p-6 shadow-sm">
          <div className="space-y-6">
            {questions.map((item, index) => (
              <fieldset key={item.id} className="rounded border border-line p-4">
                <legend className="px-2 font-semibold text-ink">
                  {index + 1}. {item.question}
                </legend>
                <div className="mt-2 space-y-2">
                  {item.options.map((option, optionIndex) => (
                    <label
                      key={`${item.id}-${optionIndex}`}
                      className="flex cursor-pointer items-start gap-3 rounded px-2 py-1.5 text-sm hover:bg-paper"
                    >
                      <input
                        type="radio"
                        name={item.id}
                        value={optionIndex}
                        checked={answers[item.id] === optionIndex}
                        onChange={() => setAnswers((current) => ({ ...current, [item.id]: optionIndex }))}
                        className="mt-0.5 accent-net focus-visible:ring-2 focus-visible:ring-net"
                      />
                      <span>{option}</span>
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
          </div>
          <div className="mt-6 flex flex-wrap items-center gap-4">
            <button
              type="submit"
              disabled={submitting || questions.length === 0}
              className="rounded bg-net px-5 py-2.5 text-sm font-semibold text-white transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-net focus-visible:ring-offset-2 disabled:opacity-60"
            >
              {submitting ? "Mengirim jawaban..." : "Kirim Jawaban"}
            </button>
            {requestId && <span className="font-mono text-xs text-ink/60">Request ID: {requestId}</span>}
          </div>
          {error && (
            <div role="alert" className="mt-4 rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">
              {error}
            </div>
          )}
        </form>
      )}

      {loading && error && (
        <div role="alert" className="rounded border border-red-200 bg-red-50 p-3 text-sm text-red-800">
          {error}
        </div>
      )}

      {report && (
        <div className="space-y-6">
          <section className="rounded border border-line bg-white p-6 shadow-sm" aria-live="polite">
            <h2 className="text-xl font-bold text-ink">Hasil Kuis</h2>
            <p className="mt-2 font-mono text-2xl font-bold text-net">
              {report.score} / {report.total} ({report.percent}%)
            </p>
            <p className={`mt-2 text-sm font-semibold ${report.percent >= 70 ? "text-host" : "text-red-700"}`}>
              {report.percent >= 70 ? "Lulus" : "Belum lulus"} (batas kelulusan 70%)
            </p>
            <p className="mt-1 text-sm text-ink/70">Jawaban terisi: {report.answered} dari {report.total}</p>
            {requestId && <p className="mt-3 font-mono text-xs text-ink/60">Request ID: {requestId}</p>}
          </section>

          <div className="space-y-4">
            {report.results.map((result, index) => (
              <article key={result.id} className="rounded border border-line bg-white p-5 shadow-sm">
                <h3 className="font-semibold text-ink">
                  {index + 1}. {result.question}
                  <span className={`ml-2 text-sm ${result.isCorrect ? "text-host" : "text-red-700"}`}>
                    {result.isCorrect ? "Benar" : "Salah"}
                  </span>
                </h3>
                <p className="mt-3 text-sm">
                  <span className="font-medium">Jawaban benar: </span>{result.options[result.correctIndex]}
                </p>
                <p className="mt-1 text-sm text-ink/70">
                  <span className="font-medium text-ink">Pilihan kamu: </span>
                  {result.selectedIndex === null ? "Belum dijawab" : result.options[result.selectedIndex]}
                </p>
                <p className="mt-3 border-t border-line pt-3 text-sm text-ink/80">
                  <span className="font-semibold text-ink">Pembahasan: </span>{result.explanation}
                </p>
              </article>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void loadQuestions()}
            disabled={loading}
            className="rounded border border-net px-5 py-2.5 text-sm font-semibold text-net transition-colors hover:bg-net hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-net focus-visible:ring-offset-2 disabled:opacity-60"
          >
            Ulangi Kuis
          </button>
        </div>
      )}
    </section>
  );
}
