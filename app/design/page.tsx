import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Behind the design, Agent Action",
  description:
    "The design thinking behind Agent Action: human oversight, independent verification, automation bias, reversibility and accountability.",
};

const SECTIONS: { title: string; body: string[] }[] = [
  {
    title: "Human oversight is a design problem, not a checkbox",
    body: [
      "An agent that recommends and a person who approves sounds safe. In practice, a review step that is quicker to accept than to question becomes a signature, not a judgement.",
      "So the console treats the person's decision as the product. Every recommendation arrives with what the camera saw, what the agent inferred, what it recommends and what was checked independently, kept apart and labelled, so the person can tell which part to doubt.",
    ],
  },
  {
    title: "Independent verification",
    body: [
      "The agent in this scenario is not broken. It saw the trailer correctly and applied the site rule correctly. What it could not see was the dock schedule, a separate system owned by the dock office.",
      "The console reads that schedule itself, at the moment of the decision, and shows the result beside the recommendation. It lowers its confidence in the action without touching what the camera saw. Decision history is shown as a pattern and never treated as evidence.",
    ],
  },
  {
    title: "Designing against automation bias, in both directions",
    body: [
      "Opening the conflicting record never moves focus to the irreversible action, and Enter never approves anything. A number key on a final action opens its step instead of committing it.",
      "The fix for over-trusting the agent is not to push the alternative instead. When the evidence disagrees, no option is promoted: options are ordered by what the evidence supports and by consequence, and each says what it matches or goes against.",
    ],
  },
  {
    title: "Reversibility is stated before the commit",
    body: [
      "Every action says whether it is reversible, correctable or final before it runs. A reversible action can be undone for ten seconds and nothing leaves the console until then. A correctable one has already happened and offers a follow-up action with its own cost, never a fake undo. A final one says plainly that it cannot be undone.",
      "Friction follows consequence. Going along with a booking is one step. Dispatching a tow against verified evidence needs a reason and the plate typed out, and the evidence is read again at the moment of dispatch.",
    ],
  },
  {
    title: "Time and evidence go stale",
    body: [
      "A booking that was valid when the trailer arrived can end while someone is reading. A booking that has ended does not prove the trailer is still there. The console judges evidence at decision time, asks for a fresh camera view before acting on a vehicle, and keeps arrival, detection, recommendation, latest frame, decision and execution times apart.",
    ],
  },
  {
    title: "Accountability: a record a stranger can follow",
    body: [
      "Each decision is written as a sentence: what the agent proposed and how confident it was, what the console verified and when, what the person decided and why, and what happened in the world. Honouring the booking records the booking itself as the supporting evidence; going against it records the reason.",
    ],
  },
];

export default function Page() {
  return (
    <div className="story min-h-0 flex-1 overflow-y-auto">
      <header className="mx-auto flex max-w-[1200px] items-baseline justify-between px-5 pt-5 text-[15px] sm:px-8 sm:pt-6">
        <Link href="/" className="font-medium">
          Agent Action
        </Link>
        <a href="https://www.uxkaka.com" className="story-link">
          Karunakar Kadari
        </a>
      </header>
      <main className="mx-auto max-w-[44rem] px-5 pt-10 pb-16 sm:pt-16">
        <h1 className="font-display text-[44px] leading-[1.02] tracking-[-0.012em] sm:text-[64px]">Behind the design</h1>
        <p className="mt-4 text-[19px] leading-[1.5] text-[var(--ink-2)]">
          What the prototype is built to show: how a person stays in charge of an AI agent that is
          confident and wrong.
        </p>
        {SECTIONS.map((s) => (
          <section key={s.title} className="mt-11">
            <h2 className="text-[22px] leading-snug font-medium">{s.title}</h2>
            <div className="mt-3 space-y-3 text-[17px] leading-[1.6] text-[var(--ink-2)]">
              {s.body.map((p) => (
                <p key={p.slice(0, 24)}>{p}</p>
              ))}
            </div>
          </section>
        ))}
        <section className="mt-11 border-t border-[var(--rule)] pt-6 text-[15px] leading-[1.6] text-[var(--ink-2)]">
          <h2 className="text-[17px] font-medium text-[var(--ink)]">What this is, and is not</h2>
          <p className="mt-2">
            A self-initiated, fictional prototype designed and built by Karunakar Kadari with Next.js,
            TypeScript and Tailwind, written with Claude Code. There are no real users, no research
            study and no performance claims. The depot, camera and data are fictional, and the camera
            frame is simulated.
          </p>
        </section>
        <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-[15px]">
          <Link href="/" className="story-link">
            Try the decision again
          </Link>
          <Link href="/console?event=evt-2291" className="story-link">
            Explore the full console
          </Link>
          <Link href="/states" className="story-link">
            Every state of the prototype
          </Link>
        </div>
      </main>
    </div>
  );
}
