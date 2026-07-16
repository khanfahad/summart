import { NextRequest, NextResponse } from "next/server";
import { fetchFeed, TimeRange } from "@/lib/openalex";

export const runtime = "nodejs";

const RANGES: TimeRange[] = ["day", "week", "month", "year"];

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const rangeParam = searchParams.get("range") ?? "week";
  const range = (RANGES.includes(rangeParam as TimeRange)
    ? rangeParam
    : "week") as TimeRange;
  const subfield = searchParams.get("subfield") ?? undefined;
  const query = searchParams.get("q") ?? undefined;

  try {
    const papers = await fetchFeed({ range, subfield, query });
    return NextResponse.json({ papers });
  } catch (err) {
    console.error("feed route failed:", err);
    return NextResponse.json(
      { error: "Could not load the research feed. Try again shortly." },
      { status: 502 }
    );
  }
}
