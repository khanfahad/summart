import { NextRequest, NextResponse } from "next/server";
import { searchPapers } from "@/lib/scholar";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  try {
    const { query } = (await req.json()) as { query?: string };
    if (!query || query.trim().length < 3) {
      return NextResponse.json(
        { error: "Enter a paper title or DOI." },
        { status: 400 }
      );
    }
    const results = await searchPapers(query.trim());
    return NextResponse.json({ results });
  } catch (err) {
    console.error("resolve route failed:", err);
    return NextResponse.json(
      { error: "Paper lookup failed — the citation service may be busy. Try again." },
      { status: 502 }
    );
  }
}
