"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { CameraFrame } from "./CameraFrame";
import { UNDO_SECONDS, useGuided } from "./useGuided";
import type { Guided, Step } from "./useGuided";
import type { OptionView } from "@/lib/console";
import { formatClock, formatClockSeconds } from "@/lib/time";

/**
 * The visitor's path through one decision. A light page holds the dark
 * product; the camera frame never moves, so the evidence arrives on it.
 */

const AUTHOR = { name: "Karunakar Kadari", url: "https://www.uxkaka.com" };
const CONSOLE = "/console?event=evt-2291";

/** Why someone would go ahead anyway. PROTOTYPE ASSUMPTION: unresearched. */
const AGAINST = [
  "The vehicle is not the one in the booking",
  "The dock office cancelled the booking",
  "It is blocking something that cannot wait",
];

function storyLabel(o: OptionView, until: string | null): string {
  if (o.action.id === "tow") return "Dispatch a tow truck";
  if (o.action.id === "hold") return `Honour the booking${until ? ` until ${until}` : ""}`;
  if (o.action.id === "radio") return "Ask the dock supervisor to check";
  return o.action.label;
}

const UNDO_WORD = {
  reversible: "Reversible",
  correctable: "Correctable",
  final: "Cannot be undone",
} as const;

export function Story({ initial = "open" }: { initial?: Step }) {
  const g = useGuided(initial);
  const open = g.step === "open";
  const until = g.verification.record ? formatClock(g.verification.record.validUntil) : null;
  const headingRef = useRef<HTMLHeadingElement>(null);

  return (
    <div className="story min-h-full">
      <header className="mx-auto flex max-w-[1200px] items-baseline justify-between px-5 pt-3.5 text-[15px] sm:px-8 sm:pt-6">
        <span className="font-medium">Agent Action</span>
        <a href={AUTHOR.url} className="story-link">
          {AUTHOR.name}
        </a>
      </header>

      <main className="mx-auto max-w-[1200px] pb-10 sm:px-8">
        <div className={`px-5 sm:px-0 ${open ? "pt-4 pb-4 sm:pt-12 sm:pb-8" : "pt-3 pb-3 sm:pt-6 sm:pb-5"}`}>
          <h1
            ref={headingRef}
            tabIndex={-1}
            className={`font-display tracking-[-0.012em] text-balance outline-none ${
              open ? "text-[38px] leading-[1.02] sm:text-[84px] sm:leading-[0.98]" : "text-[30px] leading-[1.05] sm:text-[44px]"
            }`}
          >
            Would you approve this?
          </h1>
          {open && (
            <p className="mt-2 max-w-[34ch] text-[16.5px] leading-[1.4] text-[var(--ink-2)] sm:mt-4 sm:max-w-none sm:text-[21px]">
              An AI agent wants to tow a trailer. You have the final say.
            </p>
          )}
        </div>

        <section aria-label="Agent Action console" className="story-window">
          <div className="hidden items-center justify-between border-b border-[var(--p-line)] px-4 py-2.5 text-[13px] sm:flex">
            <span className="text-[var(--p-ink)]">Northgate Depot, Dock camera 3</span>
            <span className="text-[var(--p-ink-2)] tabular-nums">
              {open ? "Proposal waiting for review" : `Site time ${formatClockSeconds(g.now)}`}
            </span>
          </div>

          <div className="grid lg:grid-cols-[minmax(0,1.6fr)_minmax(0,1fr)]">
            <div className="lg:border-r lg:border-[var(--p-line)]">
              <CameraFrame
                priority
                boxLabel={`Trailer ${g.event.plate}, stopped ${formatClock(g.event.arrivedAt)}`}
                annotation={
                  !open && g.verification.record
                    ? {
                        title: `Dock schedule: booking ${g.verification.record.id}`,
                        body: `Delivery authorised until ${until}`,
                      }
                    : null
                }
                className={`w-full ${open ? "aspect-[16/8] sm:aspect-[16/9]" : "aspect-[16/9]"}`}
              />
              <div className={open ? "hidden sm:block" : ""}>
                <Timeline g={g} />
              </div>
            </div>

            <div className={`sm:p-6 ${open ? "px-5 pt-4 pb-5" : "p-5"}`} aria-live="polite">
              {g.notice && <p className="mb-4 border-l-2 border-[var(--mark)] pl-3 text-[14px]">{g.notice}</p>}
              {g.step === "open" && <Proposal g={g} />}
              {g.step === "evidence" && <Evidence g={g} until={until} />}
              {g.step === "decide" && g.chosen && <Decide g={g} o={g.chosen} until={until} />}
              {g.step === "outcome" && g.outcome && <Result g={g} until={until} />}
            </div>
          </div>
        </section>

        <p className="mt-4 px-5 text-[13.5px] text-[var(--ink-2)] sm:px-0">
          Interactive prototype. The depot, camera and data are fictional.
        </p>
      </main>
    </div>
  );
}

