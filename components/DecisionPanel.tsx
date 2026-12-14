"use client";

import { StepMark } from "./Guide";
import { Chip } from "./StatusChip";
import type { Action, Decision, RejectReason, Reversibility, TriageEvent } from "@/lib/types";

/**
 * Risk stated as a short label plus a sentence, never colour alone.
 *
 * Only `final` gets the red: it is the only class where being wrong cannot
 * be walked back. Reversible and correctable are neutral, because taking a
 * different action from the agent is not an error.
 */
const RISK: Record<Reversibility, { label: string; meaning: string; chip: string }> = {
  reversible: {
    label: "Reversible",
    meaning: "Can be undone for a few seconds, with no trace outside this console.",
    chip: "border-line-strong text-dim",
  },
  correctable: {
    label: "Correctable",
    meaning: "Happens right away, but a follow-up action can fix it.",
    chip: "border-line-strong text-dim",
  },
  final: {
    label: "Final action",
    meaning: "Cannot be undone or corrected.",
    chip: "border-final/60 bg-final-dim text-final-strong",
  },
};

function costSentence(of: Pick<Action, "reversibility" | "correctingAction">) {
  if (of.reversibility === "reversible") {
    return "Can be undone here for 8 seconds. Nothing leaves this console until then.";
  }
  if (of.reversibility === "correctable") {
    return `Happens immediately. It can be followed by: ${of.correctingAction}.`;
  }
  return "This cannot be undone or corrected.";
}

/**
 * What the operator can do, and what each option costs.
 *
 * The agent's recommendation sits at the top with its consequence spelled
 * out; the alternatives sit below it in neutral styling, because the whole
 * point of the console is that disagreeing must not feel like erroring.
 */
