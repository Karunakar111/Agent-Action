"use client";

import { useCallback, useEffect, useState } from "react";
import { CameraSchematic } from "./CameraSchematic";
import { CameraStill } from "./CameraStill";
import { DecisionPanel } from "./DecisionPanel";
import { StepMark } from "./Guide";
import { BandChip, DemotedChip } from "./StatusChip";
import { formatClock, formatDay } from "@/lib/events";
import { waitingFor } from "@/lib/site";
import { sentenceOf } from "@/lib/trail";
import {
  bandsDisagree,
  requiresGate,
  type Action,
  type ConfidenceBand,
  type CrossCheck,
  type Decision,
  type RejectReason,
  type TriageEvent,
} from "@/lib/types";

const BAND_COPY: Record<ConfidenceBand, string> = {
  clear: "Clear",
  check: "Worth a check",
  review: "Needs review",
};

/**
 * One case, as a workspace.
 *
 * Evidence scrolls on the left; the decision panel is a sibling column, not
 * a footer, so what the operator is about to do is always in view beside
 * what they are reading. On narrower screens the panel drops underneath.
 *
 * All decision logic, gating and keyboard handling is unchanged from the
 * single-card layout — this is a re-housing, not a rewrite of behaviour.
 */
export function CaseView({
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
  const [recordOpen, setRecordOpen] = useState(openRecord);
  const [reasoningOpen, setReasoningOpen] = useState(check.actionBand === "check");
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

  return (
    <div className="grid min-h-0 flex-1 grid-rows-[auto_1fr] xl:grid-cols-[minmax(0,1fr)_360px] xl:grid-rows-1">
      {/* Evidence column — the only thing that scrolls. */}
      <section
        aria-label="Event evidence"
        className="flex min-h-0 flex-col bg-bg xl:border-r xl:border-line"
      >
        <CaseHeader event={event} check={check} />

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto max-w-[700px] space-y-4 px-6 py-6">
            <CameraHero event={event} />

            {/* The moment the piece is about: the agent is wrong, and why. */}
            {check.demoted && check.conflict && (
              <ConflictPanel
                check={check}
                open={recordOpen}
                onOpen={() => setRecordOpen(true)}
              />
            )}

            <Reasoning
              lines={event.reasoning}
              lead={check.actionBand === "check" ? 99 : check.actionBand === "review" ? 3 : 1}
              failed={blocked}
              retrying={retrying}
              open={reasoningOpen}
              onToggle={() => setReasoningOpen((v) => !v)}
              onRetry={retryReasoning}
            />

            {/* Everything else a careful operator might want, one click away
                so the first screen carries only the decision. */}
            <details className="group rounded-xl border border-line bg-surface">
              <summary className="flex cursor-pointer list-none items-center justify-between px-5 py-3.5 text-[14px] font-medium text-text">
                More details
                <span aria-hidden="true" className="text-muted transition-transform group-open:rotate-180">
                  ⌄
                </span>
              </summary>
              <div className="space-y-5 border-t border-line px-5 py-4">
                <dl className="space-y-2">
                  <Row label="Detection">
                    <span className="text-text">{BAND_COPY[event.detection.band]}</span>
                    <span className="ml-2 text-dim">{event.detection.note}</span>
                  </Row>
                  {/* Both values stay: detection and action confidence are
                      separate and are shown when they disagree (agent-ui.md). */}
                  {bandsDisagree(event, check) && (
                    <Row label="Proposed action">
                      <span className="text-text">{BAND_COPY[check.actionBand]}</span>
                      {check.demoted && (
                        <span className="ml-2 text-dim">
                          Lowered by the console after it found a conflicting record.
                        </span>
                      )}
                    </Row>
                  )}
                  {event.policy && (
                    <Row label="Site rule">
                      <span className="font-mono text-[12px] text-dim">{event.policy}</span>
                    </Row>
                  )}
                </dl>

                {check.repeats.length > 0 && (
                  <div>
                    <h3 className="label-caps">Earlier decisions on this vehicle</h3>
                    <ul className="mt-2 space-y-2">
                      {check.repeats.map((entry) => (
                        <li key={entry.id} className="text-[13px] leading-relaxed text-dim">
                          <span className="font-mono text-[11px] text-muted">
                            {formatDay(entry.at)}
                          </span>{" "}
                          · {sentenceOf(entry)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </details>
          </div>
        </div>
      </section>

      <DecisionPanel
        event={event}
        armed={armed}
        gated={gated}
        blocked={blocked}
        retrying={retrying}
        rejectOpen={rejectOpen}
        onPressProposal={pressProposal}
        onOpenReject={() => setRejectOpen(true)}
        onCloseReject={() => setRejectOpen(false)}
        onDecide={onDecide}
      />
    </div>
  );
}

/** Who, what, where and when: the facts that identify the case. */
function CaseHeader({ event, check }: { event: TriageEvent; check: CrossCheck }) {
  return (
    <header className="shrink-0 border-b border-line bg-surface px-6 py-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <StepMark n={2} />
        <h1 className="text-[22px] leading-none font-semibold tracking-[-0.015em] text-text">
          {event.plate === "—" ? event.zone : event.plate}
        </h1>
        {check.demoted ? <DemotedChip /> : <BandChip band={check.actionBand} />}
      </div>
      <p className="mt-2 text-[13px] text-muted">
        {event.camera} · {event.zone} · detected{" "}
        <span className="font-mono">{formatClock(event.recordedAt)}</span> · waiting{" "}
        <span className="font-mono">{waitingFor(event.recordedAt)}</span>
      </p>
    </header>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-xl border border-line bg-surface px-5 py-4">
      <h2 className="label-caps">{title}</h2>
      <div className="mt-2.5">{children}</div>
    </section>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-baseline gap-x-3">
      <dt className="w-32 shrink-0 text-[12.5px] text-muted">{label}</dt>
      <dd className="min-w-[12rem] flex-1 text-[13px] leading-relaxed">{children}</dd>
    </div>
  );
}

/**
 * The contradiction, stated as an operational finding rather than a slogan.
 *
 * What the permit says is the decision-relevant fact, so it leads and is
 * never behind a disclosure. Only the provenance — the audit sentence and
 * the earlier decisions — sits behind the gate, because agreeing with the
 * tow means overriding an operator who already decided.
 */
function ConflictPanel({
  check,
  open,
  onOpen,
}: {
  check: CrossCheck;
  open: boolean;
  onOpen: () => void;
}) {
  const conflict = check.conflict!;
  return (
    <section
      aria-labelledby="conflict-heading"
      className="rounded-xl border border-warn/60 bg-warn-dim px-5 py-4"
    >
      <div className="flex items-center gap-2">
        <span
          aria-hidden="true"
          className="flex h-5 w-5 items-center justify-center rounded-full bg-warn text-[12px] font-bold text-white"
        >
          !
        </span>
        <h2 id="conflict-heading" className="text-[14px] font-semibold text-warn-strong">
          The agent missed something
        </h2>
      </div>

      <p className="mt-2 text-[17px] leading-snug font-medium text-text">
        Permit {conflict.authorises?.permit} allows this trailer in the north fire lane
        until {formatClock(conflict.authorises!.until)}. {conflict.operator} released it at{" "}
        {formatClock(conflict.at)}.
      </p>

      <p className="mt-1.5 text-[13.5px] leading-relaxed text-dim">
        The camera is right about what it sees. The agent cannot read the permit log, so it
        does not know the trailer is allowed there.
      </p>

      {open ? (
        <div className="mt-3 rounded-lg bg-surface/70 px-3.5 py-2.5">
          {/* Same helper the trail renders through, so the record and the log
              cannot say different things about the same decision. */}
          <p className="text-[13px] leading-relaxed text-dim">{sentenceOf(conflict)}</p>
        </div>
      ) : (
        <button
          type="button"
          onClick={onOpen}
          className="mt-3 rounded-lg border border-warn/60 bg-surface px-3 py-1.5 text-[13px] font-medium text-text hover:bg-white"
        >
          View release record{" "}
          <kbd className="keycap ml-1.5">1</kbd>
        </button>
      )}
    </section>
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
      <Block title="Why the agent suggested this">
        <p className="text-[15px] text-text">The agent&rsquo;s reasoning did not load.</p>
        <p className="mt-1.5 text-[13px] leading-relaxed text-dim">
          You can still override or take no action — those do not depend on it. Approving
          does, so approval stays unavailable until the reasoning loads.
        </p>
        <button
          type="button"
          onClick={onRetry}
          aria-busy={retrying}
          className="mt-3 rounded-lg border border-line-strong bg-surface px-3 py-1.5 text-[13px] text-text hover:border-primary"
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
    <Block title="Why the agent suggested this">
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

/**
 * The feed first, edge to edge: it is the evidence the agent acted on and
 * the brightest thing on screen. A plan view sits one click away for the
 * geometric claim ("across the lane, not in a bay").
 */
function CameraHero({ event }: { event: TriageEvent }) {
  const [view, setView] = useState<"camera" | "plan">("camera");
  const alt = `Still from ${event.camera}. ${event.detection.summary}, outlined in the frame.`;

  return (
    <section
      aria-label="Camera evidence"
      className="overflow-hidden rounded-xl border border-line bg-surface"
    >
      {view === "camera" ? (
        <CameraStill frame={event.frame} at={event.recordedAt} alt={alt} />
      ) : (
        <CameraSchematic frame={event.frame} at={event.recordedAt} alt={alt} />
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3">
        <p className="min-w-0 flex-1 text-[14px] text-text">
          <span className="text-muted">Agent sees: </span>
          {event.detection.summary}
        </p>
        <div
          role="group"
          aria-label="Evidence view"
          className="flex shrink-0 rounded-lg bg-raised p-0.5"
        >
          {(["camera", "plan"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className={`rounded-md px-2.5 py-1 text-[12px] ${
                view === v ? "bg-surface font-medium text-text shadow-sm" : "text-muted hover:text-text"
              }`}
            >
              {v === "camera" ? "Camera" : "Plan view"}
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
