"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CaseView } from "./CaseView";
import { typing, useConsole } from "./ConsoleProvider";
import type { StateRequest } from "./ConsoleProvider";
import { OutcomePanel } from "./OutcomePanel";
import { QueueRail } from "./QueueRail";
import { formatClock } from "@/lib/events";
import { SITE } from "@/lib/site";
import { tookLabelOf } from "@/lib/trail";
import type { TrailEntry } from "@/lib/types";

export function Triage({
  reasoningFailed,
  request,
}: {
  reasoningFailed: boolean;
  request: StateRequest;
}) {
  const { event, check, held, waiting, requeued, lastDecision, next, applyState, shortcuts } =
    useConsole();
  const initialState = request.state;
  const key = JSON.stringify(request);

  /**
   * Mobile is a queue-to-case flow, not three squeezed columns. Desktop
   * ignores this entirely — both panes are always mounted there.
   */
  const [mobilePane, setMobilePane] = useState<"queue" | "case">("case");

  // Applied once, after mount, so a linked state lands on the real machinery
  // rather than a mock of it.
  useEffect(() => {
    applyState(JSON.parse(key));
  }, [applyState, key]);

  // `n` belongs to the held case alone. Everywhere else the queue has
  // already advanced, so it would be a keystroke to reach what is on screen.
  useEffect(() => {
    if (!held || !shortcuts) return;
    function onKey(e: KeyboardEvent) {
      if (typing(e.target)) return;
      if (e.metaKey || e.ctrlKey || e.altKey || e.repeat) return;
      if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        next();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [held, next, shortcuts]);

  return (
    <div className="grid min-h-0 flex-1 lg:grid-cols-[288px_minmax(0,1fr)]">
      {/* Queue: a pane on mobile, a permanent column from lg up. */}
      <div
        className={`min-h-0 lg:flex lg:flex-col ${
          mobilePane === "queue" ? "flex flex-col" : "hidden"
        }`}
        onClick={() => setMobilePane("case")}
      >
        <QueueRail />
      </div>

      <main
        className={`min-h-0 flex-col lg:flex ${mobilePane === "case" ? "flex" : "hidden"}`}
      >
        <button
          type="button"
          onClick={() => setMobilePane("queue")}
          className="flex shrink-0 items-center gap-2 border-b border-line bg-surface px-4 py-3 text-left text-[13px] text-dim lg:hidden"
        >
          <span aria-hidden="true">←</span> Review queue
          <span className="ml-1 text-muted">({Math.max(waiting, 0)} waiting)</span>
        </button>

        {held ? (
          <OutcomePanel
            event={held.event}
            entry={held.entry}
            remaining={Math.max(waiting, 0)}
            onNext={next}
          />
        ) : !event || !check ? (
          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            <EmptyQueue last={lastDecision} />
          </div>
        ) : (
          <>
            {/* Why this case is here twice. Without it the same proposal
                simply reappears and reads as a bug. */}
            {requeued && (
              <p
                role="status"
                className="shrink-0 border-b border-line bg-raised px-5 py-2 text-[13px] text-dim"
              >
                Undone: <span className="text-text">{requeued.toLowerCase()}</span>. Back in
                the queue, and nothing was sent.
              </p>
            )}
            <CaseView
              key={event.id}
              event={event}
              check={check}
              reasoningFailed={reasoningFailed}
              openReject={initialState === "reject-reasons"}
              openConfirm={
                initialState === "approve-gate" || initialState === "final-confirm" ? "tow" : null
              }
            />
          </>
        )}
      </main>
    </div>
  );
}

/**
 * The state a shift ends on, so it reads as a finish rather than a failure.
 * Nothing here is an error or an absence: the cameras are still watching and
 * the last decision is named with its time.
 */
function EmptyQueue({ last }: { last: TrailEntry | undefined }) {
  return (
    <div className="max-w-xl rounded-[6px] border border-line bg-surface">
      <div className="border-b border-line px-5 py-4">
        <h1 className="text-[16px] font-medium text-text">Review queue is clear</h1>
        <p className="mt-1.5 text-[13px] leading-relaxed text-dim">
          Nothing is waiting on you. The agent adds a proposal here when a camera sees a
          vehicle waiting in a loading zone, a person in a vehicle lane, or an unbooked
          arrival at the gate.
        </p>
      </div>

      <dl className="divide-y divide-line">
        <div className="flex items-baseline gap-4 px-5 py-2.5">
          <dt className="w-28 shrink-0 text-[12px] text-muted">Cameras</dt>
          <dd className="text-[13px] text-dim">
            <span
              aria-hidden="true"
              className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-primary align-middle"
            />
            {SITE.cameras} online, no proposals open
          </dd>
        </div>
        <div className="flex items-baseline gap-4 px-5 py-2.5">
          <dt className="w-28 shrink-0 text-[12px] text-muted">Last decision</dt>
          <dd className="text-[13px] text-dim">
            {last ? (
              <>
                <span className="font-mono text-[12px] text-muted">
                  {formatClock(last.at)}
                </span>{" "}
                <span className="text-text">{tookLabelOf(last)}</span>, {" "}
                {last.where ?? last.plate}
              </>
            ) : (
              "None this session. Activity still holds the previous shift."
            )}
          </dd>
        </div>
      </dl>

      <div className="border-t border-line px-5 py-3.5">
        <Link
          href="/trail"
          className="inline-block rounded-[4px] border border-line-strong bg-raised px-3.5 py-2 text-[13px] text-text hover:border-primary"
        >
          View activity
        </Link>
      </div>
    </div>
  );
}
