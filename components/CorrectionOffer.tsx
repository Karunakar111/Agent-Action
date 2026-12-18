"use client";

import { useState } from "react";
import { Chip } from "./StatusChip";
import { CameraFrame } from "./story/CameraFrame";
import { frameFor } from "@/lib/evidence";
import { formatClockSeconds } from "@/lib/time";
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
  reviewEventId,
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
  /** The case whose camera the operator can look at before saying it is clear. */
  reviewEventId?: string;
}) {
  const waiting = Boolean(check) && !checked;
  const [reviewing, setReviewing] = useState(false);
  const frame = reviewEventId ? frameFor(reviewEventId) : null;
  const ran = entry.executedAt ?? entry.at;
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

        {waiting && frame && (
          <button
            type="button"
            aria-expanded={reviewing}
            aria-controls="review-camera"
            onClick={() => setReviewing((r) => !r)}
            className="rounded-[4px] px-2.5 py-1.5 text-[13px] text-dim underline decoration-line-strong underline-offset-4 hover:text-text"
          >
            {reviewing ? `Hide ${where}` : `Review ${where}`}
          </button>
        )}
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
      {waiting && frame && reviewing && (
        <div id="review-camera" role="region" aria-label={`${where} camera`} className="flex flex-wrap items-start gap-x-5 gap-y-3 px-4 pb-3.5">
          <CameraFrame eventId={reviewEventId!} sizes="420px" className="aspect-[16/9] w-full max-w-[420px] rounded-[4px]" />
          <p className="max-w-[22rem] text-[13px] leading-relaxed text-dim">
            The latest frame is from {formatClockSeconds(frame.capturedAt)}, before the warning played at{" "}
            {formatClockSeconds(ran)}. It cannot show whether the lane is clear now. Check the lane yourself before
            saying it is clear.
          </p>
        </div>
      )}
    </div>
  );
}
