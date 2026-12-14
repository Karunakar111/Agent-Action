import Link from "next/link";
import { Logo } from "./AppHeader";

/** The top bar for the project pages (/ and /case-study), not the console. */
export function SiteNav() {
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-surface/85 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-6 px-6">
        <Link href="/" className="flex items-center gap-2.5">
          <Logo />
          <span className="text-[15px] font-semibold tracking-[-0.01em] text-text">
            Agent Action
          </span>
        </Link>
        <nav aria-label="Project" className="flex items-center gap-1 text-[13.5px]">
          <Link href="/case-study" className="rounded-lg px-3 py-1.5 text-dim hover:bg-raised hover:text-text">
            Case study
          </Link>
          <a
            href="https://www.uxkaka.com"
            className="rounded-lg px-3 py-1.5 text-dim hover:bg-raised hover:text-text"
          >
            Portfolio
          </a>
          <Link
            href="/console"
            className="ml-2 rounded-lg bg-primary px-3.5 py-1.5 font-medium text-on-primary hover:bg-primary-strong"
          >
            Try the console
          </Link>
        </nav>
      </div>
    </header>
  );
}
