"use client";

import { useEffect, useRef, useState } from "react";
import SummaryView from "@/components/SummaryView";
import { EXAMPLE_SUMMARY } from "@/lib/example-summary";
import type { PaperSummary } from "@/lib/summary-schema";
import type { ResolvedPaper } from "@/lib/scholar";

type Phase =
  | { name: "idle" }
  | { name: "searching" }
  | { name: "picking"; results: ResolvedPaper[] }
  | { name: "summarizing"; label: string }
  | { name: "done"; summary: PaperSummary; isExample: boolean; notice?: string }
  | { name: "error"; message: string };

const LOADING_LINES = [
  "Reading the methods section…",
  "Extracting the statistics verbatim…",
  "Checking what the abstract glossed over…",
  "Hunting for limitations the authors didn't mention…",
  "Translating effect sizes into plain language…",
];

export default function Home() {
  const [query, setQuery] = useState("");
  const [phase, setPhase] = useState<Phase>({ name: "idle" });
  const [loadingLine, setLoadingLine] = useState(0);
  const fileRef = useRef<HTMLInputElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (phase.name !== "summarizing") return;
    const t = setInterval(
      () => setLoadingLine((i) => (i + 1) % LOADING_LINES.length),
      3500
    );
    return () => clearInterval(t);
  }, [phase.name]);

  // The feed page hands a picked paper over via sessionStorage.
  useEffect(() => {
    const raw = sessionStorage.getItem("summart:pending-paper");
    if (raw) {
      sessionStorage.removeItem("summart:pending-paper");
      try {
        summarizeResolved(JSON.parse(raw) as ResolvedPaper);
      } catch {
        /* ignore malformed handoff */
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (phase.name === "done") {
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  }, [phase.name]);

  async function search() {
    if (query.trim().length < 3) return;
    setPhase({ name: "searching" });
    try {
      const res = await fetch("/api/resolve", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ query }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Search failed.");
      if (!data.results?.length) {
        setPhase({
          name: "error",
          message:
            "No papers matched. Try the exact title, or paste a DOI — or upload the PDF directly.",
        });
        return;
      }
      setPhase({ name: "picking", results: data.results });
    } catch (err) {
      setPhase({
        name: "error",
        message: err instanceof Error ? err.message : "Search failed.",
      });
    }
  }

  async function summarizeResolved(paper: ResolvedPaper) {
    setPhase({ name: "summarizing", label: paper.title });
    try {
      const res = await fetch("/api/summarize", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          meta: {
            title: paper.title,
            authors: paper.authors,
            year: paper.year ?? undefined,
            venue: paper.venue ?? undefined,
            doi: paper.doi ?? undefined,
          },
          openAccessPdfUrl: paper.openAccessPdfUrl,
          abstract: paper.abstract,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Summarization failed.");
      setPhase({
        name: "done",
        summary: data.summary,
        notice: data.notice,
        isExample: false,
      });
    } catch (err) {
      setPhase({
        name: "error",
        message:
          err instanceof Error ? err.message : "Summarization failed.",
      });
    }
  }

  async function summarizePdf(file: File) {
    setPhase({ name: "summarizing", label: file.name });
    try {
      const form = new FormData();
      form.append("pdf", file);
      const res = await fetch("/api/summarize", { method: "POST", body: form });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Summarization failed.");
      setPhase({
        name: "done",
        summary: data.summary,
        notice: data.notice,
        isExample: false,
      });
    } catch (err) {
      setPhase({
        name: "error",
        message:
          err instanceof Error ? err.message : "Summarization failed.",
      });
    }
  }

  const busy = phase.name === "searching" || phase.name === "summarizing";

  return (
    <main className="mx-auto max-w-5xl px-5">
      {/* Hero + input */}
      <section className="mx-auto max-w-2xl py-12 text-center sm:py-16">
        <h1 className="font-display text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-[2.75rem]">
          Read the paper in 3 minutes.
          <br />
          <em className="text-accent">Actually understand it.</em>
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-[0.95rem] leading-relaxed text-ink-secondary">
          Paste a paper title or DOI, or upload the PDF. Summart produces a
          visual brief that goes beyond the abstract — study design as a story,
          statistics copied verbatim and translated, limitations the authors
          didn&apos;t mention. Built for visual learners and ADHD minds.
        </p>

        <div className="mt-8 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && !busy && search()}
            placeholder="Paper title or DOI, e.g. 10.1177/1745691616652873"
            className="flex-1 rounded-xl border border-hairline bg-card px-4 py-3 text-[0.95rem] text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent-soft"
            disabled={busy}
          />
          <button
            onClick={search}
            disabled={busy || query.trim().length < 3}
            className="rounded-xl bg-accent px-6 py-3 text-sm font-semibold text-white transition hover:bg-[#3b2e8a] disabled:cursor-not-allowed disabled:opacity-40"
          >
            {phase.name === "searching" ? "Searching…" : "Find paper"}
          </button>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm">
          <button
            onClick={() => fileRef.current?.click()}
            disabled={busy}
            className="font-medium text-accent underline decoration-accent-soft underline-offset-4 transition hover:decoration-accent disabled:opacity-40"
          >
            or upload a PDF
          </button>
          <span className="text-ink-muted" aria-hidden>
            ·
          </span>
          <button
            onClick={() =>
              setPhase({ name: "done", summary: EXAMPLE_SUMMARY, isExample: true })
            }
            disabled={busy}
            className="font-medium text-ink-secondary underline decoration-hairline underline-offset-4 transition hover:text-accent disabled:opacity-40"
          >
            see an example brief
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="application/pdf"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) summarizePdf(f);
              e.target.value = "";
            }}
          />
        </div>
      </section>

      {/* Result picker */}
      {phase.name === "picking" && (
        <section className="mx-auto mb-16 max-w-2xl">
          <h2 className="mb-3 font-display text-lg font-semibold text-ink">
            Which paper did you mean?
          </h2>
          <ul className="space-y-2">
            {phase.results.map((p) => (
              <li key={p.paperId}>
                <button
                  onClick={() => summarizeResolved(p)}
                  className="w-full rounded-xl border border-hairline bg-card p-4 text-left transition hover:border-accent/40 hover:shadow-sm"
                >
                  <p className="text-sm font-semibold leading-snug text-ink">
                    {p.title}
                  </p>
                  <p className="mt-1 text-xs text-ink-secondary">
                    {p.authors.slice(0, 3).join(", ")}
                    {p.authors.length > 3 ? " et al." : ""}
                    {p.year ? ` · ${p.year}` : ""}
                    {p.venue ? ` · ${p.venue}` : ""}
                  </p>
                  <p className="mt-1.5 flex flex-wrap gap-2 text-[0.7rem] font-semibold uppercase tracking-wide">
                    {p.openAccessPdfUrl ? (
                      <span className="text-good-text">
                        ✓ Full text available — deep brief
                      </span>
                    ) : (
                      <span className="text-[#7a5200]">
                        Abstract only — lighter brief
                      </span>
                    )}
                    {p.citationCount != null && (
                      <span className="text-ink-muted">
                        {p.citationCount.toLocaleString()} citations
                      </span>
                    )}
                  </p>
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Loading state */}
      {phase.name === "summarizing" && (
        <section className="mx-auto mb-16 max-w-xl rounded-xl border border-hairline bg-card p-8 text-center">
          <div
            className="mx-auto mb-4 h-8 w-8 animate-spin rounded-full border-[3px] border-accent-soft border-t-accent"
            aria-hidden
          />
          <p className="text-sm font-semibold text-ink">
            Deep-reading “{phase.label}”
          </p>
          <p className="mt-1 text-sm text-ink-secondary" aria-live="polite">
            {LOADING_LINES[loadingLine]}
          </p>
          <p className="mt-3 text-xs text-ink-muted">
            Full papers take a minute or two — the model reads methods and
            results tables, not just the abstract.
          </p>
        </section>
      )}

      {/* Error */}
      {phase.name === "error" && (
        <section className="mx-auto mb-16 max-w-xl rounded-xl border border-critical/30 bg-[#fbe4e4]/40 p-5 text-center">
          <p className="text-sm font-medium text-[#8f1d1d]">{phase.message}</p>
        </section>
      )}

      {/* Summary */}
      {phase.name === "done" && (
        <div ref={resultRef} className="scroll-mt-20 pb-16">
          {phase.isExample && (
            <p className="mx-auto mb-6 max-w-3xl rounded-lg bg-accent-soft px-4 py-2.5 text-center text-sm font-medium text-accent">
              This is a bundled example brief — search any paper above to
              generate your own.
            </p>
          )}
          {phase.notice && (
            <p className="mx-auto mb-6 max-w-3xl rounded-lg bg-[#fdf3dc] px-4 py-2.5 text-center text-sm font-medium text-[#7a5200]">
              {phase.notice}
            </p>
          )}
          <SummaryView summary={phase.summary} />
        </div>
      )}
    </main>
  );
}
