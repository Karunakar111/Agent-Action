import type { Metadata } from "next";
import { Triage } from "@/components/Triage";
import { isScenario } from "@/lib/schedule";

export const metadata: Metadata = {
  title: "Review queue — Agent Action",
  description:
    "Camera events awaiting an operator decision, with the agent's recommendation and what the console checked in the dock schedule.",
};

export default async function Page({
  searchParams,
}: {
  // Next 16 removed synchronous access to searchParams.
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const one = (k: string) => (typeof params[k] === "string" ? (params[k] as string) : undefined);

  // The queue and the trail come from the provider in the layout, so both
  // routes read the same session. `?state=` drops straight into one screen
  // (the index at /states lists them). `?event=` opens one case first,
  // whatever the queue order. `?schedule=` and `?at=` set what the dock
  // schedule returns and when the session clock starts, for testing.
  const reasoningFailed = params.reasoning === "error";
  const schedule = one("schedule");
  const request = {
    state: one("state") ?? (reasoningFailed ? "reasoning-error" : undefined),
    event: one("event"),
    schedule: isScenario(schedule) ? schedule : undefined,
    at: one("at"),
    presence: one("presence") === "gone" ? ("gone" as const) : undefined,
  };

  return <Triage reasoningFailed={reasoningFailed} request={request} />;
}
