"use client";

import { useEffect, useState } from "react";
import { tookLabelOf } from "@/lib/trail";
import type { TrailEntry } from "@/lib/types";
import type { Outcome } from "@/lib/trail";

/**
 * How long a reversible decision stays undoable.
 *
 * The strip leads with the plate because the queue has already advanced —
 * the operator is reading a different case by the time this appears, so a
 * glance has to be decisive. One constant, so it is one line to widen.
 */
export const UNDO_SECONDS = 8;

/**
 * Only one of these exists at a time. A second decision supersedes the first
 * rather than stacking — two live countdowns would be two things to track
 * while reading a third.
 */
export type Strip =
  | {
      kind: "reversible";
      outcome: Outcome;
      entry: TrailEntry;
      where: string;
      /** In-flight copy. Transient, so it lives on the strip, not the entry. */
      progressive: string;
      deadline: number;
    }
  | { kind: "committed"; entry: TrailEntry; where: string }
  // Correctable is not in here. It renders as its own component, because a
  // second action and a countdown are not two settings of one control.
  | {
      kind: "correctable";
      entry: TrailEntry;
      where: string;
      correctingAction: string;
      correctionCost: string;
    }
  | { kind: "undone"; where: string };

/**
 * The digits tick, so they are hidden from screen readers — the sentence
 * beside them is the live region, and it is announced once.
 */
function Countdown({ deadline, onExpire }: { deadline: number; onExpire: () => void }) {
  const [left, setLeft] = useState(UNDO_SECONDS);

  useEffect(() => {
    // Recomputed from a deadline rather than counted down, so a throttled
    // background tab resolves correctly instead of drifting.
    function tick() {
      const ms = deadline - Date.now();
      if (ms <= 0) {
        onExpire();
        return;
      }
      setLeft(Math.ceil(ms / 1000));
    }
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [deadline, onExpire]);

  // A number, not a depleting bar: globals.css zeroes every animation under
  // prefers-reduced-motion, which would leave a bar stuck at its end state.
  return (
    <span aria-hidden="true" className="font-mono text-[13px] tabular-nums text-dim">
      {left}s left
    </span>
  );
}

export function DecisionStrip({
  strip,
  onUndo,
  onCommit,
  onDismiss,
}: {
  /** Never `correctable` — see `CorrectionOffer`. */
  strip: Exclude<Strip, { kind: "correctable" }>;
  onUndo: () => void;
  onCommit: () => void;
  onDismiss: () => void;
}) {
  return (
    <div className="shrink-0 border-b border-line bg-raised">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
        <span className="font-mono text-[12px] text-muted">{strip.where}</span>

        {strip.kind === "reversible" ? (
          <>
            <p aria-live="polite" className="flex-1 text-[13px] text-text">
              {strip.progressive}
            </p>
            <Countdown deadline={strip.deadline} onExpire={onCommit} />
            <button
              type="button"
              onClick={onUndo}
              aria-label={`Undo ${tookLabelOf(strip.entry).toLowerCase()} on ${strip.where}`}
              className="rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 text-[13px] text-text hover:border-primary"
            >
              Undo <kbd className="ml-1 font-mono text-[11px] text-muted">u</kbd>
            </button>
          </>
        ) : strip.kind === "committed" ? (
          <>
            {/* The window closed. Stated as fact, with nothing offered —
                there is no undo here, disabled or otherwise. */}
            <p aria-live="polite" className="flex-1 text-[13px] text-dim">
              {strip.entry.outcome}
            </p>
            <Dismiss onDismiss={onDismiss} />
          </>
        ) : (
          <>
            <p aria-live="polite" className="flex-1 text-[13px] text-dim">
              Not logged. Back in the queue, next up.
            </p>
            <Dismiss onDismiss={onDismiss} />
          </>
        )}
      </div>
    </div>
  );
}

function Dismiss({ onDismiss }: { onDismiss: () => void }) {
  return (
    <button
      type="button"
      onClick={onDismiss}
      className="rounded-[4px] px-2 py-1 text-[12px] text-muted hover:text-text"
    >
      Dismiss
    </button>
  );
}
