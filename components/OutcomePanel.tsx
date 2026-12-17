"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { CameraStill } from "./CameraStill";
import { Chip } from "./StatusChip";
import { sentenceOf, timesOf, tookLabelOf } from "@/lib/trail";
import type { TrailEntry, TriageEvent } from "@/lib/types";

/**
 * The state after a final decision.
 *
 * Final is the one class that holds the queue: it has nothing to offer — no
 * undo, no correcting action — so the honest thing is to show what happened,
 * keep the evidence in view, and say plainly that it stands.
 *
 * There is no disabled Undo here, and there never should be.
 */
export function OutcomePanel({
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
  const headingRef = useRef<HTMLHeadingElement>(null);

  // The case the operator was working in has gone. Move focus to what
  // replaced it, or a keyboard operator is left tabbing from the top.
  useEffect(() => {
    headingRef.current?.focus();
  }, []);

  return (
    <div className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto max-w-5xl p-5">
        <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line pb-3">
          <h1
            ref={headingRef}
            tabIndex={-1}
            aria-live="polite"
            className="text-[17px] font-medium text-text"
          >
            {tookLabelOf(entry)}
          </h1>
          <Chip className="border-final/60 bg-final-dim text-final-strong">Final</Chip>
          <span className="font-mono text-[11px] text-muted">{event.id.toUpperCase()}</span>
        </header>

        <div className="mt-4 grid gap-5 md:grid-cols-[minmax(0,320px)_minmax(0,1fr)]">
          <section aria-label="Camera evidence">
            <h2 className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
              Camera evidence
            </h2>
            <div className="mt-2 overflow-hidden rounded-[6px] border border-line-strong bg-sunken p-1">
              <CameraStill
                frame={event.frame}
                at={event.recordedAt}
                alt={event.detection.summary}
              />
            </div>
            <p className="mt-2 text-[12px] text-dim">
              {event.camera} · {event.zone}
            </p>
          </section>

          <div className="space-y-4">
            <section>
              <h2 className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
                What happened
              </h2>
              <p className="mt-2 text-[15px] leading-relaxed text-text">{entry.outcome}</p>
              <p className="mt-2 text-[13px] leading-relaxed text-dim">
                This cannot be undone or corrected.
              </p>
              {timesOf(entry) && (
                <p className="mt-2 font-mono text-[12px] text-muted">{timesOf(entry)}</p>
              )}
            </section>

            <section>
              <h2 className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
                Written to activity
              </h2>
              {/* The exact sentence in the log, so "it is recorded" is shown
                  rather than claimed. */}
              <p className="mt-2 rounded-[6px] border border-line bg-surface px-3.5 py-2.5 text-[13px] leading-relaxed text-dim">
                {sentenceOf(entry)}
              </p>
            </section>

            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={onNext}
                autoFocus={false}
                className="rounded-[4px] bg-primary px-4 py-2 text-[14px] font-medium text-white hover:bg-primary-strong"
              >
                {remaining > 0 ? "Next proposal" : "Back to the queue"}{" "}
                <kbd className="ml-1 font-mono text-[11px] opacity-70">n</kbd>
              </button>
              <Link
                href="/trail"
                className="rounded-[4px] border border-line-strong bg-raised px-4 py-2 text-[14px] text-text hover:border-primary"
              >
                View activity
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
