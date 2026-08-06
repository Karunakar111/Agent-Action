"use client";

import Link from "next/link";
import { useEffect } from "react";
import { useConsole } from "./ConsoleProvider";
import { FinalPanel } from "./FinalPanel";
import { ProposalCard } from "./ProposalCard";
import { QueueRail } from "./QueueRail";
import { formatClock } from "@/lib/events";
import { SITE } from "@/lib/site";
import { tookLabelOf } from "@/lib/trail";
import type { TrailEntry } from "@/lib/types";

export function Triage({
  reasoningFailed,
  initialState,
}: {
  reasoningFailed: boolean;
  initialState?: string;
}) {
  const { event, check, held, waiting, requeued, lastDecision, decide, next, applyState } =
    useConsole();

  // Applied once, after mount, so a linked state lands on the real machinery
  // rather than a mock of it.
  useEffect(() => {
    applyState(initialState);
  }, [applyState, initialState]);

  // `n` belongs to the held card alone. Everywhere else the queue has
  // already advanced, so it would be a keystroke to reach what is on screen.
  useEffect(() => {
    if (!held) return;
    function onKey(e: KeyboardEvent) {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key.toLowerCase() === "n") {
        e.preventDefault();
        next();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [held, next]);

  return (
    <div className="flex min-h-0 flex-1 items-stretch">
      <QueueRail />
      {/* The main panel takes what is left beside the rail, and is a bounded
          box so the card inside it can scroll its own body. */}
      <main className="flex min-h-0 min-w-0 flex-1 flex-col p-4">
        {held ? (
        <FinalPanel
          event={held.event}
          entry={held.entry}
          remaining={Math.max(waiting, 0)}
          onNext={next}
        />
      ) : !event || !check ? (
        <div className="min-h-0 overflow-y-auto">
          <EmptyQueue last={lastDecision} />
        </div>
      ) : (
        <>
          {/* Why this card is here twice. Without it the same proposal
              simply reappears and reads as a bug. */}
          {requeued && (
            <p className="mb-3 shrink-0 max-w-3xl border-l-2 border-line-strong bg-surface px-4 py-2 text-sm text-dim">
              You undid <span className="text-text">{requeued.toLowerCase()}</span>. This is
              back, and nothing was dispatched.
            </p>
          )}
          <ProposalCard
            key={event.id}
            event={event}
            check={check}
            reasoningFailed={reasoningFailed}
            openReject={initialState === "reject-reasons"}
            openRecord={initialState === "approve-gate"}
            onDecide={decide}
          />
          </>
        )}
      </main>
    </div>
  );
}



/**
 * The state the demo ends on, so it reads as a finish rather than a failure.
 *
 * Nothing here is an error or an absence. Six cameras are still watching, the
 * last decision is named with its time, and the trail is one keystroke away.
 * "No items" would be true and useless.
 */
function EmptyQueue({ last }: { last: TrailEntry | undefined }) {
  return (
    <div className="max-w-2xl border border-line bg-surface">
      <div className="border-b border-line px-6 py-5">
        <p className="text-[11px] uppercase tracking-[0.18em] text-faint">Queue clear</p>
        <p className="mt-2 text-[17px] text-text">Nothing is waiting on you.</p>
        <p className="mt-2 text-sm leading-relaxed text-dim">
          All {SITE.cameras} cameras are still watching. The agent will put a proposal here when
          it sees something in a fire lane, a bay it does not expect, or a dock after
          hours.
        </p>
      </div>

      <dl className="divide-y divide-line">
        <div className="flex items-baseline gap-4 px-6 py-3">
          <dt className="w-32 shrink-0 text-xs uppercase tracking-[0.12em] text-faint">
            Last decision
          </dt>
          <dd className="text-sm text-dim">
            {last ? (
              <>
                <span className="font-mono text-xs text-faint">{formatClock(last.at)}</span>{" "}
                — <span className="text-text">{tookLabelOf(last)}</span> on{" "}
                {last.where ?? last.plate}.
              </>
            ) : (
              "Nothing this session. The trail still has the shift before yours."
            )}
          </dd>
        </div>
        <div className="flex items-baseline gap-4 px-6 py-3">
          <dt className="w-32 shrink-0 text-xs uppercase tracking-[0.12em] text-faint">
            Still watching
          </dt>
          <dd className="text-sm text-dim">
            {SITE.cameras} cameras, no proposals open.
          </dd>
        </div>
      </dl>

      <div className="border-t border-line px-6 py-4">
        <Link
          href="/trail"
          className="border border-line-strong px-4 py-2 text-sm text-text hover:border-agree"
        >
          Read the trail <kbd className="ml-1 font-mono text-xs text-dim">t</kbd>
        </Link>
        <p className="mt-3 text-xs leading-relaxed text-faint">
          You do not need to keep this screen open — the dock radio still reaches you.
        </p>
      </div>
    </div>
  );
}
