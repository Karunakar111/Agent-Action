"use client";

import { useEffect, useRef, useState } from "react";
import { CameraStill } from "./CameraStill";
import { DecisionPanel } from "./DecisionPanel";
import { useConsole } from "./ConsoleProvider";
import { useCaseControls } from "./useCaseControls";
import { BAND_WORDS, CaseStatusChip } from "./StatusChip";
import { CameraFrame } from "./story/CameraFrame";
import { frameFor } from "@/lib/evidence";
import { formatClock, formatClockSeconds, formatDay, formatDuration } from "@/lib/time";
import { sentenceOf } from "@/lib/trail";
import type { CrossCheck, TriageEvent, Verification } from "@/lib/types";

/**
 * One case, as a workspace.
 *
 * Four kinds of statement, kept apart and labelled: what the camera saw
 * (observed), what the agent made of it (inferred), what the agent wants
 * done (recommended), and what the console checked in a system the agent
 * cannot reach (verified). Decision history sits after them, marked as
 * history: it shows a pattern and is never evidence.
 */
export function CaseView({
  event,
  check,
  reasoningFailed = false,
  openReject = false,
  openConfirm = null,
}: {
  event: TriageEvent;
  check: CrossCheck;
  reasoningFailed?: boolean;
  /** Start with the reject reasons showing. See /states. */
  openReject?: boolean;
  /** Start with this option's confirmation step open. See /states. */
  openConfirm?: string | null;
}) {
  const {
    options,
    presence,
    lookAgain,
    now,
    notice,
    recheck,
    reportCamera,
    focusRequest,
    shortcuts,
  } = useConsole();
  // Whether the reasoning starts open is decided once, when the schedule
  // check first settles: while it loads, the band is still the agent's own.
  // After that, evidence changes never fold or unfold it, and anything the
  // operator chose stands.
  const settled = check.verification.status !== "checking";
  const [firstBand, setFirstBand] = useState<string | null>(settled ? check.actionBand : null);
  if (firstBand === null && settled) setFirstBand(check.actionBand);
  const [reasoningChoice, setReasoningChoice] = useState<boolean | null>(null);
  const reasoningOpen = reasoningChoice ?? (firstBand !== null && firstBand !== "clear");
  const controls = useCaseControls({ event, check, reasoningFailed, openReject, openConfirm });
  const { rejectOpen, confirmFor, retrying, retryReasoning, commit, pick } = controls;
  const headingRef = useRef<HTMLHeadingElement>(null);
  const caseRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLElement>(null);
  const noticeRef = useRef<HTMLParagraphElement>(null);

  // After a decision the case the operator was in has gone. Focus moves to
  // the one that replaced it, never to an action inside it.
  useEffect(() => {
    if (focusRequest > 0) headingRef.current?.focus();
    // Only on mount: each case is keyed by its id.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (notice) noticeRef.current?.focus();
  }, [notice]);

  if (!options) return null;

  return (
    <div
      id="case"
      tabIndex={-1}
      ref={caseRef}
      className="min-h-0 flex-1 max-xl:overflow-y-auto xl:grid xl:grid-cols-[minmax(0,1fr)_380px] xl:grid-rows-1"
    >
      <section aria-label="Event evidence" className="flex flex-col xl:min-h-0 xl:border-r xl:border-line">
        <CaseHeader event={event} check={check} headingRef={headingRef} />

        <div className="xl:min-h-0 xl:flex-1 xl:overflow-y-auto">
          {notice && (
            <p
              ref={noticeRef}
              tabIndex={-1}
              role="status"
              className="border-b border-line border-l-2 border-l-warn bg-warn-dim/40 px-5 py-3 text-[14px] leading-relaxed text-text"
            >
              {notice}
            </p>
          )}

          {/* Above the fold at 1366x768 and up: the frame across the case,
              then what the agent recommends beside what the console verified. */}
          <div className="border-b border-line">
            {frameFor(event.id) ? (
              <CameraFrame
                eventId={event.id}
                boxLabel={
                  frameFor(event.id)?.label
                    ? `${frameFor(event.id)!.label}, since ${formatClock(event.arrivedAt)}`
                    : `Trailer ${event.plate}, stopped ${formatClock(event.arrivedAt)}`
                }
                annotation={
                  check.verification.status === "conflict" && check.verification.record
                    ? {
                        title: `Dock schedule: booking ${check.verification.record.id}`,
                        body: `Delivery authorised until ${formatClock(check.verification.record.validUntil)}`,
                      }
                    : null
                }
                sizes="760px"
                className="aspect-[16/9] w-full sm:aspect-[16/6.6]"
              />
            ) : (
              <div className="bg-sunken p-1">
                <CameraStill
                  frame={event.frame}
                  at={event.lastSeenAt}
                  alt={`Drawn still from ${event.camera}. ${event.detection.summary}, outlined in the frame.`}
                />
              </div>
            )}
            <div className="px-5 py-3">
              <p className="text-[14px] leading-snug">
                <span className="text-[12.5px] text-muted">Observed </span>
                <span className="font-medium">{event.detection.summary}.</span>{" "}
                <span className="text-dim">
                  {BAND_WORDS[event.detection.band]} confidence in what it saw.
                </span>
              </p>
              {presence && <PresenceLine presence={presence} onLook={lookAgain} />}
            </div>
          </div>

          <div className="grid border-b border-line xl:grid-cols-2">
            <section aria-label="What the agent recommends" className="px-5 py-4 xl:border-r xl:border-line">
              <p className="text-[12.5px] text-muted">AI recommendation</p>
              <p className="mt-1 text-[16px] leading-snug font-medium">{event.proposal.label}</p>
              <p className="mt-1 text-[13.5px] leading-[1.5] text-dim">
                {BAND_WORDS[event.agentAction.band]} confidence when recommended at{" "}
                {formatClock(event.recommendedAt)}.
                {check.lowered && ` Lowered to ${BAND_WORDS[check.actionBand].toLowerCase()} by the console.`}
              </p>
            </section>
            <Evidence event={event} v={check.verification} now={now} onRecheck={recheck} />
          </div>

          <Reasoning
            lines={event.reasoning}
            lead={1}
            failed={reasoningFailed}
            retrying={retrying}
            open={reasoningOpen}
            onToggle={() => setReasoningChoice(!reasoningOpen)}
            onRetry={retryReasoning}
          />

          <Block title="Site rule">
            <p className="text-[13px] leading-relaxed text-dim">
              <span className="font-mono text-[12px]">{event.policy.id}</span> {event.policy.rule}
              {event.policy.exception && ` ${event.policy.exception}`}
            </p>
          </Block>

          {check.repeats.length > 0 && (
            <Block title="Earlier decisions on this vehicle" note="History, not evidence">
              <p className="text-[12px] leading-relaxed text-muted">
                A pattern worth knowing. Only the dock schedule can say whether this vehicle may
                be here now.
              </p>
              <ul className="mt-2 space-y-2">
                {check.repeats.map((entry) => (
                  <li key={entry.id} className="text-[13px] leading-relaxed text-dim">
                    <span className="font-mono text-[11px] text-muted">{formatDay(entry.at)}</span>{" "}
                    {sentenceOf(entry)}
                  </li>
                ))}
              </ul>
            </Block>
          )}

          <CameraIssue event={event} onReport={reportCamera} />
        </div>
      </section>

      <JumpToDecision root={caseRef} target={panelRef} count={options.shown.length} />

      <DecisionPanel
        ref={panelRef}
        event={event}
        check={check}
        options={options}
        now={now}
        shortcuts={shortcuts}
        reasoningFailed={reasoningFailed}
        retrying={retrying}
        confirmFor={confirmFor}
        rejectOpen={rejectOpen}
        presence={presence}
        onLook={lookAgain}
        onPick={pick}
        onCloseConfirm={controls.closeConfirm}
        onCommit={commit}
        onOpenReject={controls.openReject}
        onCloseReject={controls.closeReject}
        onReject={controls.reject}
      />
    </div>
  );
}

