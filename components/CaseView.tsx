"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { CameraStill } from "./CameraStill";
import { DecisionPanel } from "./DecisionPanel";
import { useConsole, typing } from "./ConsoleProvider";
import { BAND_WORDS, BandChip, Chip, DemotedChip } from "./StatusChip";
import type { OptionView } from "@/lib/console";
import { formatClock, formatClockSeconds, formatDay, formatDuration, formatWait } from "@/lib/time";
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
    decide,
    recheck,
    reportCamera,
    settling,
    focusRequest,
    shortcuts,
  } = useConsole();
  const [reasoningOpen, setReasoningOpen] = useState(check.actionBand !== "clear");
  // How much reasoning stands without a click is set once, when the case
  // opens. If the evidence changes later, what the operator expanded stays.
  const [reasoningLead] = useState(check.actionBand === "clear" ? 1 : 99);
  const [rejectOpen, setRejectOpen] = useState(openReject);
  const [confirmFor, setConfirmFor] = useState<string | null>(openConfirm);
  const [retrying, setRetrying] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const noticeRef = useRef<HTMLParagraphElement>(null);

  // After a decision the case the operator was in has gone. Focus moves to
  // the one that replaced it, never to an action inside it.
  useEffect(() => {
    if (focusRequest > 0) headingRef.current?.focus();
    // Only on mount: each case is keyed by its id.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // If the evidence changed under an open confirmation, close it: the
  // operator agreed to something that no longer describes the situation.
  const status = check.verification.status;
  const statusRef = useRef(status);
  useEffect(() => {
    if (statusRef.current !== status && statusRef.current !== "checking") setConfirmFor(null);
    statusRef.current = status;
  }, [status]);

  useEffect(() => {
    if (notice) noticeRef.current?.focus();
  }, [notice]);

  const retryReasoning = useCallback(() => {
    setRetrying(true);
    // Stubbed: /api/triage returns the same static lines. See route.ts.
    setTimeout(() => setRetrying(false), 900);
  }, []);

  const commit = useCallback(
    (o: OptionView, againstReason?: string) => {
      const result = decide(o.isProposal ? "approve" : "override", o.action, undefined, againstReason);
      if (!result.ok) setConfirmFor(null);
    },
    [decide],
  );

  /** A number key or a click on an option. Never commits a final action. */
  const pick = useCallback(
    (o: OptionView) => {
      if (o.isProposal && reasoningFailed) return retryReasoning();
      if (o.friction === "direct") return commit(o);
      setRejectOpen(false);
      setConfirmFor(o.action.id);
    },
    [commit, reasoningFailed, retryReasoning],
  );

  useEffect(() => {
    if (!shortcuts || !options) return;
    function onKey(e: KeyboardEvent) {
      if (typing(e.target)) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      // A held-down key repeats. A repeat is never a decision.
      if (e.repeat) return;
      // Enter belongs to whatever is focused and nothing else. It never
      // approves from here.
      if (e.key === "Enter") return;

      if (rejectOpen) {
        const reason = event.rejectReasons.find((r) => r.key === e.key.toLowerCase());
        if (reason) {
          e.preventDefault();
          if (!settling()) decide("reject", null, reason);
          return;
        }
        if (e.key === "Escape") {
          e.preventDefault();
          setRejectOpen(false);
          return;
        }
      }
      if (confirmFor) return; // the confirmation step owns the keyboard

      if (e.key === "0") {
        e.preventDefault();
        setRejectOpen(true);
        return;
      }
      if (/^[1-9]$/.test(e.key)) {
        const o = options!.shown.find((x) => x.n === Number(e.key));
        if (!o) return;
        e.preventDefault();
        // Just after a commit the queue has moved on. A second press meant
        // for the last case must not land on this one.
        if (settling()) return;
        pick(o);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmFor, decide, event, options, pick, rejectOpen, settling, shortcuts]);

  if (!options) return null;

  return (
    <div
      id="case"
      tabIndex={-1}
      className="grid min-h-0 flex-1 grid-rows-[auto_1fr] xl:grid-cols-[minmax(0,1fr)_380px] xl:grid-rows-1"
    >
      <section aria-label="Event evidence" className="flex min-h-0 flex-col xl:border-r xl:border-line">
        <CaseHeader event={event} check={check} now={now} headingRef={headingRef} />

        <div className="min-h-0 flex-1 overflow-y-auto">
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

          {/* Above the fold at 1366x768 and up: what the camera saw beside
              what the agent wants and what the console verified. */}
          <div className="grid border-b border-line xl:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
            <div className="xl:border-r xl:border-line [&>section]:border-b-0">
          <Block title="What the camera saw" note="Observed">
            <div className="overflow-hidden rounded-[6px] border border-line-strong bg-sunken p-1">
              <CameraStill
                frame={event.frame}
                at={event.recordedAt}
                alt={`Still from ${event.camera}. ${event.detection.summary}, outlined in the frame.`}
              />
            </div>
            <p className="mt-2.5 text-[14px] text-text">{event.detection.summary}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-dim">
              {BAND_WORDS[event.detection.band]} confidence in what it saw. {event.detection.note}
            </p>
            {presence && <PresenceLine presence={presence} onLook={lookAgain} />}
          </Block>

            </div>
            <div className="[&>section:last-child]:border-b-0">
              <Block title="What the agent recommends" note="Recommended">
                <p className="text-[15px] text-text">{event.proposal.label}</p>
                <p className="mt-1 text-[13px] leading-relaxed text-dim">
                  {BAND_WORDS[event.agentAction.band]} confidence before the console checked
                  anything.
                  {check.lowered && (
                    <>
                      {" "}
                      <span className="text-text">Now {BAND_WORDS[check.actionBand].toLowerCase()}</span>,
                      because {check.loweredBecause}.
                    </>
                  )}
                </p>
              </Block>
              <Evidence
            event={event}
            v={check.verification}
            now={now}
            onRecheck={recheck}
          />

            </div>
          </div>

          <Reasoning
            lines={event.reasoning}
            lead={reasoningLead}
            failed={reasoningFailed}
            retrying={retrying}
            open={reasoningOpen}
            onToggle={() => setReasoningOpen((v) => !v)}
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

      <DecisionPanel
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
        onCloseConfirm={() => setConfirmFor(null)}
        onCommit={commit}
        onOpenReject={() => {
          setConfirmFor(null);
          setRejectOpen(true);
        }}
        onCloseReject={() => setRejectOpen(false)}
        onReject={(reason) => decide("reject", null, reason)}
      />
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
  now,
  headingRef,
}: {
  event: TriageEvent;
  check: CrossCheck;
  now: string;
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
        <BandChip band={check.actionBand} />
        {check.lowered && <DemotedChip />}
        <Chip>
          <span className="font-mono">{event.id.toUpperCase()}</span>
        </Chip>
      </div>
      <dl className="mt-2 flex flex-wrap items-baseline gap-x-5 gap-y-1 text-[12px]">
        <Fact label="Camera">{event.camera}</Fact>
        <Fact label="Location">{event.zone}</Fact>
        <Fact label="Detected">
          <span className="font-mono">{formatClock(event.recordedAt)}</span>
        </Fact>
        <Fact label="Waiting">
          <span className="font-mono">{formatWait(event.recordedAt, now)}</span>
        </Fact>
        <Fact label="Time now">
          <span className="font-mono">{formatClockSeconds(now)}</span>
        </Fact>
      </dl>
    </header>
  );
}

const EVIDENCE_TITLE: Record<Verification["status"], string> = {
  conflict: "Booking found in the dock schedule",
  expired: "Booking found, already ended",
  supports: "Nothing in the dock schedule changes this",
  unavailable: "Dock schedule could not be read",
  checking: "Reading the dock schedule",
  "not-applicable": "Nothing to check",
};

/**
 * What the console verified, with the time it was read and the time it is
 * judged at. A booking that ends while the operator reads shows it here.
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
      <Block title="What the console checked" note="Verified">
        <p className="text-[13px] leading-relaxed text-dim">{v.summary}</p>
      </Block>
    );
  }
  const attention = v.status === "conflict" || v.status === "unavailable";
  return (
    <Block
      title="What the console checked"
      note="Verified, in a system the agent cannot read"
      className={attention ? "border-l-2 border-l-warn bg-warn-dim/30" : ""}
    >
      <div aria-live="polite">
        <p className="text-[15px] font-medium text-text">{EVIDENCE_TITLE[v.status]}</p>
        <p className="mt-1 text-[14px] leading-relaxed text-text">{v.summary}</p>
      </div>

      <dl className="mt-2.5 space-y-1.5">
        <Row label="Source">
          <span className="text-dim">Dock schedule, owned by the dock office</span>
        </Row>
        <Row label="Read at">
          <span className="font-mono text-[12px] text-dim">
            {v.retrievedAt ? formatClockSeconds(v.retrievedAt) : "Not read yet"}
          </span>
          {v.retrievedAt && (
            <span className="ml-2 text-dim">
              {formatDuration((new Date(now).getTime() - new Date(v.retrievedAt).getTime()) / 1000)} ago.
              It is read again at the moment you decide.
            </span>
          )}
        </Row>
        {v.status === "conflict" && v.secondsLeft !== null && (
          <Row label="Booking ends">
            <span className="font-mono text-[12px] text-text">{formatClock(v.record!.validUntil)}</span>
            <span className="ml-2 text-dim">in {formatDuration(v.secondsLeft)}</span>
          </Row>
        )}
      </dl>

      {v.stale && (
        <p className="mt-2 text-[12px] leading-relaxed text-warn-strong">
          This read is more than 2 minutes old. Read it again before relying on it.
        </p>
      )}

      <div className="mt-3 flex flex-wrap gap-2">
        {v.record && (
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            className="rounded-[4px] border border-line-strong bg-surface px-3 py-1.5 text-[13px] text-text hover:border-primary"
          >
            {open ? "Hide the record" : `Show record ${v.record.id}`}
          </button>
        )}
        <button
          type="button"
          onClick={onRecheck}
          disabled={v.status === "checking"}
          className="rounded-[4px] border border-line px-3 py-1.5 text-[13px] text-dim hover:border-line-strong hover:text-text disabled:opacity-50"
        >
          {v.status === "checking" ? "Reading…" : "Read the schedule again"}
        </button>
      </div>

      {open && v.record && (
        <dl className="mt-3 space-y-1 border-l border-line-strong pl-4 text-[13px]">
          <Row label="Record">
            <span className="font-mono text-[12px] text-dim">{v.record.id}</span>{" "}
            <span className="text-dim">{v.record.kind}</span>
          </Row>
          <Row label="Vehicle">
            <span className="font-mono text-[12px] text-dim">{v.record.plate}</span>
          </Row>
          <Row label="Where">
            <span className="text-dim">{v.record.zone}</span>
          </Row>
          <Row label="Valid">
            <span className="font-mono text-[12px] text-dim">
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
    </Block>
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