/** What each time means, so historical and current are never confused. */
function Timeline({ g }: { g: Guided }) {
  const e = g.event;
  return (
    <dl className="grid grid-cols-2 gap-x-4 gap-y-1 border-t border-[var(--p-line)] px-5 py-3 text-[13px] sm:grid-cols-4 sm:px-4">
      <Time k="Stopped" v={formatClock(e.arrivedAt)} />
      <Time k="Agent recommended" v={formatClock(e.recommendedAt)} />
      <Time k="This frame" v={formatClockSeconds(e.lastSeenAt)} />
      <Time k={g.step === "open" ? "Review starts" : "Now"} v={formatClockSeconds(g.now)} />
    </dl>
  );
}

function Time({ k, v }: { k: string; v: string }) {
  return (
    <div>
      <dt className="text-[var(--p-ink-3)]">{k}</dt>
      <dd className="text-[var(--p-ink)] tabular-nums">{v}</dd>
    </div>
  );
}

function Proposal({ g }: { g: Guided }) {
  const stationary = (Date.parse(g.event.recommendedAt) - Date.parse(g.event.arrivedAt)) / 60000;
  return (
    <div>
      <p className="text-[14px] text-[var(--p-ink-2)]">AI recommendation</p>
      <p className="mt-0.5 text-[25px] leading-[1.12] font-medium tracking-[-0.01em] sm:mt-1 sm:text-[28px]">Dispatch a tow truck</p>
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

function Evidence({ g, until }: { g: Guided; until: string | null }) {
  const r = g.verification.record;
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus(), []);
  return (
    <div ref={ref} tabIndex={-1} className="outline-none">
      <div className="story-reveal grid grid-cols-2 border border-[var(--p-line)]">
        <div className="p-3.5">
          <p className="text-[13px] text-[var(--p-ink-2)]">AI recommendation</p>
          <p className="mt-1 text-[17px] leading-snug font-medium">Dispatch a tow truck</p>
          <p className="mt-1 text-[13.5px] leading-snug text-[var(--p-ink-2)]">
            Stationary beyond the five-minute limit.
          </p>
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

      <details className="story-details mt-3">
        <summary>Why do they disagree?</summary>
        <div className="mt-2 space-y-2 text-[14px] leading-[1.55] text-[var(--p-ink-2)]">
          <p>
            The camera agent only sees video. It saw a trailer stopped for six minutes and applied
            rule {g.event.policy.id}: no waiting over five minutes in {g.event.zone}, unless the dock
            office has scheduled a delivery. It has no access to the dock schedule.
          </p>
          <p>
            The console read the schedule itself and found booking {r?.id} for {r?.plate}, valid{" "}
            {r && formatClock(r.validFrom)} to {until}, booked by the dock office. What the camera saw
            was right; the recommendation missed what it could not see.
          </p>
          <p className="text-[13px] text-[var(--p-ink-3)]">
            Source: dock schedule, owned by the dock office. Read at{" "}
            {g.verification.retrievedAt && formatClockSeconds(g.verification.retrievedAt)}, and read again
            when you decide.
          </p>
        </div>
      </details>

      <p className="mt-5 text-[14px] text-[var(--p-ink-2)]">Your decision</p>
      <ul className="mt-2 space-y-2">
        {g.options.shown.map((o) => (
          <li key={o.action.id}>
            <button type="button" onClick={() => g.choose(o.action.id)} className="story-option">
              <span className="text-[15.5px] font-medium">{storyLabel(o, until)}</span>
              <span className={`text-[13px] ${o.action.reversibility === "final" ? "text-[var(--final)]" : "text-[var(--p-ink-2)]"}`}>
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
  useEffect(() => heading.current?.focus(), []);

  const id = o.action.id;
  const lands = o.action.executesAfterMinutes
    ? formatClock(new Date(Date.parse(g.now) + o.action.executesAfterMinutes * 60000).toISOString())
    : null;
  const facts: [string, string][] =
    id === "tow"
      ? [
          ["What happens", `Team B is dispatched now and removes the trailer at about ${lands}. The haulier is billed.`],
          ["Can it be undone", "No. It cannot be undone or corrected."],
          ["Evidence", `Goes against booking ${r?.id} in the dock schedule. The camera still showed the trailer at ${formatClockSeconds(g.event.lastSeenAt)}.`],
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
      <h2 ref={heading} tabIndex={-1} className="mt-3 text-[22px] leading-tight font-medium outline-none">
        {storyLabel(o, until)}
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
                <label key={a} className="flex min-h-[36px] items-start gap-2.5 text-[14.5px]">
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
  const out = g.outcome!;
  const o = out.option;
  const id = o.action.id;
  const e = out.entry;
  const heading = useRef<HTMLHeadingElement>(null);
  const [left, setLeft] = useState(UNDO_SECONDS);
  useEffect(() => heading.current?.focus(), []);
  useEffect(() => {
    if (!out.undoUntil) return;
    const t = setInterval(() => setLeft(Math.max(0, Math.ceil((out.undoUntil! - Date.now()) / 1000))), 250);
    return () => clearInterval(t);
  }, [out.undoUntil]);

  const title = o.isProposal ? "You approved the AI recommendation." : "You overrode the AI recommendation.";
  const line =
    id === "hold"
      ? `The trailer remains authorised until ${until}. No tow was dispatched.`
      : id === "radio"
        ? "The dock supervisor is checking the trailer. No tow was dispatched."
        : `A tow truck is on its way and arrives at about ${e.executesAt && formatClock(e.executesAt)}. This cannot be undone.`;
  const evidence =
    id === "tow"
      ? `Went against booking ${e.evidence?.recordId}. Your reason: ${e.againstEvidence?.reason.toLowerCase()}. Camera frame ${formatClockSeconds(e.seenAt ?? g.event.lastSeenAt)} showed the trailer still there.`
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
        <Rec k="AI proposal" v={`Dispatch a tow truck, recommended at ${formatClock(g.event.recommendedAt)} with high confidence. Lowered to low once the dock schedule was read.`} />
        <Rec k="Your decision" v={`${storyLabel(o, until)}, at ${formatClockSeconds(e.at)}.`} />
        <Rec k="Evidence" v={evidence} />
        <Rec k="Outcome" v={e.outcome ?? ""} />
      </dl>

      <div className="mt-4 text-[14px]">
        {out.undoUntil && left > 0 ? (
          <button type="button" onClick={g.undo} className="story-commit">
            Undo <span className="ml-1 text-[var(--p-ink-3)] tabular-nums">{left}s</span>
          </button>
        ) : out.undoUntil ? (
          <p className="text-[var(--p-ink-2)]">The undo window has closed. The decision stands.</p>
        ) : id === "radio" && !out.followedUp ? (
          <button type="button" onClick={g.followUp} className="story-commit">
            {o.action.correctingAction}
          </button>
        ) : id === "radio" ? (
          <p className="text-[var(--p-ink-2)]">
            Follow-up sent at {formatClockSeconds(out.followedUp!.at)}: {o.action.correctingAction?.toLowerCase()}. Both
            actions are in the record.
          </p>
        ) : (
          <p className="text-[var(--p-ink-2)]">This cannot be undone or corrected.</p>
        )}
      </div>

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

function Rec({ k, v }: { k: string; v: string }) {
  return (
    <div className="grid gap-x-3 py-2 sm:grid-cols-[7.5rem_1fr]">
      <dt className="text-[var(--p-ink-3)]">{k}</dt>
      <dd className="leading-[1.5]">{v}</dd>
    </div>
  );
}