/**
 * Below 1280px the decision sits under the evidence. Until it is on screen,
 * a bar at the bottom says it is there and takes you to it. It never makes
 * the decision itself.
 */
function JumpToDecision({
  root,
  target,
  count,
}: {
  root: React.RefObject<HTMLDivElement | null>;
  target: React.RefObject<HTMLElement | null>;
  count: number;
}) {
  const [inView, setInView] = useState(true);
  useEffect(() => {
    const el = target.current;
    if (!el || !root.current) return;
    const io = new IntersectionObserver(([e]) => setInView(e.isIntersecting), {
      root: root.current,
      threshold: 0,
      rootMargin: "0px 0px -64px 0px",
    });
    io.observe(el);
    return () => io.disconnect();
  }, [root, target]);
  return (
    <div className={`sticky bottom-0 z-10 xl:hidden ${inView ? "invisible h-0" : ""}`}>
      <div className="border-t border-line bg-surface px-4 py-2.5">
        <button
          type="button"
          tabIndex={inView ? -1 : 0}
          onClick={() => {
            target.current?.scrollIntoView({ block: "start" });
            target.current?.querySelector<HTMLElement>("h2")?.focus({ preventScroll: true });
          }}
          className="flex min-h-[44px] w-full items-center justify-between rounded-[4px] border border-line-strong bg-raised px-3.5 text-left text-[14px] text-text"
        >
          <span>Your decision</span>
          <span className="text-[13px] text-dim">{count} options and reject</span>
        </button>
      </div>
    </div>
  );
}

