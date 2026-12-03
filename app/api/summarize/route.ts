import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { PAPER_SUMMARY_JSON_SCHEMA, normalizeSummary } from "@/lib/summary-schema";
import { SUMMARIZER_SYSTEM_PROMPT, buildUserInstruction } from "@/lib/prompt";

export const runtime = "nodejs";
export const maxDuration = 300; // deep reads of long PDFs can take minutes

const MAX_PDF_BYTES = 32 * 1024 * 1024;
// Base64 inflates a PDF by ~33%; keep downloaded PDFs well under the API's
// 32 MB request limit. Bigger ones go to Claude by URL instead.
const MAX_DOWNLOAD_BYTES = 20 * 1024 * 1024;

type KnownMeta = {
  title?: string;
  authors?: string[];
  year?: number;
  venue?: string;
  doi?: string;
};

type Source = {
  depth: "full_text" | "abstract_only";
  content: Anthropic.ContentBlockParam[];
};

// constrained=true enforces the schema via structured outputs; false puts the
// schema in the system prompt instead (used only as a fallback).
function requestSummary(
  client: Anthropic,
  userContent: Anthropic.ContentBlockParam[],
  constrained: boolean
): Promise<Anthropic.Message> {
  const schema = PAPER_SUMMARY_JSON_SCHEMA as unknown as Record<string, unknown>;
  return client.messages
    .stream({
      model: "claude-opus-4-8",
      max_tokens: 32000,
      thinking: { type: "adaptive" },
      system: constrained
        ? SUMMARIZER_SYSTEM_PROMPT
        : `${SUMMARIZER_SYSTEM_PROMPT}\n\nRespond with only one JSON object (no prose, no code fences) that conforms to this JSON Schema:\n${JSON.stringify(schema)}`,
      ...(constrained
        ? { output_config: { format: { type: "json_schema" as const, schema } } }
        : {}),
      messages: [{ role: "user", content: userContent }],
    })
    .finalMessage();
}

async function summarizeWith(
  client: Anthropic,
  userContent: Anthropic.ContentBlockParam[]
): Promise<Anthropic.Message> {
  try {
    return await requestSummary(client, userContent, true);
  } catch (err) {
    // Safety net: if the API can't compile the schema into a decoding
    // grammar, retry once unconstrained. normalizeSummary() repairs any
    // shape drift, so the UI still gets a valid PaperSummary.
    if (
      err instanceof Anthropic.BadRequestError &&
      /grammar|schema is too complex/i.test(err.message)
    ) {
      console.warn("Summary schema rejected; retrying unconstrained:", err.message);
      return requestSummary(client, userContent, false);
    }
    throw err;
  }
}

// The API couldn't fetch or read the document (blocked download, landing
// page instead of a PDF, encrypted or damaged file).
function isDocumentError(err: unknown): boolean {
  return (
    err instanceof Anthropic.BadRequestError &&
    /download|pdf|document|file/i.test(err.message) &&
    !/grammar|schema/i.test(err.message)
  );
}

// The PDF URL comes from the client, so only follow it to public hosts.
function isPublicWebUrl(raw: string): boolean {
  try {
    const u = new URL(raw);
    const host = u.hostname.toLowerCase();
    return (
      (u.protocol === "https:" || u.protocol === "http:") &&
      host.includes(".") &&
      !/^[\d.]+$/.test(host) && // bare IPv4
      !host.startsWith("[") && // IPv6 literal
      !/(^|\.)(localhost|local|internal)$/.test(host)
    );
  } catch {
    return false;
  }
}

// Fetch an open-access PDF ourselves so Claude gets the bytes directly.
// Returns base64, or null if it isn't reachable or isn't actually a PDF
// (publishers often serve an HTML landing page or block bots).
async function downloadPdf(startUrl: string): Promise<string | null> {
  let url = startUrl;
  try {
    for (let hop = 0; hop < 6; hop++) {
      if (!isPublicWebUrl(url)) return null;
      const res = await fetch(url, {
        redirect: "manual", // validate every redirect target
        signal: AbortSignal.timeout(20_000),
        headers: {
          accept: "application/pdf,*/*;q=0.8",
          "user-agent": "Mozilla/5.0 (compatible; Summart/1.0)",
        },
      });
      if (res.status >= 300 && res.status < 400) {
        const next = res.headers.get("location");
        if (!next) return null;
        url = new URL(next, url).toString();
        continue;
      }
      if (!res.ok) return null;
      if (Number(res.headers.get("content-length") ?? 0) > MAX_DOWNLOAD_BYTES) {
        return null;
      }
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length > MAX_DOWNLOAD_BYTES) return null;
      if (!buf.subarray(0, 1024).includes("%PDF")) return null;
      return buf.toString("base64");
    }
  } catch (err) {
    console.warn("PDF download failed:", url, err);
  }
  return null;
}

