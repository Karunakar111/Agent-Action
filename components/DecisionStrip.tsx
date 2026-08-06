"use client";

import { useEffect, useState } from "react";
import { tookLabelOf } from "@/lib/trail";
import type { TrailEntry } from "@/lib/types";
import type { Outcome } from "@/lib/trail";

/**
 * How long a reversible decision stays undoable.
 *
 * Eight seconds is the brief's number. It is only enough because the strip
 * leads with the plate — the operator has already moved to the next card, so
 * the window is spent reading something else, and a glance has to be
 * decisive. One constant, so it is one line to widen.
 */
export const UNDO_SECONDS = 8;

/**
 * Only one of these exists at a time. A second decision supersedes the first
 * rather than stacking — two live countdowns would be two things to track
 * while reading a third, and at this viewport the second strip is overflow.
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

/** The event, first. Everything else on the strip depends on knowing it. */
function Subject({ where }: { where: string }) {
  return <span className="font-mono text-xs text-faint">{where}</span>;
}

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
    // The clock accent, same as the permit window: both are time running out.
    <span aria-hidden="true" className="font-mono text-base tabular-nums text-clock">
      {left}s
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
    <div className="shrink-0 border-b border-line bg-bg">
      <div className="mx-auto flex w-full max-w-[88rem] flex-wrap items-center gap-x-5 gap-y-2 px-8 py-2">
        {strip.kind === "reversible" ? (
          <>
            <Subject where={strip.where} />
            <p aria-live="polite" className="flex-1 text-sm text-text">
              {strip.progressive} —{" "}
              <span className="text-faint">undo, or until your next decision</span>
            </p>
            <Countdown deadline={strip.deadline} onExpire={onCommit} />
            <button
              type="button"
              onClick={onUndo}
              aria-label={`Undo ${tookLabelOf(strip.entry).toLowerCase()} on ${strip.where}`}
              className="border border-line-strong px-4 py-1.5 text-sm text-text hover:border-agree"
            >
              Undo <kbd className="ml-1 font-mono text-xs text-dim">u</kbd>
            </button>
          </>
        ) : strip.kind === "committed" ? (
          <>
            {/* The window closed. Stated as fact, with nothing offered —
                there is no undo here, disabled or otherwise. */}
            <Subject where={strip.where} />
            {/* The outcome only. The label is an instruction — "log as
                permitted" — and an instruction cannot state what happened. */}
            <p aria-live="polite" className="flex-1 text-sm text-text">
              {strip.entry.outcome}
            </p>
            <button
              type="button"
              onClick={onDismiss}
              className="text-xs text-faint underline decoration-line-strong underline-offset-4 hover:text-text"
            >
              Dismiss
            </button>
          </>
        ) : (
          <>
            <Subject where={strip.where} />
            <p aria-live="polite" className="flex-1 text-sm text-dim">
              Not logged. Back in the queue, next up.
            </p>
            <button
              type="button"
              onClick={onDismiss}
              className="text-xs text-faint underline decoration-line-strong underline-offset-4 hover:text-text"
            >
              Dismiss
            </button>
          </>
        )}
      </div>
    </div>
  );
}
