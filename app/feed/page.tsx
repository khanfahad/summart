"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { PSYCH_SUBFIELDS, type FeedPaper, type TimeRange } from "@/lib/openalex";

const RANGES: Array<{ id: TimeRange; label: string }> = [
  { id: "day", label: "Today" },
  { id: "week", label: "This week" },
  { id: "month", label: "This month" },
  { id: "year", label: "This year" },
];

export default function FeedPage() {
  const router = useRouter();
  const [range, setRange] = useState<TimeRange>("week");
  const [subfield, setSubfield] = useState<string | null>(null);
  const [topic, setTopic] = useState("");
  const [appliedTopic, setAppliedTopic] = useState("");
  const [papers, setPapers] = useState<FeedPaper[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const params = new URLSearchParams({ range });
      if (subfield) params.set("subfield", subfield);
      if (appliedTopic) params.set("q", appliedTopic);
      const res = await fetch(`/api/feed?${params}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Feed failed to load.");
      setPapers(data.papers);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Feed failed to load.");
    } finally {
      setLoading(false);
    }
  }, [range, subfield, appliedTopic]);

  useEffect(() => {
    load();
  }, [load]);

  function summarize(p: FeedPaper) {
    sessionStorage.setItem(
      "summart:pending-paper",
      JSON.stringify({
        paperId: p.id,
        title: p.title,
        authors: p.authors,
        year: p.publicationDate
          ? Number(p.publicationDate.slice(0, 4))
          : null,
        venue: p.venue,
        doi: p.doi?.replace(/^https?:\/\/doi\.org\//, "") ?? null,
        abstract: p.abstract,
        openAccessPdfUrl: p.openAccessPdfUrl,
        citationCount: p.citationCount,
        tldr: null,
      })
    );
    router.push("/");
  }

  return (
    <main className="mx-auto max-w-5xl px-5 py-10">
      <header className="mb-6">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-ink">
          The latest psychology research
        </h1>
        <p className="mt-2 max-w-2xl text-[0.95rem] leading-relaxed text-ink-secondary">
          Fresh peer-reviewed work from across the field, via OpenAlex. Short
          windows show the newest publications; longer windows rank by citation
          traction so the significant papers rise to the top.
        </p>
      </header>

      {/* Filters — one row above the content */}
      <div className="mb-6 space-y-3">
        <div
          className="flex flex-wrap gap-1.5"
          role="radiogroup"
          aria-label="Time range"
        >
          {RANGES.map((r) => (
            <button
              key={r.id}
              role="radio"
              aria-checked={range === r.id}
              onClick={() => setRange(r.id)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                range === r.id
                  ? "bg-ink text-white"
                  : "bg-card text-ink-secondary ring-1 ring-hairline hover:text-ink"
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
        <div
          className="flex flex-wrap gap-1.5"
          role="radiogroup"
          aria-label="Topic area"
        >
          <button
            role="radio"
            aria-checked={subfield === null}
            onClick={() => setSubfield(null)}
            className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
              subfield === null
                ? "bg-accent text-white"
                : "bg-card text-ink-secondary ring-1 ring-hairline hover:text-ink"
            }`}
          >
            All psychology
          </button>
          {PSYCH_SUBFIELDS.map((s) => (
            <button
              key={s.id}
              role="radio"
              aria-checked={subfield === s.id}
              onClick={() => setSubfield(subfield === s.id ? null : s.id)}
              className={`rounded-full px-4 py-1.5 text-sm font-medium transition ${
                subfield === s.id
                  ? "bg-accent text-white"
                  : "bg-card text-ink-secondary ring-1 ring-hairline hover:text-ink"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
        <form
          className="flex max-w-md gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setAppliedTopic(topic.trim());
          }}
        >
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Your topic area, e.g. rumination, attachment, psychedelics…"
            className="flex-1 rounded-xl border border-hairline bg-card px-4 py-2 text-sm text-ink placeholder:text-ink-muted focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent-soft"
          />
          <button
            type="submit"
            className="rounded-xl bg-card px-4 py-2 text-sm font-semibold text-ink-secondary ring-1 ring-hairline transition hover:text-accent"
          >
            Filter
          </button>
          {appliedTopic && (
            <button
              type="button"
              onClick={() => {
                setTopic("");
                setAppliedTopic("");
              }}
              className="rounded-xl px-2 text-sm text-ink-muted hover:text-critical"
              aria-label="Clear topic filter"
            >
              ✕
            </button>
          )}
        </form>
      </div>

      {/* States */}
      {loading && (
        <div className="space-y-3" aria-label="Loading">
          {[...Array(5)].map((_, i) => (
            <div
              key={i}
              className="h-28 animate-pulse rounded-xl border border-hairline bg-card"
            />
          ))}
        </div>
      )}

      {error && !loading && (
        <div className="rounded-xl border border-critical/30 bg-[#fbe4e4]/40 p-5 text-center">
          <p className="text-sm font-medium text-[#8f1d1d]">{error}</p>
          <button
            onClick={load}
            className="mt-2 text-sm font-semibold text-accent underline underline-offset-2"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && papers && papers.length === 0 && (
        <div className="rounded-xl border border-hairline bg-card p-8 text-center">
          <p className="text-sm font-medium text-ink">
            Nothing published in this window yet.
          </p>
          <p className="mt-1 text-sm text-ink-secondary">
            Psychology journals don&apos;t publish every day — try widening to
            a week or a month.
          </p>
        </div>
      )}

      {!loading && !error && papers && papers.length > 0 && (
        <ul className="space-y-3">
          {papers.map((p) => (
            <li
              key={p.id}
              className="rounded-xl border border-hairline bg-card p-5 transition hover:border-accent/30"
            >
              <div className="flex flex-wrap items-center gap-2 text-[0.7rem] font-semibold uppercase tracking-wide">
                {p.topic && (
                  <span className="rounded-full bg-accent-soft px-2.5 py-0.5 text-accent">
                    {p.topic}
                  </span>
                )}
                <span className="text-ink-muted">{p.publicationDate}</span>
                {p.citationCount > 0 && (
                  <span className="text-ink-muted">
                    {p.citationCount.toLocaleString()} citations
                  </span>
                )}
                {p.isOpenAccess && (
                  <span className="text-good-text">Open access</span>
                )}
              </div>
              <h2 className="mt-2 font-display text-lg font-semibold leading-snug text-ink">
                {p.title}
              </h2>
              <p className="mt-1 text-xs text-ink-secondary">
                {p.authors.slice(0, 4).join(", ")}
                {p.authors.length > 4 ? " et al." : ""}
                {p.venue ? ` · ${p.venue}` : ""}
              </p>
              {p.abstract && (
                <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-ink-secondary">
                  {p.abstract}
                </p>
              )}
              <div className="mt-3 flex flex-wrap items-center gap-3">
                <button
                  onClick={() => summarize(p)}
                  className="rounded-lg bg-accent px-4 py-1.5 text-sm font-semibold text-white transition hover:bg-[#3b2e8a]"
                >
                  Deep brief →
                </button>
                {p.doi && (
                  <a
                    href={p.doi}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-medium text-ink-secondary underline decoration-hairline underline-offset-4 hover:text-accent"
                  >
                    Original paper
                  </a>
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