export async function POST(req: NextRequest) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      {
        error:
          "ANTHROPIC_API_KEY is not configured. Add it to .env.local to enable summarization.",
      },
      { status: 503 }
    );
  }

  const client = new Anthropic();
  const contentType = req.headers.get("content-type") ?? "";
  const isUpload = contentType.includes("multipart/form-data");

  // Sources to try in order; a document that can't be fetched or read falls
  // through to the next one.
  const sources: Source[] = [];
  let hadPdfLink = false;

  try {
    if (isUpload) {
      // Path 1: user uploaded their own PDF.
      const form = await req.formData();
      const file = form.get("pdf");
      if (!(file instanceof File)) {
        return NextResponse.json({ error: "No PDF uploaded." }, { status: 400 });
      }
      if (file.size > MAX_PDF_BYTES) {
        return NextResponse.json(
          { error: "PDF is larger than the 32 MB limit." },
          { status: 400 }
        );
      }
      const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
      sources.push({
        depth: "full_text",
        content: [
          {
            type: "document",
            source: { type: "base64", media_type: "application/pdf", data: base64 },
          },
          { type: "text", text: buildUserInstruction({ sourceDepth: "full_text" }) },
        ],
      });
    } else {
      // Path 2: resolved paper from the citation search. Try the open-access
      // PDF (downloaded by us, else fetched by Claude), then the abstract.
      const body = (await req.json()) as {
        meta?: KnownMeta;
        openAccessPdfUrl?: string | null;
        abstract?: string | null;
      };
      const knownMeta = body.meta;

      if (body.openAccessPdfUrl) {
        hadPdfLink = true;
        const instruction = buildUserInstruction({
          sourceDepth: "full_text",
          knownMeta,
        });
        const base64 = await downloadPdf(body.openAccessPdfUrl);
        sources.push({
          depth: "full_text",
          content: [
            base64
              ? {
                  type: "document",
                  source: { type: "base64", media_type: "application/pdf", data: base64 },
                }
              : {
                  type: "document",
                  source: { type: "url", url: body.openAccessPdfUrl },
                },
            { type: "text", text: instruction },
          ],
        });
      }
      if (body.abstract) {
        sources.push({
          depth: "abstract_only",
          content: [
            {
              type: "text",
              text: `ABSTRACT:\n${body.abstract}\n\n${buildUserInstruction({
                sourceDepth: "abstract_only",
                knownMeta,
              })}`,
            },
          ],
        });
      }
      if (sources.length === 0) {
        return NextResponse.json(
          { error: "Provide a PDF, an open-access PDF URL, or an abstract." },
          { status: 400 }
        );
      }
    }

    let result: { message: Anthropic.Message; source: Source } | null = null;
    for (const [i, source] of sources.entries()) {
      try {
        result = { message: await summarizeWith(client, source.content), source };
        break;
      } catch (err) {
        if (!isDocumentError(err)) throw err;
        if (i < sources.length - 1) {
          console.warn("Document unusable; falling back:", (err as Error).message);
          continue;
        }
        return NextResponse.json(
          {
            error: isUpload
              ? "This PDF couldn't be read. It may be encrypted, scanned without text, or damaged."
              : "Couldn't download this paper's PDF (the publisher may block automated downloads), and no abstract is available. Download the PDF yourself and upload it here.",
          },
          { status: 422 }
        );
      }
    }
    if (!result) throw new Error("No summary source succeeded.");
    const { message, source } = result;

    if (message.stop_reason === "refusal") {
      return NextResponse.json(
        { error: "The model declined to summarize this document." },
        { status: 422 }
      );
    }
    if (message.stop_reason === "max_tokens") {
      return NextResponse.json(
        { error: "The summary was truncated — the paper may be too long." },
        { status: 422 }
      );
    }

    const text = message.content
      .map((b) => (b.type === "text" ? b.text : ""))
      .join("");
    const start = text.indexOf("{");
    const end = text.lastIndexOf("}");
    if (start === -1 || end <= start) {
      return NextResponse.json(
        { error: "No summary was produced." },
        { status: 502 }
      );
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(text.slice(start, end + 1));
    } catch {
      return NextResponse.json(
        { error: "The summary came back malformed — please try again." },
        { status: 502 }
      );
    }

    const summary = normalizeSummary(parsed);
    // Report what was actually read, not what the model claims.
    summary.source_depth = source.depth;

    const notice =
      source.depth === "abstract_only"
        ? hadPdfLink
          ? "The full PDF couldn't be downloaded from the publisher, so this brief is based on the abstract only. Upload the PDF yourself for a full read."
          : "No free full text was found for this paper, so this brief is based on the abstract only. Upload the PDF yourself for a full read."
        : undefined;

    return NextResponse.json({ summary, notice });
  } catch (err) {
    if (err instanceof Anthropic.AuthenticationError) {
      return NextResponse.json(
        { error: "Invalid ANTHROPIC_API_KEY." },
        { status: 503 }
      );
    }
    if (err instanceof Anthropic.RateLimitError) {
      return NextResponse.json(
        { error: "Rate limited by the Claude API — try again shortly." },
        { status: 429 }
      );
    }
    if (err instanceof Anthropic.BadRequestError) {
      return NextResponse.json(
        { error: `The request was rejected: ${err.message}` },
        { status: 400 }
      );
    }
    if (err instanceof Anthropic.APIError) {
      return NextResponse.json(
        { error: `Claude API error: ${err.message}` },
        { status: 502 }
      );
    }
    console.error("summarize route failed:", err);
    return NextResponse.json(
      { error: "Unexpected error while summarizing." },
      { status: 500 }
    );
  }
}
