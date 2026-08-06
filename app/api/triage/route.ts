import { getQueue } from "@/lib/events";

/**
 * STUB. This route is meant to call a model to write the reasoning text in
 * operator vocabulary. It currently returns the static lines from
 * `data/events.json` so state 6 can be judged without a model in the loop —
 * the card renders identically either way.
 *
 * Pass `?fail=1` to exercise the reasoning-unavailable branch end to end.
 */
export async function POST(request: Request) {
  const { searchParams } = new URL(request.url);
  if (searchParams.get("fail")) {
    return Response.json({ error: "reasoning unavailable" }, { status: 503 });
  }

  const { eventId } = (await request.json()) as { eventId?: string };
  const event = getQueue().find((e) => e.id === eventId);
  if (!event) {
    return Response.json({ error: "no such event" }, { status: 404 });
  }

  return Response.json({ reasoning: event.reasoning });
}
