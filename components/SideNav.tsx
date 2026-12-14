"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useConsole } from "./ConsoleProvider";

/**
 * Where you are and where you can go, always on screen.
 *
 * Two groups, kept visibly apart: the console's own sections, which an
 * operator would use, and the prototype's documentation, which a reviewer
 * would. Mixing them is what made the old header hard to read.
 */
export function SideNav() {
  const path = usePathname();
  const { waiting, openGuide } = useConsole();

  return (
    <nav
      aria-label="Sections"
      className="hidden w-[200px] shrink-0 flex-col border-r border-line bg-sunken lg:flex"
    >
      <Group title="Console">
        <Item href="/console" current={path === "/console"}>
          Review queue
          {waiting > 0 && (
            <span className="ml-auto rounded-[4px] bg-raised px-1.5 py-0.5 font-mono text-[11px] text-dim">
              {waiting}
            </span>
          )}
        </Item>
        <Item href="/trail" current={path === "/trail"}>
          Activity
          <kbd className="ml-auto font-mono text-[11px] text-muted">t</kbd>
        </Item>
      </Group>

      <Group title="About this prototype">
        {path === "/console" && (
          <li>
            <button
              type="button"
              onClick={openGuide}
              className="flex w-full items-center rounded-[4px] px-2.5 py-1.5 text-left text-[13px] text-dim hover:bg-raised/60 hover:text-text"
            >
              How to use
              <kbd className="ml-auto font-mono text-[11px] text-muted">?</kbd>
            </button>
          </li>
        )}
        <Item href="/states" current={path === "/states"}>
          All screen states
        </Item>
        <Item href="/" current={false}>
          Project overview
        </Item>
      </Group>

      <div className="mt-auto border-t border-line px-3 py-3">
        <a
          href="https://www.uxkaka.com"
          className="text-[12px] text-muted underline decoration-line-strong underline-offset-2 hover:text-dim"
        >
          Back to portfolio
        </a>
      </div>
    </nav>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="px-2 pt-4">
      <h2 className="px-2.5 pb-1.5 text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
        {title}
      </h2>
      <ul className="space-y-0.5">{children}</ul>
    </div>
  );
}

function Item({
  href,
  current,
  children,
}: {
  href: string;
  current: boolean;
  children: React.ReactNode;
}) {
  return (
    <li>
      <Link
        href={href}
        aria-current={current ? "page" : undefined}
        className={`flex items-center rounded-[4px] px-2.5 py-1.5 text-[13px] ${
          current
            ? "bg-raised font-medium text-text shadow-[inset_2px_0_0_var(--color-primary)]"
            : "text-dim hover:bg-raised/60 hover:text-text"
        }`}
      >
        {children}
      </Link>
    </li>
  );
}
