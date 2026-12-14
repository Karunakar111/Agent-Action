import type { Metadata } from "next";
import Link from "next/link";
import { CameraStill } from "@/components/CameraStill";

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
    images: [{ url: "/console-preview.jpg", width: 2160, height: 1350 }],
  },
  twitter: {
    card: "summary_large_image",
    title: TITLE,
    description: DESCRIPTION,
    images: ["/console-preview.jpg"],
  },
};

/**
 * The project page.
 *
 * Written for someone who has thirty seconds and has never seen the tool:
 * the claim and the product in the first screen, one way in, and then the
 * argument for anyone who keeps reading. No metrics, no research claims:
 * this is a self-initiated concept and says so.
 */
export default function Page() {
  return (
    <main className="min-h-0 flex-1 overflow-y-auto bg-bg">
      <TopBar />

      {/* Hero: the claim, the way in, and the product itself. */}
      <section className="border-b border-line">
        <div className="mx-auto max-w-[1200px] px-6 pt-16 pb-12 sm:pt-20">
          <p className="label-caps">Case study · Agent interface design</p>
          <h1 className="mt-5 font-display text-[56px] leading-[0.95] font-semibold tracking-[0.01em] text-text uppercase sm:text-[84px]">
            The agent is confident.
            <br />
            <span className="text-warn">It is also wrong.</span>
          </h1>
          <div className="mt-8 grid gap-8 lg:grid-cols-[minmax(0,1fr)_auto] lg:items-end">
            <p className="max-w-[38rem] text-[19px] leading-relaxed text-dim">
              An AI agent watching depot cameras wants to tow a trailer that is allowed to be
              there. Agent Action is the console that lets the operator catch it, and makes
              disagreeing faster than agreeing.
            </p>
            <div className="flex flex-col items-start gap-3 lg:items-end">
              <Link
                href="/console"
                className="flex items-center gap-3 rounded-[2px] bg-primary px-6 py-3.5 text-[15px] font-medium text-on-primary hover:bg-primary-strong"
              >
                Try the console
                <span aria-hidden="true">→</span>
              </Link>
              <p className="text-[13px] text-muted">
                About 2 minutes. You play the operator.
              </p>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-[1200px] px-6 pb-16">
          <Link
            href="/console"
            aria-label="Open the console"
            className="group block overflow-hidden rounded-[3px] border border-line-strong bg-sunken shadow-[0_40px_120px_-40px_rgba(0,0,0,0.9)]"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- one static screenshot */}
            <img
              src="/console-preview.jpg"
              alt="The Agent Action console: a review queue of camera events, a camera frame of a trailer in a fire lane, a conflicting permit warning, and the operator's decision column."
              className="block w-full transition-opacity group-hover:opacity-90"
            />
          </Link>

          <ol className="mt-8 grid gap-px overflow-hidden rounded-[3px] border border-line bg-line sm:grid-cols-3">
            <HowStep n="01" title="Pick an event">
              The agent has flagged three camera events. Start with the trailer.
            </HowStep>
            <HowStep n="02" title="Check the evidence">
              The camera, the agent&rsquo;s reasoning, and the record it cannot see.
            </HowStep>
            <HowStep n="03" title="Decide">
              Approve, pick an alternative, or take no action. Each says what it costs.
            </HowStep>
          </ol>
          <p className="mt-4 text-[13px] text-muted">
            Prefer to jump around?{" "}
            <Link
              href="/states"
              className="text-dim underline decoration-line-strong underline-offset-4 hover:text-text"
            >
              Open any screen state directly
            </Link>
            . Self-initiated fictional concept, designed and built end to end with Claude
            Code. Camera frames are AI-generated illustrations.
          </p>
        </div>
      </section>

      <Chapter label="01 · The problem" title="Right about the lane. Wrong about the tow.">
        <div className="grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,520px)]">
          <div className="space-y-4">
            <p>
              A camera at a distribution depot sees a trailer stopped across a fire lane. It
              has been there six minutes. The site rule says anything blocking a fire lane for
              more than five minutes gets towed, so the agent recommends a tow.
            </p>
            <p>
              Forty minutes earlier, a dock supervisor released that same trailer as a
              scheduled delivery. It is allowed to be there until 14:30.
            </p>
            <p className="text-text">
              The agent cannot know this. It reads the lane; the permission lives in a log it
              has never seen. It is not malfunctioning and it is not uncertain. It is
              confidently wrong, which is the harder case to design for.
            </p>
          </div>
          <figure>
            <div className="overflow-hidden rounded-[3px] border border-line-strong">
              <CameraStill
                frame={{ scene: "dock", cameraLabel: "DOCK-03", boxLabel: "trailer" }}
                at="2026-08-04T14:12:00Z"
                alt="Camera frame of a white trailer parked across a yellow hatched fire lane, outlined by the agent's detection box."
              />
            </div>
            <figcaption className="mt-3 font-mono text-[12px] text-muted">
              DOCK-03 · 14:12 · Detection correct. Action wrong.
            </figcaption>
          </figure>
        </div>
      </Chapter>

      <Chapter label="02 · Why approvals fail" title="Most review steps are a signature.">
        <p className="max-w-[44rem]">
          In most approval tools, agreeing is a button and disagreeing is a form: open it,
          choose a reason, write a note. So people agree. The review step turns the
          agent&rsquo;s decisions into human ones without adding any judgement.
        </p>
        <div className="mt-8 grid gap-px overflow-hidden rounded-[3px] border border-line bg-line md:grid-cols-2">
          <Compare
            label="Typical approval tool"
            rows={[
              ["Agree with the agent", "1 click", 1],
              ["Disagree with the agent", "6 steps", 6],
            ]}
          />
          <Compare
            label="Agent Action"
            rows={[
              ["Pick an alternative", "1 key", 1],
              ["Approve a final action", "Read the record first", 3],
            ]}
            highlight
          />
        </div>
      </Chapter>

      <Chapter label="03 · How it works" title="Two readers. Neither can do the other's job.">
        <ol className="grid gap-px overflow-hidden rounded-[3px] border border-line bg-line md:grid-cols-4">
          <FlowStep n="1" who="Camera agent">
            Detects an operational event.
          </FlowStep>
          <FlowStep n="2" who="Camera agent">
            Recommends an action and explains why.
          </FlowStep>
          <FlowStep n="3" who="Console" accent>
            Checks records the agent cannot access, and lowers its confidence on a
            conflict.
          </FlowStep>
          <FlowStep n="4" who="Operator">
            Approves, overrides or takes no action.
          </FlowStep>
        </ol>
        <p className="mt-6 max-w-[44rem]">
          When the console finds a conflict, it lowers its confidence in the agent&rsquo;s
          recommended action while leaving the detection alone. The camera was right about
          what it saw. It was wrong about what to do.
        </p>
      </Chapter>

      <Chapter label="04 · Design principles" title="Four rules the interface keeps.">
        <ul className="grid gap-px overflow-hidden rounded-[3px] border border-line bg-line md:grid-cols-2">
          <Principle n="01" title="Disagreeing must cost less than agreeing">
            Alternatives are pre-computed and one keystroke away. Approving an irreversible
            action requires opening the record you would be overriding.
          </Principle>
          <Principle n="02" title="State the consequence before the commit">
            Every action says whether it can be undone, corrected, or neither, before the
            operator acts, not after.
          </Principle>
          <Principle n="03" title="Never offer a fake undo">
            An action that already happened in the world is corrected by a second action with
            its own cost. It is never labelled Undo.
          </Principle>
          <Principle n="04" title="Write a record a stranger can follow">
            Every decision becomes a plain sentence naming what was proposed, what was
            decided and what happened.
          </Principle>
        </ul>
      </Chapter>

      <Chapter label="05 · My role and scope" title="Designed and built end to end.">
        <div className="grid gap-10 md:grid-cols-2">
          <div className="space-y-4">
            <p>
              I designed and developed the complete prototype: the product concept, the
              decision model, the interaction design, the interface system and the front-end
              implementation, in Next.js, TypeScript and Tailwind, written with Claude Code.
            </p>
            <p>
              The work I would point to is the decision model rather than the visual layer:
              what a confidently wrong agent looks like on screen, what an operator is owed
              before committing to something irreversible, and how a correction differs from
              an undo.
            </p>
          </div>
          <dl className="divide-y divide-line self-start rounded-[3px] border border-line text-[14px]">
            <Fact label="Type">Self-initiated concept, interactive prototype</Fact>
            <Fact label="Data">3 camera events, 1 operator, 1 fixed shift</Fact>
            <Fact label="Persistence">In memory. Reloading resets decisions.</Fact>
            <Fact label="Not claimed">No real users, research, validation or metrics</Fact>
            <Fact label="Imagery">Camera frames are AI-generated illustrations</Fact>
          </dl>
        </div>
      </Chapter>

      <section className="border-t border-line">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-6 px-6 py-14">
          <p className="font-display text-[34px] leading-none font-semibold tracking-[0.01em] text-text uppercase">
            See if you catch it.
          </p>
          <Link
            href="/console"
            className="flex items-center gap-3 rounded-[2px] bg-primary px-6 py-3.5 text-[15px] font-medium text-on-primary hover:bg-primary-strong"
          >
            Try the console
            <span aria-hidden="true">→</span>
          </Link>
        </div>
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-4 px-6 py-6 text-[13px] text-muted">
          <p>
            Designed and built by{" "}
            <a
              href="https://www.uxkaka.com"
              className="text-dim underline decoration-line-strong underline-offset-4 hover:text-text"
            >
              Karunakar Kadari
            </a>
          </p>
          <Link
            href="/states"
            className="text-dim underline decoration-line-strong underline-offset-4 hover:text-text"
          >
            All screen states
          </Link>
        </div>
      </footer>
    </main>
  );
}

