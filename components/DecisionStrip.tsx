"use client";

import { useEffect, useState } from "react";
import { tookLabelOf } from "@/lib/trail";
import type { TrailEntry } from "@/lib/types";
import type { Outcome } from "@/lib/trail";

/**
 * How long a reversible decision stays undoable. The window pauses while the
 * pointer is over the strip or focus is inside it, so reaching for Undo can
 * never be what runs it out.
 */
export const UNDO_SECONDS = 10;

export type Strip =
  | {
      kind: "reversible";
      outcome: Outcome;
      entry: TrailEntry;
      where: string;
      progressive: string;
      /** Real time the window closes. Pausing pushes it on. */
      endsAt: number;
    }
  | { kind: "committed"; entry: TrailEntry; where: string }
  | {
      kind: "correctable";
      entry: TrailEntry;
      where: string;
      correctingAction: string;
      correctionCost: string;
    }
  | { kind: "undone"; where: string };

/**
 * The seconds left, read from the session's deadline. The digits are hidden
 * from screen readers; the sentence beside them is announced once.
 */
export function UndoCountdown({
  endsAt,
  pausedAt,
  className = "font-mono text-[13px] tabular-nums text-dim",
}: {
  endsAt: number;
  pausedAt: number | null;
  className?: string;
}) {
  const [nowMs, setNowMs] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 250);
    return () => clearInterval(id);
  }, []);
  const left = Math.max(0, Math.ceil((endsAt - (pausedAt ?? nowMs)) / 1000));
  return (
    <span aria-hidden="true" className={className}>
      {pausedAt ? `Paused, ${left}s left` : `${left}s left`}
    </span>
  );
}

export function DecisionStrip({
  strip,
  pausedAt,
  onPause,
  onResume,
  onUndo,
  onDismiss,
  shortcuts,
}: {
  strip: Exclude<Strip, { kind: "correctable" }>;
  paused: boolean;
  pausedAt: number | null;
  onPause: () => void;
  onResume: () => void;
  onUndo: () => void;
  onDismiss: () => void;
  shortcuts: boolean;
}) {
  // Pointer or focus on the strip holds the window open.
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);
  useEffect(() => {
    if (hover || focus) onPause();
    else onResume();
  }, [focus, hover, onPause, onResume]);

  return (
    <div
      className="shrink-0 border-b border-line bg-raised"
      onPointerEnter={() => setHover(true)}
      onPointerLeave={() => setHover(false)}
      onFocus={() => setFocus(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setFocus(false);
      }}
    >
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2">
        <span className="font-mono text-[12px] text-muted">{strip.where}</span>

        {strip.kind === "reversible" ? (
          <>
            <p aria-live="polite" className="flex-1 text-[13px] text-text">
              {strip.progressive}. Not sent yet: it runs when the countdown ends.
            </p>
            <UndoCountdown endsAt={strip.endsAt} pausedAt={pausedAt} />
            <button
              type="button"
              onClick={onUndo}
              aria-label={`Undo ${tookLabelOf(strip.entry).toLowerCase()} on ${strip.where}`}
              className="rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 text-[13px] text-text hover:border-primary"
            >
              Undo
              {shortcuts && <kbd className="ml-1 font-mono text-[11px] text-muted">u</kbd>}
            </button>
          </>
        ) : strip.kind === "committed" ? (
          <>
            <p aria-live="polite" className="flex-1 text-[13px] text-dim">
              {strip.entry.outcome}
            </p>
            <Dismiss onDismiss={onDismiss} />
          </>
        ) : (
          <>
            <p aria-live="polite" className="flex-1 text-[13px] text-dim">
              Undone. Nothing was sent. The case is back in the queue in its place.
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
