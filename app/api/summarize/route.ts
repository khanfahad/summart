import Anthropic from "@anthropic-ai/sdk";
import { NextRequest, NextResponse } from "next/server";
import { PAPER_SUMMARY_JSON_SCHEMA } from "@/lib/summary-schema";
import { SUMMARIZER_SYSTEM_PROMPT, buildUserInstruction } from "@/lib/prompt";

export const runtime = "nodejs";
export const maxDuration = 300; // deep reads of long PDFs can take minutes

const MAX_PDF_BYTES = 32 * 1024 * 1024;

type KnownMeta = {
  title?: string;
  authors?: string[];
  year?: number;
  venue?: string;
  doi?: string;
};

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

  let userContent: Anthropic.ContentBlockParam[];
  let sourceDepth: "full_text" | "abstract_only";
  let knownMeta: KnownMeta | undefined;

  try {
    if (contentType.includes("multipart/form-data")) {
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
      sourceDepth = "full_text";
      userContent = [
        {
          type: "document",
          source: { type: "base64", media_type: "application/pdf", data: base64 },
        },
        { type: "text", text: buildUserInstruction({ sourceDepth }) },
      ];
    } else {
      // Path 2: resolved paper from the citation search — open-access PDF URL
      // when one exists, abstract-only otherwise.
      const body = (await req.json()) as {
        meta?: KnownMeta;
        openAccessPdfUrl?: string | null;
        abstract?: string | null;
      };
      knownMeta = body.meta;
      if (body.openAccessPdfUrl) {
        sourceDepth = "full_text";
        userContent = [
          {
            type: "document",
            source: { type: "url", url: body.openAccessPdfUrl },
          },
          { type: "text", text: buildUserInstruction({ sourceDepth, knownMeta }) },
        ];
      } else if (body.abstract) {
        sourceDepth = "abstract_only";
        userContent = [
          {
            type: "text",
            text: `ABSTRACT:\n${body.abstract}\n\n${buildUserInstruction({
              sourceDepth,
              knownMeta,
            })}`,
          },
        ];
      } else {
        return NextResponse.json(
          { error: "Provide a PDF, an open-access PDF URL, or an abstract." },
          { status: 400 }
        );
      }
    }

    const stream = client.messages.stream({
      model: "claude-opus-4-8",
      max_tokens: 32000,
      thinking: { type: "adaptive" },
      system: SUMMARIZER_SYSTEM_PROMPT,
      output_config: {
        format: {
          type: "json_schema",
          schema: PAPER_SUMMARY_JSON_SCHEMA as unknown as Record<string, unknown>,
        },
      },
      messages: [{ role: "user", content: userContent }],
    });

    const message = await stream.finalMessage();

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

    const text = message.content.find((b) => b.type === "text");
    if (!text || text.type !== "text") {
      return NextResponse.json(
        { error: "No summary was produced." },
        { status: 502 }
      );
    }

    return NextResponse.json({ summary: JSON.parse(text.text) });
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