export function DecisionPanel({
  event,
  armed,
  gated,
  blocked,
  retrying,
  rejectOpen,
  onPressProposal,
  onOpenReject,
  onCloseReject,
  onDecide,
}: {
  event: TriageEvent;
  armed: boolean;
  gated: boolean;
  blocked: boolean;
  retrying: boolean;
  rejectOpen: boolean;
  onPressProposal: () => void;
  onOpenReject: () => void;
  onCloseReject: () => void;
  onDecide: (decision: Decision, action: Action | null, reason?: RejectReason) => void;
}) {
  const risk = RISK[event.proposal.reversibility];
  const approvable = armed && !blocked;

  return (
    <aside
      aria-label="Decision"
      className="flex min-h-0 flex-col overflow-y-auto border-t border-line bg-surface xl:border-t-0"
    >
      {/* Names the job before the options, so the column reads as one
          choice to make rather than five buttons of equal weight. */}
      <div className="border-b border-line px-5 py-5">
        <div className="flex items-center gap-2">
          <StepMark n={3} />
          <h2 className="text-[16px] leading-none font-semibold tracking-[-0.01em] text-text">
            Action requested
          </h2>
          <span className="ml-auto rounded-full bg-raised px-2 py-0.5 text-[11.5px] text-dim">
            Waiting for you
          </span>
        </div>
        <p className="mt-2 text-[12.5px] leading-relaxed text-dim">
          The agent paused before acting. Nothing happens until you choose.
        </p>
      </div>

      <div className="border-b border-line px-5 py-5">
        <h2 className="label-caps">Approve the agent</h2>
        <p className="mt-2.5 text-[18px] leading-snug font-medium text-text">
          {event.proposal.label}
        </p>

        <div className="mt-2.5 flex flex-wrap items-center gap-2">
          <Chip className={risk.chip} title={risk.meaning}>{risk.label}</Chip>
        </div>
        <p className="mt-2 text-[13px] leading-relaxed text-dim">
          {event.proposal.consequence} {costSentence(event.proposal)}
        </p>

        <button
          type="button"
          onClick={onPressProposal}
          aria-describedby="approve-note"
          disabled={blocked && retrying}
          className={`mt-4 w-full rounded-lg px-4 py-3 text-left text-[14px] font-medium ${
            approvable
              ? "bg-primary text-on-primary hover:bg-primary-strong"
              : "border border-line-strong bg-raised text-text hover:border-primary"
          }`}
        >
          <span className="flex items-center justify-between gap-3">
            <span>
              {blocked
                ? retrying
                  ? "Loading reasoning…"
                  : "Load reasoning to approve"
                : armed
                  ? `Approve — ${event.proposal.label.toLowerCase()}`
                  : "Review conflicting record to approve"}
            </span>
            {!blocked && (
              <kbd
                className={`keycap ${
                  approvable ? "border-on-primary/30 bg-transparent text-on-primary/70" : ""
                }`}
              >
                {armed && gated ? "↵" : event.proposal.key}
              </kbd>
            )}
          </span>
        </button>
        {!approvable && (
          <p id="approve-note" className="mt-2 text-[12px] leading-relaxed text-muted">
            {blocked
              ? "Approval stays unavailable while the agent's reasoning is missing."
              : "Agreeing here overrides an operator who already decided. Read their record first."}
          </p>
        )}
      </div>

      <div className="border-b border-line px-5 py-5">
        <h2 className="label-caps">Or edit: do this instead</h2>
        <ul className="mt-3 space-y-2">
          {event.alternatives.map((alt) => (
            <li key={alt.id}>
              <button
                type="button"
                onClick={() => onDecide("override", alt)}
                className="w-full rounded-lg border border-line-strong bg-raised px-3.5 py-3 text-left hover:border-dim hover:bg-raised"
              >
                <span className="flex items-baseline justify-between gap-3">
                  <span className="text-[14px] font-medium text-text">{alt.label}</span>
                  <kbd className="keycap">{alt.key}</kbd>
                </span>
                <span className="mt-1.5 flex flex-wrap items-center gap-2">
                  <Chip
                    className={RISK[alt.reversibility].chip}
                    title={RISK[alt.reversibility].meaning}
                  >
                    {RISK[alt.reversibility].label}
                  </Chip>
                </span>
                <span className="mt-1.5 block text-[12px] leading-relaxed text-muted">
                  {alt.consequence}
                </span>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="px-5 py-5">
        <button
          type="button"
          onClick={rejectOpen ? onCloseReject : onOpenReject}
          aria-expanded={rejectOpen}
          className="w-full rounded-lg border border-line px-3.5 py-2 text-left text-[13px] text-dim hover:border-line-strong hover:text-text"
        >
          <span className="flex items-baseline justify-between gap-3">
            <span>Take no action</span>
            <kbd className="keycap">{rejectOpen ? "esc" : "0"}</kbd>
          </span>
        </button>

        {rejectOpen ? (
          <ul className="mt-2.5 space-y-2">
            {event.rejectReasons.map((reason) => (
              <li key={reason.id}>
                <button
                  type="button"
                  onClick={() => onDecide("reject", null, reason)}
                  className="w-full rounded-lg border border-line bg-raised px-3 py-2 text-left hover:border-line-strong"
                >
                  <span className="flex items-baseline justify-between gap-3">
                    <span className="text-[13px] text-text">{reason.label}</span>
                    <kbd className="keycap">{reason.key}</kbd>
                  </span>
                  {/* Rejecting is a decision, so it states its class before
                      the commit too — silencing a camera is not free. */}
                  <span className="mt-1.5 flex flex-wrap items-center gap-2">
                    <Chip
                      className={RISK[reason.reversibility].chip}
                      title={RISK[reason.reversibility].meaning}
                    >
                      {RISK[reason.reversibility].label}
                    </Chip>
                  </span>
                  <span className="mt-1.5 block text-[12px] leading-relaxed text-muted">
                    {reason.consequence}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-2 text-[12px] leading-relaxed text-muted">
            Asks which of {event.rejectReasons.length} reasons applies. Each one says what it
            does to the queue.
          </p>
        )}
      </div>
    </aside>
  );
}
