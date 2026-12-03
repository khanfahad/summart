// The structured "visual brief" every paper is distilled into.
// This schema is enforced server-side via the Claude API's structured
// outputs (output_config.format), so the UI can rely on its shape.

export interface PaperSummary {
  meta: {
    title: string;
    authors: string[];
    year: number | null;
    venue: string | null;
    doi: string | null;
    paper_type:
      | "rct"
      | "quasi_experiment"
      | "observational"
      | "longitudinal"
      | "cross_sectional"
      | "meta_analysis"
      | "systematic_review"
      | "case_study"
      | "qualitative"
      | "theoretical"
      | "psychometric"
      | "other";
    reading_time_original_minutes: number;
  };
  one_liner: string;
  tldr: string;
  why_it_matters: string;
  research_question: string;
  study_flow: Array<{
    stage: string;
    detail: string;
  }>;
  sample: {
    n: number | null;
    n_verbatim: string | null;
    population: string;
    recruitment: string | null;
    notable_characteristics: string[];
  };
  key_findings: Array<{
    headline: string;
    explanation: string;
    supported_by: "stated_in_paper" | "interpreted";
    verbatim_evidence: string | null;
  }>;
  statistics: Array<{
    label: string;
    value_verbatim: string;
    kind:
      | "effect_size"
      | "p_value"
      | "confidence_interval"
      | "correlation"
      | "odds_ratio"
      | "descriptive"
      | "model_fit"
      | "reliability"
      | "other";
    magnitude: "negligible" | "small" | "medium" | "large" | "not_applicable";
    magnitude_score: number | null; // 0-1 normalized for visualization, null if N/A
    plain_language: string;
  }>;
  limitations: Array<{
    limitation: string;
    severity: "minor" | "moderate" | "major";
    why_it_matters: string;
  }>;
  practice_takeaways: Array<{
    audience: "clinician" | "researcher" | "student" | "educator";
    takeaway: string;
  }>;
  jargon_buster: Array<{
    term: string;
    plain_definition: string;
  }>;
  quality_signals: {
    preregistered: boolean | null;
    open_data: boolean | null;
    replication: boolean | null;
    conflicts_of_interest_noted: boolean | null;
    sample_size_adequate: "yes" | "questionable" | "no" | "unclear";
  };
  source_depth: "full_text" | "abstract_only";
}

// JSON Schema handed to the Claude API. Structured-output rules:
// every object needs additionalProperties:false and a required list;
// no min/max or length constraints.
//
// No nullable fields: type arrays like ["string", "null"] count as union
// types, which blow up the compiled grammar ("The compiled grammar is too
// large"). Each "unknown" is a sentinel instead — "" for strings, 0 for
// counts/years, -1 for magnitude_score, "not_reported" for quality flags —
// and normalizeSummary() maps them back to null for the UI.
const QUALITY_FLAG = {
  type: "string",
  enum: ["yes", "no", "not_reported"],
  description: '"not_reported" when the source simply doesn\'t say.',
} as const;

