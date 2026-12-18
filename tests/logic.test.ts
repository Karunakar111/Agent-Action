import { test } from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { OBSERVATION_FRESH_SECONDS, crossCheck, checkAtCommit, optionsFor, presenceOf, verify } from "../lib/console";
import { readSchedule } from "../lib/schedule";
import type { ScheduleScenario } from "../lib/schedule";
import { prioritise } from "../lib/priority";
import { SITE } from "../lib/site";
import { correctionFor, entryFor, reversedEntry, sentenceOf } from "../lib/trail";
import { observation, subjectLabel } from "../lib/observation";
import type { DockSchedule, TrailEntry, TriageEvent } from "../lib/types";

const load = (f: string) => JSON.parse(readFileSync(new URL(`../data/${f}`, import.meta.url), "utf8"));
const events: TriageEvent[] = load("events.json");
const trail: TrailEntry[] = load("trail.json");
const schedule: DockSchedule = load("schedule.json");

const zone = events.find((e) => e.id === "evt-2291")!;
const gate = events.find((e) => e.id === "evt-2292")!;
const bay = events.find((e) => e.id === "evt-2293")!;

const T = (hms: string) => `2026-08-04T${hms}Z`;

function at(event: TriageEvent, now: string, scenario: ScheduleScenario = "valid", readAt = now) {
  const lookup = readSchedule(schedule, event.plate, event.zone, scenario);
  const v = verify(event, lookup, now, readAt);
  const check = crossCheck(event, v, trail);
  return { v, check, options: optionsFor(event, check) };
}

const ids = (o: ReturnType<typeof at>["options"]) => o.shown.map((s) => s.action.id);
const friction = (o: ReturnType<typeof at>["options"], id: string) =>
  o.shown.find((s) => s.action.id === id)?.friction;

/* ---- evidence cases ---- */

test("valid exception: conflict, confidence lowered, tow listed last and never primary", () => {
  const { v, check, options } = at(zone, T("14:26:00"));
  assert.equal(v.status, "conflict");
  assert.equal(v.record?.id, "D-4471");
  assert.equal(v.secondsLeft, 240);
  assert.equal(check.actionBand, "review");
  assert.equal(check.lowered, true);
  assert.equal(zone.detection.band, "clear", "detection confidence is never touched");
  assert.deepEqual(ids(options), ["hold", "radio", "tow"]);
  assert.equal(options.primary, null, "no option is promoted, including the alternative");
  assert.equal(friction(options, "tow"), "reason-and-type");
  assert.equal(friction(options, "hold"), "direct");
  const hold = options.shown.find((s) => s.action.id === "hold")!;
  assert.equal(hold.matchesRecord, true);
  assert.equal(hold.action.label, "Log as scheduled delivery until 14:30");
  assert.equal(options.shown.find((s) => s.action.id === "tow")!.againstRecord, true);
});

test("expired exception: rule applies again, record-dependent option withheld", () => {
  const { v, check, options } = at(zone, T("14:26:00"), "expired");
  assert.equal(v.status, "expired");
  assert.equal(v.endedSecondsAgo, 240);
  assert.equal(check.actionBand, "clear");
  assert.equal(check.lowered, false);
  assert.deepEqual(ids(options), ["tow", "radio"]);
  assert.equal(options.withheld[0].action.id, "hold");
  assert.match(options.withheld[0].reason, /ended at 14:22/);
  assert.equal(friction(options, "tow"), "hold", "final with nothing against it still needs a hold");
  assert.equal(options.primary, null, "a final action is never the primary button");
});

test("exception expiring during review: judged at decision time, not detection time", () => {
  const before = at(zone, T("14:29:50"));
  assert.equal(before.v.status, "conflict");
  assert.equal(before.v.secondsLeft, 10);

  const after = at(zone, T("14:30:00"));
  assert.equal(after.v.status, "expired", "valid at detection (14:24) is not valid at 14:30");

  const hold = before.options.shown.find((s) => s.action.id === "hold")!.action;
  const blocked = checkAtCommit(hold, before.v, after.v);
  assert.equal(blocked.ok, false);
  assert.match(blocked.message!, /ended at 14:30/);

  const tow = before.options.shown.find((s) => s.action.id === "tow")!.action;
  assert.equal(checkAtCommit(tow, before.v, after.v).ok, false, "changed evidence halts every commit");
  assert.equal(checkAtCommit(tow, after.v, after.v).ok, true);
});

