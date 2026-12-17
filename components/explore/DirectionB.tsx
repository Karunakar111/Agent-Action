"use client";

import Link from "next/link";
import { useState } from "react";
import geometry from "@/public/evidence/dock-03-geometry.json";
import { CameraFrame } from "./CameraFrame";
import {
  OPENING,
  REVERSIBILITY_WORD,
  agentFinding,
  cameraFinding,
  consoleFinding,
  scheduleFinding,
  shortConsequence,
} from "./content";
import { TowStep } from "./TowStep";
import { useGuided } from "./useGuided";
import type { Step } from "./useGuided";
import { formatClock } from "@/lib/time";

/**
 * Direction B, control room. The camera frame is the light in the room;
 * everything else is graphite and condensed operational type. The memorable
 * thing: once the schedule is read, the booking is pinned to the trailer on
 * the frame itself, so the conflict is shown on the evidence.
 */
export function DirectionB({ initial }: { initial: Step }) {
  const g = useGuided(initial);
  return (
    <div className="dir-b font-text min-h-full">
      {g.step === "open" ? <Opening onBegin={g.begin} /> : <Decision g={g} />}
    </div>
  );
}

function TopBar() {
  return (
    <header className="relative z-10 flex items-center justify-between border-b border-[var(--rule)] bg-[var(--paper)] px-5 py-3 text-[13px]">
      <span className="font-display text-[15px] font-semibold tracking-[0.01em]">{OPENING.product}</span>
      <span className="hidden text-[var(--ink-3)] sm:block">{OPENING.prototype}</span>
      <a href={OPENING.authorUrl} className="text-[var(--ink-2)] hover:text-[var(--ink)]">
        {OPENING.author}
      </a>
    </header>
  );
}

function Opening({ onBegin }: { onBegin: () => void }) {
  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar />
      <main className="relative flex-1 lg:min-h-[640px]">
        <CameraFrame
          osd
          priority
          sizes="100vw"
          className="aspect-[16/10] w-full lg:absolute lg:inset-0 lg:aspect-auto"
        />
        <section className="relative bg-[var(--paper)] px-5 py-8 lg:absolute lg:top-0 lg:bottom-0 lg:left-0 lg:flex lg:w-[500px] lg:flex-col lg:justify-end lg:px-10 lg:pb-12">
          <p className="text-[13px] text-[var(--mark)]">Dock camera 3, Loading Zone C, 14:12</p>
          <h1 className="mt-3 font-display text-[44px] leading-[1] font-semibold tracking-[-0.01em] sm:text-[60px]">
            {OPENING.question}
          </h1>
          <p className="mt-4 text-[18px] leading-[1.5] text-[var(--ink-2)]">{OPENING.lead.join(" ")}</p>
          <div className="mt-8 border-t border-[var(--rule)] pt-5">
            <p className="text-[13px] text-[var(--ink-3)]">{OPENING.recommendationLabel}</p>
            <p className="mt-1 font-display text-[26px] leading-tight font-medium">
              Dispatch tow to Loading Zone C
            </p>
            <p className="mt-1.5 text-[15px] leading-[1.5] text-[var(--ink-2)]">{OPENING.why}</p>
          </div>
          <div className="mt-7 flex flex-wrap items-center gap-x-5 gap-y-3">
            <button
              type="button"
              onClick={onBegin}
              className="bg-[var(--ink)] px-5 py-3 text-[15px] font-medium text-[var(--paper)] hover:bg-white"
            >
              {OPENING.primary}
            </button>
            <Link href="/explore/b/console" className="text-[15px] text-[var(--ink-2)] underline underline-offset-4 hover:text-[var(--ink)]">
              {OPENING.secondary}
            </Link>
          </div>
        </section>
      </main>
    </div>
  );
}