export const PAPER_SUMMARY_JSON_SCHEMA = {
  type: "object",
  additionalProperties: false,
  required: [
    "meta",
    "one_liner",
    "tldr",
    "why_it_matters",
    "research_question",
    "study_flow",
    "sample",
    "key_findings",
    "statistics",
    "limitations",
    "practice_takeaways",
    "jargon_buster",
    "quality_signals",
    "source_depth",
  ],
  properties: {
    meta: {
      type: "object",
      additionalProperties: false,
      required: [
        "title",
        "authors",
        "year",
        "venue",
        "doi",
        "paper_type",
        "reading_time_original_minutes",
      ],
      properties: {
        title: { type: "string" },
        authors: { type: "array", items: { type: "string" } },
        year: { type: "integer", description: "Publication year, or 0 if unknown." },
        venue: { type: "string", description: 'Journal or venue, or "" if unknown.' },
        doi: { type: "string", description: 'Bare DOI, or "" if unknown.' },
        paper_type: {
          type: "string",
          enum: [
            "rct",
            "quasi_experiment",
            "observational",
            "longitudinal",
            "cross_sectional",
            "meta_analysis",
            "systematic_review",
            "case_study",
            "qualitative",
            "theoretical",
            "psychometric",
            "other",
          ],
        },
        reading_time_original_minutes: {
          type: "integer",
          description:
            "Rough estimate of how long the original paper takes to read.",
        },
      },
    },
    one_liner: {
      type: "string",
      description:
        "A single memorable sentence a student could repeat to a friend.",
    },
    tldr: {
      type: "string",
      description:
        "3-5 sentences that go beyond the abstract: what was done, what was found, and the one nuance the abstract glosses over.",
    },
    why_it_matters: {
      type: "string",
      description:
        "Why this paper matters for the field or for practice, in 2-3 sentences.",
    },
    research_question: { type: "string" },
    study_flow: {
      type: "array",
      description:
        "The study as a sequence of stages (recruitment -> conditions -> measures -> analysis -> result). Used to render a visual flow diagram.",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["stage", "detail"],
        properties: {
          stage: { type: "string", description: "Short label, 1-4 words." },
          detail: { type: "string", description: "One sentence of detail." },
        },
      },
    },
    sample: {
      type: "object",
      additionalProperties: false,
      required: [
        "n",
        "n_verbatim",
        "population",
        "recruitment",
        "notable_characteristics",
      ],
      properties: {
        n: {
          type: "integer",
          description: "Total sample size, or 0 if not reported.",
        },
        n_verbatim: {
          type: "string",
          description:
            "The sample size exactly as reported in the paper, e.g. 'N = 243 (final analytic sample n = 198)', or \"\" if not reported.",
        },
        population: { type: "string" },
        recruitment: {
          type: "string",
          description: 'How participants were recruited, or "" if not reported.',
        },
        notable_characteristics: { type: "array", items: { type: "string" } },
      },
    },
    key_findings: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "headline",
          "explanation",
          "supported_by",
          "verbatim_evidence",
        ],
        properties: {
          headline: {
            type: "string",
            description: "Punchy finding headline, max ~12 words.",
          },
          explanation: { type: "string" },
          supported_by: {
            type: "string",
            enum: ["stated_in_paper", "interpreted"],
            description:
              "'stated_in_paper' only if the claim appears explicitly in the source; 'interpreted' for any synthesis or inference.",
          },
          verbatim_evidence: {
            type: "string",
            description:
              'A short exact quote from the paper backing this finding, or "" if there is none.',
          },
        },
      },
    },
    statistics: {
      type: "array",
      description:
        "The load-bearing numbers, copied verbatim and translated to plain language. Never invent or round differently than the paper.",
      items: {
        type: "object",
        additionalProperties: false,
        required: [
          "label",
          "value_verbatim",
          "kind",
          "magnitude",
          "magnitude_score",
          "plain_language",
        ],
        properties: {
          label: { type: "string" },
          value_verbatim: {
            type: "string",
            description:
              "The statistic exactly as printed in the paper, e.g. 'd = 0.42, 95% CI [0.18, 0.66]'.",
          },
          kind: {
            type: "string",
            enum: [
              "effect_size",
              "p_value",
              "confidence_interval",
              "correlation",
              "odds_ratio",
              "descriptive",
              "model_fit",
              "reliability",
              "other",
            ],
          },
          magnitude: {
            type: "string",
            enum: ["negligible", "small", "medium", "large", "not_applicable"],
          },
          magnitude_score: {
            type: "number",
            description:
              "0 to 1 normalized magnitude for visualization (e.g. Cohen's d of 0.8+ maps near 1). Use -1 when not meaningful.",
          },
          plain_language: {
            type: "string",
            description:
              "What this number means in everyday terms, including benchmarks (e.g. 'a medium effect - noticeable in daily life but far from deterministic').",
          },
        },
      },
    },
    limitations: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["limitation", "severity", "why_it_matters"],
        properties: {
          limitation: { type: "string" },
          severity: {
            type: "string",
            enum: ["minor", "moderate", "major"],
          },
          why_it_matters: { type: "string" },
        },
      },
    },
    practice_takeaways: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["audience", "takeaway"],
        properties: {
          audience: {
            type: "string",
            enum: ["clinician", "researcher", "student", "educator"],
          },
          takeaway: { type: "string" },
        },
      },
    },
    jargon_buster: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["term", "plain_definition"],
        properties: {
          term: { type: "string" },
          plain_definition: { type: "string" },
        },
      },
    },
    quality_signals: {
      type: "object",
      additionalProperties: false,
      required: [
        "preregistered",
        "open_data",
        "replication",
        "conflicts_of_interest_noted",
        "sample_size_adequate",
      ],
      properties: {
        preregistered: QUALITY_FLAG,
        open_data: QUALITY_FLAG,
        replication: QUALITY_FLAG,
        conflicts_of_interest_noted: QUALITY_FLAG,
        sample_size_adequate: {
          type: "string",
          enum: ["yes", "questionable", "no", "unclear"],
        },
      },
    },
    source_depth: {
      type: "string",
      enum: ["full_text", "abstract_only"],
      description:
        "'full_text' when the whole paper was available; 'abstract_only' when only the abstract/metadata was summarized.",
    },
  },
} as const;

// ---------------------------------------------------------------------------
// Map the model's sentinel values back to the nullable PaperSummary shape the
// UI expects. Defensive about missing fields too, so the UI can't crash on a
// partial object (e.g. from the unconstrained fallback request).