test("missing exception: schedule supports the agent", () => {
  const { v, check, options } = at(zone, T("14:26:00"), "missing");
  assert.equal(v.status, "supports");
  assert.equal(check.lowered, false);
  assert.deepEqual(ids(options), ["tow", "radio"]);
  assert.equal(friction(options, "tow"), "hold");
});

test("schedule unavailable: nothing verified, least consequential first, tow needs reason and plate", () => {
  const { v, check, options } = at(zone, T("14:26:00"), "unavailable");
  assert.equal(v.status, "unavailable");
  assert.equal(check.actionBand, "check");
  assert.equal(check.lowered, true);
  assert.deepEqual(ids(options), ["radio", "tow"]);
  assert.equal(friction(options, "tow"), "reason-and-type");
  assert.equal(options.primary, null);
});

test("still reading the schedule: a final action waits", () => {
  const v = verify(zone, null, T("14:26:00"), null);
  assert.equal(v.status, "checking");
  const options = optionsFor(zone, crossCheck(zone, v, trail));
  assert.equal(friction(options, "tow"), "wait");
  const fresh = at(zone, T("14:26:01")).v;
  const radio = options.shown.find((s) => s.action.id === "radio")!.action;
  assert.equal(checkAtCommit(radio, v, fresh).ok, false, "acting before the read lands is held back");
});

test("stale evidence is flagged after two minutes", () => {
  assert.equal(at(zone, T("14:28:00"), "valid", T("14:26:00")).v.stale, false);
  assert.equal(at(zone, T("14:28:01"), "valid", T("14:26:00")).v.stale, true);
});

test("decision history is not evidence", () => {
  const { v, check } = at(zone, T("14:26:00"), "missing");
  assert.equal(v.status, "supports");
  assert.equal(check.lowered, false, "earlier overrides on this plate do not lower confidence");
  assert.ok(check.repeats.length >= 2, "but they are shown as a pattern");
  assert.ok(trail.every((e) => !("authorises" in e)), "no history entry authorises anything");
});

test("reversible and correctable actions are direct; correctable against a record needs a reason", () => {
  const gateNow = at(gate, T("14:26:00"));
  assert.equal(gateNow.v.status, "supports");
  assert.equal(gateNow.options.primary, "ask", "clear, verified, undoable: the one case with a primary");
  assert.equal(friction(gateNow.options, "ask"), "direct");
  assert.equal(friction(gateNow.options, "through"), "direct");

  const bayNow = at(bay, T("14:26:00"));
  assert.equal(bayNow.v.status, "not-applicable");
  assert.equal(bayNow.options.primary, null, "medium confidence gets no primary");
});

/* ---- queue order ---- */

test("risk order: safety first, then operational, then routine", () => {
  const order = prioritise(events, T("14:26:00")).map((p) => p.event.id);
  assert.deepEqual(order, ["evt-2293", "evt-2291", "evt-2292"]);
});

test("waiting raises a routine event one tier, never above safety", () => {
  const late = T("14:45:00"); // gate event has waited 26 min
  const placed = prioritise(events, late);
  const gatePlace = placed.find((p) => p.event.id === "evt-2292")!;
  assert.equal(gatePlace.tier, "operational");
  assert.match(gatePlace.why, /moved up/);
  assert.equal(placed[0].event.id, "evt-2293");
  // Same tier now, no deadline: the gate van was detected earlier (14:19
  // against 14:24), so it has waited longer and goes first.
  assert.deepEqual(placed.map((p) => p.event.id), ["evt-2293", "evt-2292", "evt-2291"]);

  const veryOld = { ...gate, id: "evt-old", recordedAt: T("12:00:00") };
  const order = prioritise([bay, zone, veryOld], T("14:26:00")).map((p) => p.event.id);
  assert.equal(order[0], "evt-2293", "a long wait never outranks safety");
  assert.deepEqual(order.slice(1), ["evt-old", "evt-2291"]);
});

test("inside a tier, a deadline comes first", () => {
  const other = { ...zone, id: "evt-x", recordedAt: T("14:00:00") };
  const order = prioritise([other, zone], T("14:26:00"), { "evt-2291": T("14:30:00") }).map(
    (p) => p.event.id,
  );
  assert.deepEqual(order, ["evt-2291", "evt-x"]);
});

/* ---- the log ---- */