function Decision({ g }: { g: ReturnType<typeof useGuided> }) {
  const [towOpen, setTowOpen] = useState(false);
  const cam = cameraFinding(g.event, g.presence);
  const agent = agentFinding(g.event);
  const sched = scheduleFinding(g.verification);
  const verdict = consoleFinding(g.check);
  const b = geometry.box;
  const record = g.verification.record;

  return (
    <div className="flex min-h-dvh flex-col">
      <TopBar />
      <div className="grid flex-1 lg:grid-cols-[minmax(0,1fr)_520px]">
        <CameraFrame osd sizes="(min-width: 1024px) 64vw, 100vw" className="aspect-[16/10] w-full lg:aspect-auto lg:min-h-[640px]">
          {sched.found && record && (
            <div
              className="arrive absolute hidden sm:block"
              style={{ left: `${b.left + b.width * 0.5}%`, top: `${b.top}%` }}
              aria-hidden="true"
            >
              <span className="absolute bottom-0 left-0 h-12 w-px bg-[var(--mark)]" />
              <span className="absolute bottom-12 left-0 block w-[230px] border border-[var(--mark)] bg-[#0e1011] px-3 py-2 text-[13px] leading-snug">
                <span className="block font-medium text-[var(--mark)]">Booked: {record.id}</span>
                <span className="block text-[var(--ink-2)]">
                  Scheduled delivery until {formatClock(record.validUntil)}
                </span>
              </span>
            </div>
          )}
        </CameraFrame>

        <aside aria-label="Case" className="border-l border-[var(--rule)] bg-[var(--paper)]">
          <dl>
            <Row k="Camera" title={cam.title} body={cam.body} />
            <Row k="Agent" title={agent.title} body={agent.body} />
            <div aria-live="polite">
              <Row
                k="Dock schedule"
                title={sched.title}
                body={sched.body}
                mark={sched.found}
                muted={!sched.found}
              />
            </div>
          </dl>
          {verdict && <p className="arrive border-b border-[var(--rule)] px-6 py-3 text-[14px] text-[var(--ink-2)]">{verdict}</p>}

          <section aria-label="Your decision" className="px-6 py-5">
            {g.result ? (
              <div aria-live="polite">
                <h2 className="font-display text-[22px] font-medium">{g.result.entry.took?.label}</h2>
                <p className="mt-2 text-[14px] leading-[1.55] text-[var(--ink-2)]">{g.result.sentence}</p>
                <div className="mt-4 flex gap-5 text-[14px]">
                  {g.result.undoable && (
                    <button type="button" onClick={g.undo} className="underline underline-offset-4">
                      Undo
                    </button>
                  )}
                  <Link href="/explore/b/console" className="underline underline-offset-4">
                    {OPENING.secondary}
                  </Link>
                </div>
              </div>
            ) : towOpen ? (
              <TowStep
                plate={g.event.plate}
                title={g.event.proposal.label}
                summary="Final. Team B removes the trailer and it cannot be undone. The dock schedule has a booking for this trailer."
                onCancel={() => setTowOpen(false)}
                onCommit={(reason) => g.commit(g.options.shown.find((x) => x.action.id === "tow")!, reason)}
                cls={{
                  root: "",
                  title: "font-display text-[22px] font-medium",
                  text: "mt-1.5 text-[14px] leading-[1.5] text-[var(--ink-2)]",
                  legend: "text-[13px] text-[var(--ink-3)]",
                  option: "flex items-start gap-2 text-[14px]",
                  input:
                    "mt-1 w-full border border-[var(--rule)] bg-[var(--paper-2)] px-3 py-2 text-[15px] tracking-[0.05em] outline-none focus:border-[var(--ink-2)]",
                  commit: "border border-[var(--final)] px-4 py-2.5 text-[14px] font-medium disabled:opacity-40",
                  cancel: "text-[14px] text-[var(--ink-2)] underline underline-offset-4",
                }}
              />
            ) : (
              <>
                <h2 className="text-[13px] text-[var(--ink-3)]">Your decision</h2>
                <ul className="mt-2 divide-y divide-[var(--rule)] border-y border-[var(--rule)]">
                  {g.options.shown.map((o) => (
                    <li key={o.action.id}>
                      <button
                        type="button"
                        disabled={g.reading && o.action.reversibility === "final"}
                        onClick={() => (o.friction === "direct" ? g.commit(o) : setTowOpen(true))}
                        className="grid w-full grid-cols-[1fr_auto] items-baseline gap-x-4 py-3 text-left hover:bg-[var(--paper-2)]"
                      >
                        <span className="font-display text-[18px] font-medium">{o.action.label}</span>
                        <span
                          className={`text-[12.5px] ${
                            o.action.reversibility === "final" ? "text-[var(--final)]" : "text-[var(--ink-3)]"
                          }`}
                        >
                          {REVERSIBILITY_WORD[o.action.reversibility]}
                        </span>
                        <span className="col-span-2 mt-1 text-[13.5px] leading-[1.45] text-[var(--ink-2)]">
                          {shortConsequence(o, g.now)}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
            {g.notice && <p className="mt-3 text-[14px]">{g.notice}</p>}
          </section>
        </aside>
      </div>
    </div>
  );
}

function Row({
  k,
  title,
  body,
  mark = false,
  muted = false,
}: {
  k: string;
  title: string;
  body: string;
  mark?: boolean;
  muted?: boolean;
}) {
  return (
    <div
      className={`grid grid-cols-[104px_1fr] gap-x-4 border-b border-[var(--rule)] px-6 py-4 ${
        mark ? "arrive border-l-2 border-l-[var(--mark)] bg-[var(--mark-soft)]/40 pl-[22px]" : ""
      }`}
    >
      <dt className={`pt-0.5 font-display text-[14px] font-medium ${mark ? "text-[var(--mark)]" : "text-[var(--ink-3)]"}`}>
        {k}
      </dt>
      <dd>
        <p className={`text-[16px] leading-snug font-medium ${muted ? "text-[var(--ink-3)]" : ""}`}>{title}</p>
        {body && <p className="mt-1 text-[14px] leading-[1.5] text-[var(--ink-2)]">{body}</p>}
      </dd>
    </div>
  );
}
