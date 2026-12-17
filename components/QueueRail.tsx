"use client";

import { useEffect, useRef } from "react";
import { useConsole } from "./ConsoleProvider";
import { BandChip, DemotedChip } from "./StatusChip";
import type { Placed } from "@/lib/priority";
import { waitingFor } from "@/lib/site";
import type { CrossCheck } from "@/lib/types";

/**
 * What is actually waiting.
 *
 * A compact operational list, not a stack of cards — an operator scans this
 * column, they do not read it. Separators and a selected background do the
 * structural work so each row can stay short.
 */
export function QueueRail() {
  const { rail, browsing, openAt, waiting, now, shortcuts } = useConsole();

  return (
    <nav
      aria-label="Review queue"
      className="flex min-h-0 flex-1 flex-col border-r border-line bg-surface"
    >
      <div className="flex shrink-0 items-baseline justify-between border-b border-line px-3 py-2.5">
        <h2 className="text-[13px] font-medium text-text">Review queue</h2>
        <p className="text-[12px] text-muted">
          <span className="text-dim">{Math.max(waiting, 0)}</span> waiting
        </p>
      </div>
      <p className="shrink-0 border-b border-line px-3 py-1.5 text-[11px] leading-relaxed text-muted">
        Safety first, then time limited, then longest wait.
      </p>

      <ul className="min-h-0 flex-1 overflow-y-auto">
        {rail.map(({ placed, done, current, check }) => (
          <Row
            key={placed.event.id}
            placed={placed}
            check={check}
            now={now}
            done={done}
            current={current}
            browsed={browsing === placed.event.id}
            onOpen={() => openAt(placed.event.id)}
          />
        ))}
      </ul>

      {shortcuts && (
        <p className="shrink-0 border-t border-line px-3 py-2 text-[11px] text-muted">
          <kbd className="font-mono text-dim">j</kbd>{" "}
          <kbd className="font-mono text-dim">k</kbd> to move,{" "}
          <kbd className="font-mono text-dim">↵</kbd> to open
        </p>
      )}
    </nav>
  );
}

function Row({
  placed,
  check,
  now,
  done,
  current,
  browsed,
  onOpen,
}: {
  placed: Placed;
  check: CrossCheck;
  now: string;
  done: boolean;
  current: boolean;
  browsed: boolean;
  onOpen: () => void;
}) {
  const ref = useRef<HTMLLIElement>(null);
  const event = placed.event;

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
        className={`w-full border-l-2 py-2.5 pr-3 pl-[10px] text-left ${
          current ? "border-l-primary bg-raised" : "border-l-transparent"
        } ${!current && browsed ? "bg-raised/50" : ""} ${
          done ? "cursor-default opacity-55" : "hover:bg-raised/40"
        }`}
      >
        <span className="flex items-baseline justify-between gap-2">
          <span
            className={`truncate text-[13px] font-medium ${done ? "text-muted" : "text-text"}`}
          >
            {event.plate === "—" ? event.zone : event.plate}
          </span>
          <span className="shrink-0 font-mono text-[11px] text-muted">
            {done ? "Done" : waitingFor(event.recordedAt, now)}
          </span>
        </span>

        <span className="mt-0.5 block truncate text-[12px] text-dim">
          {event.detection.summary}
        </span>

        <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
          <span className="text-[11px] text-dim">{placed.why}</span>
          <BandChip band={check.actionBand} />
          {check.lowered && <DemotedChip />}
          <span className="ml-auto truncate font-mono text-[10px] text-muted">
            {event.frame.cameraLabel}
          </span>
        </span>
      </button>
    </li>
  );
}
