"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useConsole } from "./ConsoleProvider";
import { SITE } from "@/lib/site";

/**
 * The application header, and the only navigation.
 *
 * One row, the way most SaaS tools work: product on the left, the two
 * sections next to it, help and the operator on the right. Everything a
 * reviewer needs to find is visible without opening anything.
 */
export function AppHeader() {
  const path = usePathname();
  const { waiting, openGuide } = useConsole();

  return (
    <header className="flex h-14 shrink-0 items-center gap-6 border-b border-line bg-surface px-5">
      <Link href="/" className="flex items-center gap-2.5" aria-label="Agent Action, project overview">
        <Logo />
        <span className="text-[15px] font-semibold tracking-[-0.01em] text-text">
          Agent Action
        </span>
      </Link>

      <nav aria-label="Sections" className="flex items-center gap-1">
        <Tab href="/console" current={path === "/console"}>
          Review queue
          {waiting > 0 && (
            <span className="ml-1.5 rounded-full bg-text px-1.5 py-0.5 text-[11px] leading-none font-medium text-on-primary">
              {waiting}
            </span>
          )}
        </Tab>
        <Tab href="/trail" current={path === "/trail"}>
          Activity
        </Tab>
      </nav>

      <div className="ml-auto flex items-center gap-4">
        {path === "/console" && (
          <button
            type="button"
            onClick={openGuide}
            className="rounded-lg px-2.5 py-1.5 text-[13px] text-dim hover:bg-raised hover:text-text"
          >
            How it works
          </button>
        )}
        <span aria-hidden="true" className="h-5 w-px bg-line" />
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex h-7 w-7 items-center justify-center rounded-full bg-raised text-[11px] font-semibold text-dim"
          >
            {SITE.operator
              .split(" ")
              .map((w) => w[0])
              .join("")}
          </span>
          <span className="hidden text-[13px] leading-tight sm:block">
            <span className="block text-text">{SITE.operator}</span>
            <span className="block text-[11.5px] text-muted">
              {SITE.name} · {SITE.shift.from}–{SITE.shift.to}
            </span>
          </span>
        </div>
      </div>
    </header>
  );
}

/** A frame with a detection corner: the one shape the product is about. */
export function Logo() {
  return (
    <span
      aria-hidden="true"
      className="relative flex h-7 w-7 items-center justify-center rounded-lg bg-text"
    >
      <span className="relative block h-3.5 w-3.5 rounded-[3px] border-[1.5px] border-white">
        <span className="absolute -top-[1.5px] -left-[1.5px] h-2 w-2 rounded-tl-[3px] border-t-2 border-l-2 border-hud" />
      </span>
    </span>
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
      className={`flex items-center rounded-lg px-3 py-1.5 text-[13.5px] ${
        current
          ? "bg-raised font-medium text-text"
          : "text-dim hover:bg-raised/70 hover:text-text"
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
    <footer className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1 border-t border-line bg-surface px-5 py-2 text-[12px] text-muted">
      <span>Prototype · fictional site, illustrative camera frames</span>
      <Link href="/states" className="hover:text-text">
        All screen states
      </Link>
      <Link href="/" className="hover:text-text">
        Project overview
      </Link>
      <a href="https://www.uxkaka.com" className="ml-auto hover:text-text">
        Karunakar Kadari · Portfolio
      </a>
    </footer>
  );
}
