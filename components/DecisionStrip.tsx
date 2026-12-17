"use client";

import { useEffect, useRef, useState } from "react";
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
 * Counts down from the remaining time, not a fixed deadline, so pausing is
 * just not counting. The digits are hidden from screen readers; the sentence
 * beside them is announced once.
 */
function Countdown({
  seconds,
  paused,
  onExpire,
}: {
  seconds: number;
  paused: boolean;
  onExpire: () => void;
}) {
  const [left, setLeft] = useState(seconds * 1000);
  const last = useRef(0);
  const expire = useRef(onExpire);
  useEffect(() => {
    expire.current = onExpire;
  }, [onExpire]);

  useEffect(() => {
    if (paused) return;
    last.current = Date.now();
    const id = setInterval(() => {
      const t = Date.now();
      const step = t - last.current;
      last.current = t;
      setLeft((l) => {
        const n = l - step;
        if (n <= 0) setTimeout(() => expire.current(), 0);
        return Math.max(0, n);
      });
    }, 200);
    return () => clearInterval(id);
  }, [paused]);

  return (
    <span aria-hidden="true" className="font-mono text-[13px] tabular-nums text-dim">
      {paused ? `Paused, ${Math.ceil(left / 1000)}s left` : `${Math.ceil(left / 1000)}s left`}
    </span>
  );
}

export function DecisionStrip({
  strip,
  seconds,
  onUndo,
  onCommit,
  onDismiss,
  shortcuts,
}: {
  strip: Exclude<Strip, { kind: "correctable" }>;
  seconds: number;
  onUndo: () => void;
  onCommit: () => void;
  onDismiss: () => void;
  shortcuts: boolean;
}) {
  const [hover, setHover] = useState(false);
  const [focus, setFocus] = useState(false);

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
            <Countdown seconds={seconds} paused={hover || focus} onExpire={onCommit} />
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
