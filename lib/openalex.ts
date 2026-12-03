// Latest-research feed via OpenAlex (free, no key; a mailto puts us in the
// polite pool). Psychology is field 32 in OpenAlex's topic taxonomy; its
// subfields give us the main-topic filter chips.

export const PSYCH_SUBFIELDS = [
  { id: "3203", label: "Clinical" },
  { id: "3207", label: "Social" },
  { id: "3205", label: "Cognitive & Experimental" },
  { id: "3204", label: "Developmental & Educational" },
  { id: "3206", label: "Neuropsychology" },
  { id: "3202", label: "Applied" },
] as const;

export type TimeRange = "day" | "week" | "month" | "year";

export interface FeedPaper {
  id: string;
  title: string;
  authors: string[];
  venue: string | null;
  publicationDate: string;
  doi: string | null;
  citationCount: number;
  isOpenAccess: boolean;
  openAccessPdfUrl: string | null;
  topic: string | null;
  abstract: string | null;
}

interface OpenAlexWork {
  id: string;
  title: string | null;
  display_name: string | null;
  publication_date: string;
  doi: string | null;
  cited_by_count: number;
  authorships?: Array<{ author?: { display_name?: string } }>;
  primary_location?: {
    source?: { display_name?: string } | null;
    pdf_url?: string | null;
  } | null;
  best_oa_location?: { pdf_url?: string | null } | null;
  open_access?: { is_oa?: boolean };
  primary_topic?: { display_name?: string } | null;
  abstract_inverted_index?: Record<string, number[]> | null;
}

function sinceDate(range: TimeRange): string {
  const d = new Date();
  const days = { day: 1, week: 7, month: 30, year: 365 }[range];
  d.setDate(d.getDate() - days);
  return d.toISOString().slice(0, 10);
}

// OpenAlex ships abstracts as an inverted index (word -> positions).
export function reconstructAbstract(
  idx: Record<string, number[]> | null | undefined
): string | null {
  if (!idx) return null;
  const words: string[] = [];
  for (const [word, positions] of Object.entries(idx)) {
    for (const pos of positions) words[pos] = word;
  }
  const text = words.filter(Boolean).join(" ");
  return text.length > 0 ? text : null;
}

export async function fetchFeed(opts: {
  range: TimeRange;
  subfield?: string; // one of PSYCH_SUBFIELDS ids
  query?: string; // the user's own topic area, free text
}): Promise<FeedPaper[]> {
  const filters = [
    `from_publication_date:${sinceDate(opts.range)}`,
    "type:article",
    opts.subfield
      ? `primary_topic.subfield.id:subfields/${opts.subfield}`
      : "primary_topic.field.id:fields/32",
  ];

  const params = new URLSearchParams({
    filter: filters.join(","),
    // Short windows: recency is the story. Longer windows: let citation
    // traction surface the significant papers.
    sort:
      opts.range === "day" || opts.range === "week"
        ? "publication_date:desc"
        : "cited_by_count:desc",
    "per-page": "25",
    mailto: "hello@summart.app",
  });
  if (opts.query) params.set("search", opts.query);

  const res = await fetch(`https://api.openalex.org/works?${params}`, {
    headers: { accept: "application/json" },
    next: { revalidate: 900 },
  });
  if (!res.ok) throw new Error(`OpenAlex error ${res.status}`);
  const data = (await res.json()) as { results?: OpenAlexWork[] };

  return (data.results ?? [])
    .filter((w) => w.title || w.display_name)
    .map((w) => ({
      id: w.id,
      title: (w.title ?? w.display_name) as string,
      authors: (w.authorships ?? [])
        .map((a) => a.author?.display_name)
        .filter((n): n is string => Boolean(n)),
      venue: w.primary_location?.source?.display_name ?? null,
      publicationDate: w.publication_date,
      doi: w.doi,
      citationCount: w.cited_by_count,
      isOpenAccess: Boolean(w.open_access?.is_oa),
      openAccessPdfUrl:
        w.best_oa_location?.pdf_url ?? w.primary_location?.pdf_url ?? null,
      topic: w.primary_topic?.display_name ?? null,
      abstract: reconstructAbstract(w.abstract_inverted_index),
    }));
}