/** The camera's latest view of the subject, with a way to ask for a new one. */
export function PresenceLine({
  presence,
  onLook,
}: {
  presence: import("@/lib/types").Presence;
  onLook: () => void;
}) {
  return (
    <div
      aria-live="polite"
      className={`mt-2.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[13px] ${
        presence.status === "present" ? "text-dim" : "text-warn-strong"
      }`}
    >
      <span>{presence.summary}</span>
      {presence.status !== "gone" && (
        <button
          type="button"
          onClick={onLook}
          disabled={presence.status === "looking"}
          className="rounded-[4px] border border-line px-2.5 py-1 text-[12px] text-dim hover:border-line-strong hover:text-text disabled:opacity-50"
        >
          {presence.status === "looking" ? "Looking…" : "Ask the camera to look again"}
        </button>
      )}
    </div>
  );
}

function CaseHeader({
  event,
  check,
  headingRef,
}: {
  event: TriageEvent;
  check: CrossCheck;
  headingRef: React.RefObject<HTMLHeadingElement | null>;
}) {
  return (
    <header className="shrink-0 border-b border-line bg-surface px-5 py-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h1
          ref={headingRef}
          tabIndex={-1}
          className="text-[17px] font-medium tracking-[-0.01em] text-text"
        >
          {event.plate === "—" ? event.zone : event.plate}
        </h1>
        <CaseStatusChip check={check} />
        <span className="font-mono text-[12px] text-muted">{event.id.toUpperCase()}</span>
      </div>
      <dl className="mt-2 flex flex-wrap items-baseline gap-x-5 gap-y-1 text-[12px] [&>div:not(:first-child)]:max-sm:hidden">
        <div className="text-dim">
          {event.zone}, {event.camera}
        </div>
        <Fact label="Stopped">
          <span className="tabular-nums">{formatClock(event.arrivedAt)}</span>
        </Fact>
        <Fact label="Detected">
          <span className="tabular-nums">{formatClock(event.recordedAt)}</span>
        </Fact>
        <Fact label="Recommended">
          <span className="tabular-nums">{formatClock(event.recommendedAt)}</span>
        </Fact>
      </dl>
    </header>
  );
}

function agoText(from: string, now: string): string {
  const seconds = (new Date(now).getTime() - new Date(from).getTime()) / 1000;
  return seconds < 5 ? ", just now" : `, ${formatDuration(seconds)} ago`;
}