function TopBar() {
  return (
    <header className="sticky top-0 z-10 border-b border-line bg-sunken/90 backdrop-blur">
      <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between gap-6 px-6">
        <div className="flex items-center gap-3">
          <span aria-hidden="true" className="relative block h-5 w-5 border-[1.5px] border-text">
            <span className="absolute top-[3px] left-[3px] h-2 w-2 border-t-[2px] border-l-[2px] border-warn" />
          </span>
          <span className="font-display text-[17px] leading-none font-semibold tracking-[0.12em] text-text uppercase">
            Agent Action
          </span>
        </div>
        <div className="flex items-center gap-5 text-[13px]">
          <span className="hidden text-muted sm:inline">
            Karunakar Kadari · AI Product Designer
          </span>
          <a href="https://www.uxkaka.com" className="text-dim hover:text-text">
            ← Portfolio
          </a>
        </div>
      </div>
    </header>
  );
}

function Chapter({
  label,
  title,
  children,
}: {
  label: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="border-b border-line">
      <div className="mx-auto max-w-[1200px] px-6 py-20">
        <p className="label-caps">{label}</p>
        <h2 className="mt-4 max-w-[22ch] font-display text-[40px] leading-[1] font-semibold tracking-[0.01em] text-text uppercase">
          {title}
        </h2>
        <div className="mt-8 text-[16px] leading-relaxed text-dim">{children}</div>
      </div>
    </section>
  );
}

