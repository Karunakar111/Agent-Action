"use client";

import Link from "next/link";
import { useEffect } from "react";
import { PresenceLine } from "../CaseView";
import { useConsole } from "../ConsoleProvider";
import { DecisionPanel } from "../DecisionPanel";
import { OutcomePanel } from "../OutcomePanel";
import { QueueRail } from "../QueueRail";
import { BAND_WORDS, BandChip, DemotedChip } from "../StatusChip";
import { useCaseControls } from "../useCaseControls";
import { CameraFrame } from "./CameraFrame";
import { scheduleFinding } from "./content";
import geometry from "@/public/evidence/dock-03-geometry.json";
import { formatClock, formatClockSeconds, formatWait } from "@/lib/time";
import type { CrossCheck, TriageEvent } from "@/lib/types";

type Variant = "a" | "b" | "c";

/**
 * Screen 3: the full console, in three arrangements. The session, the
 * decision rules, the keyboard, the decision panel, the undo strip and the
 * queue are the real ones; only the arrangement and the skin change.
 *
 * A puts the evidence in one reading column. B gives the camera the whole
 * width and docks the case beneath it. C keeps the console's three panes
 * and sets the agent and the dock schedule side by side under the frame.
 */
export function ExploreConsole({ variant }: { variant: Variant }) {
  const c = useConsole();
  const { applyState } = c;

  useEffect(() => {
    document.documentElement.dataset.dir = variant;
    return () => {
      delete document.documentElement.dataset.dir;
    };
  }, [variant]);

  useEffect(() => {
    applyState({ event: "evt-2291" });
  }, [applyState]);

  const body = c.held ? (
    <OutcomePanel event={c.held.event} entry={c.held.entry} remaining={Math.max(c.waiting, 0)} onNext={c.next} />
  ) : !c.event || !c.check ? (
    <p className="p-6 text-[14px] text-dim">The queue is clear.</p>
  ) : (
    <Case key={c.event.id} variant={variant} event={c.event} check={c.check} />
  );

  return (
    <div className="flex h-dvh min-h-0 flex-col bg-bg text-text">
      <Bar variant={variant} />
      {variant === "b" ? (
        <>
          <QueueStrip />
          <div className="flex min-h-0 flex-1 flex-col">{body}</div>
        </>
      ) : (
        <div className="grid min-h-0 flex-1 grid-cols-[260px_minmax(0,1fr)]">
          <div className="flex min-h-0 flex-col">
            <QueueRail />
          </div>
          <div className="flex min-h-0 flex-col">{body}</div>
        </div>
      )}
    </div>
  );
}

function Bar({ variant }: { variant: Variant }) {
  const { now, shortcuts, setShortcuts } = useConsole();
  return (
    <header className="flex shrink-0 items-center gap-6 border-b border-line bg-surface px-4 py-2.5 text-[13px]">
      <span className={`text-[15px] font-semibold ${variant === "a" ? "font-[family-name:var(--font-newsreader)] text-[17px] font-medium" : ""}`}>
        Agent Action
      </span>
      <span className="text-dim">Northgate Depot</span>
      <span className="text-muted">
        Site time <span className="text-dim tabular-nums">{formatClockSeconds(now)}</span>
      </span>
      <nav className="ml-auto flex items-center gap-4">
        <Link href="/trail" className="text-dim hover:text-text">
          Activity
        </Link>
        <button
          type="button"
          aria-pressed={shortcuts}
          onClick={() => setShortcuts(!shortcuts)}
          className="text-dim hover:text-text"
        >
          Shortcuts {shortcuts ? "on" : "off"}
        </button>
        <Link href={`/explore/${variant}`} className="text-muted hover:text-text">
          Back to the story
        </Link>
      </nav>
    </header>
  );
}

