"use client";

import { useCallback, useEffect, useState } from "react";
import { CameraStill } from "./CameraStill";
import { formatClock, formatDay } from "@/lib/events";
import { sentenceOf } from "@/lib/trail";
import {
  bandsDisagree,
  requiresGate,
  type Action,
  type ConfidenceBand,
  type CrossCheck,
  type Decision,
  type RejectReason,
  type TrailEntry,
  type TriageEvent,
} from "@/lib/types";

const BAND_COPY: Record<ConfidenceBand, string> = {
  clear: "Clear",
  check: "Worth a check",
  review: "Needs review",
};

/**
 * Confidence changes the shape of the card, not a badge on it. `clear` is
 * compact and reasoning stays folded; `check` opens the reasoning without a
 * click; `review` takes the full width and puts the evidence beside it.
 */
const LAYOUT: Record<
  ConfidenceBand,
  { width: string; twoCol: boolean; frame: string; openReasoning: boolean; lead: number }
> = {
  // Widths are wider than they were: with the rail taking 280px the panel
  // has less room, and a card floating in a half-empty field was the thing
  // that read as a demo rather than a tool. Three widths, still distinct.
  clear: {
    width: "max-w-4xl",
    twoCol: false,
    frame: "max-w-2xl",
    openReasoning: false,
    lead: 1,
  },
  // `check` is the band whose whole job is "read this without clicking".
  // Single column: with no demotion band there is nothing to sit beside the
  // evidence, and a second column would just be dead space.
  check: {
    width: "max-w-5xl",
    twoCol: false,
    frame: "max-w-3xl",
    openReasoning: true,
    lead: 99,
  },
  // `review` leads with enough to be worth the heading, not one thin line.
  review: { width: "w-full", twoCol: true, frame: "", openReasoning: false, lead: 3 },
};

