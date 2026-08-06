"use client";

import type { TrailEntry } from "@/lib/types";

/**
 * The acted-on state for a CORRECTABLE decision.
 *
 * Deliberately not the same shape as the reversible strip. That one is a
 * timer: one line, ticking digits, an Undo that erases. This one is a small
 * proposal — a stated consequence, then a bordered action with its own cost
 * underneath, in the same idiom as the alternatives on a proposal card.
 *
 * They must not be recognisable as the same component, because they are not
 * the same offer. One takes something back. This one does a second thing.
 */
export function CorrectionOffer({
  entry,
  where,
  correctingAction,
  correctionCost,
  onCorrect,
  onDismiss,
}: {
  entry: TrailEntry;
  where: string;
  correctingAction: string;
  correctionCost: string;
  onCorrect: () => void;
  onDismiss: () => void;
}) {
  return (
    // Tinted, where the reversible strip is not. `disagree` because a
    // correction is the operator acting against their own last decision —
    // the same meaning the override buttons carry, not a warning colour.
    <div className="shrink-0 border-b border-disagree/40 bg-disagree-dim">
      <div className="mx-auto w-full max-w-[88rem] px-8 py-1.5">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <span className="font-mono text-xs text-faint">{where}</span>
          <span className="text-[11px] uppercase tracking-[0.18em] text-disagree">
            Already happened
          </span>
          <p aria-live="polite" className="flex-1 text-sm text-text">
            {entry.outcome}
          </p>
          <button
            type="button"
            onClick={onDismiss}
            className="text-xs text-faint underline decoration-line-strong underline-offset-4 hover:text-text"
          >
            Dismiss
          </button>
        </div>

        <div className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1">
          <button
            type="button"
            onClick={onCorrect}
            className="border border-disagree/70 bg-surface px-4 py-1 text-sm text-text hover:border-disagree"
          >
            {correctingAction} <kbd className="ml-1 font-mono text-xs text-dim">r</kbd>
          </button>
          {/*
            Says plainly that it does not erase anything. The trail keeps both
            entries, and the operator should know that before they press it —
            same rule as stating reversibility before a commit.
          */}
          <p className="flex-1 text-xs leading-relaxed text-dim">
            A new action with its own entry — it does not undo the above.{" "}
            <span className="text-faint">{correctionCost}</span>
          </p>
        </div>
      </div>
    </div>
  );
}
