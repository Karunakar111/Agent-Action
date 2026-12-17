import type { Metadata } from "next";
import Link from "next/link";

const TITLE = "Agent Action — human oversight for autonomous operations";
const DESCRIPTION =
  "A human-in-the-loop console where an AI agent monitors camera events and recommends operational actions. The operator reviews the evidence, understands the consequences and makes the final decision. Self-initiated concept by Karunakar Kadari.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  authors: [{ name: "Karunakar Kadari", url: "https://www.uxkaka.com" }],
  creator: "Karunakar Kadari",
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    type: "website",
    siteName: "Agent Action",
    url: "https://agent-action.vercel.app/",
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
  },
};

/**
 * The project page.
 *
 * Written for someone who has thirty seconds and has never seen the tool:
 * the problem as a story, why the usual answer fails, what this does
 * instead, and then the way in. No metrics, no research claims — this is a
 * self-initiated concept and says so.
 */
export default function Page() {
  return (
    <main className="min-h-0 flex-1 overflow-y-auto">
      <div className="mx-auto w-full max-w-[42rem] px-6 py-12 sm:py-16">
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-line pb-5">
          <div>
            <p className="text-[15px] font-medium text-text">Karunakar Kadari</p>
            <p className="text-[13px] text-muted">AI Product Designer</p>
          </div>
          <a
            href="https://www.uxkaka.com"
            className="text-[13px] text-dim underline decoration-line-strong underline-offset-4 hover:text-text"
          >
            Back to portfolio
          </a>
        </div>

        <h1 className="mt-9 text-[32px] leading-[1.1] font-medium tracking-[-0.02em] text-text">
          Agent Action
        </h1>
        <p className="mt-2 text-[18px] leading-snug text-dim">
          Human oversight for autonomous operations
        </p>
        <p className="mt-5 text-[16px] leading-relaxed text-dim">
          An AI agent monitors camera events and recommends what to do. The operator
          reviews the evidence, understands the consequences and makes the final decision.
        </p>

        <p className="mt-5 rounded-[6px] border border-line bg-surface px-4 py-3 text-[13px] leading-relaxed text-muted">
          Self-initiated fictional concept. Designed and developed end-to-end using Claude
          Code. The depot, cameras, dock schedule and decisions are fixtures. There is no live
          camera feed, no database and no real operation behind it.
        </p>

        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href="/console?event=evt-2291"
            className="rounded-[4px] bg-primary px-4 py-2.5 text-[14px] font-medium text-white hover:bg-primary-strong"
          >
            Launch the prototype
          </Link>
          <Link
            href="/states"
            className="rounded-[4px] border border-line-strong bg-raised px-4 py-2.5 text-[14px] text-text hover:border-primary"
          >
            Explore the decision model
          </Link>
        </div>

        <Section title="The problem">
          <p>
            A camera at a distribution depot sees a trailer waiting in Loading Zone C. It
            has been there six minutes. The site rule is that a vehicle left there for more
            than five minutes is towed, unless the dock office has scheduled a delivery, so
            the agent recommends a tow.
          </p>
          <p>
            At 13:50 the dock office booked that trailer into its dock schedule as a
            scheduled delivery, exception D-4471, valid until 14:30.
          </p>
          <p>
            The agent cannot know this. It watches cameras; the booking lives in the dock
            schedule, a separate system it has no access to. It is not malfunctioning and it is not uncertain. It is
            confidently wrong, which is the harder case to design for.
          </p>
        </Section>

        <Section title="Why ordinary approval workflows fail">
          <p>
            In most approval tools, agreeing takes one click and disagreeing takes six.
            Agreeing is a button; disagreeing means opening a form, choosing a reason and
            writing a note.
          </p>
          <p>
            So people agree. The review step becomes a rubber stamp that turns the
            agent&rsquo;s decisions into human ones without adding any judgement. An
            oversight tool where the cheap path is agreement is not oversight. It is a
            signature.
          </p>
        </Section>

        <Section title="How Agent Action works">
          <ol className="space-y-3">
            <Step n="1">The camera agent detects an operational event.</Step>
            <Step n="2">The agent recommends an action and explains its reasoning.</Step>
            <Step n="3">The console reads the dock schedule, which the agent cannot access, at the moment of the decision.</Step>
            <Step n="4">The operator approves, overrides or rejects.</Step>
          </ol>
          <p className="pt-1">
            When the console finds a conflict, it lowers its confidence in the
            agent&rsquo;s recommended action while leaving the detection alone. The camera
            was right about what it saw. It was wrong about what to do.
          </p>
        </Section>

        <Section title="Design principles">
          <ul className="space-y-3">
            <Bullet title="Disagreeing must cost less than agreeing">
              Alternatives are one keystroke away. A final action never runs from a single
              key: it needs a press and hold, and against the dock schedule it needs a reason
              and the plate typed out.
            </Bullet>
            <Bullet title="State the consequence before the commit">
              Every action says whether it can be undone, corrected, or neither — before
              the operator acts, not after.
            </Bullet>
            <Bullet title="Never offer a fake undo">
              An action that already happened in the world is corrected by a second action
              with its own cost. It is never labelled Undo.
            </Bullet>
            <Bullet title="Write a record a stranger can follow">
              Every decision becomes a plain sentence naming what was proposed, what was
              decided and what happened.
            </Bullet>
          </ul>
        </Section>

        <Section title="What I designed and built">
          <p>
            I designed and developed the complete prototype: the product concept, the
            decision model, the interaction design, the interface system and the front-end
            implementation. It is built with Next.js, TypeScript and Tailwind, and written
            with Claude Code.
          </p>
          <p>
            The work I would point to is the decision model rather than the visual layer —
            deciding what a confidently wrong agent looks like on screen, what an operator
            is owed before committing to something irreversible, and how a correction
            differs from an undo.
          </p>
        </Section>

        <Section title="Prototype scope">
          <p>
            This is an interactive prototype, not a product. There are three camera events,
            one operator and a fixed shift. Decisions are held in memory, so reloading the
            page resets them.
          </p>
          <p>
            There are no real users, no research study, no validation and no performance
            claims. Two downstream queues are named in the interface but deliberately not
            built; they are listed on the{" "}
            <Link
              href="/states"
              className="text-dim underline decoration-line-strong underline-offset-4 hover:text-text"
            >
              prototype state map
            </Link>
            .
          </p>
        </Section>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-x-6 gap-y-2 border-t border-line pt-5 text-[13px]">
          <p className="text-muted">
            Designed and built by{" "}
            <a
              href="https://www.uxkaka.com"
              className="text-dim underline decoration-line-strong underline-offset-4 hover:text-text"
            >
              Karunakar Kadari
            </a>
          </p>
          <Link
            href="/console?event=evt-2291"
            className="text-dim underline decoration-line-strong underline-offset-4 hover:text-text"
          >
            Launch the prototype
          </Link>
        </footer>
      </div>
    </main>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted">
        {title}
      </h2>
      <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-dim">{children}</div>
    </section>
  );
}

function Step({ n, children }: { n: string; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] border border-line-strong font-mono text-[11px] text-muted">
        {n}
      </span>
      <span>{children}</span>
    </li>
  );
}

function Bullet({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <li>
      <p className="text-[15px] text-text">{title}</p>
      <p className="mt-1 text-[14px] leading-relaxed text-dim">{children}</p>
    </li>
  );
}