export function ProposalCard({
  event,
  check,
  reasoningFailed = false,
  openRecord = false,
  openReject = false,
  onDecide,
}: {
  event: TriageEvent;
  check: CrossCheck;
  reasoningFailed?: boolean;
  /** Start with the gate already passed — see /states. */
  openRecord?: boolean;
  /** Start with the reject reasons showing — see /states. */
  openReject?: boolean;
  onDecide: (decision: Decision, action: Action | null, reason?: RejectReason) => void;
}) {
  const layout = LAYOUT[check.actionBand];
  const [recordOpen, setRecordOpen] = useState(openRecord);
  const [reasoningOpen, setReasoningOpen] = useState(layout.openReasoning);
  const [rejectOpen, setRejectOpen] = useState(openReject);
  const [retrying, setRetrying] = useState(false);

  const gated = requiresGate(check, event.proposal);
  const blocked = reasoningFailed;
  const armed = !gated || recordOpen;

  const retryReasoning = useCallback(() => {
    setRetrying(true);
    // Stubbed — /api/triage returns the same static lines. See route.ts.
    setTimeout(() => setRetrying(false), 900);
  }, []);

  /**
   * One control owns the proposal key. The record opens from the approve
   * slot and nowhere else — two buttons sharing `1` is the thing most
   * likely to go wrong at speed.
   */
  const pressProposal = useCallback(() => {
    if (blocked) return retryReasoning();
    if (!armed) return setRecordOpen(true);
    onDecide("approve", event.proposal);
  }, [armed, blocked, event.proposal, onDecide, retryReasoning]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      const el = e.target as HTMLElement | null;
      if (el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA")) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      if (rejectOpen) {
        const reason = event.rejectReasons.find((r) => r.key === e.key.toLowerCase());
        if (reason) {
          e.preventDefault();
          onDecide("reject", null, reason);
          return;
        }
        if (e.key === "Escape") {
          e.preventDefault();
          setRejectOpen(false);
          return;
        }
      }

      const alt = event.alternatives.find((a) => a.key === e.key);
      if (alt) {
        e.preventDefault();
        onDecide("override", alt);
        return;
      }
      if (e.key === "0") {
        e.preventDefault();
        setRejectOpen(true);
        return;
      }
      if (e.key === event.proposal.key && !armed) {
        e.preventDefault();
        pressProposal();
        return;
      }
      /**
       * Gate key and commit key differ on purpose. When both were `1`, two
       * fast presses dispatched an irreversible tow with the record never
       * read — the gate bought a keystroke, not attention.
       */
      if (armed && !blocked && (e.key === "Enter" || (!gated && e.key === event.proposal.key))) {
        e.preventDefault();
        onDecide("approve", event.proposal);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [armed, blocked, event, gated, onDecide, pressProposal, rejectOpen]);

  const evidence = (
    <section className="px-5 py-3">
      <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-faint">
        What the agent saw
      </p>
      {/*
        The anchor of the card, not a thumbnail beside it. This is a vision
        product — the frame is the evidence, and it was the smallest thing on
        screen. Sunk into the surface with a strong edge so it reads as a
        window cut into the panel rather than an image sitting on it.
      */}
      <div
        className={`mt-2 border border-line-strong bg-sunken p-1 ${layout.frame}`}
      >
        <CameraStill
          frame={event.frame}
          at={event.recordedAt}
          alt={`Still from ${event.camera}. ${event.detection.summary}, outlined in the frame.`}
        />
      </div>
    </section>
  );

  const reasoning = (
    <Reasoning
      lines={event.reasoning}
      lead={layout.lead}
      failed={blocked}
      open={reasoningOpen}
      onToggle={() => setReasoningOpen((v) => !v)}
    />
  );

  const verdict = (
    <>
      <Confidence event={event} check={check} />
      {check.demoted && check.conflict && (
        <Demotion check={check} open={recordOpen} />
      )}
    </>
  );

  /**
   * Stacked under the "take no action" column these ran 269px off the bottom.
   * On a demoted card they open into the space beside the demotion band,
   * which was otherwise empty; on the compact cards there is no such space,
   * so they open across the row instead.
   */
  const reasons = rejectOpen && (
    <section className="px-5 py-2.5">
      {/* No heading here — the control in the row already says "take no
          action", and repeating it costs the height this list needs. */}
      <ul className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
        {event.rejectReasons.map((reason) => (
          <li key={reason.id}>
            <button
              type="button"
              onClick={() => onDecide("reject", null, reason)}
              className="h-full w-full border border-line px-3 py-2 text-left text-sm text-dim hover:border-line-strong hover:text-text"
            >
              <span className="flex items-baseline justify-between gap-3">
                <span>{reason.label}</span>
                <kbd className="font-mono text-xs text-faint">{reason.key}</kbd>
              </span>
              {/* Same sentence the action buttons carry. Rejecting is a
                  decision, so it states its class before the commit too —
                  "stop proposing on camera 3" is correctable, not free. */}
              <span className="mt-1 block text-xs leading-relaxed text-faint">
                <Cost of={reason} /> {reason.consequence}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    /*
      A column with three parts: a fixed head, a body that scrolls on its own,
      and the decision row as a real footer. The row used to be sticky over a
      scrolling page, which is why reasoning kept getting cut mid-line where
      the row began — the content had no idea the row was there.
    */
    <article
      className={`${layout.width} flex h-full min-h-0 flex-col border border-line bg-surface`}
      aria-labelledby="proposal-heading"
    >
      <header className="flex shrink-0 flex-wrap items-baseline justify-between gap-4 border-b border-line px-5 py-3">
        <div>
          <p className="text-[11px] uppercase tracking-[0.18em] text-faint">
            Proposal · not yet acted on
          </p>
          {/* The largest thing on the screen, because it is the thing being
              decided. Everything else steps down from here. */}
          <h2
            id="proposal-heading"
            className="mt-1 text-[21px] leading-tight tracking-[-0.01em] text-text"
          >
            {event.proposal.label}
          </h2>
        </div>
        <p className="shrink-0 font-mono text-xs text-faint">
          {event.camera} · {event.zone} · {formatClock(event.recordedAt)}
          {event.plate !== "—" && ` · ${event.plate}`}
        </p>
      </header>

      {check.conflict?.authorises && check.minutesLeft !== null && (
        <div className="shrink-0">
          <PermitWindow
            conflict={check.conflict}
            seenAt={event.recordedAt}
            minutesLeft={check.minutesLeft}
          />
        </div>
      )}

      {/* The only thing that scrolls. Nothing in here can be hidden by the
          footer, because the footer is not on top of it. */}
      <div className="min-h-0 flex-1 overflow-y-auto">
      {layout.twoCol ? (
        <div className="flex flex-wrap items-stretch">
          {/* Evidence and the agent's own account sit together on the left. */}
          <div className="w-[34rem] shrink-0 border-r border-line">
            {evidence}
            {reasoning}
          </div>
          <div className="min-w-[26rem] flex-1">
            {verdict}
          </div>
        </div>
      ) : (
        <div>
          {verdict}
          {evidence}
          {reasoning}
        </div>
      )}
      </div>

      {/* The reject reasons are a decision surface, so they sit with the
          decisions rather than at the end of the scroll. Capped: on a short
          viewport an unshrinkable footer starved the body to zero height and
          took the evidence with it. */}
      {reasons && (
        <div className="max-h-[38%] shrink-0 overflow-y-auto border-t border-line">
          {reasons}
        </div>
      )}

      {/*
        One scannable row. Agreeing and disagreeing get equal width and
        equal weight — the operator picks, rather than defaulting.

        A footer, not an overlay. What it costs to be wrong is always on
        screen, and nothing above it is ever underneath it.
      */}
      <section className="flex max-h-[52%] shrink-0 flex-wrap items-start gap-4 overflow-y-auto border-t border-line-strong bg-raised px-5 py-3">
        <div className="min-w-[12rem] flex-1">
          <button
            type="button"
            onClick={pressProposal}
            aria-describedby="approve-cost"
            className={`w-full border px-5 py-3.5 text-left text-[15px] text-text ${
              blocked || !armed
                ? "border-line bg-raised hover:border-line-strong"
                : "border-agree/60 bg-agree-dim hover:border-agree focus-visible:border-agree"
            }`}
          >
            <span className="flex items-baseline justify-between gap-3">
              <span>
                {blocked
                  ? retrying
                    ? "Loading the reasoning…"
                    : "Load the reasoning to approve"
                  : armed
                    ? event.proposal.label
                    : "Read the release record to approve"}
              </span>
              <kbd className="font-mono text-xs text-dim">
                {blocked ? "" : armed && gated ? "↵" : event.proposal.key}
              </kbd>
            </span>
          </button>
          <p id="approve-cost" className="mt-2 text-xs leading-relaxed text-faint">
            <Cost of={event.proposal} /> {event.proposal.consequence}
          </p>
        </div>

        {event.alternatives.map((alt) => (
          <div key={alt.id} className="min-w-[12rem] flex-1">
            <button
              type="button"
              onClick={() => onDecide("override", alt)}
              className="w-full border border-disagree/60 bg-disagree-dim px-5 py-3.5 text-left text-[15px] text-text hover:border-disagree focus-visible:border-disagree"
            >
              <span className="flex items-baseline justify-between gap-3">
                <span>{alt.label}</span>
                <kbd className="font-mono text-xs text-dim">{alt.key}</kbd>
              </span>
            </button>
            <p className="mt-2 text-xs leading-relaxed text-faint">
              <Cost of={alt} /> {alt.consequence}
            </p>
          </div>
        ))}

        <div className="min-w-[12rem] flex-1">
          <Reject
            open={rejectOpen}
            reasons={event.rejectReasons}
            onOpen={() => setRejectOpen(true)}
            onClose={() => setRejectOpen(false)}
          />
        </div>
      </section>

    </article>
  );
}

/**
 * Reversibility, stated before the commit. `final` gets a sentence, not a
 * dead Undo.
 *
 * Takes the shape rather than an `Action`, because a reject reason carries
 * the same two fields and costs the same kind of thing — silencing a camera
 * is not free just because it is filed under "take no action".
 */
function Cost({ of }: { of: Pick<Action, "reversibility" | "correctingAction"> }) {
  if (of.reversibility === "reversible") {
    return <>Reversible — undo leaves no trace outside this console.</>;
  }
  if (of.reversibility === "correctable") {
    return <>Correctable — it happens, then: {of.correctingAction}.</>;
  }
  return <>Final — it cannot be undone or corrected.</>;
}

/**
 * The bar is the permit window, and the trailer sits inside it.
 *
 * It used to draw the violation clock — six minutes against a five-minute
 * rule — which argued the agent's case at the top of a card whose whole
 * point is that the agent is wrong. The elapsed time is the agent's
 * reasoning, and it belongs in the agent's reasoning.
 */
function PermitWindow({
  conflict,
  seenAt,
  minutesLeft,
}: {
  conflict: TrailEntry;
  seenAt: string;
  minutesLeft: number;
}) {
  const start = new Date(conflict.at).getTime();
  const end = new Date(conflict.authorises!.until).getTime();
  const now = new Date(seenAt).getTime();
  const at = Math.min(100, Math.max(0, ((now - start) / (end - start)) * 100));

  return (
    <section className="border-b border-line px-5 py-2">
      <div className="relative h-1.5 w-full bg-clock/25" aria-hidden="true">
        <div className="absolute inset-y-[-4px] w-0.5 bg-clock" style={{ left: `${at}%` }} />
      </div>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-x-6 text-xs">
        <span className="text-dim">
          Released {formatClock(conflict.at)} — the trailer is inside its permit window
        </span>
        <span className="text-faint">
          Permitted until {formatClock(conflict.authorises!.until)} ·{" "}
          <span className="text-clock">{minutesLeft} min left</span>
        </span>
      </div>
    </section>
  );
}

/**
 * Detection and action confidence are separate values. When they disagree,
 * each gets its own sentence — a band word on its own is a label, and a
 * label is the failure this screen exists to avoid.
 */
function Confidence({ event, check }: { event: TriageEvent; check: CrossCheck }) {
  const split = bandsDisagree(event, check);
  return (
    <section className="border-b border-line px-5 py-3">
      {/* The situation, one step below the proposal and clearly above the
          metadata that qualifies it. */}
      <p className="text-[16px] leading-snug text-text">{event.detection.summary}</p>
      <dl className="mt-3 space-y-1.5">
        <Band label="Detection" band={event.detection.band} note={event.detection.note} />
        {/*
          Both values stay — detection and action confidence are separate and
          are shown when they disagree (agent-ui.md). What goes is the
          sentence explaining the demotion, which the band directly below
          says at full size. One explanation, not two.
        */}
        {split && <Band label="Proposed action" band={check.actionBand} />}
      </dl>
    </section>
  );
}

function Band({
  label,
  band,
  note,
}: {
  label: string;
  band: ConfidenceBand;
  note?: string;
}) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3">
      {/* Metadata: mono, small, uppercase — a different voice from the prose
          so the eye can skip it or find it deliberately. */}
      <dt className="w-28 shrink-0 font-mono text-[10px] uppercase tracking-[0.14em] text-faint">
        {label}
      </dt>
      <dd className="min-w-[14rem] flex-1 text-[13px]">
        <span className="text-text">{BAND_COPY[band]}</span>
        {note && <span className="ml-2 text-dim">{note}</span>}
      </dd>
    </div>
  );
}

/**
 * The console contradicting the agent. The FINDING is always visible — what
 * the permit says is the decision-relevant fact. Only the provenance sits
 * behind the gate, because agreeing with the tow means overriding an
 * operator who already decided, and you should read them before you do.
 */
function Demotion({ check, open }: { check: CrossCheck; open: boolean }) {
  const conflict = check.conflict!;
  // Elevated and edged in amber rather than washed in it: the depth does the
  // separating, the accent does the meaning.
  return (
    <section className="border-b border-line border-l-2 border-l-attention bg-attention-dim/25 px-5 py-3">
      <h3 className="font-mono text-[10px] uppercase tracking-[0.18em] text-attention">
        The console demoted this proposal
      </h3>
      {/*
        The focal point of the whole screen. On a demoted proposal this is
        the one sentence that explains why the operator is here at all, so it
        outranks even the proposal title — everything else steps down from it.
      */}
      <p className="mt-1.5 text-[30px] leading-[1.15] tracking-[-0.02em] text-text">
        The agent reads the lane. It cannot read the permit log.
      </p>

      <p className="mt-2.5 text-[15px] leading-relaxed text-dim">
        Permit {conflict.authorises?.permit} covers this lane until{" "}
        {formatClock(conflict.authorises!.until)}. {conflict.operator} released this plate
        at {formatClock(conflict.at)}.
      </p>

      {open ? (
        <div className="mt-3 border-l border-line-strong pl-4">
          {/* Same helper the trail renders through, so the record and the log
              cannot say different things about the same decision. */}
          <p className="text-sm leading-relaxed text-dim">{sentenceOf(conflict)}</p>
          {check.repeats.length > 0 && (
            <ul className="mt-2 space-y-1">
              {check.repeats.map((entry) => (
                <li key={entry.id} className="text-sm leading-relaxed text-dim">
                  {formatDay(entry.at)} — {sentenceOf(entry)}
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        check.repeats.length > 0 && (
          <p className="mt-3 text-sm leading-relaxed text-dim">
            Not the first time. {check.repeats.length} earlier proposals on this plate were
            overridden — {check.repeats.map((r) => formatDay(r.at)).join(", ")}.
          </p>
        )
      )}
    </section>
  );
}

function Reasoning({
  lines,
  lead,
  failed,
  open,
  onToggle,
}: {
  lines: string[];
  /** How many lines stand without a click. Set by the confidence band. */
  lead: number;
  failed: boolean;
  open: boolean;
  onToggle: () => void;
}) {
  if (failed) {
    return (
      <section className="px-5 py-3">
        <p className="text-[15px] text-text">The agent&rsquo;s reasoning did not load.</p>
        <p className="mt-1.5 text-sm text-dim">
          You can still override — the alternatives do not depend on it. Agreeing does, so
          the approve slot retries the load instead.
        </p>
      </section>
    );
  }

  const shown = open ? lines : lines.slice(0, lead);
  const hidden = lines.length - shown.length;
  const [first, ...rest] = shown;

  return (
    <section className="px-5 py-3">
      <p className="text-[11px] uppercase tracking-[0.18em] text-faint">
        Why the agent proposed this
      </p>
      <p className="mt-2 text-[15px] leading-relaxed text-text">{first}</p>
      {rest.length > 0 && (
        <ol className="mt-2 space-y-1.5 border-l border-line pl-4">
          {rest.map((line) => (
            <li key={line} className="text-[15px] leading-relaxed text-dim">
              {line}
            </li>
          ))}
        </ol>
      )}
      {(hidden > 0 || open) && lines.length > lead && (
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="mt-3 text-sm text-dim underline decoration-line-strong underline-offset-4 hover:text-text"
        >
          {open ? "Show less" : `${hidden} more`}
        </button>
      )}
    </section>
  );
}

/** Not taking the proposed action is still a decision, so it records why. */
function Reject({
  open,
  reasons,
  onOpen,
  onClose,
}: {
  open: boolean;
  reasons: RejectReason[];
  onOpen: () => void;
  onClose: () => void;
}) {
  /**
   * The entry control stays in the row and toggles. When the panel replaced
   * the button, nothing on screen said how the operator got there or how to
   * get back without already knowing `esc`.
   */
  return (
    <>
      <button
        type="button"
        onClick={open ? onClose : onOpen}
        aria-expanded={open}
        className={`w-full border px-5 py-3.5 text-left text-[15px] text-text ${
          open ? "border-line-strong bg-raised" : "border-line bg-raised hover:border-line-strong"
        }`}
      >
        <span className="flex items-baseline justify-between gap-3">
          <span>Take no action</span>
          <kbd className="font-mono text-xs text-dim">{open ? "esc" : "0"}</kbd>
        </span>
      </button>
      <p className="mt-2 text-xs leading-relaxed text-faint">
        {open
          ? "Pick a reason below."
          : `Asks which of ${reasons.length} reasons applies. Each one says what it does.`}
      </p>
    </>
  );
}
