# Summart

**Psychology research, actually absorbed.** A web app for psychology students,
clinicians, professors, and researchers with two core features:

1. **Deep visual briefs (the selling point).** Paste a paper title/DOI or upload
   a PDF, and get a summary that goes meaningfully beyond the abstract — built
   for visual learners and ADHD minds:
   - the study design rendered as a step-by-step **visual flow**
   - a **sample snapshot** (N as a hero number, population, notable characteristics)
   - every load-bearing **statistic copied verbatim** from the paper, with a
     magnitude bar and a plain-language "felt sense" translation
   - key findings labeled **"in the paper" vs "interpretation"**, with verbatim
     quotes as evidence — the anti-hallucination layer
   - **limitations** the authors admitted *and* the ones they didn't, severity-coded
   - a **rigor check** (preregistration, open data, replication, sample adequacy)
   - **practice takeaways** per audience and a **jargon buster**
2. **Latest-research feed.** The newest psychology publications via OpenAlex,
   filterable by day/week/month/year, by major subfield (clinical, social,
   cognitive, developmental, neuro, applied), and by your own free-text topic.
   Short windows sort by recency; longer windows rank by citation traction.
   Any feed item can be sent straight into the summarizer.

## Stack

- **Next.js 15** (App Router, TypeScript, Tailwind v4)
- **Claude API** (`claude-opus-4-8`) with **structured outputs** — the summary
  is schema-enforced JSON, so the UI never renders malformed output
- Claude's **native PDF reading** (base64 upload or open-access PDF URL), so
  tables and figures are read directly rather than lossy text extraction
- **Semantic Scholar** for title/DOI resolution, **OpenAlex** for the feed —
  both free, no keys required

## Running it

```bash
npm install
cp .env.example .env.local   # add your ANTHROPIC_API_KEY
npm run dev
```

Without a key, the search/feed still work and the bundled example brief shows
the full summary UI; summarization returns a clear 503 asking for the key.

## Design decisions worth knowing

- **Accuracy over fluency.** The system prompt forbids inventing or rounding
  statistics; every stat carries the paper's exact wording, and every finding
  is tagged as stated-in-paper or interpretation. Abstract-only sources are
  labeled as such and summarized proportionally.
- **No Google Scholar.** It has no API and scraping violates its ToS. Semantic
  Scholar + OpenAlex cover the same ground legitimately.
- **Paywalls.** The feed can only deep-read open-access papers; for paywalled
  work, users upload their own legally obtained PDF (max 32 MB / ~600 pages).
- **A "today" filter can be empty** — psychology publishing cadence is slow;
  the empty state says so instead of looking broken.