/** B's queue: a strip of cases across the top, so the camera gets the width. */
function QueueStrip() {
  const { rail, openAt, now } = useConsole();
  return (
    <nav aria-label="Review queue" className="flex shrink-0 border-b border-line bg-surface">
      {rail.map(({ placed, done, current, check }) => (
        <button
          key={placed.event.id}
          type="button"
          disabled={done}
          aria-current={current ? "true" : undefined}
          onClick={() => openAt(placed.event.id)}
          className={`flex min-w-0 flex-1 items-baseline gap-3 border-r border-line px-4 py-2.5 text-left text-[13px] ${
            current ? "bg-raised shadow-[inset_0_-2px_0_var(--color-primary)]" : "hover:bg-raised/50"
          } ${done ? "opacity-50" : ""}`}
        >
          <span className="font-medium">{placed.event.plate === "—" ? placed.event.zone : placed.event.plate}</span>
          <span className="truncate text-dim">{placed.why}</span>
          <span className="ml-auto shrink-0 text-muted tabular-nums">
            {done ? "Done" : formatWait(placed.event.recordedAt, now)}
          </span>
          {check.lowered && <span className="sr-only">Confidence lowered</span>}
        </button>
      ))}
    </nav>
  );
}

function Case({ variant, event, check }: { variant: Variant; event: TriageEvent; check: CrossCheck }) {
  const c = useConsole();
  const ctl = useCaseControls({ event, check });
  if (!c.options) return null;

  const panel = (
    <DecisionPanel
      event={event}
      check={check}
      options={c.options}
      now={c.now}
      shortcuts={c.shortcuts}
      reasoningFailed={false}
      retrying={ctl.retrying}
      confirmFor={ctl.confirmFor}
      rejectOpen={ctl.rejectOpen}
      presence={c.presence}
      onLook={c.lookAgain}
      onPick={ctl.pick}
      onCloseConfirm={ctl.closeConfirm}
      onCommit={ctl.commit}
      onOpenReject={ctl.openReject}
      onCloseReject={ctl.closeReject}
      onReject={ctl.reject}
    />
  );

  const sched = scheduleFinding(check.verification);
  const v = check.verification;
  const head = (
    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5 border-b border-line px-5 py-3">
      <h1 tabIndex={-1} className="text-[17px] font-medium">
        {event.plate === "—" ? event.zone : event.plate}
      </h1>
      <BandChip band={check.actionBand} />
      {check.lowered && <DemotedChip />}
      <span className="text-[12.5px] text-muted">
        {event.camera}, {event.zone}, detected {formatClock(event.recordedAt)}, waiting{" "}
        {formatWait(event.recordedAt, c.now)}
      </span>
    </div>
  );

  const notice = c.notice && (
    <p role="status" className="border-b border-line border-l-2 border-l-warn bg-warn-dim/40 px-5 py-2.5 text-[14px]">
      {c.notice}
    </p>
  );

  const agentBlock = (
    <div>
      <p className="text-[12.5px] text-muted">The agent recommends</p>
      <p className="mt-1 text-[16px] leading-snug font-medium">{event.proposal.label}</p>
      <p className="mt-1 text-[13.5px] leading-[1.5] text-dim">
        {BAND_WORDS[event.agentAction.band]} confidence before checking.
        {check.lowered && ` Now ${BAND_WORDS[check.actionBand].toLowerCase()}: ${check.loweredBecause}.`}
      </p>
    </div>
  );

  const scheduleBlock = (
    <div aria-live="polite">
      <p className={`text-[12.5px] ${sched.found ? "text-warn-strong" : "text-muted"}`}>
        The dock schedule says
      </p>
      <p className={`mt-1 text-[16px] leading-snug font-medium ${sched.found ? "" : "text-dim"}`}>{sched.title}</p>
      {sched.body && <p className="mt-1 text-[13.5px] leading-[1.5] text-dim">{sched.body}</p>}
      {event.policy.check && (
        <p className="mt-2 text-[12.5px] text-muted">
          Read at {v.retrievedAt ? formatClockSeconds(v.retrievedAt) : "—"}, and again when you decide.{" "}
          <button type="button" onClick={c.recheck} className="underline underline-offset-2 hover:text-text">
            Read again
          </button>
        </p>
      )}
    </div>
  );

  const cameraLine = (
    <div className="text-[13.5px] leading-[1.5]">
      <p>
        <span className="font-medium">{event.detection.summary}.</span>{" "}
        <span className="text-dim">{event.detection.note}</span>
      </p>
      {c.presence && <PresenceLine presence={c.presence} onLook={c.lookAgain} />}
    </div>
  );

  const frame = (className: string, pin = false) =>
    event.id === "evt-2291" ? (
      <CameraFrame osd tone="dark" sizes="900px" className={className}>
        {pin && sched.found && v.record && (
          <div
            aria-hidden="true"
            className="arrive absolute"
            style={{
              left: `${geometry.box.left + geometry.box.width * 0.5}%`,
              top: `${geometry.box.top}%`,
            }}
          >
            <span className="absolute bottom-0 left-0 h-10 w-px bg-[var(--color-warn)]" />
            <span className="absolute bottom-10 left-0 block w-[220px] border border-warn bg-[#0e1011] px-3 py-1.5 text-[12.5px] leading-snug text-[#ebe9e3]">
              <span className="block font-medium text-warn">Booked: {v.record.id}</span>
              Scheduled delivery until {formatClock(v.record.validUntil)}
            </span>
          </div>
        )}
      </CameraFrame>
    ) : (
      <div className={`flex items-center justify-center bg-sunken text-[13px] text-muted ${className}`}>
        {event.frame.cameraLabel}: the simulated frame exists for Dock camera 3 only
      </div>
    );

  if (variant === "a") {
    return (
      <div id="case" className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_370px]">
        <section aria-label="Evidence" className="min-h-0 overflow-y-auto border-r border-line">
          {head}
          {notice}
          <div className="px-5 pt-4">
            {frame("aspect-[16/7.5] w-full")}
            <div className="mt-3">{cameraLine}</div>
          </div>
          <div className="mt-4 grid grid-cols-2 border-t border-line">
            <div className="px-5 py-4">{agentBlock}</div>
            <div className={`py-4 pr-5 pl-5 ${sched.found ? "border-l-[3px] border-warn" : "border-l border-line"}`}>
              {scheduleBlock}
            </div>
          </div>
        </section>
        {panel}
      </div>
    );
  }

  if (variant === "b") {
    return (
      <div id="case" className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_380px]">
        <section aria-label="Evidence" className="flex min-h-0 flex-col border-r border-line">
          {notice}
          <div className="relative min-h-[300px] flex-1">
            <div className="absolute inset-0">{frame("h-full w-full", true)}</div>
            <div className="absolute right-0 bottom-0 left-0 flex flex-wrap items-baseline gap-x-3 bg-[#0e1011]/85 px-5 py-2">
              <span className="text-[16px] font-medium text-[#ebe9e3]">{event.plate}</span>
              <BandChip band={check.actionBand} />
              {check.lowered && <DemotedChip />}
              <span className="text-[12.5px] text-[#a9aea9]">
                Detected {formatClock(event.recordedAt)}, waiting {formatWait(event.recordedAt, c.now)}
              </span>
            </div>
          </div>
          <div className="grid shrink-0 grid-cols-2 border-t border-line">
            <div className="space-y-3 border-r border-line px-5 py-4">
              {cameraLine}
              {agentBlock}
            </div>
            <div
              className={`px-5 py-4 ${sched.found ? "bg-warn-dim/30 shadow-[inset_3px_0_0_var(--color-warn)]" : ""}`}
            >
              {scheduleBlock}
            </div>
          </div>
        </section>
        {panel}
      </div>
    );
  }

  return (
    <div id="case" className="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_380px]">
      <section aria-label="Evidence" className="min-h-0 overflow-y-auto border-r border-line">
        {head}
        {notice}
        {frame("aspect-[16/7] w-full")}
        <div className="border-b border-line px-5 py-3">{cameraLine}</div>
        <div className="grid grid-cols-2">
          <div className="border-r border-line px-5 py-4">{agentBlock}</div>
          <div className={`px-5 py-4 ${sched.found ? "bg-warn-dim/40 shadow-[inset_0_2px_0_var(--color-warn)]" : ""}`}>
            {scheduleBlock}
          </div>
        </div>
      </section>
      {panel}
    </div>
  );
}
