"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { UndoCountdown, UNDO_SECONDS } from "../DecisionStrip";
import { CameraFrame } from "./CameraFrame";
import { subjectLabel } from "@/lib/observation";
import { useGuided } from "./useGuided";
import type { Guided } from "./useGuided";
import type { OptionView } from "@/lib/console";
import { formatClock, formatClockSeconds, formatDuration } from "@/lib/time";
import type { Reversibility } from "@/lib/types";

/**
 * The visitor's path through one decision, on the console's own session.
 * A light page holds the dark product. The heading and the camera frame
 * never move between steps: the evidence arrives on the frame.
 */

const AUTHOR = { name: "Karunakar Kadari", url: "https://www.uxkaka.com" };
const CONSOLE = "/console?event=evt-2291";

/** Why someone would go ahead anyway. PROTOTYPE ASSUMPTION: unresearched. */
const AGAINST = [
  "The vehicle is not the one in the booking",
  "The dock office cancelled the booking",
  "It is blocking something that cannot wait",
];

function storyLabel(id: string | undefined, until: string | null): string {
  if (id === "tow") return "Dispatch a tow truck";
  if (id === "hold") return `Honour the booking${until ? ` until ${until}` : ""}`;
  if (id === "radio") return "Ask the dock supervisor to check";
  return "Decision";
}

const UNDO_WORD: Record<Reversibility, string> = {
  reversible: "Reversible",
  correctable: "Correctable",
  final: "Cannot be undone",
};

export function Story({ initial = "open" }: { initial?: "open" | "evidence" }) {
  const g = useGuided();
  const until = g.verification.record ? formatClock(g.verification.record.validUntil) : null;

  // A link straight to the evidence step begins the review on arrival.
  const { begin, step } = g;
  useEffect(() => {
    if (initial !== "evidence" || step !== "open") return;
    const id = setTimeout(begin, 0);
    return () => clearTimeout(id);
  }, [begin, initial, step]);

  return (
    <div className="story min-h-full">
      <header className="mx-auto flex max-w-[1200px] items-baseline justify-between gap-x-4 px-5 pt-3.5 text-[15px] sm:px-8 sm:pt-6">
        <span className="shrink-0 font-medium">Agent Action</span>
        <span className="flex flex-col items-end gap-y-1 text-[14px] whitespace-nowrap sm:flex-row sm:items-baseline sm:gap-x-6 sm:text-[15px]">
          <Link href="/design" className="story-link text-[var(--ink-2)]">
            Behind the design
          </Link>
          <a href={AUTHOR.url} className="story-link">
            {AUTHOR.name}
          </a>
        </span>
      </header>

      <main className="mx-auto max-w-[1200px] pb-10 sm:px-8">
        {/* Same size on every step, so nothing below it moves. */}
        <div className="px-5 pt-4 pb-4 sm:px-0 sm:pt-12 sm:pb-8">
          <h1 className="font-display text-[38px] leading-[1.02] tracking-[-0.012em] text-balance sm:text-[84px] sm:leading-[0.98]">
            Would you approve this?
          </h1>
          <p className="mt-2 max-w-[34ch] text-[16.5px] leading-[1.4] text-[var(--ink-2)] sm:mt-4 sm:max-w-none sm:text-[21px]">
            An AI agent wants to tow a trailer. You have the final say.
          </p>
        </div>

        <section aria-label="Agent Action console" className="story-window">
          <div className="hidden items-center justify-between border-b border-[var(--p-line)] px-4 py-2.5 text-[13px] sm:flex">
            <span className="text-[var(--p-ink)]">Northgate Depot, Dock camera 3</span>
            <span className="text-[var(--p-ink-2)] tabular-nums">
              {g.step === "open" ? "Proposal waiting for review" : `Site time ${formatClockSeconds(g.now)}`}
            </span>
          </div>

          <div className="grid lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <div className="lg:border-r lg:border-[var(--p-line)]">
              <CameraFrame
                priority
                boxLabel={subjectLabel(g.event)}
                annotation={
                  g.step !== "open" && g.verification.record
                    ? {
                        title: `Dock schedule: booking ${g.verification.record.id}`,
                        body: `Delivery authorised until ${until}`,
                      }
                    : null
                }
                className="aspect-[16/8] w-full sm:aspect-[16/9]"
              />
              {g.step !== "open" && <Freshness g={g} />}
            </div>

            <div className={g.step === "open" ? "px-5 pt-4 pb-5 sm:p-6" : "p-5 sm:p-6"} aria-live="polite">
              {g.notice && <p className="mb-4 border-l-2 border-[var(--mark)] pl-3 text-[14px]">{g.notice}</p>}
              {g.step === "open" && <Proposal g={g} />}
              {g.step === "evidence" && <Evidence g={g} until={until} />}
              {g.step === "decide" && g.chosen && <Decide g={g} o={g.chosen} until={until} />}
              {g.step === "outcome" && g.decision && <Result g={g} until={until} />}
            </div>
          </div>
        </section>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 sm:px-0">
          <p className="text-[13.5px] text-[var(--ink-2)]">
            Interactive prototype. The depot, camera and data are fictional.
          </p>
          {g.touched && <Restart onRestart={g.restart} tone="page" />}
        </div>
        {g.step === "outcome" && g.undoEndsAt && <div aria-hidden="true" className="h-24 sm:hidden" />}
      </main>

      {g.step === "outcome" && g.undoEndsAt && <MobileUndoBar g={g} until={until} />}
    </div>
  );
}