type Raw = Record<string, unknown>;

const obj = (v: unknown): Raw =>
  v && typeof v === "object" && !Array.isArray(v) ? (v as Raw) : {};
const arr = (v: unknown): Raw[] => (Array.isArray(v) ? v.map(obj) : []);
const str = (v: unknown): string => (typeof v === "string" ? v : "");
const strList = (v: unknown): string[] =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
const optStr = (v: unknown): string | null => {
  const s = str(v).trim();
  return s === "" ? null : s;
};
const positiveInt = (v: unknown): number | null =>
  typeof v === "number" && Number.isFinite(v) && v > 0 ? Math.round(v) : null;
const flag = (v: unknown): boolean | null =>
  v === "yes" || v === true ? true : v === "no" || v === false ? false : null;
const oneOf = <T extends string>(v: unknown, options: readonly T[], fallback: T): T =>
  options.includes(v as T) ? (v as T) : fallback;

export function normalizeSummary(input: unknown): PaperSummary {
  const r = obj(input);
  const meta = obj(r.meta);
  const sample = obj(r.sample);
  const q = obj(r.quality_signals);

  return {
    meta: {
      title: str(meta.title),
      authors: strList(meta.authors),
      year: positiveInt(meta.year),
      venue: optStr(meta.venue),
      doi: optStr(meta.doi),
      paper_type: oneOf(
        meta.paper_type,
        [
          "rct",
          "quasi_experiment",
          "observational",
          "longitudinal",
          "cross_sectional",
          "meta_analysis",
          "systematic_review",
          "case_study",
          "qualitative",
          "theoretical",
          "psychometric",
          "other",
        ] as const,
        "other"
      ),
      reading_time_original_minutes: positiveInt(meta.reading_time_original_minutes) ?? 0,
    },
    one_liner: str(r.one_liner),
    tldr: str(r.tldr),
    why_it_matters: str(r.why_it_matters),
    research_question: str(r.research_question),
    study_flow: arr(r.study_flow).map((s) => ({
      stage: str(s.stage),
      detail: str(s.detail),
    })),
    sample: {
      n: positiveInt(sample.n),
      n_verbatim: optStr(sample.n_verbatim),
      population: str(sample.population),
      recruitment: optStr(sample.recruitment),
      notable_characteristics: strList(sample.notable_characteristics),
    },
    key_findings: arr(r.key_findings).map((f) => ({
      headline: str(f.headline),
      explanation: str(f.explanation),
      supported_by: oneOf(
        f.supported_by,
        ["stated_in_paper", "interpreted"] as const,
        "interpreted"
      ),
      verbatim_evidence: optStr(f.verbatim_evidence),
    })),
    statistics: arr(r.statistics).map((s) => ({
      label: str(s.label),
      value_verbatim: str(s.value_verbatim),
      kind: oneOf(
        s.kind,
        [
          "effect_size",
          "p_value",
          "confidence_interval",
          "correlation",
          "odds_ratio",
          "descriptive",
          "model_fit",
          "reliability",
          "other",
        ] as const,
        "other"
      ),
      magnitude: oneOf(
        s.magnitude,
        ["negligible", "small", "medium", "large", "not_applicable"] as const,
        "not_applicable"
      ),
      magnitude_score:
        typeof s.magnitude_score === "number" &&
        s.magnitude_score >= 0 &&
        s.magnitude_score <= 1
          ? s.magnitude_score
          : null,
      plain_language: str(s.plain_language),
    })),
    limitations: arr(r.limitations).map((l) => ({
      limitation: str(l.limitation),
      severity: oneOf(l.severity, ["minor", "moderate", "major"] as const, "moderate"),
      why_it_matters: str(l.why_it_matters),
    })),
    practice_takeaways: arr(r.practice_takeaways).map((t) => ({
      audience: oneOf(
        t.audience,
        ["clinician", "researcher", "student", "educator"] as const,
        "student"
      ),
      takeaway: str(t.takeaway),
    })),
    jargon_buster: arr(r.jargon_buster).map((j) => ({
      term: str(j.term),
      plain_definition: str(j.plain_definition),
    })),
    quality_signals: {
      preregistered: flag(q.preregistered),
      open_data: flag(q.open_data),
      replication: flag(q.replication),
      conflicts_of_interest_noted: flag(q.conflicts_of_interest_noted),
      sample_size_adequate: oneOf(
        q.sample_size_adequate,
        ["yes", "questionable", "no", "unclear"] as const,
        "unclear"
      ),
    },
    source_depth: oneOf(
      r.source_depth,
      ["full_text", "abstract_only"] as const,
      "full_text"
    ),
  };
}
