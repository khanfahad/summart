import type { PaperSummary } from "@/lib/summary-schema";

const PAPER_TYPE_LABELS: Record<PaperSummary["meta"]["paper_type"], string> = {
  rct: "Randomized controlled trial",
  quasi_experiment: "Quasi-experiment",
  observational: "Observational study",
  longitudinal: "Longitudinal study",
  cross_sectional: "Cross-sectional study",
  meta_analysis: "Meta-analysis",
  systematic_review: "Systematic review",
  case_study: "Case study",
  qualitative: "Qualitative study",
  theoretical: "Theoretical paper",
  psychometric: "Psychometric study",
  other: "Study",
};

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mb-4 flex items-center gap-3 font-display text-xl font-semibold text-ink">
      {children}
      <span className="h-px flex-1 bg-hairline" aria-hidden />
    </h2>
  );
}

function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={`rounded-xl border border-hairline bg-card p-5 shadow-[0_1px_2px_rgba(25,24,23,0.04)] ${className}`}
    >
      {children}
    </div>
  );
}

/* ---------- Study flow: the paper as a story, step by step ---------- */

function StudyFlow({ flow }: { flow: PaperSummary["study_flow"] }) {
  if (flow.length === 0) return null;
  return (
    <ol className="relative space-y-0">
      {flow.map((step, i) => (
        <li key={i} className="relative flex gap-4 pb-5 last:pb-0">
          <div className="flex flex-col items-center">
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-accent text-xs font-bold text-white">
              {i + 1}
            </span>
            {i < flow.length - 1 && (
              <span className="mt-1 w-0.5 flex-1 rounded bg-accent-soft" aria-hidden />
            )}
          </div>
          <div className="pt-0.5">
            <p className="text-sm font-semibold uppercase tracking-wide text-accent">
              {step.stage}
            </p>
            <p className="mt-0.5 text-[0.95rem] leading-relaxed text-ink-secondary">
              {step.detail}
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

/* ---------- The numbers: verbatim stats + magnitude bars ---------- */

const MAGNITUDE_LABELS: Record<string, string> = {
  negligible: "Negligible",
  small: "Small",
  medium: "Medium",
  large: "Large",
  not_applicable: "",
};

function StatRow({ stat }: { stat: PaperSummary["statistics"][number] }) {
  const pct =
    stat.magnitude_score != null
      ? Math.round(Math.min(1, Math.max(0, stat.magnitude_score)) * 100)
      : null;
  return (
    <div className="border-b border-hairline py-4 last:border-b-0 last:pb-0 first:pt-0">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-sm font-semibold text-ink">{stat.label}</p>
        <code className="rounded bg-paper px-2 py-0.5 font-mono text-[0.8rem] text-ink">
          {stat.value_verbatim}
        </code>
      </div>
      {pct != null && (
        <div className="mt-2 flex items-center gap-3">
          <div
            className="h-2 flex-1 overflow-hidden rounded-full bg-data-track"
            role="img"
            aria-label={`Magnitude: ${MAGNITUDE_LABELS[stat.magnitude] || stat.magnitude}, ${pct} of 100`}
          >
            <div
              className="h-full rounded-full bg-data"
              style={{ width: `${Math.max(pct, 3)}%` }}
            />
          </div>
          <span className="w-20 shrink-0 text-right text-xs font-medium text-ink-secondary">
            {MAGNITUDE_LABELS[stat.magnitude]}
          </span>
        </div>
      )}
      <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
        {stat.plain_language}
      </p>
    </div>
  );
}

/* ---------- Limitations: severity always icon + label, never color alone ---------- */

const SEVERITY_STYLE: Record<
  string,
  { label: string; icon: string; chip: string; border: string }
> = {
  minor: {
    label: "Minor",
    icon: "◦",
    chip: "bg-[#fdf3dc] text-[#7a5200]",
    border: "border-l-warning",
  },
  moderate: {
    label: "Moderate",
    icon: "▲",
    chip: "bg-[#fdeae2] text-[#8a3a1b]",
    border: "border-l-serious",
  },
  major: {
    label: "Major",
    icon: "■",
    chip: "bg-[#fbe4e4] text-[#8f1d1d]",
    border: "border-l-critical",
  },
};

function LimitationCard({
  item,
}: {
  item: PaperSummary["limitations"][number];
}) {
  const s = SEVERITY_STYLE[item.severity] ?? SEVERITY_STYLE.minor;
  return (
    <div
      className={`rounded-lg border border-hairline border-l-4 bg-card p-4 ${s.border}`}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-sm font-semibold leading-snug text-ink">
          {item.limitation}
        </p>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[0.7rem] font-bold uppercase tracking-wide ${s.chip}`}
        >
          {s.icon} {s.label}
        </span>
      </div>
      <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
        {item.why_it_matters}
      </p>
    </div>
  );
}

/* ---------- Quality signals: stat tiles, icon + label ---------- */

function QualityTile({
  label,
  value,
}: {
  label: string;
  value: boolean | null;
}) {
  const display =
    value === true
      ? { icon: "✓", text: "Yes", cls: "text-good-text" }
      : value === false
        ? { icon: "✕", text: "No", cls: "text-critical" }
        : { icon: "–", text: "Not reported", cls: "text-ink-muted" };
  return (
    <div className="rounded-lg border border-hairline bg-card px-3.5 py-3">
      <p className="text-[0.7rem] font-semibold uppercase tracking-wide text-ink-muted">
        {label}
      </p>
      <p className={`mt-1 text-sm font-semibold ${display.cls}`}>
        <span aria-hidden>{display.icon}</span> {display.text}
      </p>
    </div>
  );
}

const SAMPLE_ADEQUACY: Record<
  string,
  { text: string; cls: string; icon: string }
> = {
  yes: { text: "Adequate", cls: "text-good-text", icon: "✓" },
  questionable: { text: "Questionable", cls: "text-[#8a3a1b]", icon: "▲" },
  no: { text: "Underpowered", cls: "text-critical", icon: "✕" },
  unclear: { text: "Unclear", cls: "text-ink-muted", icon: "–" },
};

/* ---------- Audience chips for takeaways ---------- */

const AUDIENCE_LABEL: Record<string, string> = {
  clinician: "For clinicians",
  researcher: "For researchers",
  student: "For students",
  educator: "For educators",
};

/* ==================== Main view ==================== */

export default function SummaryView({ summary }: { summary: PaperSummary }) {
  const m = summary.meta;
  return (
    <article className="mx-auto max-w-3xl">
      {/* Header */}
      <header className="mb-8">
        <div className="mb-3 flex flex-wrap items-center gap-2 text-xs font-semibold">
          <span className="rounded-full bg-accent-soft px-3 py-1 uppercase tracking-wide text-accent">
            {PAPER_TYPE_LABELS[m.paper_type]}
          </span>
          <span
            className={`rounded-full px-3 py-1 uppercase tracking-wide ${
              summary.source_depth === "full_text"
                ? "bg-[#e7f4e7] text-good-text"
                : "bg-[#fdf3dc] text-[#7a5200]"
            }`}
          >
            {summary.source_depth === "full_text"
              ? "Full text read"
              : "Abstract only"}
          </span>
          <span className="rounded-full bg-paper px-3 py-1 uppercase tracking-wide text-ink-muted ring-1 ring-hairline">
            ~{m.reading_time_original_minutes} min paper → 3 min brief
          </span>
        </div>
        <h1 className="font-display text-2xl font-semibold leading-snug text-ink sm:text-[1.7rem]">
          {m.title}
        </h1>
        <p className="mt-2 text-sm text-ink-secondary">
          {m.authors.slice(0, 6).join(", ")}
          {m.authors.length > 6 ? " et al." : ""}
          {m.venue ? ` · ${m.venue}` : ""}
          {m.year ? ` · ${m.year}` : ""}
          {m.doi ? (
            <>
              {" · "}
              <a
                href={`https://doi.org/${m.doi.replace(/^https?:\/\/doi\.org\//, "")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-accent underline decoration-accent-soft underline-offset-2 hover:decoration-accent"
              >
                DOI
              </a>
            </>
          ) : null}
        </p>
      </header>

      {/* One-liner hero */}
      <Card className="mb-6 border-accent/25 bg-accent-soft/50">
        <p className="font-display text-xl font-medium leading-relaxed text-ink sm:text-[1.35rem]">
          “{summary.one_liner}”
        </p>
      </Card>

      {/* TLDR + why it matters */}
      <section className="mb-10 grid gap-4 sm:grid-cols-[3fr_2fr]">
        <Card>
          <p className="mb-2 text-[0.7rem] font-bold uppercase tracking-wider text-ink-muted">
            Beyond the abstract
          </p>
          <p className="text-[0.95rem] leading-relaxed text-ink">
            {summary.tldr}
          </p>
        </Card>
        <Card>
          <p className="mb-2 text-[0.7rem] font-bold uppercase tracking-wider text-ink-muted">
            Why it matters
          </p>
          <p className="text-[0.95rem] leading-relaxed text-ink-secondary">
            {summary.why_it_matters}
          </p>
        </Card>
      </section>

      {/* Study at a glance */}
      <section className="mb-10">
        <SectionTitle>How the study worked</SectionTitle>
        <div className="grid gap-4 md:grid-cols-[3fr_2fr]">
          <Card>
            <p className="mb-4 text-sm italic leading-relaxed text-ink-secondary">
              Research question: {summary.research_question}
            </p>
            <StudyFlow flow={summary.study_flow} />
          </Card>
          <div className="space-y-4">
            <Card>
              <p className="mb-1 text-[0.7rem] font-bold uppercase tracking-wider text-ink-muted">
                Sample
              </p>
              {summary.sample.n != null && (
                <p className="font-display text-4xl font-semibold text-ink">
                  {summary.sample.n.toLocaleString()}
                </p>
              )}
              {summary.sample.n_verbatim && (
                <p className="mt-0.5 font-mono text-xs text-ink-muted">
                  {summary.sample.n_verbatim}
                </p>
              )}
              <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                {summary.sample.population}
              </p>
              {summary.sample.recruitment && (
                <p className="mt-1 text-xs text-ink-muted">
                  Recruited via {summary.sample.recruitment}
                </p>
              )}
              {summary.sample.notable_characteristics.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-1.5">
                  {summary.sample.notable_characteristics.map((c, i) => (
                    <li
                      key={i}
                      className="rounded-full bg-paper px-2.5 py-1 text-xs text-ink-secondary ring-1 ring-hairline"
                    >
                      {c}
                    </li>
                  ))}
                </ul>
              )}
            </Card>
            <Card>
              <p className="mb-2.5 text-[0.7rem] font-bold uppercase tracking-wider text-ink-muted">
                Rigor check
              </p>
              <div className="grid grid-cols-2 gap-2">
                <QualityTile
                  label="Preregistered"
                  value={summary.quality_signals.preregistered}
                />
                <QualityTile
                  label="Open data"
                  value={summary.quality_signals.open_data}
                />
                <QualityTile
                  label="Replication"
                  value={summary.quality_signals.replication}
                />
                <div className="rounded-lg border border-hairline bg-card px-3.5 py-3">
                  <p className="text-[0.7rem] font-semibold uppercase tracking-wide text-ink-muted">
                    Sample size
                  </p>
                  {(() => {
                    const a =
                      SAMPLE_ADEQUACY[
                        summary.quality_signals.sample_size_adequate
                      ] ?? SAMPLE_ADEQUACY.unclear;
                    return (
                      <p className={`mt-1 text-sm font-semibold ${a.cls}`}>
                        <span aria-hidden>{a.icon}</span> {a.text}
                      </p>
                    );
                  })()}
                </div>
              </div>
            </Card>
          </div>
        </div>
      </section>

      {/* Key findings */}
      <section className="mb-10">
        <SectionTitle>What they found</SectionTitle>
        <div className="space-y-4">
          {summary.key_findings.map((f, i) => (
            <Card key={i}>
              <div className="flex items-start justify-between gap-3">
                <h3 className="font-display text-lg font-semibold leading-snug text-ink">
                  {f.headline}
                </h3>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-wide ${
                    f.supported_by === "stated_in_paper"
                      ? "bg-[#e7f4e7] text-good-text"
                      : "bg-accent-soft text-accent"
                  }`}
                  title={
                    f.supported_by === "stated_in_paper"
                      ? "This claim appears explicitly in the paper"
                      : "This is Summart's synthesis or interpretation"
                  }
                >
                  {f.supported_by === "stated_in_paper"
                    ? "In the paper"
                    : "Interpretation"}
                </span>
              </div>
              <p className="mt-2 text-[0.95rem] leading-relaxed text-ink-secondary">
                {f.explanation}
              </p>
              {f.verbatim_evidence && (
                <blockquote className="mt-3 border-l-2 border-accent/40 pl-3 text-sm italic leading-relaxed text-ink-muted">
                  “{f.verbatim_evidence}”
                </blockquote>
              )}
            </Card>
          ))}
        </div>
      </section>

      {/* The numbers */}
      {summary.statistics.length > 0 && (
        <section className="mb-10">
          <SectionTitle>The numbers, translated</SectionTitle>
          <Card>
            {summary.statistics.map((s, i) => (
              <StatRow key={i} stat={s} />
            ))}
          </Card>
          <p className="mt-2 text-xs text-ink-muted">
            Values in <code className="font-mono">monospace</code> are copied
            verbatim from the paper. Bars show standardized magnitude, not raw
            values.
          </p>
        </section>
      )}

      {/* Limitations */}
      {summary.limitations.length > 0 && (
        <section className="mb-10">
          <SectionTitle>Read with caution</SectionTitle>
          <div className="grid gap-3 sm:grid-cols-2">
            {summary.limitations.map((l, i) => (
              <LimitationCard key={i} item={l} />
            ))}
          </div>
        </section>
      )}

      {/* Takeaways */}
      {summary.practice_takeaways.length > 0 && (
        <section className="mb-10">
          <SectionTitle>So what do I do with this?</SectionTitle>
          <div className="space-y-3">
            {summary.practice_takeaways.map((t, i) => (
              <div key={i} className="flex items-start gap-3">
                <span className="mt-0.5 shrink-0 rounded-full bg-accent-soft px-2.5 py-1 text-[0.68rem] font-bold uppercase tracking-wide text-accent">
                  {AUDIENCE_LABEL[t.audience] ?? t.audience}
                </span>
                <p className="text-[0.95rem] leading-relaxed text-ink">
                  {t.takeaway}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Jargon buster */}
      {summary.jargon_buster.length > 0 && (
        <section className="mb-6">
          <SectionTitle>Jargon buster</SectionTitle>
          <dl className="grid gap-3 sm:grid-cols-2">
            {summary.jargon_buster.map((j, i) => (
              <div
                key={i}
                className="rounded-lg border border-hairline bg-card p-4"
              >
                <dt className="text-sm font-bold text-ink">{j.term}</dt>
                <dd className="mt-1 text-sm leading-relaxed text-ink-secondary">
                  {j.plain_definition}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      )}
    </article>
  );
}
