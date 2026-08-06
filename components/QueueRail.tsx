"use client";

import { useEffect, useRef } from "react";
import { useConsole } from "./ConsoleProvider";
import { crossCheck } from "@/lib/console";
import { waitingFor } from "@/lib/site";
import type { ConfidenceBand, TrailEntry, TriageEvent } from "@/lib/types";

/**
 * Confidence as weight, not as a badge — the same rule the card follows.
 * A `review` row is heavier than a `clear` one before you read a word of it.
 */
const WEIGHT: Record<ConfidenceBand, { rule: string; title: string }> = {
  clear: { rule: "border-l-transparent", title: "text-dim text-[13px]" },
  check: { rule: "border-l-line-strong", title: "text-text text-[13px]" },
  // Weight, not colour. Amber here made every `review` row look demoted, and
  // demotion is the one thing amber is now allowed to say.
  review: { rule: "border-l-text/60", title: "text-text text-[15px]" },
};

const BAND_WORD: Record<ConfidenceBand, string> = {
  clear: "clear",
  check: "worth a check",
  review: "needs review",
};

/**
 * What is actually waiting.
 *
 * The header used to say "3 waiting on you" and show one of them. A queue the
 * operator cannot see is a number they have to trust; this is the list.
 */
export function QueueRail() {
  const { rail, browsing, openAt, waiting, entries } = useConsole();

  return (
    <nav
      aria-label="Queue"
      className="flex w-[280px] shrink-0 flex-col self-stretch border-r border-line bg-surface/40"
    >
      <div className="shrink-0 border-b border-line px-3 py-2">
        <p className="font-mono text-[11px] text-faint">
          <span className="text-dim">{Math.max(waiting, 0)}</span> waiting on you
          <span className="float-right">
            <kbd className="text-faint">j</kbd> <kbd className="text-faint">k</kbd>
          </span>
        </p>
      </div>

      <ul className="min-h-0 flex-1 overflow-y-auto">
        {rail.map(({ event, done, current }) => (
          <Row
            key={event.id}
            event={event}
            trail={entries}
            done={done}
            current={current}
            browsed={browsing === event.id}
            onOpen={() => openAt(event.id)}
          />
        ))}
      </ul>
    </nav>
  );
}

function Row({
  event,
  trail,
  done,
  current,
  browsed,
  onOpen,
}: {
  event: TriageEvent;
  trail: TrailEntry[];
  done: boolean;
  current: boolean;
  browsed: boolean;
  onOpen: () => void;
}) {
  const ref = useRef<HTMLLIElement>(null);
  // The console's verdict, so a demoted proposal is visible here and not only
  // once the operator has already opened it.
  const check = crossCheck(event, trail);
  const weight = WEIGHT[check.actionBand];

  useEffect(() => {
    if (browsed) ref.current?.scrollIntoView({ block: "nearest" });
  }, [browsed]);

  return (
    <li ref={ref}>
      <button
        type="button"
        onClick={onOpen}
        disabled={done}
        aria-current={current ? "true" : undefined}
        className={`w-full border-b border-l-2 border-b-line px-3 py-2 text-left ${weight.rule} ${
          current
            ? "bg-raised"
            : browsed
              ? "bg-raised/60"
              : done
                ? "opacity-45"
                : "hover:bg-raised/40"
        } ${done ? "cursor-default" : ""}`}
      >
        <span className="flex items-baseline justify-between gap-2">
          <span className={`truncate ${done ? "text-[13px] text-dim" : weight.title}`}>
            {event.plate === "—" ? event.zone : event.plate}
          </span>
          <span className="shrink-0 font-mono text-[10px] text-faint">
            {done ? "done" : waitingFor(event.recordedAt)}
          </span>
        </span>

        <span className="mt-0.5 block truncate font-mono text-[10px] text-faint">
          {event.camera}
        </span>

        <span className="mt-1 block text-xs leading-snug text-dim">
          {event.detection.summary}
        </span>

        <span className="mt-1 flex items-center gap-2 text-[10px] uppercase tracking-wider">
          <span className="text-faint">{BAND_WORD[check.actionBand]}</span>
          {check.demoted && <span className="text-attention">demoted</span>}
        </span>
      </button>
    </li>
  );
}
