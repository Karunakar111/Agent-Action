"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useConsole } from "./ConsoleProvider";
import { SITE } from "@/lib/site";
import { formatClockSeconds } from "@/lib/time";

/**
 * The application header.
 *
 * Product identity on the left, where you are in the site next to it, and
 * the two places an operator actually goes on the right. The prototype's
 * own documentation is not an operational module, so it is not in here —
 * it lives in the footer and on the project page.
 */
export function AppHeader() {
  const path = usePathname();
  const { now, shortcuts, setShortcuts, restart, touched } = useConsole();
  const [asking, setAsking] = useState(false);

  return (
    <header className="flex shrink-0 flex-wrap items-center gap-x-6 gap-y-1.5 border-b border-line bg-surface px-4 py-2.5 lg:flex-nowrap">
      <div className="flex items-baseline gap-3 whitespace-nowrap">
        <span className="text-[15px] font-semibold tracking-[-0.01em] text-text">
          Agent Action
        </span>
        <span aria-hidden="true" className="h-4 w-px bg-line-strong" />
        <span className="text-[13px] text-dim">{SITE.name}</span>
      </div>

      <dl className="flex items-center gap-x-5 text-[12px] whitespace-nowrap">
        <Stat label="Cameras" hide="max-[1439px]:hidden">
          <span
            aria-hidden="true"
            className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-primary align-middle"
          />
          {SITE.cameras} online
        </Stat>
        <Stat label="Operator" hide="max-lg:hidden">{SITE.operator}</Stat>
        <Stat label="Shift" hide="max-[1439px]:hidden">
          <span className="font-mono">
            {SITE.shift.from}–{SITE.shift.to}
          </span>
        </Stat>
        <Stat label="Site time">
          <span className="font-mono" suppressHydrationWarning>
            {formatClockSeconds(now)}
          </span>
        </Stat>
      </dl>

      <nav aria-label="Sections" className="flex flex-wrap items-center gap-1 whitespace-nowrap max-lg:-ml-2.5 max-lg:w-full lg:ml-auto">
        <Tab href="/console" current={path === "/console"}>
          Review queue
        </Tab>
        <Tab href="/trail" current={path === "/trail"}>
          Activity
        </Tab>
        {touched &&
          (asking ? (
            <span role="group" aria-label="Restart simulation" className="ml-2 flex items-center gap-2 text-[12px]">
              <span className="text-dim">Clear every decision?</span>
              <button
                type="button"
                onClick={() => {
                  setAsking(false);
                  restart();
                }}
                className="rounded-[4px] border border-line-strong px-2.5 py-1.5 text-text hover:border-primary"
              >
                Restart
              </button>
              <button type="button" onClick={() => setAsking(false)} className="px-1.5 py-1.5 text-dim hover:text-text">
                Keep going
              </button>
            </span>
          ) : (
            <button
              type="button"
              onClick={() => setAsking(true)}
              className="rounded-[4px] px-2.5 py-1.5 text-[12px] text-dim hover:text-text lg:ml-2"
            >
              Restart<span className="max-sm:hidden"> simulation</span>
            </button>
          ))}
        <button
          type="button"
          aria-pressed={shortcuts}
          onClick={() => setShortcuts(!shortcuts)}
          className="ml-2 rounded-[4px] max-lg:hidden border border-line px-2.5 py-1.5 text-[12px] text-dim hover:text-text"
        >
          Keyboard shortcuts: {shortcuts ? "on" : "off"}
        </button>
        <Link
          href="/"
          className="ml-auto rounded-[4px] px-2.5 py-1.5 text-[13px] text-muted hover:text-text lg:ml-1"
        >
          Exit<span className="max-sm:hidden"> prototype</span>
        </Link>
      </nav>
    </header>
  );
}

/** Secondary stats give way on narrower screens so the header stays one row on desktop. */
function Stat({ label, hide = "", children }: { label: string; hide?: string; children: React.ReactNode }) {
  return (
    <div className={`flex items-baseline gap-1.5 ${hide}`}>
      <dt className="text-muted">{label}</dt>
      <dd className="text-dim">{children}</dd>
    </div>
  );
}

function Tab({
  href,
  current,
  children,
}: {
  href: string;
  current: boolean;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className={`rounded-[4px] px-2.5 py-1.5 text-[13px] ${
        current
          ? "bg-raised text-text"
          : "text-dim hover:bg-raised/60 hover:text-text"
      }`}
    >
      {children}
    </Link>
  );
}

/**
 * A quiet footer marking this as a prototype and linking its documentation.
 * The state map is a testing artefact, not something an operator would use.
 */
export function PrototypeFooter() {
  return (
    <footer className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-t border-line bg-surface px-4 py-1.5 text-[11px] text-muted">
      <span>Prototype. Fixture data, no live cameras.</span>
      <Link
        href="/states"
        className="max-sm:hidden underline decoration-line-strong underline-offset-2 hover:text-dim"
      >
        Prototype state map
      </Link>
      <Link
        href="/"
        className="underline decoration-line-strong underline-offset-2 hover:text-dim"
      >
        About this project
      </Link>
    </footer>
  );
}
