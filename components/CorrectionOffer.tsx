"use client";

import { Chip } from "./StatusChip";
import type { TrailEntry } from "@/lib/types";

/**
 * The state after a correctable decision.
 *
 * It already happened in the world, so there is no countdown and nothing to
 * take back. What is offered is a second action with its own cost — never
 * labelled Undo, because it does not erase the first one.
 *
 * Neutral styling on purpose. Correcting yourself is a normal operational
 * move, not an error state.
 */
export function CorrectionOffer({
  entry,
  where,
  correctingAction,
  correctionCost,
  onCorrect,
  onDismiss,
  shortcuts = true,
  check,
  checked = false,
  onCheck,
}: {
  entry: TrailEntry;
  where: string;
  correctingAction: string;
  correctionCost: string;
  onCorrect: () => void;
  onDismiss: () => void;
  shortcuts?: boolean;
  /** A hazard the operator must see has passed before the follow-up is offered. */
  check?: string;
  checked?: boolean;
  onCheck?: () => void;
}) {
  const waiting = Boolean(check) && !checked;
  return (
    <div className="shrink-0 border-b border-line bg-raised">
      <div className="flex flex-wrap items-start gap-x-4 gap-y-2 px-4 py-2.5">
        <span className="mt-0.5 font-mono text-[12px] text-muted">{where}</span>

        <div className="min-w-[16rem] flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <Chip>Already happened</Chip>
            <p aria-live="polite" className="text-[13px] text-text">
              {entry.outcome}
            </p>
          </div>
          <p className="mt-1 text-[12px] leading-relaxed text-muted">
            A follow-up action, not an undo. The original still stands. {correctionCost}
          </p>
        </div>

        {waiting ? (
          <button
            type="button"
            onClick={onCheck}
            className="rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 text-[13px] text-text hover:border-primary"
          >
            I have checked: {check!.charAt(0).toLowerCase()}
            {check!.slice(1)}
          </button>
        ) : (
          <button
            type="button"
            onClick={onCorrect}
            className="rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 text-[13px] text-text hover:border-primary"
          >
            {correctingAction}
            {shortcuts && <kbd className="ml-1 font-mono text-[11px] text-muted">r</kbd>}
          </button>
        )}
        <button
          type="button"
          onClick={onDismiss}
          className="rounded-[4px] px-2 py-1.5 text-[12px] text-muted hover:text-text"
        >
          Dismiss
        </button>
      </div>
    </div>
  );
}
