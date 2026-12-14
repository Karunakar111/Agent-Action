"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useConsole } from "./ConsoleProvider";
import { SITE } from "@/lib/site";

/**
 * The application shell: a left sidebar for the product's sections and a
 * top bar for search and status. The standard layout of an operations tool
 * (Linear, Sentinel, Verkada Command), so a reviewer knows where things are
 * before reading anything.
 */

type NavItem = { href: string; label: string; icon: React.ReactNode; badge?: number };

export function Sidebar() {
  const path = usePathname();
  const { waiting, openGuide } = useConsole();

  const main: NavItem[] = [
    { href: "/overview", label: "Overview", icon: <IconOverview /> },
    { href: "/console", label: "Inbox", icon: <IconInbox />, badge: Math.max(waiting, 0) },
    { href: "/auto", label: "Auto-handled", icon: <IconBolt /> },
    { href: "/cameras", label: "Cameras", icon: <IconCamera /> },
    { href: "/trail", label: "Activity log", icon: <IconLog /> },
  ];
  const settings: NavItem[] = [{ href: "/policies", label: "Policies", icon: <IconSliders /> }];

  return (
    <aside
      aria-label="Main navigation"
      className="hidden w-[232px] shrink-0 flex-col border-r border-line bg-sunken lg:flex"
    >
      <Link
        href="/"
        className="flex h-14 shrink-0 items-center gap-2.5 border-b border-line px-4"
        aria-label="Agent Action, project overview"
      >
        <Logo />
        <span className="min-w-0">
          <span className="block text-[14px] leading-tight font-semibold text-text">
            Agent Action
          </span>
          <span className="block truncate text-[11.5px] leading-tight text-muted">
            {SITE.name}
          </span>
        </span>
      </Link>

      <nav className="flex-1 overflow-y-auto px-2.5 py-3">
        <ul className="space-y-0.5">
          {main.map((item) => (
            <NavLink key={item.href} item={item} current={path === item.href} />
          ))}
        </ul>
        <p className="mt-6 mb-1.5 px-2.5 text-[11.5px] font-medium text-muted">Settings</p>
        <ul className="space-y-0.5">
          {settings.map((item) => (
            <NavLink key={item.href} item={item} current={path === item.href} />
          ))}
        </ul>
      </nav>

      <div className="shrink-0 border-t border-line px-2.5 py-3">
        <p className="mb-1.5 px-2.5 text-[11.5px] font-medium text-muted">This prototype</p>
        <ul className="space-y-0.5 text-[13px]">
          {path === "/console" && (
            <li>
              <button
                type="button"
                onClick={openGuide}
                className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-left text-dim hover:bg-raised hover:text-text"
              >
                <IconHelp />
                How it works
              </button>
            </li>
          )}
          <li>
            <Link
              href="/states"
              className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-dim hover:bg-raised hover:text-text"
            >
              <IconGrid />
              All screen states
            </Link>
          </li>
          <li>
            <Link
              href="/case-study"
              className="flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-dim hover:bg-raised hover:text-text"
            >
              <IconDoc />
              Case study
            </Link>
          </li>
        </ul>
        <div className="mt-3 flex items-center gap-2.5 rounded-lg px-2.5 py-2">
          <Avatar />
          <span className="min-w-0 text-[12.5px] leading-tight">
            <span className="block truncate font-medium text-text">{SITE.operator}</span>
            <span className="block text-muted">
              Shift {SITE.shift.from}–{SITE.shift.to}
            </span>
          </span>
        </div>
      </div>
    </aside>
  );
}

function NavLink({ item, current }: { item: NavItem; current: boolean }) {
  return (
    <li>
      <Link
        href={item.href}
        aria-current={current ? "page" : undefined}
        className={`flex items-center gap-2.5 rounded-lg px-2.5 py-1.5 text-[13.5px] ${
          current
            ? "bg-surface font-medium text-text shadow-[0_0_0_1px_var(--color-line)]"
            : "text-dim hover:bg-raised hover:text-text"
        }`}
      >
        <span className={current ? "text-text" : "text-muted"}>{item.icon}</span>
        {item.label}
        {!!item.badge && (
          <span className="ml-auto rounded-full bg-text px-1.5 py-0.5 text-[11px] leading-none font-medium text-on-primary">
            {item.badge}
          </span>
        )}
      </Link>
    </li>
  );
}

const TITLES: Record<string, string> = {
  "/overview": "Overview",
  "/console": "Inbox",
  "/auto": "Auto-handled",
  "/cameras": "Cameras",
  "/trail": "Activity log",
  "/policies": "Policies",
  "/states": "All screen states",
};

/**
 * Search across the shift's events by plate, zone or camera. Enter opens
 * the first match in the inbox, the way a command bar would.
 */
