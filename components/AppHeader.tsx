"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { SITE } from "@/lib/site";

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

  return (
    <header className="flex h-12 shrink-0 flex-wrap items-center gap-x-6 gap-y-2 border-b border-line bg-sunken px-4">
      <div className="flex items-center gap-3">
        {/* The mark: a frame with a detection tick, the one shape the
            product is about. */}
        <span aria-hidden="true" className="relative block h-5 w-5 border-[1.5px] border-text">
          <span className="absolute top-[3px] left-[3px] h-2 w-2 border-t-[2px] border-l-[2px] border-warn" />
        </span>
        <span className="font-display text-[17px] leading-none font-semibold tracking-[0.12em] text-text uppercase">
          Agent Action
        </span>
        <span aria-hidden="true" className="h-4 w-px bg-line-strong" />
        <span className="font-display text-[15px] leading-none font-medium tracking-[0.06em] text-dim uppercase">
          {SITE.name}
        </span>
      </div>

      <dl className="flex flex-wrap items-center gap-x-2 gap-y-1 font-mono text-[11.5px]">
        <Stat label="Cameras">
          <span
            aria-hidden="true"
            className="rec-dot mr-1.5 inline-block h-1.5 w-1.5 rounded-full bg-text align-middle"
          />
          {SITE.cameras}/{SITE.cameras} online
        </Stat>
        <Stat label="Shift">
          {SITE.shift.from}–{SITE.shift.to}
        </Stat>
        <Stat label="Operator">{SITE.operator}</Stat>
      </dl>

      {/* From lg up the sidebar carries navigation; this is the small-screen
          fallback. */}
      <nav aria-label="Sections" className="ml-auto flex items-center gap-1 lg:hidden">
        <Tab href="/console" current={path === "/console"}>
          Review queue
        </Tab>
        <Tab href="/trail" current={path === "/trail"}>
          Activity
        </Tab>
        <Link
          href="/"
          className="ml-2 rounded-[2px] px-2.5 py-1.5 text-[13px] text-muted hover:text-text"
        >
          Project overview
        </Link>
      </nav>
    </header>
  );
}

function Stat({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex items-baseline gap-1.5 border border-line px-2 py-1">
      <dt className="text-muted uppercase">{label}</dt>
      <dd className="text-text">{children}</dd>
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
      className={`rounded-[2px] px-2.5 py-1.5 text-[13px] ${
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
      <span>Prototype · fixture data, no live cameras</span>
      {/* The sidebar carries these from lg up. */}
      <Link
        href="/states"
        className="underline decoration-line-strong underline-offset-2 hover:text-dim lg:hidden"
      >
        All screen states
      </Link>
      <Link
        href="/"
        className="underline decoration-line-strong underline-offset-2 hover:text-dim lg:hidden"
      >
        Project overview
      </Link>
    </footer>
  );
}