test("timestamps: detection, schedule read, decision and execution are kept apart", () => {
  const { v, check, options } = at(zone, T("14:26:31"), "missing", T("14:26:04"));
  const tow = options.shown.find((s) => s.action.id === "tow")!.action;
  const entry = entryFor({
    event: zone,
    decision: "approve",
    action: tow,
    band: check.actionBand,
    at: T("14:26:31"),
    verification: v,
  });
  assert.equal(entry.at, T("14:26:31"), "decision time, not detection time");
  assert.equal(entry.detectedAt, T("14:24:00"));
  assert.equal(entry.evidence?.retrievedAt, T("14:26:04"));
  assert.equal(entry.executesAt, "2026-08-04T14:32:31.000Z");
  assert.match(sentenceOf(entry), /dock schedule had nothing/);

  const undone = reversedEntry(entry, T("14:26:35"));
  assert.match(undone.outcome!, /14:26:35/);
  assert.match(sentenceOf(undone), /never ran/, "an undone entry says so in its sentence");
  const fix = correctionFor(entry, "Radio again to stand down", T("14:27:10"));
  assert.equal(fix.at, T("14:27:10"));
  assert.equal(fix.corrects, entry.id);
});

test("going against the dock schedule is written down with its reason", () => {
  const { v, check, options } = at(zone, T("14:26:31"));
  const tow = options.shown.find((s) => s.action.id === "tow")!.action;
  const entry = entryFor({
    event: zone,
    decision: "approve",
    action: tow,
    band: check.actionBand,
    demotedBecause: check.loweredBecause,
    at: T("14:26:31"),
    verification: v,
    againstReason: "Wrong trailer for this exception",
  });
  assert.equal(entry.againstEvidence?.reason, "Wrong trailer for this exception");
  assert.match(sentenceOf(entry), /against the dock schedule/);
  assert.match(sentenceOf(entry), /D-4471/);
});

test("camera checks are separate from rejecting", () => {
  for (const e of events) {
    assert.ok(e.cameraIssue, `${e.id} has a camera check action`);
    for (const r of e.rejectReasons) {
      assert.doesNotMatch(r.consequence, /goes quiet|stop proposing/i, `${e.id}/${r.id}`);
    }
  }
});

test("vocabulary: no alert, notification, confirm, or percentages in the fixtures", () => {
  const text = readFileSync(new URL("../data/events.json", import.meta.url), "utf8");
  assert.doesNotMatch(text, /\balert|notification|confirm|\d+%|fire lane|permit\b/i);
});

/* ---- camera presence (phase 3 logic fix) ---- */

test("an expired booking alone does not allow a tow: the camera view must be recent", () => {
  const now = T("14:30:30"); // booking ended at 14:30; last frame 14:25:40
  const { check } = at(zone, now);
  assert.equal(check.verification.status, "expired");
  const stale = presenceOf(zone, zone.lastSeenAt, now);
  assert.equal(stale.status, "stale");
  const options = optionsFor(zone, check, stale);
  assert.equal(friction(options, "tow"), "observe", "a fresh look comes before any tow step");
  const tow = options.shown.find((s) => s.action.id === "tow")!.action;
  assert.equal(checkAtCommit(tow, check.verification, check.verification, stale).ok, false);

  const fresh = presenceOf(zone, T("14:30:25"), now);
  assert.equal(fresh.status, "present");
  assert.equal(friction(optionsFor(zone, check, fresh), "tow"), "hold");
  assert.equal(checkAtCommit(tow, check.verification, check.verification, fresh).ok, true);
});

test("the freshness window is exact", () => {
  const seen = T("14:26:00");
  assert.equal(presenceOf(zone, seen, T("14:27:30")).status, "present");
  assert.equal(presenceOf(zone, seen, T("14:27:31")).status, "stale");
  assert.equal(OBSERVATION_FRESH_SECONDS, 90);
});

test("a vehicle that has gone cannot be towed, and non-vehicle actions are unaffected", () => {
  const now = T("14:26:00");
  const { check } = at(zone, now, "missing");
  const gone = presenceOf(zone, zone.lastSeenAt, now, { gone: true });
  const options = optionsFor(zone, check, gone);
  assert.ok(!options.shown.some((s) => s.action.id === "tow"));
  assert.match(options.withheld.find((w) => w.action.id === "tow")!.reason, /no longer sees/);
  assert.equal(friction(options, "radio"), "direct");
});

test("honouring a booking records it as the supporting evidence, with no reason asked", () => {
  const { v, check, options } = at(zone, T("14:26:31"), "valid", T("14:26:04"));
  const hold = options.shown.find((s) => s.action.id === "hold")!;
  assert.equal(hold.friction, "direct");
  const entry = entryFor({
    event: zone,
    decision: "override",
    action: hold.action,
    band: check.actionBand,
    at: T("14:26:31"),
    verification: v,
  });
  assert.equal(entry.honours?.recordId, "D-4471");
  assert.match(sentenceOf(entry), /follows booking D-4471/);
});

