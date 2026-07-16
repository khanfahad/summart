// Paper lookup via the Semantic Scholar Graph API (free, no key required for
// modest volume). Used to resolve a typed title/DOI into metadata + an
// open-access PDF link when one exists.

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

export async function searchPapers(query: string): Promise<ResolvedPaper[]> {
  // A pasted DOI resolves directly; anything else goes through title search.
  const doiMatch = query.match(/10\.\d{4,9}\/\S+/);
  if (doiMatch) {
    const res = await fetch(
      `${S2_BASE}/paper/DOI:${encodeURIComponent(doiMatch[0])}?fields=${FIELDS}`,
      { headers: { accept: "application/json" } }
    );
    if (res.status === 404) return [];
    if (!res.ok) throw new Error(`Semantic Scholar error ${res.status}`);
    return [toResolved((await res.json()) as S2Paper)];
  }

  const res = await fetch(
    `${S2_BASE}/paper/search?query=${encodeURIComponent(query)}&limit=8&fields=${FIELDS}`,
    { headers: { accept: "application/json" } }
  );
  if (!res.ok) throw new Error(`Semantic Scholar error ${res.status}`);
  const data = (await res.json()) as { data?: S2Paper[] };
  return (data.data ?? []).map(toResolved);
}