/** How fresh the camera evidence is, first. The full timeline on request. */
function Freshness({ g }: { g: Guided }) {
  const [open, setOpen] = useState(false);
  const e = g.event;
  const age = Math.floor((Date.parse(g.now) - Date.parse(e.lastSeenAt)) / 1000);
  const stale = g.presence.status !== "present";
  const d = g.decision?.entry;
  const rows: [string, string][] = [
    ["Trailer stopped", formatClock(e.arrivedAt)],
    ["Agent detected it over the limit", formatClock(e.recordedAt)],
    ["Agent recommended a tow", formatClock(e.recommendedAt)],
    ["This camera frame", formatClockSeconds(e.lastSeenAt)],
    ["Review started", g.clockRunningSince ? formatClockSeconds(g.clockStart) : "When you review the evidence"],
  ];
  if (d) rows.push(["You decided", formatClockSeconds(d.at)]);
  if (d?.executesAt && !d.reversed) rows.push(["Tow arrives, about", formatClock(d.executesAt)]);

  return (
    <div className="border-t border-[var(--p-line)] px-5 py-2 sm:px-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4">
        <p className="py-1.5 text-[14px]">
          <span className={stale ? "text-[var(--mark)]" : "text-[var(--p-ink)]"}>
            Camera frame {formatClockSeconds(e.lastSeenAt)}
          </span>{" "}
          <span className="text-[var(--p-ink-2)]">
            {age < 5 ? "just now" : `${formatDuration(age)} old`}
            {stale ? ", too old to act on the vehicle" : ""}
          </span>
        </p>
        <button
          type="button"
          aria-expanded={open}
          aria-controls="story-timeline"
          onClick={() => setOpen((o) => !o)}
          className="story-plain text-[13.5px]"
        >
          {open ? "Hide the timeline" : "Full timeline"}
        </button>
      </div>
      {open && (
        <dl id="story-timeline" className="mb-2 grid grid-cols-[1fr_auto] gap-x-4 gap-y-1 text-[13.5px]">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-[var(--p-ink-2)]">{k}</dt>
              <dd className="text-right tabular-nums">{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

function Proposal({ g }: { g: Guided }) {
  const stationary = (Date.parse(g.event.recommendedAt) - Date.parse(g.event.arrivedAt)) / 60000;
  return (
    <div>
      <p className="text-[14px] text-[var(--p-ink-2)]">AI recommendation</p>
      <p className="mt-0.5 text-[25px] leading-[1.12] font-medium tracking-[-0.01em] sm:mt-1 sm:text-[28px]">
        Dispatch a tow truck
      </p>
      <p className="mt-0.5 text-[15.5px] text-[var(--p-ink-2)] sm:mt-1 sm:text-[16px]">{g.event.zone}</p>

      <Durations stationary={stationary} allowed={5} at={formatClock(g.event.recommendedAt)} />

      <p className="mt-3 text-[15px] text-[var(--p-ink)] sm:mt-4">Dispatching a tow cannot be undone.</p>

      <div className="mt-4 flex flex-col gap-1 sm:mt-6 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-5">
        <button type="button" onClick={g.begin} className="story-primary">
          Review evidence
        </button>
        <Link href={CONSOLE} className="story-plain">
          Open full console
        </Link>
      </div>
    </div>
  );
}

/** Observed against permitted, on one minute scale. */
function Durations({ stationary, allowed, at }: { stationary: number; allowed: number; at: string }) {
  const max = 8;
  const pct = (m: number) => `${(m / max) * 100}%`;
  return (
    <figure className="mt-3 sm:mt-5">
      <div className="relative space-y-2">
        <Bar label="Stationary" value={`${stationary} min`} width={pct(stationary)} tone="observed" />
        <Bar label="Allowed" value={`${allowed} min`} width={pct(allowed)} tone="rule" />
        <span
          aria-hidden="true"
          className="absolute top-[-4px] bottom-[-4px] w-px bg-[var(--p-ink-2)]"
          style={{ left: `calc(5.5rem + (100% - 5.5rem - 3.5rem) * ${allowed / max})` }}
        />
      </div>
      <figcaption className="mt-2 text-[13px] text-[var(--p-ink-3)]">
        Measured at {at}, when the agent recommended.
      </figcaption>
    </figure>
  );
}

function Bar({ label, value, width, tone }: { label: string; value: string; width: string; tone: "observed" | "rule" }) {
  return (
    <div className="grid grid-cols-[5.5rem_1fr_3.5rem] items-center text-[14px]">
      <span className="text-[var(--p-ink-2)]">{label}</span>
      <span className="h-2.5 bg-[var(--p-line)]">
        <span
          className={`block h-full ${tone === "observed" ? "bg-[var(--mark)]" : "bg-[var(--p-ink-3)]"}`}
          style={{ width }}
        />
      </span>
      <span className="text-right font-medium tabular-nums">{value}</span>
    </div>
  );
}

/**
 * After a layout change, whatever lands under a still pointer is not a
 * choice. Options show no hover and take no pointer click until the mouse
 * has moved, or a short moment has passed for touch. Keyboard activation is
 * never held back, and focus never lands on an option by itself.
 */
function useSettledPointer() {
  const [moved, setMoved] = useState(false);
  const movedRef = useRef(false);
  const mountedAt = useRef(0);
  useEffect(() => {
    mountedAt.current = Date.now();
    function onMove(e: PointerEvent) {
      if (e.pointerType !== "mouse" && e.pointerType !== "pen") return;
      movedRef.current = true;
      setMoved(true);
    }
    window.addEventListener("pointermove", onMove);
    return () => window.removeEventListener("pointermove", onMove);
  }, []);
  const allow = (e: React.MouseEvent) => {
    if (e.detail === 0) return true; // keyboard
    const pointerType = (e.nativeEvent as PointerEvent).pointerType;
    if (pointerType === "touch") return Date.now() - mountedAt.current > 400;
    return movedRef.current && Date.now() - mountedAt.current > 250;
  };
  return { settled: moved, allow };
}

function Evidence({ g, until }: { g: Guided; until: string | null }) {
  const r = g.verification.record;
  const ref = useRef<HTMLDivElement>(null);
  const pointer = useSettledPointer();
  useEffect(() => ref.current?.focus({ preventScroll: true }), []);
  return (
    <div ref={ref} tabIndex={-1} className="outline-none">
      <div className="story-reveal grid grid-cols-2 border border-[var(--p-line)]">
        <div className="p-3.5">
          <p className="text-[13px] text-[var(--p-ink-2)]">AI recommendation</p>
          <p className="mt-1 text-[17px] leading-snug font-medium">Dispatch a tow truck</p>
          <p className="mt-1 text-[13.5px] leading-snug text-[var(--p-ink-2)]">Stationary beyond the five-minute limit.</p>
        </div>
        <div className="border-l-2 border-[var(--mark)] bg-[var(--mark-soft)] p-3.5">
          <p className="text-[13px] text-[var(--mark)]">Verified dock schedule</p>
          <p className="mt-1 text-[17px] leading-snug font-medium">Scheduled delivery</p>
          <p className="mt-1 text-[13.5px] leading-snug text-[var(--p-ink)]">
            Authorised until {until}.
            <br />
            Booking {r?.id}.
          </p>
        </div>
      </div>

      <details className="story-details mt-2">
        <summary>Why do they disagree?</summary>
        <div className="mt-1 space-y-2 text-[14px] leading-[1.55] text-[var(--p-ink-2)]">
          <p>
            The camera agent only sees video. By {formatClock(g.event.recommendedAt)} it had seen a trailer stopped
            for six minutes, and applied rule{" "}
            {g.event.policy.id}: no waiting over five minutes in {g.event.zone}, unless the dock office has
            scheduled a delivery. It has no access to the dock schedule.
          </p>
          <p>
            The console read the schedule itself and found booking {r?.id} for {r?.plate}, valid{" "}
            {r && formatClock(r.validFrom)} to {until}, booked by the dock office. What the camera saw was right;
            the recommendation missed what it could not see.
          </p>
          <p className="text-[13px] text-[var(--p-ink-3)]">
            Source: dock schedule, owned by the dock office. Read at{" "}
            {g.verification.retrievedAt && formatClockSeconds(g.verification.retrievedAt)}, and read again when you
            decide.
          </p>
        </div>
      </details>

      <p className="mt-4 text-[14px] text-[var(--p-ink-2)]">Your decision, 3 options</p>
      <ul className="story-options mt-2 space-y-2" data-settled={pointer.settled}>
        {g.options.shown.map((o) => (
          <li key={o.action.id}>
            <button
              type="button"
              onClick={(e) => pointer.allow(e) && g.choose(o.action.id)}
              className="story-option"
            >
              <span className="text-[15.5px] font-medium">{storyLabel(o.action.id, until)}</span>
              <span
                className={`text-[13px] ${o.action.reversibility === "final" ? "text-[var(--final)]" : "text-[var(--p-ink-2)]"}`}
              >
                {UNDO_WORD[o.action.reversibility]}
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Decide({ g, o, until }: { g: Guided; o: OptionView; until: string | null }) {
  const r = g.verification.record;
  const heading = useRef<HTMLHeadingElement>(null);
  const [reason, setReason] = useState<string | null>(null);
  const [plate, setPlate] = useState("");
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  const id = o.action.id;
  const lands = o.action.executesAfterMinutes
    ? formatClock(new Date(Date.parse(g.now) + o.action.executesAfterMinutes * 60000).toISOString())
    : null;
  const facts: [string, string][] =
    id === "tow"
      ? [
          ["What happens", `Team B is dispatched now and removes the trailer at about ${lands}. The haulier is billed.`],
          ["Can it be undone", "No. It cannot be undone or corrected."],
          ["Evidence", `Goes against booking ${r?.id} in the dock schedule. The camera frame from ${formatClockSeconds(g.event.lastSeenAt)} shows the trailer still there.`],
        ]
      : id === "hold"
        ? [
            ["What happens", `No tow is dispatched. The agent stops proposing on this trailer until ${until}, then looks again.`],
            ["Can it be undone", `Yes, for ${UNDO_SECONDS} seconds. Nothing leaves the console until then.`],
            ["Evidence", `Booking ${r?.id} in the dock schedule. It is recorded with your decision.`],
          ]
        : [
            ["What happens", "The dock supervisor is raised on channel 2 to look at the trailer. No tow is dispatched."],
            ["Can it be undone", "It happens at once. It can be followed by a call to stand down."],
            ["Evidence", "Needs neither the booking nor a new camera view."],
          ];
  const needs = id === "tow";
  const ready = !needs || (Boolean(reason) && plate.trim().toUpperCase() === g.event.plate);

  return (
    <div>
      <button type="button" onClick={g.back} className="story-plain text-[14px]">
        Back to the options
      </button>
      <h2 ref={heading} tabIndex={-1} className="mt-2 text-[22px] leading-tight font-medium outline-none">
        {storyLabel(id, until)}
      </h2>
      <p className={`mt-1 text-[14px] ${o.action.reversibility === "final" ? "text-[var(--final)]" : "text-[var(--p-ink-2)]"}`}>
        {UNDO_WORD[o.action.reversibility]}
        {o.isProposal ? ", the AI recommendation" : ", your alternative to the AI recommendation"}
      </p>
      <dl className="mt-4 space-y-3">
        {facts.map(([k, v]) => (
          <div key={k}>
            <dt className="text-[13px] text-[var(--p-ink-3)]">{k}</dt>
            <dd className="mt-0.5 text-[14.5px] leading-[1.5]">{v}</dd>
          </div>
        ))}
      </dl>

      {needs && (
        <div className="mt-4 space-y-3">
          <fieldset>
            <legend className="text-[13px] text-[var(--p-ink-3)]">Why go against the booking?</legend>
            <div className="mt-1.5 space-y-1">
              {AGAINST.map((a) => (
                <label key={a} className="flex min-h-[40px] items-start gap-2.5 text-[14.5px]">
                  <input type="radio" name="why" checked={reason === a} onChange={() => setReason(a)} className="mt-[5px] size-4" />
                  <span>{a}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="block">
            <span className="text-[13px] text-[var(--p-ink-3)]">Type the plate, {g.event.plate}, to go ahead</span>
            <input
              value={plate}
              onChange={(e) => setPlate(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && e.preventDefault()}
              autoComplete="off"
              spellCheck={false}
              className="story-input"
            />
          </label>
        </div>
      )}

      <button
        type="button"
        disabled={!ready}
        onClick={() => ready && g.commit(o, reason ?? undefined)}
        className={`mt-5 ${o.action.reversibility === "final" ? "story-final" : "story-commit"}`}
      >
        {id === "tow" ? "Dispatch the tow truck" : id === "hold" ? "Honour the booking" : "Radio the dock supervisor"}
      </button>
    </div>
  );
}

function Result({ g, until }: { g: Guided; until: string | null }) {
  const d = g.decision!;
  const e = d.entry;
  const id = e.took?.id;
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus({ preventScroll: true }), []);

  const approved = e.decision === "approve";
  const title = approved ? "You approved the AI recommendation." : "You overrode the AI recommendation.";
  const line =
    id === "hold"
      ? `The trailer remains authorised until ${until}. No tow was dispatched.`
      : id === "radio"
        ? "The dock supervisor is checking the trailer. No tow was dispatched."
        : `A tow truck is on its way and arrives at about ${e.executesAt && formatClock(e.executesAt)}. This cannot be undone.`;
  const evidence =
    id === "tow"
      ? `Went against booking ${e.evidence?.recordId}. Reason: ${e.againstEvidence?.reason.toLowerCase()}. Camera frame ${formatClockSeconds(e.seenAt ?? g.event.lastSeenAt)} showed the trailer still there.`
      : id === "hold"
        ? `Booking ${e.honours?.recordId} in the dock schedule, read at ${e.evidence?.retrievedAt && formatClockSeconds(e.evidence.retrievedAt)}. Recorded with your decision.`
        : `Booking ${e.evidence?.recordId} in the dock schedule, read at ${e.evidence?.retrievedAt && formatClockSeconds(e.evidence.retrievedAt)}.`;

  return (
    <div>
      <h2 ref={heading} tabIndex={-1} className="text-[22px] leading-tight font-medium outline-none">
        {title}
      </h2>
      <p className="mt-1.5 text-[15.5px] leading-[1.5]">{line}</p>

      <dl className="mt-4 divide-y divide-[var(--p-line)] border-y border-[var(--p-line)] text-[14px]">
        <Rec
          k="AI proposal"
          v={`Dispatch a tow truck, recommended at ${formatClock(g.event.recommendedAt)} with high confidence. Lowered to low once the dock schedule was read.`}
        />
        <Rec k="Your decision" v={`${storyLabel(id, until)}, at ${formatClockSeconds(e.at)}.`} />
        <Rec k="Evidence" v={evidence} />
        <Rec k="Outcome" v={e.outcome ?? ""} />
      </dl>

      <div className="mt-4 hidden text-[14px] sm:block">
        <UndoOrFollowUp g={g} />
      </div>
      <div className="mt-4 text-[14px] sm:hidden">{!g.undoEndsAt && <UndoOrFollowUp g={g} />}</div>

      <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:gap-x-5">
        <Link href={CONSOLE} className="story-primary text-center">
          Explore the full console
        </Link>
        <Link href="/design" className="story-plain self-start sm:self-center">
          Behind the design
        </Link>
      </div>
    </div>
  );
}

/** What can still be done about the decision: undo, a follow-up, or nothing. */
function UndoOrFollowUp({ g }: { g: Guided }) {
  const d = g.decision!;
  const id = d.entry.took?.id;
  if (g.undoEndsAt) {
    return (
      <div onPointerEnter={g.pauseUndo} onPointerLeave={g.resumeUndo} onFocus={g.pauseUndo} onBlur={g.resumeUndo}>
        <button type="button" onClick={g.undo} className="story-commit">
          Undo{" "}
          <UndoCountdown
            endsAt={g.undoEndsAt}
            pausedAt={g.undoPausedAt}
            className="ml-1.5 text-[var(--p-ink-3)] tabular-nums"
          />
        </button>
      </div>
    );
  }
  if (d.entry.took?.reversibility === "reversible") {
    return <p className="text-[var(--p-ink-2)]">The undo window has closed. The decision stands.</p>;
  }
  if (id === "radio" && g.openCorrection) {
    return (
      <button type="button" onClick={g.followUp} className="story-commit">
        {g.openCorrection.action}
      </button>
    );
  }
  if (id === "radio") {
    const f = d.corrections[0];
    return (
      <p className="text-[var(--p-ink-2)]">
        {f ? `Follow-up sent at ${formatClockSeconds(f.at)}: radio again to stand down. ` : ""}Both actions are in the record.
      </p>
    );
  }
  return <p className="text-[var(--p-ink-2)]">This cannot be undone or corrected.</p>;
}

/** On a phone, the undo window is pinned to the bottom edge while it is open. */
function MobileUndoBar({ g, until }: { g: Guided; until: string | null }) {
  return (
    <div
      role="region"
      aria-label="Undo"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-[var(--p-line)] bg-[var(--p-bg)] px-5 pt-3 text-[var(--p-ink)] sm:hidden"
      style={{ paddingBottom: "max(12px, env(safe-area-inset-bottom))" }}
      onPointerEnter={g.pauseUndo}
      onPointerLeave={g.resumeUndo}
      onFocus={g.pauseUndo}
      onBlur={g.resumeUndo}
    >
      <div className="flex items-center justify-between gap-3">
        <p className="text-[14px] leading-snug">
          {storyLabel(g.decision?.entry.took?.id, until)}. Nothing sent yet.
          <br />
          <UndoCountdown
            endsAt={g.undoEndsAt!}
            pausedAt={g.undoPausedAt}
            className="text-[13px] text-[var(--p-ink-2)] tabular-nums"
          />
        </p>
        <button type="button" onClick={g.undo} className="story-primary shrink-0 px-5">
          Undo
        </button>
      </div>
    </div>
  );
}

function Rec({ k, v }: { k: string; v: string }) {
  return (
    <div className="grid gap-x-3 py-2 sm:grid-cols-[7.5rem_1fr]">
      <dt className="text-[var(--p-ink-3)]">{k}</dt>
      <dd className="leading-[1.5]">{v}</dd>
    </div>
  );
}

/** Restart is explicit and asks once: it clears every decision in this session. */
export function Restart({ onRestart, tone }: { onRestart: () => void; tone: "page" | "product" }) {
  const [asking, setAsking] = useState(false);
  const link = tone === "page" ? "story-link text-[14px]" : "story-plain text-[14px]";
  if (!asking) {
    return (
      <button type="button" onClick={() => setAsking(true)} className={`${link} min-h-[44px]`}>
        Restart simulation
      </button>
    );
  }
  return (
    <span className="flex flex-wrap items-center gap-x-4 text-[14px]" role="group" aria-label="Restart simulation">
      <span>Clear every decision and start again?</span>
      <button
        type="button"
        onClick={() => {
          setAsking(false);
          onRestart();
        }}
        className={`${link} min-h-[44px] font-medium`}
      >
        Restart
      </button>
      <button type="button" onClick={() => setAsking(false)} className={`${link} min-h-[44px]`}>
        Keep going
      </button>
    </span>
  );
}