/* ---- timeline consistency (phase 3B) ---- */

const evidence = load("evidence.json") as { frames: Record<string, { capturedAt: string; box: object; anchor: object }> };
const mins = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 60000;
const secs = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 1000;

test("timeline: arrival, detection, recommendation and latest frame are in order, all before review", () => {
  for (const e of events) {
    assert.ok(e.arrivedAt < e.recordedAt, `${e.id} arrives before it is detected`);
    assert.ok(e.recordedAt <= e.recommendedAt, `${e.id} is detected before the agent recommends`);
    assert.ok(e.recommendedAt <= e.lastSeenAt, `${e.id} latest frame is after the recommendation`);
    assert.ok(e.lastSeenAt <= SITE.now, `${e.id} latest frame is before review starts`);
  }
});

test("timeline: observations carry no running duration; every stated duration names its moment", () => {
  for (const e of events) {
    assert.ok(!/\d+ (min|s)\b/.test(e.detection.summary), `${e.id}: the observation itself has no duration`);
    // Each "By HH:MM ... N minutes" in the agent's words matches arrival to that moment.
    for (const line of [...e.reasoning, e.detection.note]) {
      const m = line.match(/By (\d\d:\d\d) .*?(\d+) minutes/);
      if (!m) {
        assert.ok(!/\d+ minutes/.test(line), `${e.id}: "${line}" states a duration without saying when`);
        continue;
      }
      assert.equal(mins(e.arrivedAt, T(`${m[1]}:00`)), Number(m[2]), `${e.id}: "${line}"`);
    }
  }
  assert.equal(observation(zone), "Trailer stationary in Loading Zone C for 6 min, as of 14:25");
  assert.equal(observation(gate), "Van at the barrier for 2 min, as of 14:19");
  assert.equal(observation(bay), "Someone on foot in the vehicle lane of bay 4 for 45 s, as of 14:24");
  assert.equal(subjectLabel(zone), "Trailer T-4471-K, stopped since 14:19");
});

test("bay 4: what the camera shows is not contradicted, and what it cannot know is said", () => {
  const words = [bay.detection.note, ...bay.reasoning].join(" ");
  assert.ok(!/not readable|not clearly visible|out of kit/i.test(words), "no claim that the vest cannot be seen");
  assert.ok(bay.reasoning.includes("A high-visibility vest is visible. The camera cannot establish the person’s role or clearance."));
  assert.equal(bay.detection.band, "clear", "the person is clearly seen");
  assert.equal(bay.agentAction.band, "check", "the recommendation stays unsure: role and clearance are unknown");
  assert.ok(!bay.rejectReasons.some((r) => /shadow/i.test(r.label)), "no option that says the person is a shadow");
  assert.equal(bay.proposal.outcome, "The tone played in bay 4. No stop command was sent.");
  assert.ok(!/intercom/.test(gate.detection.note) && gate.reasoning.some((l) => /cannot tell whether the driver has used the intercom/.test(l)));
});

test("timeline: the loading zone story is coherent at review time", () => {
  assert.equal(mins(zone.recordedAt, SITE.now), 2, "waiting since detection");
  assert.equal(mins(zone.arrivedAt, SITE.now), 7, "stationary in total at review");
  const v = verify(zone, readSchedule(schedule, zone.plate, zone.zone), zone.recommendedAt, zone.recommendedAt);
  assert.equal(v.status, "conflict", "the booking was already valid when the agent recommended");
  const rec = schedule.records.find((r) => r.id === "D-4471")!;
  assert.ok(rec.validFrom <= zone.arrivedAt && zone.arrivedAt < rec.validUntil, "the booking covers the arrival");
});

test("timeline: each evidence frame's on-screen time is the event's latest frame", () => {
  for (const [id, frame] of Object.entries(evidence.frames)) {
    const e = events.find((x) => x.id === id)!;
    assert.equal(frame.capturedAt, e.lastSeenAt, `${id} frame time`);
    assert.ok(frame.box && frame.anchor, `${id} has detection geometry`);
  }
});

test("timeline: decision and execution times follow the review", () => {
  const { v, check, options } = at(zone, T("14:26:20"), "missing", T("14:26:01"));
  const tow = options.shown.find((s) => s.action.id === "tow")!.action;
  const entry = entryFor({ event: zone, decision: "approve", action: tow, band: check.actionBand, at: T("14:26:20"), verification: v, seenAt: zone.lastSeenAt });
  assert.ok(entry.at >= SITE.now && entry.at > entry.detectedAt!);
  assert.equal(secs(entry.at, entry.executesAt!), 360);
  assert.ok(entry.evidence!.retrievedAt! <= entry.at);
  assert.equal(entry.seenAt, zone.lastSeenAt);
});