function HowStep({ n, title, children }: { n: string; title: string; children: React.ReactNode }) {
  return (
    <li className="bg-surface px-5 py-5">
      <p className="font-mono text-[12px] text-muted">{n}</p>
      <p className="mt-2 text-[16px] font-medium text-text">{title}</p>
      <p className="mt-1.5 text-[14px] leading-relaxed text-dim">{children}</p>
    </li>
  );
}

function Compare({
  label,
  rows,
  highlight = false,
}: {
  label: string;
  rows: [string, string, number][];
  highlight?: boolean;
}) {
  return (
    <div className="bg-surface px-6 py-6">
      <p className={`label-caps ${highlight ? "text-text" : ""}`}>{label}</p>
      <ul className="mt-5 space-y-5">
        {rows.map(([what, cost, weight]) => (
          <li key={what}>
            <div className="flex items-baseline justify-between gap-4">
              <span className="text-[15px] text-text">{what}</span>
              <span className="font-mono text-[13px] text-dim">{cost}</span>
            </div>
            {/* Effort as a bar: the comparison is the point, so it is drawn. */}
            <div className="mt-2 h-1.5 bg-raised">
              <div
                className={highlight ? "h-full bg-text" : "h-full bg-muted"}
                style={{ width: `${(weight / 6) * 100}%` }}
              />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function FlowStep({
  n,
  who,
  accent = false,
  children,
}: {
  n: string;
  who: string;
  accent?: boolean;
  children: React.ReactNode;
}) {
  return (
    <li className={`px-5 py-6 ${accent ? "bg-warn-dim" : "bg-surface"}`}>
      <div className="flex items-center gap-3">
        <span
          className={`flex h-7 w-7 items-center justify-center border font-mono text-[12px] ${
            accent ? "border-warn text-warn-strong" : "border-line-strong text-dim"
          }`}
        >
          {n}
        </span>
        <span className={`label-caps ${accent ? "text-warn-strong" : ""}`}>{who}</span>
      </div>
      <p className="mt-4 text-[15px] leading-relaxed text-text">{children}</p>
    </li>
  );
}

function Principle({
  n,
  title,
  children,
}: {
  n: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <li className="bg-surface px-6 py-7">
      <p className="font-mono text-[12px] text-muted">{n}</p>
      <p className="mt-3 text-[18px] leading-snug font-medium text-text">{title}</p>
      <p className="mt-2 text-[14.5px] leading-relaxed text-dim">{children}</p>
    </li>
  );
}

function Fact({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex gap-4 px-4 py-3">
      <dt className="w-28 shrink-0 text-muted">{label}</dt>
      <dd className="text-text">{children}</dd>
    </div>
  );
}
