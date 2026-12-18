"use client";

import { useMemo } from "react";
import { Chip } from "./StatusChip";
import { formatClock, formatDay } from "@/lib/events";
import {
  FILTER_LABEL,
  correctableInView,
  correctionsBy,
  newestFirst,
  sentenceOf,
  timesOf,
  topLevel,
} from "@/lib/trail";
import type { TrailFilter } from "@/lib/trail";
import type { TrailEntry } from "@/lib/types";

const SAME_SHIFT = "2026-08-04";

/** A correction an entry is still owed, with what running it costs. */
export interface OpenCorrection {
  action: string;
  cost: string;
  /** Must be confirmed by the operator before the follow-up is offered. */
  check?: string;
  /** When the operator confirmed it. */
  checkedAt?: string;
}

/** Today's entries read as a time; older ones need the day too. */
function when(entry: TrailEntry): string {
  const clock = formatClock(entry.at);
  return entry.at.startsWith(SAME_SHIFT) ? clock : `${formatDay(entry.at)}, ${clock}`;
}

/** The decision type, as a word — never colour alone. */
function DecisionChip({ entry }: { entry: TrailEntry }) {
  if (entry.decision === "override") {
    return <Chip className="border-primary/50 bg-primary-dim text-text">Override</Chip>;
  }
  if (entry.decision === "approve") return <Chip>Approved</Chip>;
  if (entry.decision === "report") return <Chip>Camera check</Chip>;
  return <Chip>Rejected</Chip>;
}

function Entry({
  entry,
  corrections,
  open,
  correctKey,
  onCorrect,
  onCheck,
}: {
  entry: TrailEntry;
  corrections: TrailEntry[];
  onCheck?: () => void;
  /** The correction still available on this entry, if any. */
  open?: OpenCorrection;
  /** The digit that fires it, so it costs one keystroke from here. */
  correctKey?: number;
  onCorrect?: () => void;
}) {
  return (
    <li className="border-b border-line px-4 py-3.5 last:border-b-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
        <span className="font-mono text-[12px] text-muted">{when(entry)}</span>
        <span className="text-[12px] text-dim">{entry.operator}</span>
        <DecisionChip entry={entry} />
        {entry.againstEvidence && (
          <Chip className="border-warn/50 text-warn-strong">Against the dock schedule</Chip>
        )}
        {entry.reversed && <Chip>Undone</Chip>}
        {corrections.length > 0 && <Chip>Corrected</Chip>}
      </div>

      <p className="mt-1.5 text-[14px] leading-relaxed text-text">
        {sentenceOf(entry)}
        {/* A hand-written sentence already carries its own result; appending
            the outcome to it says the same thing twice. */}
        {(!entry.sentence || entry.eventId) && entry.outcome && (
          <span className="text-dim"> {entry.outcome}</span>
        )}
      </p>

      {timesOf(entry) && (
        <p className="mt-1 font-mono text-[11px] text-muted">{timesOf(entry)}</p>
      )}

      {/*
        The correcting action's real home. The offer above the queue only
        carries it while it is fresh; if it lived nowhere else, superseding
        that would silently withdraw a control the console had just promised.
      */}
      {open && onCorrect && (
        <div className="mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          {open.check && !open.checkedAt ? (
            <button
              type="button"
              onClick={onCheck}
              className="rounded-[4px] border border-line-strong bg-raised px-3 py-1.5 text-[13px] text-text hover:border-primary"
            >
              I have checked: {open.check.charAt(0).toLowerCase()}
              {open.check.slice(1)}
            </button>
          ) : (
            <button
              type="button"
              onClick={onCorrect}
              className="rounded-[4px] border border-line-strong bg-raised px-3 py-1.5 text-[13px] text-text hover:border-primary"
            >
              {open.action}
              {correctKey && (
                <kbd className="ml-2 font-mono text-[11px] text-muted">{correctKey}</kbd>
              )}
            </button>
          )}
          <p className="flex-1 text-[12px] leading-relaxed text-muted">
            A follow-up action, not an undo. {open.cost}
          </p>
        </div>
      )}

      {/* A correction is its own entry. It sits under the decision it is
          about so a reader never meets it out of context. */}
      {corrections.length > 0 && (
        <ul className="mt-2.5 space-y-1.5 border-l border-line-strong pl-3.5">
          {corrections.map((correction) => (
            <li key={correction.id} className="text-[13px] leading-relaxed text-dim">
              <span className="font-mono text-[11px] text-muted">{when(correction)}</span>{" "}
              {sentenceOf(correction)}{" "}
              <span className="text-muted">{correction.outcome}</span>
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
  onFilter,
  onCorrect,
  onCheck,
}: {
  entries: TrailEntry[];
  onCheck: (entryId: string) => void;
  filter: TrailFilter;
  /** Entry id → the correction still open on it. */
  correctable: Map<string, OpenCorrection>;
  onFilter: (f: TrailFilter) => void;
  onCorrect: (entryId: string) => void;
}) {
  const corrections = useMemo(() => correctionsBy(entries), [entries]);
  const shown = useMemo(() => newestFirst(topLevel(entries, filter)), [entries, filter]);
  // Same helper the key handler uses, so the digit shown is the digit that fires.
  const keyed = useMemo(
    () => correctableInView(entries, filter, new Set(correctable.keys())),
    [correctable, entries, filter],
  );
  const total = entries.filter((e) => e.kind !== "correction").length;

  return (
    <section aria-label="Activity" className="mx-auto w-full max-w-4xl px-5 py-5">
      <header className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2">
        <div>
          <h1 className="text-[17px] font-medium text-text">Activity</h1>
          <p className="mt-1 text-[13px] text-dim">
            {total} entr{total === 1 ? "y" : "ies"} recorded across this shift and earlier
            ones.
          </p>
        </div>

        <div
          role="group"
          aria-label="Filter activity"
          className="flex rounded-[4px] border border-line bg-surface p-0.5"
        >
          {(["overrides", "everything", "corrections"] as TrailFilter[]).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => onFilter(f)}
              aria-pressed={filter === f}
              className={`rounded-[3px] px-3 py-1.5 text-[13px] ${
                filter === f ? "bg-raised text-text" : "text-dim hover:text-text"
              }`}
            >
              {f === "everything" ? "All decisions" : f === "overrides" ? "Overrides" : "Corrections"}
            </button>
          ))}
          <span className="self-center px-2 text-[11px] text-muted">
            <kbd className="font-mono">f</kbd>
          </span>
        </div>
      </header>

      <p className="mt-3 max-w-2xl text-[12px] leading-relaxed text-muted">
        Overrides come first because they are where the agent and the yard disagree. The
        entries worth reading are the ones where a person, or the dock schedule, knew
        something the cameras could not see.
      </p>

      {shown.length === 0 ? (
        <Empty filter={filter} />
      ) : (
        <ul className="mt-4 rounded-[6px] border border-line bg-surface">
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
                onCheck={open?.check ? () => onCheck(entry.id) : undefined}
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
      "An entry appears here when an operator picks a different action from the one the agent proposed.",
    everything:
      "Every approve, override and reject decision lands here, in the order it happened.",
    corrections:
      "When a correctable action is followed by its corrective action, both entries appear here, linked.",
  };
  return (
    <div className="mt-4 max-w-xl rounded-[6px] border border-line bg-surface px-5 py-6">
      <p className="text-[14px] text-text">Nothing under {FILTER_LABEL[filter]}.</p>
      <p className="mt-1.5 text-[13px] leading-relaxed text-dim">{copy[filter]}</p>
    </div>
  );
}
