"use client";

import { useCallback, useEffect, useState } from "react";
import { CameraSchematic } from "./CameraSchematic";
import { CameraStill } from "./CameraStill";
import { DecisionPanel } from "./DecisionPanel";
import { useConsole } from "./ConsoleProvider";
import { StepMark } from "./Guide";
import { BandChip, DemotedChip } from "./StatusChip";
import { formatClock, formatDay } from "@/lib/events";
import { waitingFor } from "@/lib/site";
import { investigationOf, timelineOf, type StepResult } from "@/lib/investigation";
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

type Tab = "overview" | "investigation" | "timeline" | "activity";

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
  const [tab, setTab] = useState<Tab>("overview");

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
        <CaseHeader event={event} check={check} tab={tab} onTab={setTab} />
        <div className="min-h-0 flex-1 overflow-y-auto">
          <div
            id={`case-tab-${tab}`}
            role="tabpanel"
            aria-labelledby={`tab-${tab}`}
            className="mx-auto max-w-[760px] space-y-4 px-6 py-6"
          >
            {tab === "overview" && (
              <>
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
              </>
            )}

            {tab === "investigation" && <InvestigationTab event={event} check={check} />}
            {tab === "timeline" && <TimelineTab event={event} check={check} />}
            {tab === "activity" && <ActivityTab event={event} check={check} />}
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

/**
 * Who, what and the agent's verdict, then the tabs. The verdict line comes
 * first because it is the one-line summary every AI investigation tool
 * leads with; the evidence for and against it sits in the tabs below.
 */
function CaseHeader({
  event,
  check,
  tab,
  onTab,
}: {
  event: TriageEvent;
  check: CrossCheck;
  tab: Tab;
  onTab: (t: Tab) => void;
}) {
  const { entries } = useConsole();
  const steps = investigationOf(event, check).length;
  const activity = activityFor(event, entries).length;
  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "overview", label: "Overview" },
    { id: "investigation", label: "Investigation", count: steps },
    { id: "timeline", label: "Timeline" },
    { id: "activity", label: "Activity", count: activity },
  ];

  return (
    <header className="shrink-0 border-b border-line bg-surface px-6 pt-4">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <StepMark n={2} />
        <h2 className="text-[20px] leading-none font-semibold tracking-[-0.015em] text-text">
          {event.plate === "—" ? event.zone : event.plate}
        </h2>
        {check.demoted ? <DemotedChip /> : <BandChip band={check.actionBand} />}
        <p className="ml-auto text-[12.5px] text-muted">
          {event.camera} · {event.zone} · <span className="font-mono">{formatClock(event.recordedAt)}</span>{" "}
          · waiting <span className="font-mono">{waitingFor(event.recordedAt)}</span>
        </p>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 rounded-lg bg-raised px-3 py-2 text-[13px]">
        <span aria-hidden="true" className="text-muted">
          <SparkIcon />
        </span>
        <span className="text-dim">Agent recommends</span>
        <span className="font-medium text-text">{event.proposal.label}</span>
        {check.demoted && (
          <span className="ml-auto flex items-center gap-1.5 text-warn-strong">
            <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-warn" />
            The console found a conflicting record
          </span>
        )}
      </div>

      <div role="tablist" aria-label="Event details" className="mt-3 flex gap-5">
        {tabs.map((t) => (
          <button
            key={t.id}
            id={`tab-${t.id}`}
            role="tab"
            type="button"
            aria-selected={tab === t.id}
            aria-controls={`case-tab-${t.id}`}
            onClick={() => onTab(t.id)}
            className={`-mb-px flex items-center gap-1.5 border-b-2 pb-2.5 text-[13.5px] ${
              tab === t.id
                ? "border-text font-medium text-text"
                : "border-transparent text-muted hover:text-text"
            }`}
          >
            {t.label}
            {!!t.count && (
              <span className="rounded-full bg-raised px-1.5 py-px text-[11px] text-dim">
                {t.count}
              </span>
            )}
          </button>
        ))}
      </div>
    </header>
  );
}

function SparkIcon() {
  return (
    <svg viewBox="0 0 16 16" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="1.4">
      <path d="M8 2v3M8 11v3M2 8h3M11 8h3M4 4l1.8 1.8M10.2 10.2 12 12M12 4l-1.8 1.8M5.8 10.2 4 12" />
    </svg>
  );
}

