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
 * Direction C, specimen. A light page holds a dark, working product. One
 * typographic moment, the question in Instrument Serif; everything else is
 * Instrument Sans and the product itself. The product never leaves the
 * screen: the opening is the product, and the decision is the same window
 * opened up.
 */
export function DirectionC({ initial }: { initial: Step }) {
  const g = useGuided(initial);
  const open = g.step === "open";
  return (
    <div className="dir-c font-text min-h-full">
      <header className="mx-auto flex max-w-[1280px] items-baseline justify-between px-5 pt-6 text-[14px] sm:px-8">
        <span className="font-medium">{OPENING.product}</span>
        <a href={OPENING.authorUrl} className="text-[var(--ink-2)] underline decoration-[var(--rule)] underline-offset-4 hover:text-[var(--ink)]">
          {OPENING.author}
        </a>
      </header>

      <main className="mx-auto max-w-[1280px] px-5 pb-10 sm:px-8">
        <div className={open ? "pt-10 pb-8 sm:pt-14" : "pt-6 pb-5"}>
          <h1
            className={`font-display leading-[0.95] tracking-[-0.015em] ${
              open ? "text-[56px] sm:text-[104px]" : "text-[36px] sm:text-[44px]"
            }`}
          >
            {OPENING.question}
          </h1>
          {open && (
            <p className="mt-4 text-[20px] leading-[1.4] text-[var(--ink-2)] sm:text-[22px]">
              {OPENING.lead.join(" ")}
            </p>
          )}
        </div>

        <section
          aria-label="Agent Action console"
          className="overflow-hidden rounded-[10px] bg-[var(--product)] text-[var(--product-ink)] shadow-[0_1px_0_rgba(0,0,0,.04),0_24px_60px_-30px_rgba(20,22,20,.55)]"
        >
          <div className="flex items-center justify-between border-b border-[var(--product-line)] px-4 py-2.5 text-[13px]">
            <span className="font-medium">Review queue</span>
            <span className="text-[var(--product-ink-3)]">Northgate Depot, Dock camera 3</span>
          </div>
          {open ? <Proposal onBegin={g.begin} /> : <Decision g={g} />}
        </section>

        <p className="mt-4 text-[13px] text-[var(--ink-3)]">{OPENING.prototype}</p>
      </main>
    </div>
  );
}

function Proposal({ onBegin }: { onBegin: () => void }) {
  return (
    <div className="grid lg:grid-cols-[minmax(0,1.45fr)_minmax(0,1fr)]">
      <CameraFrame osd priority sizes="(min-width: 1024px) 720px, 100vw" className="aspect-[16/9] w-full" />
      <div className="flex flex-col justify-between gap-8 p-6 lg:p-8">
        <div>
          <p className="text-[13px] text-[var(--product-ink-3)]">Proposal from the agent</p>
          <p className="mt-2 text-[28px] leading-[1.15] font-medium tracking-[-0.01em]">
            Dispatch tow to Loading Zone C
          </p>
          <p className="mt-3 text-[16px] leading-[1.55] text-[var(--product-ink-2)]">{OPENING.why}</p>
          <p className="mt-4 text-[14px] text-[var(--product-ink-3)]">
            Final action. Agent&rsquo;s confidence: high.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-3">
          <button
            type="button"
            onClick={onBegin}
            className="rounded-[6px] bg-[var(--product-ink)] px-5 py-3 text-[15px] font-medium text-[var(--product)] hover:bg-white"
          >
            {OPENING.primary}
          </button>
          <Link href="/explore/c/console" className="text-[15px] text-[var(--product-ink-2)] underline decoration-[var(--product-line)] underline-offset-4 hover:text-[var(--product-ink)]">
            {OPENING.secondary}
          </Link>
        </div>
      </div>
    </div>
  );
}

