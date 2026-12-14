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
      className="hidden w-[188px] shrink-0 flex-col border-r border-line bg-sunken lg:flex"
    >
      <Group title="Console">
        <Item href="/console" current={path === "/console"} icon={<QueueIcon />}>
          Review queue
          {waiting > 0 && (
            <span className="ml-auto bg-text px-1.5 py-0.5 font-mono text-[11px] leading-none font-medium text-on-primary">
              {waiting}
            </span>
          )}
        </Item>
        <Item href="/trail" current={path === "/trail"} icon={<LogIcon />}>
          Activity
          <kbd className="keycap ml-auto">t</kbd>
        </Item>
      </Group>

      <Group title="About this prototype">
        {path === "/console" && (
          <li>
            <button
              type="button"
              onClick={openGuide}
              className="flex w-full items-center gap-2.5 border-l-2 border-l-transparent px-3 py-2 text-left text-[13px] text-dim hover:bg-raised/60 hover:text-text"
            >
              <HelpIcon />
              How to use
              <kbd className="keycap ml-auto">?</kbd>
            </button>
          </li>
        )}
        <Item href="/states" current={path === "/states"} icon={<GridIcon />}>
          All screen states
        </Item>
        <Item href="/" current={false} icon={<DocIcon />}>
          Project overview
        </Item>
      </Group>

      <div className="mt-auto border-t border-line px-4 py-3.5">
        <a href="https://www.uxkaka.com" className="text-[12px] text-muted hover:text-text">
          ← Back to portfolio
        </a>
      </div>
    </nav>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="pt-5">
      <h2 className="label-caps px-4 pb-2">{title}</h2>
      <ul>{children}</ul>
    </div>
  );
}

function Item({
  href,
  current,
  icon,
  children,
}: {
  href: string;
  current: boolean;
  icon: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <li>
      <Link
        href={href}
        aria-current={current ? "page" : undefined}
        className={`flex items-center gap-2.5 border-l-2 px-3 py-2 text-[13px] ${
          current
            ? "border-l-text bg-raised font-medium text-text"
            : "border-l-transparent text-dim hover:bg-raised/60 hover:text-text"
        }`}
      >
        {icon}
        {children}
      </Link>
    </li>
  );
}

/* Icons: 16px, one stroke weight, drawn for this nav rather than imported. */
function Svg({ children }: { children: React.ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="h-4 w-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
    >
      {children}
    </svg>
  );
}
function QueueIcon() {
  return (
    <Svg>
      <rect x="2" y="2.5" width="12" height="3" />
      <rect x="2" y="7" width="12" height="3" />
      <path d="M2 12.5h7" />
    </Svg>
  );
}
function LogIcon() {
  return (
    <Svg>
      <path d="M3 3h10M3 6.5h10M3 10h6M3 13.5h8" />
    </Svg>
  );
}
function HelpIcon() {
  return (
    <Svg>
      <circle cx="8" cy="8" r="6" />
      <path d="M6.3 6.3a1.8 1.8 0 1 1 2.4 1.7c-.5.2-.7.6-.7 1.1v.4" />
      <path d="M8 11.4v.2" />
    </Svg>
  );
}
function GridIcon() {
  return (
    <Svg>
      <rect x="2" y="2" width="5" height="5" />
      <rect x="9" y="2" width="5" height="5" />
      <rect x="2" y="9" width="5" height="5" />
      <rect x="9" y="9" width="5" height="5" />
    </Svg>
  );
}
function DocIcon() {
  return (
    <Svg>
      <path d="M4 1.8h5.5L12 4.3v9.9H4z" />
      <path d="M6 7h4M6 9.5h4M6 12h2.5" />
    </Svg>
  );
}