const EVIDENCE_TITLE: Record<Verification["status"], string> = {
  conflict: "Scheduled delivery",
  expired: "Booking found, already ended",
  supports: "Nothing changes the rule",
  unavailable: "Could not be read",
  checking: "Reading…",
  "not-applicable": "Nothing to check",
};

/**
 * What the console verified, with the time it was read. Compact, because it
 * sits beside the recommendation; the full record opens on request.
 */
function Evidence({
  event,
  v,
  now,
  onRecheck,
}: {
  event: TriageEvent;
  v: Verification;
  now: string;
  onRecheck: () => void;
}) {
  const [open, setOpen] = useState(false);
  if (!event.policy.check) {
    return (
      <section aria-label="What the console checked" className="px-5 py-4">
        <p className="text-[12.5px] text-muted">Independent check</p>
        <p className="mt-1 text-[13.5px] leading-[1.5] text-dim">{v.summary}</p>
      </section>
    );
  }
  const attention = v.status === "conflict" || v.status === "unavailable";
  return (
    <section
      aria-label="What the console checked"
      className={`px-5 py-4 ${attention ? "bg-warn-dim/40 shadow-[inset_0_2px_0_var(--color-warn)]" : ""}`}
    >
      <div aria-live="polite">
        <p className={`text-[12.5px] ${attention ? "text-warn-strong" : "text-muted"}`}>
          Verified dock schedule <span className="text-muted">(the agent cannot read it)</span>
        </p>
        <p className="mt-1 text-[16px] leading-snug font-medium">{EVIDENCE_TITLE[v.status]}</p>
        <p className="mt-1 text-[13.5px] leading-[1.5] text-dim">
          {v.status === "conflict" && v.record
            ? `Authorised until ${formatClock(v.record.validUntil)}, booking ${v.record.id}. Ends in ${formatDuration(v.secondsLeft ?? 0)}.`
            : v.summary}
        </p>
      </div>
      <p className="mt-2 text-[12.5px] text-muted">
        {v.retrievedAt
          ? `Read at ${formatClockSeconds(v.retrievedAt)}${agoText(v.retrievedAt, now)}. Read again when you decide.`
          : "Not read yet."}
      </p>
      <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px]">
        {v.record && (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="rounded-[4px] px-1.5 py-1 text-dim underline decoration-line-strong underline-offset-4 hover:text-text"
          >
            {open ? "Hide the record" : `Show record ${v.record.id}`}
          </button>
        )}
        <button
          type="button"
          onClick={onRecheck}
          disabled={v.status === "checking"}
          className="rounded-[4px] border border-line-strong px-2.5 py-1 text-dim hover:border-primary hover:text-text disabled:opacity-50"
        >
          {v.status === "checking" ? "Reading…" : "Read the schedule again"}
        </button>
      </div>
      {v.stale && (
        <p className="mt-1.5 text-[12.5px] text-warn-strong">
          This read is more than 2 minutes old. Read it again before relying on it.
        </p>
      )}
      {open && v.record && (
        <dl className="mt-3 space-y-1 border-l border-line-strong pl-3 text-[13px]">
          <Row label="Record">
            <span className="text-dim">{v.record.id}, {v.record.kind}</span>
          </Row>
          <Row label="Vehicle">
            <span className="text-dim">{v.record.plate}, {v.record.zone}</span>
          </Row>
          <Row label="Valid">
            <span className="text-dim tabular-nums">
              {formatClock(v.record.validFrom)} to {formatClock(v.record.validUntil)}
            </span>
          </Row>
          <Row label="Booked by">
            <span className="text-dim">
              {v.record.bookedBy} at {formatClock(v.record.bookedAt)}
            </span>
          </Row>
          {v.record.note && (
            <Row label="Note">
              <span className="text-dim">{v.record.note}</span>
            </Row>
          )}
        </dl>
      )}
    </section>
  );
}

