"use client";

import Link from "next/link";
import { useState } from "react";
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

/**
 * Direction A, field report. A stone page set like a considered written
 * record: Newsreader for everything read, Plex Sans for everything pressed.
 * The memorable thing is the statement record on the decision screen, where
 * one paint-yellow rule joins the two statements that disagree.
 */
export function DirectionA({ initial }: { initial: Step }) {
  const g = useGuided(initial);
  return (
    <div className="dir-a min-h-full font-text">
      <Masthead />
      {g.step === "open" ? <Opening onBegin={g.begin} /> : <Decision g={g} />}
    </div>
  );
}

function Masthead() {
  return (
    <header className="font-ui mx-auto flex max-w-[1328px] items-baseline justify-between px-6 pt-6 text-[14px] sm:px-14 sm:pt-8">
      <span className="font-medium text-[var(--ink)]">{OPENING.product}</span>
      <a
        href={OPENING.authorUrl}
        className="text-[var(--ink-2)] underline decoration-[var(--rule)] underline-offset-4 hover:text-[var(--ink)]"
      >
        {OPENING.author}
      </a>
    </header>
  );
}

function Opening({ onBegin }: { onBegin: () => void }) {
  return (
    <main className="mx-auto grid max-w-[1328px] gap-y-8 px-6 pt-10 pb-12 sm:px-14 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-12 lg:pt-14">
      <div className="lg:col-span-4 lg:row-start-1">
        <h1 className="font-display text-[44px] leading-[1.02] font-[420] tracking-[-0.02em] sm:text-[72px]">
          {OPENING.question}
        </h1>
        <p className="mt-5 max-w-[22ch] text-[21px] leading-[1.4] text-[var(--ink-2)] sm:text-[22px]">
          {OPENING.lead.join(" ")}
        </p>
      </div>

      <div className="lg:col-span-8 lg:col-start-5 lg:row-span-2 lg:row-start-1">
        <CameraFrame tone="light" priority className="aspect-[16/10] w-full bg-[var(--paper-2)]" />
        <div className="font-ui mt-2.5 flex flex-wrap justify-between gap-x-6 gap-y-1 text-[13px] text-[var(--ink-3)]">
          <span>Dock camera 3, Loading Zone C, 14:12</span>
          <span>{OPENING.prototype}</span>
        </div>
      </div>

      <div className="border-t border-[var(--ink)] pt-5 lg:col-span-4 lg:row-start-2 lg:self-end lg:mb-9">
        <p className="font-ui text-[13px] text-[var(--ink-3)]">{OPENING.recommendationLabel}</p>
        <p className="mt-1.5 font-display text-[27px] leading-[1.15]">Dispatch tow to Loading Zone C</p>
        <p className="mt-2 max-w-[34ch] text-[17px] leading-[1.5] text-[var(--ink-2)]">{OPENING.why}</p>
        <div className="font-ui mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button
            type="button"
            onClick={onBegin}
            className="bg-[var(--ink)] px-5 py-3 text-[15px] font-medium text-[var(--paper)] hover:bg-black"
          >
            {OPENING.primary}
          </button>
          <Link
            href="/explore/a/console"
            className="text-[15px] text-[var(--ink)] underline decoration-[var(--rule)] underline-offset-4"
          >
            {OPENING.secondary}
          </Link>
        </div>
      </div>
    </main>
  );
}

