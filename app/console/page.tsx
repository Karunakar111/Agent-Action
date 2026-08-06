import { Triage } from "@/components/Triage";

export default async function Page({
  searchParams,
}: {
  // Next 16 removed synchronous access to searchParams.
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;

  // The queue and the trail come from the provider in the layout, so both
  // routes read the same session. `?state=` drops straight into one screen —
  // the index at /states lists them.
  const reasoningFailed = params.reasoning === "error";
  // `?reasoning=error` is a linked state too, so it resets the session like
  // the rest. Bare `/` passes nothing and leaves the session alone.
  const state =
    typeof params.state === "string"
      ? params.state
      : reasoningFailed
        ? "reasoning-error"
        : undefined;

  return <Triage reasoningFailed={reasoningFailed} initialState={state} />;
}
