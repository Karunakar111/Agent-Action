"use client";

import { useEffect, useRef, useState } from "react";
import { useConsole } from "./ConsoleProvider";
import { StepMark } from "./Guide";
import { CameraStill } from "./CameraStill";
import { BandChip, DemotedChip } from "./StatusChip";
import { crossCheck } from "@/lib/console";
import { waitingFor } from "@/lib/site";
import type { TrailEntry, TriageEvent } from "@/lib/types";

/**
 * What is actually waiting.
 *
 * A compact operational list, not a stack of cards — an operator scans this
 * column, they do not read it. Separators and a selected background do the
 * structural work so each row can stay short.
 */
export function QueueRail() {
  const { rail, browsing, openAt, waiting, entries } = useConsole();

  const [view, setView] = useState<"open" | "done">("open");
  const open = rail.filter((r) => !r.done);
  const done = rail.filter((r) => r.done);
  const shown = view === "open" ? open : done;

  return (
    <nav
      aria-label="Inbox"
      className="flex min-h-0 flex-1 flex-col border-r border-line bg-surface"
    >
      <div className="shrink-0 border-b border-line px-3 pt-3">
        <h2 className="flex items-center gap-2 px-1 text-[13px] font-semibold text-text">
          <StepMark n={1} />
          Needs your decision
          <span className="ml-auto text-[12px] font-normal text-muted">
            {Math.max(waiting, 0)} waiting
          </span>
        </h2>
        <div role="tablist" aria-label="Inbox view" className="mt-2.5 flex gap-4 px-1">
          {(
            [
              ["open", "Needs review", open.length],
              ["done", "Done", done.length],
            ] as const
          ).map(([id, label, n]) => (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={view === id}
              onClick={() => setView(id)}
              className={`-mb-px flex items-center gap-1.5 border-b-2 pb-2 text-[13px] ${
                view === id
                  ? "border-text font-medium text-text"
                  : "border-transparent text-muted hover:text-text"
              }`}
            >
              {label}
              <span className="rounded-full bg-raised px-1.5 text-[11px] text-dim">{n}</span>
            </button>
          ))}
        </div>
      </div>

      <ul className="min-h-0 flex-1 overflow-y-auto">
        {shown.length === 0 && (
          <li className="px-4 py-8 text-center text-[13px] text-muted">
            {view === "open" ? "Nothing waiting. The agent is handling the rest." : "Nothing decided yet this shift."}
          </li>
        )}
        {shown.map(({ event, done, current }) => (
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

      <p className="shrink-0 border-t border-line px-3 py-2 text-[11px] text-muted">
        <kbd className="keycap">j</kbd>{" "}
        <kbd className="keycap">k</kbd> to move ·{" "}
        <kbd className="keycap">↵</kbd> to open
      </p>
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
  // The console's verdict, so a demoted proposal is visible here and not
  // only once the operator has opened it.
  const check = crossCheck(event, trail);

  useEffect(() => {
    if (browsed) ref.current?.scrollIntoView({ block: "nearest" });
  }, [browsed]);

  return (
    <li ref={ref} className="border-b border-line/70">
      <button
        type="button"
        onClick={onOpen}
        disabled={done}
        aria-current={current ? "true" : undefined}
        className={`w-full border-l-2 py-3 pr-3 pl-[10px] text-left ${
          current ? "border-l-text bg-raised" : "border-l-transparent"
        } ${!current && browsed ? "bg-raised/50" : ""} ${
          done ? "cursor-default opacity-55" : "hover:bg-raised/40"
        }`}
      >
        <span className="flex gap-3">
          <span
            className={`relative w-[92px] shrink-0 overflow-hidden rounded-md ${
              done ? "opacity-50 grayscale" : ""
            }`}
          >
            <CameraStill frame={event.frame} alt="" size="thumb" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline justify-between gap-2">
              <span
                className={`truncate text-[14px] leading-tight font-semibold ${
                  done ? "text-muted" : "text-text"
                }`}
              >
                {event.plate === "—" ? event.zone : event.plate}
              </span>
              <span className="shrink-0 font-mono text-[11px] text-muted">
                {done ? "Done" : waitingFor(event.recordedAt)}
              </span>
            </span>
            <span className="mt-0.5 line-clamp-2 block text-[12.5px] leading-snug text-dim">
              {event.detection.summary}
            </span>
          </span>
        </span>

        <span className="mt-2.5 flex items-center gap-1.5 pl-[104px]">
          {check.demoted ? <DemotedChip /> : <BandChip band={check.actionBand} />}
        </span>
      </button>
    </li>
  );
}