export function Topbar() {
  const path = usePathname();
  const router = useRouter();
  const { rail, openAt } = useConsole();
  const [q, setQ] = useState("");
  const [open, setOpen] = useState(false);

  const matches = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return [];
    return rail
      .filter(({ event }) =>
        [event.plate, event.zone, event.camera, event.detection.summary]
          .join(" ")
          .toLowerCase()
          .includes(s),
      )
      .slice(0, 5);
  }, [q, rail]);

  function go(id: string) {
    openAt(id);
    setQ("");
    setOpen(false);
    if (path !== "/console") router.push("/console");
  }

  return (
    <header className="flex h-14 shrink-0 items-center gap-4 border-b border-line bg-surface px-5">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-[13.5px]">
        <span className="text-muted">{SITE.name}</span>
        <span aria-hidden="true" className="text-line-strong">/</span>
        <h1 className="font-medium text-text">{TITLES[path] ?? "Agent Action"}</h1>
      </nav>

      <div className="relative ml-auto w-full max-w-[340px]">
        <label htmlFor="global-search" className="sr-only">
          Search events
        </label>
        <span aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 -translate-y-1/2 text-muted">
          <IconSearch />
        </span>
        <input
          id="global-search"
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onBlur={() => setTimeout(() => setOpen(false), 120)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && matches[0]) go(matches[0].event.id);
            if (e.key === "Escape") (e.target as HTMLInputElement).blur();
          }}
          placeholder="Search plates, zones, cameras"
          className="h-9 w-full rounded-lg border border-line bg-sunken pr-3 pl-9 text-[13px] text-text placeholder:text-muted focus:border-line-strong focus:bg-surface focus:outline-none"
        />
        {open && q.trim() && (
          <ul className="absolute top-11 right-0 left-0 z-30 overflow-hidden rounded-xl border border-line bg-surface py-1 shadow-lg">
            {matches.length === 0 ? (
              <li className="px-3 py-2.5 text-[13px] text-muted">No events match “{q}”.</li>
            ) : (
              matches.map(({ event, done }) => (
                <li key={event.id}>
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() => go(event.id)}
                    className="flex w-full items-center gap-3 px-3 py-2 text-left hover:bg-raised"
                  >
                    <span className="text-[13px] font-medium text-text">
                      {event.plate === "—" ? event.zone : event.plate}
                    </span>
                    <span className="truncate text-[12.5px] text-muted">
                      {event.detection.summary}
                    </span>
                    {done && <span className="ml-auto text-[11.5px] text-muted">Done</span>}
                  </button>
                </li>
              ))
            )}
          </ul>
        )}
      </div>

      <div className="hidden items-center gap-2 rounded-full border border-line px-2.5 py-1 text-[12px] text-dim md:flex">
        <span aria-hidden="true" className="rec-dot h-1.5 w-1.5 rounded-full bg-[#16a34a]" />
        {SITE.cameras} cameras live
      </div>
    </header>
  );
}

export function Avatar() {
  return (
    <span
      aria-hidden="true"
      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-raised text-[11px] font-semibold text-dim"
    >
      {SITE.operator
        .split(" ")
        .map((w) => w[0])
        .join("")}
    </span>
  );
}

/** A frame with a detection corner: the one shape the product is about. */
export function Logo() {
  return (
    <span
      aria-hidden="true"
      className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-text"
    >
      <span className="relative block h-3.5 w-3.5 rounded-[3px] border-[1.5px] border-white">
        <span className="absolute -top-[1.5px] -left-[1.5px] h-2 w-2 rounded-tl-[3px] border-t-2 border-l-2 border-hud" />
      </span>
    </span>
  );
}

/* Icons: 16px, one stroke weight, drawn for this product. */
function Svg({ children }: { children: React.ReactNode }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 16 16"
      className="h-4 w-4 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}
export function IconOverview() {
  return (
    <Svg>
      <rect x="2" y="2" width="5" height="6" rx="1" />
      <rect x="9" y="2" width="5" height="3.5" rx="1" />
      <rect x="9" y="7.5" width="5" height="6.5" rx="1" />
      <rect x="2" y="10" width="5" height="4" rx="1" />
    </Svg>
  );
}
export function IconInbox() {
  return (
    <Svg>
      <path d="M2 9.5 3.6 3h8.8L14 9.5V13H2z" />
      <path d="M2 9.5h3.5l1 1.5h3l1-1.5H14" />
    </Svg>
  );
}
export function IconBolt() {
  return (
    <Svg>
      <path d="M9 1.8 3.5 9h4L7 14.2 12.5 7h-4z" />
    </Svg>
  );
}
export function IconCamera() {
  return (
    <Svg>
      <rect x="1.8" y="4" width="9" height="8" rx="1.5" />
      <path d="m10.8 7 3.4-2v6l-3.4-2" />
    </Svg>
  );
}
export function IconLog() {
  return (
    <Svg>
      <path d="M5.5 4h8M5.5 8h8M5.5 12h8" />
      <circle cx="2.6" cy="4" r=".6" />
      <circle cx="2.6" cy="8" r=".6" />
      <circle cx="2.6" cy="12" r=".6" />
    </Svg>
  );
}
export function IconSliders() {
  return (
    <Svg>
      <path d="M2 4.5h7M12 4.5h2M2 11.5h2M7 11.5h7" />
      <circle cx="10.5" cy="4.5" r="1.5" />
      <circle cx="5.5" cy="11.5" r="1.5" />
    </Svg>
  );
}
function IconHelp() {
  return (
    <Svg>
      <circle cx="8" cy="8" r="6" />
      <path d="M6.3 6.3a1.8 1.8 0 1 1 2.4 1.7c-.5.2-.7.6-.7 1.1v.4" />
      <path d="M8 11.4v.2" />
    </Svg>
  );
}
function IconGrid() {
  return (
    <Svg>
      <rect x="2" y="2" width="5" height="5" rx="1" />
      <rect x="9" y="2" width="5" height="5" rx="1" />
      <rect x="2" y="9" width="5" height="5" rx="1" />
      <rect x="9" y="9" width="5" height="5" rx="1" />
    </Svg>
  );
}
function IconDoc() {
  return (
    <Svg>
      <path d="M4 1.8h5.5L12 4.3v9.9H4z" />
      <path d="M6 7h4M6 9.5h4M6 12h2.5" />
    </Svg>
  );
}
function IconSearch() {
  return (
    <Svg>
      <circle cx="7" cy="7" r="4.5" />
      <path d="m10.5 10.5 3 3" />
    </Svg>
  );
}