/** What the agent checked, step by step, including what it could not. */
function InvestigationTab({ event, check }: { event: TriageEvent; check: CrossCheck }) {
  const steps = investigationOf(event, check);
  const ICON: Record<StepResult, { mark: string; cls: string; label: string }> = {
    pass: { mark: "✓", cls: "bg-raised text-dim", label: "Checked" },
    fail: { mark: "!", cls: "bg-raised text-text", label: "Failed" },
    blocked: { mark: "?", cls: "bg-warn-dim text-warn-strong ring-1 ring-warn/50", label: "Could not check" },
    console: { mark: "!", cls: "bg-warn text-white", label: "Console" },
  };

  return (
    <>
      <section className="rounded-xl border border-line bg-surface">
        <div className="border-b border-line px-5 py-3.5">
          <h3 className="text-[14px] font-semibold text-text">What the agent checked</h3>
          <p className="mt-0.5 text-[12.5px] text-muted">
            Every question the agent asked before proposing, and where the answer came from.
          </p>
        </div>
        <ol>
          {steps.map((step, i) => {
            const ic = ICON[step.result];
            return (
              <li
                key={i}
                className={`flex gap-3.5 border-b border-line/70 px-5 py-3.5 last:border-b-0 ${
                  step.result === "console" ? "bg-warn-dim/60" : ""
                }`}
              >
                <span
                  aria-label={ic.label}
                  className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold ${ic.cls}`}
                >
                  {ic.mark}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-[13.5px] font-medium text-text">{step.question}</p>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-dim">{step.answer}</p>
                  <p
                    className={`mt-1 text-[11.5px] ${
                      step.result === "blocked" ? "font-medium text-warn-strong" : "text-muted"
                    }`}
                  >
                    Source: {step.source}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      <section className="rounded-xl border border-line bg-surface px-5 py-4">
        <h3 className="label-caps">Confidence</h3>
        <dl className="mt-2.5 space-y-2">
          <Row label="Detection">
            <span className="text-text">{BAND_COPY[event.detection.band]}</span>
            <span className="ml-2 text-dim">{event.detection.note}</span>
          </Row>
          {/* Both values stay: detection and action confidence are separate
              and are shown when they disagree (agent-ui.md). */}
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
      </section>
    </>
  );
}

function TimelineTab({ event, check }: { event: TriageEvent; check: CrossCheck }) {
  const items = timelineOf(event, check);
  return (
    <section className="rounded-xl border border-line bg-surface px-5 py-4">
      <h3 className="text-[14px] font-semibold text-text">Timeline</h3>
      <ol className="mt-4">
        {items.map((item, i) => (
          <li key={i} className="relative flex gap-4 pb-5 last:pb-0">
            {i < items.length - 1 && (
              <span aria-hidden="true" className="absolute top-3 bottom-0 left-[59px] w-px bg-line" />
            )}
            <span className="w-11 shrink-0 pt-px text-right font-mono text-[12px] text-muted">
              {formatClock(item.at)}
            </span>
            <span
              aria-hidden="true"
              className={`relative z-10 mt-1 h-2.5 w-2.5 shrink-0 rounded-full ring-4 ring-surface ${
                item.emphasis ? "bg-warn" : item.who === "Operator" ? "bg-text" : "bg-line-strong"
              }`}
            />
            <div className="min-w-0">
              <p className="text-[12px] font-medium text-muted">{item.who}</p>
              <p className={`text-[13.5px] ${item.emphasis ? "font-medium text-warn-strong" : "text-text"}`}>
                {item.text}
              </p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function ActivityTab({ event, check }: { event: TriageEvent; check: CrossCheck }) {
  const { entries } = useConsole();
  const list = activityFor(event, entries);
  return (
    <section className="rounded-xl border border-line bg-surface">
      <div className="border-b border-line px-5 py-3.5">
        <h3 className="text-[14px] font-semibold text-text">Decisions on this vehicle</h3>
        <p className="mt-0.5 text-[12.5px] text-muted">
          Every decision anyone made about {event.plate === "—" ? event.zone : event.plate}.
        </p>
      </div>
      {list.length === 0 ? (
        <p className="px-5 py-6 text-[13px] text-muted">No decisions yet.</p>
      ) : (
        <ul>
          {list.map((entry) => (
            <li key={entry.id} className="flex gap-3 border-b border-line/70 px-5 py-3 last:border-b-0">
              <span className="w-20 shrink-0 font-mono text-[11.5px] text-muted">
                {formatDay(entry.at)}
              </span>
              <span className={`text-[13px] leading-relaxed ${entry.id === check.conflict?.id ? "text-text" : "text-dim"}`}>
                {sentenceOf(entry)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function activityFor(event: TriageEvent, entries: TrailEntry[]): TrailEntry[] {
  return entries
    .filter((e) => e.eventId === event.id || (event.plate !== "—" && e.plate === event.plate))
    .sort((a, b) => b.at.localeCompare(a.at));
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
