"use client";

import { useMemo } from "react";
import { formatClock, formatDay } from "@/lib/events";
import {
  FILTER_LABEL,
  correctableInView,
  correctionsBy,
  newestFirst,
  sentenceOf,
  topLevel,
} from "@/lib/trail";
import type { TrailFilter } from "@/lib/trail";
import type { TrailEntry } from "@/lib/types";

const SAME_SHIFT = "2026-08-04";

/** A correction an entry is still owed, with what running it costs. */
export interface OpenCorrection {
  action: string;
  cost: string;
}

/** Today's entries read as a time; older ones need the day too. */
function when(entry: TrailEntry): string {
  const clock = formatClock(entry.at);
  return entry.at.startsWith(SAME_SHIFT) ? clock : `${formatDay(entry.at)}, ${clock}`;
}

function Entry({
  entry,
  corrections,
  open,
  correctKey,
  onCorrect,
}: {
  entry: TrailEntry;
  corrections: TrailEntry[];
  /** The correction still available on this entry, if any. */
  open?: OpenCorrection;
  /** The digit that fires it, so it costs one keystroke from here. */
  correctKey?: number;
  onCorrect?: () => void;
}) {
  return (
    <li className="border-b border-line py-4 last:border-b-0">
      <p className="text-[15px] leading-relaxed text-text">
        <span className="font-mono text-xs text-faint">{when(entry)}</span>{" "}
        <span className="text-faint">—</span> {sentenceOf(entry)}
        {/* A hand-written sentence already carries its own result; appending
            the outcome to it says the same thing twice. */}
        {!entry.sentence && entry.outcome && (
          <span className="text-dim"> {entry.outcome}</span>
        )}
        {entry.reversed && (
          // Said in the margin as well as the sentence, so it survives
          // skim-reading a page whose whole point is scanning for trouble.
          <span className="ml-2 font-mono text-[11px] uppercase tracking-wider text-faint">
            reversed
          </span>
        )}
      </p>

      {/*
        The correcting action's real home. The offer above the queue only
        carries it while it is fresh; if it lived nowhere else, superseding
        that would silently withdraw a control the console had just promised.
      */}
      {open && onCorrect && (
        <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1">
          <button
            type="button"
            onClick={onCorrect}
            className="border border-disagree/70 bg-surface px-3 py-1.5 text-sm text-text hover:border-disagree"
          >
            {open.action}
            {correctKey && (
              <kbd className="ml-2 font-mono text-xs text-dim">{correctKey}</kbd>
            )}
          </button>
          <p className="flex-1 text-xs leading-relaxed text-dim">
            A new action with its own entry — it does not undo the above.{" "}
            <span className="text-faint">{open.cost}</span>
          </p>
        </div>
      )}

      {/* A correction is its own entry. It sits under the decision it is
          about so a reader never meets it out of context. */}
      {corrections.length > 0 && (
        <ul className="mt-3 space-y-2 border-l border-line-strong pl-4">
          {corrections.map((correction) => (
            <li key={correction.id} className="text-sm leading-relaxed text-dim">
              <span className="font-mono text-xs text-faint">{when(correction)}</span>{" "}
              <span className="text-faint">—</span> {sentenceOf(correction)}{" "}
              <span className="text-faint">{correction.outcome}</span>
            </li>
          ))}
        </ul>
      )}
    </li>
  );
}

export function ActivityTrail({
  entries,
  filter,
  correctable,
  onCorrect,
  onClose,
}: {
  entries: TrailEntry[];
  filter: TrailFilter;
  /** Entry id → the correction still open on it. */
  correctable: Map<string, OpenCorrection>;
  onCorrect: (entryId: string) => void;
  onClose: () => void;
}) {
  const corrections = useMemo(() => correctionsBy(entries), [entries]);
  const shown = useMemo(
    () => newestFirst(topLevel(entries, filter)),
    [entries, filter],
  );
  // Same helper the key handler uses, so the digit shown is the digit that fires.
  const keyed = useMemo(
    () => correctableInView(entries, filter, new Set(correctable.keys())),
    [correctable, entries, filter],
  );
  const total = entries.filter((e) => e.kind !== "correction").length;

  return (
    <section aria-label="Activity trail" className="max-w-4xl">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-line pb-3">
        <p className="font-mono text-xs text-faint">
          {total} decision{total === 1 ? "" : "s"} · showing {FILTER_LABEL[filter]}{" "}
          <kbd className="ml-1 font-mono text-xs text-dim">f</kbd>
        </p>
        <button
          type="button"
          onClick={onClose}
          className="text-xs text-faint underline decoration-line-strong underline-offset-4 hover:text-text"
        >
          Back to the queue <kbd className="font-mono">esc</kbd>
        </button>
      </div>

      <div className="pb-3 pt-2">
        <p className="max-w-2xl text-xs leading-relaxed text-faint">
          Overrides come first because they are where the agent and the yard
          disagree — the entries worth reading are the ones where a person knew
          something the cameras could not see.
        </p>
      </div>

      {shown.length === 0 ? (
        <Empty filter={filter} />
      ) : (
        <ul>
          {shown.map((entry) => {
            const open = correctable.get(entry.id);
            const at = keyed.indexOf(entry.id);
            return (
              <Entry
                key={entry.id}
                entry={entry}
                corrections={corrections.get(entry.id) ?? []}
                open={open}
                correctKey={at >= 0 ? at + 1 : undefined}
                onCorrect={open ? () => onCorrect(entry.id) : undefined}
              />
            );
          })}
        </ul>
      )}
    </section>
  );
}

/** Says what would put something here, not that there is nothing here. */
function Empty({ filter }: { filter: TrailFilter }) {
  const copy: Record<TrailFilter, string> = {
    overrides:
      "Nothing here yet. An entry appears when you pick a different action from the one the agent proposed — this is the view worth reading, because it is where the agent and the yard disagree.",
    everything:
      "No decisions yet. Every approve, override and no-action lands here, in the order it happened.",
    corrections:
      "No corrections yet. When you follow a correctable action with its correcting one — radioing again to stand down, say — both entries appear here, linked.",
  };
  return (
    <div className="mt-4 max-w-xl border border-line bg-surface px-6 py-8">
      <p className="text-[15px] text-text">Nothing under {FILTER_LABEL[filter]}.</p>
      <p className="mt-2 text-sm leading-relaxed text-dim">{copy[filter]}</p>
      <p className="mt-3 text-sm text-dim">
        Press <kbd className="font-mono text-xs text-faint">f</kbd> to see another filter.
      </p>
    </div>
  );
}