test("every case has a camera frame slot whose time matches the case's latest frame", () => {
  const slots = load("evidence.json").frames as Record<string, { src: string | null; capturedAt: string; box: { left: number; top: number; width: number; height: number } }>;
  const raw = load("events.json");
  const events = (Array.isArray(raw) ? raw : raw.events) as { id: string; lastSeenAt: string }[];
  assert.ok(events.length >= 3);
  for (const ev of events) {
    const f = slots[ev.id];
    assert.ok(f, `no frame slot for ${ev.id}`);
    assert.equal(f.capturedAt, ev.lastSeenAt, `${ev.id} frame time`);
    const b = f.box;
    assert.ok(b.left >= 0 && b.top >= 0 && b.left + b.width <= 100 && b.top + b.height <= 100, `${ev.id} box inside the image`);
  }
});

test("camera frames: all three supplied, simulated, 16:9, files present, subjects named", () => {
  const slots = load("evidence.json").frames as Record<string, { src: string | null; width: number; height: number; simulated: boolean; label?: string; anchor: { x: number; y: number }; box: { left: number; top: number; width: number } }>;
  for (const [id, f] of Object.entries(slots)) {
    assert.ok(f.src, `${id} has an image`);
    assert.equal(f.simulated, true, `${id} stays labelled simulated`);
    assert.equal(f.width * 9, f.height * 16, `${id} is 16:9`);
    assert.ok(existsSync(new URL(`../public${f.src}`, import.meta.url)), `${id} image file exists`);
    assert.ok(f.anchor.x >= f.box.left && f.anchor.x <= f.box.left + f.box.width, `${id} anchor over its box`);
  }
  assert.equal(slots["evt-2291"].label, undefined, "the trailer is named by plate");
  assert.ok(slots["evt-2292"].label && !/trailer/i.test(slots["evt-2292"].label), "the van is not called a trailer");
  assert.ok(slots["evt-2293"].label && !/stopped/i.test(slots["evt-2293"].label), "a walking person is not 'stopped'");
});

/* ---- the bay 4 warning ---- */

test("warning tone: correctable, runs at once, never reversible, all-clear gated on a check", () => {
  const tone = bay.proposal;
  assert.equal(tone.id, "tone");
  assert.equal(tone.reversibility, "correctable", "a sound cannot be taken back");
  assert.equal(tone.progressive, undefined, "no 'not sent yet' wording for it");
  assert.equal(tone.executesAfterMinutes, undefined, "no delay");
  assert.equal(tone.correctingAction, "Sound the all-clear in bay 4");
  assert.ok(tone.followUpCheck, "the all-clear needs the operator to check first");
  assert.ok(!/undo/i.test(tone.correctingAction!), "the follow-up is not an undo");
  for (const e of trail) {
    if (e.took?.id === "tone") assert.equal(e.took.reversibility, "correctable", `seed ${e.id}`);
  }
});

test("warning tone: the log records when it ran, which is when it was sent", () => {
  const { v, check } = at(bay, T("14:26:05"));
  const entry = entryFor({ event: bay, decision: "approve", action: bay.proposal, band: check.actionBand, at: T("14:26:05"), verification: v });
  assert.equal(entry.at, T("14:26:05"));
  assert.equal(entry.executedAt, T("14:26:05"), "executed at the decision, no window");
  assert.equal(entry.took?.reversibility, "correctable");
  const allClear = correctionFor(entry, bay.proposal.correctingAction!, T("14:27:40"), {
    what: bay.proposal.followUpCheck!,
    at: T("14:27:31"),
  });
  assert.equal(allClear.corrects, entry.id, "the warning stays in the record; the all-clear is a new entry");
  assert.equal(allClear.executedAt, T("14:27:40"));
  assert.match(allClear.sentence, /confirmed the bay 4 lane is clear at 14:27:31, then followed up: sound the all-clear in bay 4/);
});

test("genuinely reversible decisions keep their window: no execution time until it closes", () => {
  const { v, check } = at(zone, T("14:26:05"));
  const hold = zone.alternatives.find((a) => a.reversibility === "reversible")!;
  const entry = entryFor({ event: zone, decision: "override", action: hold, band: check.actionBand, at: T("14:26:05"), verification: v });
  assert.equal(entry.took?.reversibility, "reversible");
  assert.equal(entry.executedAt, undefined, "stamped by the console when the window closes");
});
