import type { Metadata } from "next";
import Link from "next/link";
import { NOT_BUILT, STATES } from "@/lib/states";
import type { ConsoleState } from "@/lib/states";

export const metadata: Metadata = {
  title: "Agent console — states",
  description: "Every state in the console, each one loadable by URL.",
};

/**
 * An index, not a landing page. It exists so a state can be linked to and
 * returned to rather than described — including by someone who was not here
 * when it was built.
 */
export default function Page() {
  return (
    <main className="mx-auto w-full max-w-[52rem] px-8 py-10">
      <header className="border-b border-line pb-4">
        <h1 className="text-sm uppercase tracking-[0.18em] text-dim">States</h1>
        <p className="mt-3 text-sm leading-relaxed text-dim">
          Every screen in the console. Each link loads the app directly into that
          state.{" "}
          <Link
            href="/console"
            className="underline decoration-line-strong underline-offset-4 hover:text-text"
          >
            Queue
          </Link>{" "}
          ·{" "}
          <Link
            href="/trail"
            className="underline decoration-line-strong underline-offset-4 hover:text-text"
          >
            Trail
          </Link>
        </p>
      </header>

      <ol className="mt-2">
        {STATES.map((state) => (
          <Row key={state.name} state={state} />
        ))}
      </ol>

      <h2 className="mt-10 border-b border-line pb-2 text-sm uppercase tracking-[0.18em] text-dim">
        Not built
      </h2>
      <p className="mt-3 text-xs leading-relaxed text-faint">
        Named in the console&rsquo;s own copy, with no screen behind them yet.
      </p>
      <ol className="mt-2">
        {NOT_BUILT.map((state) => (
          <Row key={state.name} state={state} />
        ))}
      </ol>
    </main>
  );
}

function Row({ state }: { state: ConsoleState }) {
  return (
    <li className="border-b border-line py-4">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        {state.href ? (
          <Link
            href={state.href}
            className="text-[15px] text-text underline decoration-line-strong underline-offset-4 hover:decoration-agree"
          >
            {state.name}
          </Link>
        ) : (
          <span className="text-[15px] text-dim">{state.name}</span>
        )}
        {state.href ? (
          <code className="font-mono text-xs text-faint">{state.href}</code>
        ) : (
          <span className="font-mono text-xs uppercase tracking-wider text-faint">
            not built
          </span>
        )}
      </div>
      <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-dim">
        {state.description}
      </p>
      {state.note && (
        <p className="mt-1 max-w-2xl text-xs leading-relaxed text-faint">{state.note}</p>
      )}
    </li>
  );
}
