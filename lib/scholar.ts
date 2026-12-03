// Paper lookup via the Semantic Scholar Graph API (free, no key required for
// modest volume), falling back to OpenAlex when it's rate-limited or has no
// match. Used to resolve a typed title/DOI into metadata + an open-access PDF
// link when one exists.

import { reconstructAbstract } from "@/lib/openalex";

export interface ResolvedPaper {
  paperId: string;
  title: string;
  authors: string[];
  year: number | null;
  venue: string | null;
  doi: string | null;
  abstract: string | null;
  openAccessPdfUrl: string | null;
  citationCount: number | null;
  tldr: string | null;
}

const S2_BASE = "https://api.semanticscholar.org/graph/v1";
const FIELDS =
  "title,abstract,year,authors,venue,externalIds,openAccessPdf,citationCount,tldr";

interface S2Paper {
  paperId: string;
  title: string;
  abstract: string | null;
  year: number | null;
  venue: string | null;
  authors?: Array<{ name: string }>;
  externalIds?: { DOI?: string };
  openAccessPdf?: { url: string } | null;
  citationCount?: number;
  tldr?: { text: string } | null;
}

function toResolved(p: S2Paper): ResolvedPaper {
  return {
    paperId: p.paperId,
    title: p.title,
    authors: (p.authors ?? []).map((a) => a.name),
    year: p.year ?? null,
    venue: p.venue || null,
    doi: p.externalIds?.DOI ?? null,
    abstract: p.abstract ?? null,
    openAccessPdfUrl: p.openAccessPdf?.url ?? null,
    citationCount: p.citationCount ?? null,
    tldr: p.tldr?.text ?? null,
  };
}

// Keyless Semantic Scholar requests share one global rate limit, so 429s are
// routine (especially from shared cloud IPs like Vercel's). Retry briefly,
// then fall back to OpenAlex. An optional SEMANTIC_SCHOLAR_API_KEY gets a
// dedicated quota.
async function s2Fetch(path: string): Promise<Response> {
  const headers: Record<string, string> = { accept: "application/json" };
  if (process.env.SEMANTIC_SCHOLAR_API_KEY) {
    headers["x-api-key"] = process.env.SEMANTIC_SCHOLAR_API_KEY;
  }
  let res = await fetch(`${S2_BASE}${path}`, { headers });
  for (const delayMs of [600, 1500]) {
    if (res.status !== 429 && res.status < 500) break;
    await new Promise((r) => setTimeout(r, delayMs));
    res = await fetch(`${S2_BASE}${path}`, { headers });
  }
  return res;
}

async function searchSemanticScholar(
  query: string,
  doi: string | null
): Promise<ResolvedPaper[]> {
  if (doi) {
    const res = await s2Fetch(`/paper/DOI:${encodeURIComponent(doi)}?fields=${FIELDS}`);
    if (res.status === 404) return [];
    if (!res.ok) throw new Error(`Semantic Scholar error ${res.status}`);
    return [toResolved((await res.json()) as S2Paper)];
  }
  const res = await s2Fetch(
    `/paper/search?query=${encodeURIComponent(query)}&limit=8&fields=${FIELDS}`
  );
  if (!res.ok) throw new Error(`Semantic Scholar error ${res.status}`);
  const data = (await res.json()) as { data?: S2Paper[] };
  return (data.data ?? []).map(toResolved);
}

interface OpenAlexWork {
  id: string;
  display_name: string | null;
  publication_year: number | null;
  doi: string | null;
  cited_by_count: number | null;
  authorships?: Array<{ author?: { display_name?: string } }>;
  primary_location?: {
    source?: { display_name?: string } | null;
    pdf_url?: string | null;
  } | null;
  best_oa_location?: { pdf_url?: string | null } | null;
  abstract_inverted_index?: Record<string, number[]> | null;
}

function openAlexToResolved(w: OpenAlexWork): ResolvedPaper {
  return {
    paperId: w.id,
    title: w.display_name ?? "Untitled",
    authors: (w.authorships ?? [])
      .map((a) => a.author?.display_name)
      .filter((n): n is string => Boolean(n)),
    year: w.publication_year ?? null,
    venue: w.primary_location?.source?.display_name ?? null,
    doi: w.doi ? w.doi.replace(/^https?:\/\/doi\.org\//i, "") : null,
    abstract: reconstructAbstract(w.abstract_inverted_index),
    openAccessPdfUrl:
      w.best_oa_location?.pdf_url ?? w.primary_location?.pdf_url ?? null,
    citationCount: w.cited_by_count ?? null,
    tldr: null,
  };
}

async function searchOpenAlex(
  query: string,
  doi: string | null
): Promise<ResolvedPaper[]> {
  const base = "https://api.openalex.org/works";
  const url = doi
    ? `${base}/doi:${encodeURIComponent(doi)}?mailto=hello@summart.app`
    : `${base}?${new URLSearchParams({
        search: query,
        "per-page": "8",
        mailto: "hello@summart.app",
      })}`;
  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (doi && res.status === 404) return [];
  if (!res.ok) throw new Error(`OpenAlex error ${res.status}`);
  const data = (await res.json()) as OpenAlexWork | { results?: OpenAlexWork[] };
  const works = doi ? [data as OpenAlexWork] : ((data as { results?: OpenAlexWork[] }).results ?? []);
  return works.filter((w) => w.display_name).map(openAlexToResolved);
}

export async function searchPapers(query: string): Promise<ResolvedPaper[]> {
  // A pasted DOI (bare, doi:, or a doi.org link) resolves directly; anything
  // else goes through title search.
  const doi =
    query.match(/10\.\d{4,9}\/\S+/)?.[0].replace(/[.,;)\]}>"']+$/, "") ?? null;

  try {
    const results = await searchSemanticScholar(query, doi);
    if (results.length > 0) return results;
  } catch (err) {
    console.warn("Semantic Scholar lookup failed; trying OpenAlex:", err);
  }
  return searchOpenAlex(query, doi);
}