/**
 * Reporting a camera is not a way of dismissing a case. It sends a request,
 * leaves this proposal open and leaves monitoring on.
 */
function CameraIssue({ event, onReport }: { event: TriageEvent; onReport: () => void }) {
  const [asking, setAsking] = useState(false);
  const issue = event.cameraIssue;
  return (
    <Block title="Problem with the camera?">
      {asking ? (
        <div>
          <p className="text-[13px] leading-relaxed text-text">{issue.consequence}</p>
          <div className="mt-2.5 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => {
                setAsking(false);
                onReport();
              }}
              className="rounded-[4px] border border-line-strong bg-raised px-3 py-1.5 text-[13px] text-text hover:border-primary"
            >
              Send the request
            </button>
            <button
              type="button"
              onClick={() => setAsking(false)}
              className="rounded-[4px] px-3 py-1.5 text-[13px] text-dim hover:text-text"
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <>
          <p className="text-[12px] leading-relaxed text-muted">
            Separate from this decision. Monitoring stays on and the proposal stays open.
          </p>
          <button
            type="button"
            onClick={() => setAsking(true)}
            className="mt-2 rounded-[4px] border border-line px-3 py-1.5 text-[13px] text-dim hover:border-line-strong hover:text-text"
          >
            {issue.label}
          </button>
        </>
      )}
    </Block>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline gap-1.5">
      <dt className="text-muted">{label}</dt>
      <dd className="text-dim">{children}</dd>
    </div>
  );
}

function Block({
  title,
  note,
  children,
  className = "",
}: {
  title: string;
  /** Which kind of statement this is: observed, inferred, recommended, verified. */
  note?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`border-b border-line px-5 py-4 last:border-b-0 ${className}`}>
      <h2 className="flex items-baseline gap-2 text-[13px] font-medium text-text">
        {title}
        {note && <span className="text-[11px] font-normal text-muted">{note}</span>}
      </h2>
      <div className="mt-2.5">{children}</div>
    </section>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3">
      <dt className="w-28 shrink-0 text-[12px] text-muted">{label}</dt>
      <dd className="min-w-[12rem] flex-1 text-[13px] leading-relaxed">{children}</dd>
    </div>
  );
}

function Reasoning({
  lines,
  lead,
  failed,
  retrying,
  open,
  onToggle,
  onRetry,
}: {
  lines: string[];
  /** How many lines stand without a click. Set by the confidence band. */
  lead: number;
  failed: boolean;
  retrying: boolean;
  open: boolean;
  onToggle: () => void;
  onRetry: () => void;
}) {
  if (failed) {
    return (
      <Block title="What the agent inferred" note="Inferred">
        <p className="text-[15px] text-text">The agent&rsquo;s reasoning did not load.</p>
        <p className="mt-1.5 text-[13px] leading-relaxed text-dim">
          You can still choose another action or reject. Those do not depend on it.
          Approving does, so it waits until the reasoning loads.
        </p>
        <button
          type="button"
          onClick={onRetry}
          aria-busy={retrying}
          className="mt-3 rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 text-[13px] text-text hover:border-primary"
        >
          {retrying ? "Retrying…" : "Retry loading reasoning"}
        </button>
      </Block>
    );
  }

  const shown = open ? lines : lines.slice(0, lead);
  const hidden = lines.length - shown.length;
  const [first, ...rest] = shown;

  return (
    <Block title="What the agent inferred" note="Inferred">
      <p className="text-[15px] leading-relaxed text-text">{first}</p>
      {rest.length > 0 && (
        <ol className="mt-2 space-y-1.5 border-l border-line pl-4">
          {rest.map((line) => (
            <li key={line} className="text-[14px] leading-relaxed text-dim">
              {line}
            </li>
          ))}
        </ol>
      )}
      {lines.length > lead && (
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="mt-3 text-[13px] text-dim underline decoration-line-strong underline-offset-4 hover:text-text"
        >
          {open ? "Show less" : `Show ${hidden} more`}
        </button>
      )}
    </Block>
  );
}
