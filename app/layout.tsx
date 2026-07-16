import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "Summart — psychology research, actually absorbed",
  description:
    "Deep, visual, honest summaries of psychology papers — plus a feed of the newest significant research, filtered to your topic.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen">
        <header className="border-b border-hairline bg-card/80 backdrop-blur sticky top-0 z-40">
          <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-3.5">
            <Link href="/" className="flex items-baseline gap-2">
              <span className="font-display text-[1.35rem] font-semibold tracking-tight text-ink">
                Summart
              </span>
              <span className="hidden text-xs text-ink-muted sm:inline">
                psychology research, actually absorbed
              </span>
            </Link>
            <nav className="flex items-center gap-1 text-sm">
              <Link
                href="/"
                className="rounded-full px-3.5 py-1.5 font-medium text-ink-secondary transition hover:bg-accent-soft hover:text-accent"
              >
                Summarize
              </Link>
              <Link
                href="/feed"
                className="rounded-full px-3.5 py-1.5 font-medium text-ink-secondary transition hover:bg-accent-soft hover:text-accent"
              >
                Latest research
              </Link>
            </nav>
          </div>
        </header>
        {children}
        <footer className="mx-auto max-w-5xl px-5 py-10 text-xs text-ink-muted">
          <p>
            Summaries are AI-generated study aids. Statistics are copied
            verbatim from the source and interpretation is labeled as such —
            but always verify against the original paper before citing.
          </p>
        </footer>
      </body>
    </html>
  );
}