function Decision({ g }: { g: ReturnType<typeof useGuided> }) {
  const [towOpen, setTowOpen] = useState(false);
  const cam = cameraFinding(g.event, g.presence);
  const agent = agentFinding(g.event);
  const sched = scheduleFinding(g.verification);
  const verdict = consoleFinding(g.check);

  return (
    <div className="grid lg:grid-cols-[minmax(0,1fr)_400px]">
      <div className="lg:border-r lg:border-[var(--product-line)]">
        <CameraFrame osd sizes="(min-width: 1024px) 840px, 100vw" className="aspect-[16/9] w-full lg:aspect-[16/7]" />
        <p className="border-b border-[var(--product-line)] px-5 py-3 text-[14px] text-[var(--product-ink-2)]">
          <span className="text-[var(--product-ink)]">{cam.title}.</span> {cam.body}
        </p>
        <div className="grid sm:grid-cols-2">
          <div className="p-5 sm:border-r sm:border-[var(--product-line)]">
            <p className="text-[13px] text-[var(--product-ink-3)]">The agent recommends</p>
            <p className="mt-1.5 text-[18px] leading-snug font-medium">{agent.title}</p>
            <p className="mt-1.5 text-[14px] leading-[1.5] text-[var(--product-ink-2)]">{agent.body}</p>
          </div>
          <div
            aria-live="polite"
            className={`p-5 ${sched.found ? "arrive border-t-2 border-[var(--mark)] bg-[var(--mark-soft)]/60 sm:border-t-0 sm:border-l-0 sm:shadow-[inset_0_2px_0_var(--mark)]" : ""}`}
          >
            <p className={`text-[13px] ${sched.found ? "text-[var(--mark)]" : "text-[var(--product-ink-3)]"}`}>
              The dock schedule says
            </p>
            <p className={`mt-1.5 text-[18px] leading-snug font-medium ${sched.found ? "" : "text-[var(--product-ink-3)]"}`}>
              {sched.title}
            </p>
            {sched.body && <p className="mt-1.5 text-[14px] leading-[1.5] text-[var(--product-ink-2)]">{sched.body}</p>}
          </div>
        </div>
      </div>

      <aside aria-label="Your decision" className="border-t border-[var(--product-line)] p-5 lg:border-t-0">
        {verdict && <p className="arrive mb-4 text-[14px] leading-[1.5] text-[var(--product-ink-2)]">{verdict}</p>}
        {g.result ? (
          <div aria-live="polite">
            <p className="text-[19px] font-medium">{g.result.entry.took?.label}</p>
            <p className="mt-2 text-[14px] leading-[1.55] text-[var(--product-ink-2)]">{g.result.sentence}</p>
            <div className="mt-4 flex gap-5 text-[14px]">
              {g.result.undoable && (
                <button type="button" onClick={g.undo} className="underline underline-offset-4">
                  Undo
                </button>
              )}
              <Link href="/explore/c/console" className="underline underline-offset-4">
                {OPENING.secondary}
              </Link>
            </div>
          </div>
        ) : towOpen ? (
          <TowStep
            plate={g.event.plate}
            title={g.event.proposal.label}
            summary="Final. It cannot be undone, and the dock schedule has a booking for this trailer."
            onCancel={() => setTowOpen(false)}
            onCommit={(reason) => g.commit(g.options.shown.find((x) => x.action.id === "tow")!, reason)}
            cls={{
              root: "",
              title: "text-[19px] font-medium",
              text: "mt-1.5 text-[14px] leading-[1.5] text-[var(--product-ink-2)]",
              legend: "text-[13px] text-[var(--product-ink-3)]",
              option: "flex items-start gap-2 text-[14px]",
              input:
                "mt-1 w-full rounded-[6px] border border-[var(--product-line)] bg-[var(--product-2)] px-3 py-2 text-[15px] tracking-[0.05em] outline-none focus:border-[var(--product-ink-3)]",
              commit:
                "rounded-[6px] border border-[var(--final)] px-4 py-2.5 text-[14px] font-medium disabled:opacity-40",
              cancel: "text-[14px] text-[var(--product-ink-2)] underline underline-offset-4",
            }}
          />
        ) : (
          <>
            <p className="text-[13px] text-[var(--product-ink-3)]">Your decision</p>
            <ul className="mt-2.5 space-y-2">
              {g.options.shown.map((o) => (
                <li key={o.action.id}>
                  <button
                    type="button"
                    disabled={g.reading && o.action.reversibility === "final"}
                    onClick={() => (o.friction === "direct" ? g.commit(o) : setTowOpen(true))}
                    className="w-full rounded-[6px] border border-[var(--product-line)] px-4 py-3 text-left hover:border-[var(--product-ink-3)] hover:bg-[var(--product-2)]"
                  >
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="text-[15.5px] font-medium">{o.action.label}</span>
                      <span className={`text-[12.5px] ${o.action.reversibility === "final" ? "text-[var(--final)]" : "text-[var(--product-ink-3)]"}`}>
                        {REVERSIBILITY_WORD[o.action.reversibility]}
                      </span>
                    </span>
                    <span className="mt-1 block text-[13.5px] leading-[1.45] text-[var(--product-ink-2)]">
                      {shortConsequence(o, g.now)}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
        {g.notice && <p className="mt-3 text-[14px]">{g.notice}</p>}
      </aside>
    </div>
  );
}
