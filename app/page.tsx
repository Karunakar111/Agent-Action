import type { Metadata } from "next";
import Link from "next/link";
import { SiteNav } from "@/components/SiteNav";

const TITLE = "Agent Action — human oversight for autonomous operations";
const DESCRIPTION =
  "An AI agent is about to make a mistake. Agent Action is a prototype review console that makes the agent's blind spot obvious. Self-initiated concept by Karunakar Kadari.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  authors: [{ name: "Karunakar Kadari", url: "https://www.uxkaka.com" }],
  creator: "Karunakar Kadari",
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    siteName: "Agent Action",
    url: "https://agent-action.vercel.app/",
    images: [{ url: "/console-preview.jpg", width: 2160, height: 1350 }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/console-preview.jpg"],
  },
};

/**
 * The front door.
 *
 * Written for a hiring manager with ten seconds and a hundred other tabs:
 * one claim, one sentence, one button, and the product itself. Anyone who
 * wants the reasoning has the case study one click away.
 */
export default function Page() {
  return (
    <main className="min-h-0 flex-1 overflow-y-auto bg-bg">
      <SiteNav />

      <section className="mx-auto max-w-[1200px] px-6 pt-16 pb-10 text-center sm:pt-24">
        <p className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-[12.5px] text-dim">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-warn" />
          Interactive prototype · AI agent oversight
        </p>
        <h1 className="mx-auto mt-6 max-w-[18ch] text-[44px] leading-[1.05] font-semibold tracking-[-0.03em] text-text sm:text-[60px]">
          The AI agent is about to make a mistake. Can you catch it?
        </h1>
        <p className="mx-auto mt-5 max-w-[34rem] text-[18px] leading-relaxed text-dim">
          A review console for AI agents that makes their blind spots obvious, and makes
          saying no faster than saying yes.
        </p>
        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/console"
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-5 py-3 text-[15px] font-medium text-on-primary hover:bg-primary-strong"
          >
            Try the console <span aria-hidden="true">→</span>
          </Link>
          <Link
            href="/case-study"
            className="rounded-lg border border-line-strong bg-surface px-5 py-3 text-[15px] font-medium text-text hover:bg-raised"
          >
            Read the case study
          </Link>
        </div>
        <p className="mt-4 text-[13px] text-muted">Takes about 2 minutes. No sign-up.</p>
      </section>

      <section className="mx-auto max-w-[1120px] px-6 pb-20">
        <Link
          href="/console"
          aria-label="Open the console"
          className="block overflow-hidden rounded-xl border border-line-strong bg-surface shadow-[0_30px_80px_-30px_rgba(17,19,24,0.35)] transition-transform hover:-translate-y-0.5"
        >
          {/* eslint-disable-next-line @next/next/no-img-element -- one static screenshot */}
          <img
            src="/console-preview.jpg"
            alt="The Agent Action console: a queue of camera events, a camera frame of a trailer in a fire lane, a warning that the agent missed a permit, and the operator's decision options."
            className="block w-full"
          />
        </Link>
      </section>

      <footer className="border-t border-line bg-surface">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-6 py-6 text-[13px] text-muted">
          <p>
            Designed and built by{" "}
            <a href="https://www.uxkaka.com" className="text-text hover:underline">
              Karunakar Kadari
            </a>
            . Self-initiated concept; the site and camera frames are fictional.
          </p>
          <Link href="/states" className="hover:text-text">
            All screen states
          </Link>
        </div>
      </footer>
    </main>
  );
}