function Decision({ g }: { g: ReturnType<typeof useGuided> }) {
  const [towOpen, setTowOpen] = useState(false);
  const cam = cameraFinding(g.event, g.presence);
  const agent = agentFinding(g.event);
  const sched = scheduleFinding(g.verification);
  const verdict = consoleFinding(g.check);

  return (
    <main className="mx-auto grid max-w-[1328px] gap-y-6 px-6 pt-8 pb-12 sm:px-14 lg:grid-cols-12 lg:grid-rows-[auto_1fr] lg:gap-x-12">
      <div className="lg:col-span-7 lg:row-start-1">
        <CameraFrame tone="light" className="aspect-[16/9] w-full bg-[var(--paper-2)]" />
        <p className="font-ui mt-2 text-[13px] text-[var(--ink-3)]">Dock camera 3, Loading Zone C, 14:12</p>
      </div>

      <aside aria-label="Evidence" className="lg:col-span-5 lg:col-start-8 lg:row-span-2 lg:row-start-1">
        <Statement who="The camera saw" title={cam.title} body={cam.body} />
        <div className={`relative ${sched.found ? "pl-5" : ""}`}>
          {sched.found && (
            <span
              aria-hidden="true"
              className="arrive absolute top-5 bottom-5 left-0 w-[3px] bg-[var(--mark)]"
            />
          )}
          <Statement who="The agent recommends" title={agent.title} body={agent.body} />
          <div aria-live="polite">
            <Statement
              who="The dock schedule says"
              title={sched.title}
              body={sched.body}
              muted={!sched.found}
              className={sched.found ? "arrive" : ""}
            />
          </div>
        </div>
        {verdict && (
          <p className="arrive mt-5 border-t border-[var(--rule)] pt-4 text-[16px] leading-[1.5] text-[var(--ink-2)]">
            {verdict}
          </p>
        )}
      </aside>

      <div className="lg:col-span-7 lg:row-start-2">
        <section aria-label="Your decision" className="border-t border-[var(--ink)] pt-4">
          {g.result ? (
            <Result g={g} />
          ) : towOpen ? (
            <TowStep
              plate={g.event.plate}
              title={g.event.proposal.label}
              summary="Team B removes the trailer. This cannot be undone or corrected, and the dock schedule has a booking for this trailer until 14:30."
              onCancel={() => setTowOpen(false)}
              onCommit={(reason) => {
                const o = g.options.shown.find((x) => x.action.id === "tow")!;
                g.commit(o, reason);
              }}
              cls={{
                root: "",
                title: "font-display text-[24px] leading-tight",
                text: "mt-1.5 max-w-[60ch] text-[16px] leading-[1.5] text-[var(--ink-2)]",
                legend: "font-ui text-[13px] text-[var(--ink-3)]",
                option: "font-ui flex items-start gap-2 text-[15px]",
                input:
                  "font-ui mt-1 w-56 border-b border-[var(--ink)] bg-transparent py-1 text-[16px] tracking-[0.04em] outline-none",
                commit:
                  "font-ui border border-[var(--ink)] px-4 py-2.5 text-[14px] font-medium disabled:opacity-40",
                cancel: "font-ui text-[14px] text-[var(--ink-2)] underline underline-offset-4",
              }}
            />
          ) : (
            <>
              <h2 className="font-ui text-[13px] text-[var(--ink-3)]">Your decision</h2>
              <ul className="mt-3 grid gap-px bg-[var(--rule)] sm:grid-cols-3">
                {g.options.shown.map((o) => (
                  <li key={o.action.id} className="bg-[var(--paper)]">
                    <button
                      type="button"
                      disabled={g.reading && o.action.reversibility === "final"}
                      onClick={() => (o.friction === "direct" ? g.commit(o) : setTowOpen(true))}
                      className="group flex h-full w-full flex-col items-start px-0 py-1 text-left sm:px-4 sm:first:pl-0"
                    >
                      <span className="font-display text-[20px] leading-[1.2] underline decoration-[var(--rule)] decoration-1 underline-offset-[5px] group-hover:decoration-[var(--ink)]">
                        {o.action.label}
                      </span>
                      <span className="font-ui mt-2 text-[12.5px] text-[var(--ink-3)]">
                        {REVERSIBILITY_WORD[o.action.reversibility]}
                        {o.isProposal && ", the agent's recommendation"}
                      </span>
                      <span className="mt-1.5 text-[15px] leading-[1.45] text-[var(--ink-2)]">
                        {shortConsequence(o, g.now)}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          )}
          {g.notice && <p className="font-ui mt-3 text-[14px]">{g.notice}</p>}
        </section>
      </div>
    </main>
  );
}

function Statement({
  who,
  title,
  body,
  muted = false,
  className = "",
}: {
  who: string;
  title: string;
  body: string;
  muted?: boolean;
  className?: string;
}) {
  return (
    <div className={`border-t border-[var(--rule)] py-5 first:border-t-[var(--ink)] ${className}`}>
      <p className="font-ui text-[13px] text-[var(--ink-3)]">{who}</p>
      <p className={`mt-1.5 font-display text-[23px] leading-[1.2] ${muted ? "text-[var(--ink-3)]" : ""}`}>
        {title}
      </p>
      {body && <p className="mt-2 text-[16.5px] leading-[1.5] text-[var(--ink-2)]">{body}</p>}
    </div>
  );
}

function Result({ g }: { g: ReturnType<typeof useGuided> }) {
  return (
    <div aria-live="polite">
      <h2 className="font-display text-[24px] leading-tight">{g.result!.entry.took?.label}</h2>
      <p className="mt-2 max-w-[62ch] text-[16px] leading-[1.55] text-[var(--ink-2)]">{g.result!.sentence}</p>
      <div className="font-ui mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[14px]">
        {g.result!.undoable && (
          <button type="button" onClick={g.undo} className="underline underline-offset-4">
            Undo
          </button>
        )}
        <Link href="/explore/a/console" className="underline decoration-[var(--rule)] underline-offset-4">
          {OPENING.secondary}
        </Link>
      </div>
    </div>
  );
}
