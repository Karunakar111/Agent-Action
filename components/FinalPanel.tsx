"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { CameraStill } from "./CameraStill";
import { formatClock } from "@/lib/events";
import { sentenceOf, tookLabelOf } from "@/lib/trail";
import type { TrailEntry, TriageEvent } from "@/lib/types";

/**
 * The one class that holds the queue.
 *
 * Not because it can be taken back — it cannot — but because it is the only
 * class with nothing to put in a strip, and because a tow truck leaving the
 * yard should be more than a flicker on the way to the next card.
 *
 * It keeps the frame and the event line from the card it replaced. Collapsing
 * to a small box after the densest screen in the product reads as a crash,
 * and it takes away the one thing the operator still needs: what, exactly,
 * they just acted on.
 *
 * There is no undo here and no correcting action, disabled or otherwise. The
 * rule is that if it is not reversible you say what the correcting action is
 * instead; when there is no correcting action either, the honest thing is a
 * consequence and a way forward.
 */
export function FinalPanel({
  event,
  entry,
  remaining,
  onNext,
}: {
  event: TriageEvent;
  entry: TrailEntry;
  remaining: number;
  onNext: () => void;
}) {
  const headingRef = useRef<HTMLParagraphElement>(null);

  // The card the operator was working in has gone. Move focus to what
  // replaced it, or a keyboard operator is left tabbing from the top.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <article className="flex h-full min-h-0 w-full flex-col overflow-y-auto border border-line bg-surface">
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-b border-line px-6 py-4">
        <p className="text-[11px] uppercase tracking-[0.18em] text-faint">Acted on</p>
        <p className="font-mono text-xs text-faint">
          {event.camera} · {event.zone} · {formatClock(event.recordedAt)} · {event.plate}
        </p>
      </header>

      <div className="flex flex-wrap items-start">
        {/* The same frame, still here. It is the anchor for what was acted on. */}
        <div className="min-w-[20rem] flex-1 border-r border-line px-6 py-4">
          <p className="text-[11px] uppercase tracking-[0.18em] text-faint">
            What the agent saw
          </p>
          <div className="mt-3 max-w-2xl border border-line-strong bg-sunken p-1">
            <CameraStill
              frame={event.frame}
              at={event.recordedAt}
              alt={event.detection.summary}
            />
          </div>
          <p className="mt-3 text-sm text-dim">{event.detection.summary}</p>
        </div>

        <div className="min-w-[24rem] flex-1 px-6 py-4">
          <p className="text-[11px] uppercase tracking-[0.18em] text-faint">
            What happened
          </p>
          <p
            ref={headingRef}
            tabIndex={-1}
            aria-live="polite"
            className="mt-3 text-[17px] leading-relaxed text-text"
          >
            {tookLabelOf(entry)}.
          </p>
          {/* The real-world consequence, in progress. This is the sentence the
              operator actually needs; the decision itself is already history. */}
          <p className="mt-2 text-[15px] leading-relaxed text-dim">{entry.outcome}</p>
          <p className="mt-4 text-xs leading-relaxed text-faint">
            Final — it cannot be undone or corrected. It is in the trail.
          </p>

          {/* What the log now says, in the words a future reader will get.
              "It is in the trail" is a claim; this is the claim shown. */}
          <div className="mt-5 border-l-2 border-line-strong pl-4">
            <p className="text-[11px] uppercase tracking-[0.18em] text-faint">
              Written to the trail
            </p>
            <p className="mt-1.5 text-sm leading-relaxed text-dim">{sentenceOf(entry)}</p>
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onNext}
              className="border border-line-strong px-4 py-2 text-sm text-text hover:border-agree"
            >
              {remaining > 0 ? "Next proposal" : "Back to the queue"}{" "}
              <kbd className="ml-1 font-mono text-xs text-dim">n</kbd>
            </button>
            <Link
              href="/trail"
              className="text-xs text-faint underline decoration-line-strong underline-offset-4 hover:text-text"
            >
              Read the trail <kbd className="font-mono">t</kbd>
            </Link>
          </div>
        </div>
      </div>
    </article>
  );
}
