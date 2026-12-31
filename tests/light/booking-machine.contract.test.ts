import test from "node:test";
import assert from "node:assert";
import {
  START,
  applyAction,
  nextActions,
  type BookingAction,
  type BookingState,
} from "@/components/projects/demos/booking-machine";
import map from "@/components/projects/art/mishwar-map.json";
import { enDictionary, arDictionary } from "@/i18n";

const ACTIONS: BookingAction[] = ["disconnect", "connect", "book", "flicker", "restart"];

const run = (...actions: BookingAction[]) => actions.reduce(applyAction, START);

test("With internet, a booking is confirmed at once", () => {
  assert.deepStrictEqual(run("book"), { online: true, phone: "confirmed", saved: 1, sent: 1, seats: 2, last: "confirmed" });
});

test("Without internet it waits on the phone, and the server knows nothing", () => {
  assert.deepStrictEqual(run("disconnect", "book"), { online: false, phone: "waiting", saved: 0, sent: 0, seats: 3, last: "waiting" });
});

test("When the internet returns, it sends itself", () => {
  assert.deepStrictEqual(run("disconnect", "book", "connect"), {
    online: true,
    phone: "confirmed",
    saved: 1,
    sent: 1,
    seats: 2,
    last: "sentItself",
  });
});

test("A lost answer means sent twice and saved once", () => {
  const lost = run("disconnect", "book", "flicker");
  assert.deepStrictEqual(lost, { online: false, phone: "waiting", saved: 1, sent: 1, seats: 2, last: "answerLost" });
  assert.deepStrictEqual(applyAction(lost, "connect"), {
    online: true,
    phone: "confirmed",
    saved: 1,
    sent: 2,
    seats: 2,
    last: "sentAgain",
  });
});

test("A step that is not possible changes nothing, and a booked seat stays booked without internet", () => {
  assert.strictEqual(applyAction(START, "connect"), START);
  assert.strictEqual(applyAction(START, "flicker"), START);
  const booked = run("book");
  assert.strictEqual(applyAction(booked, "book"), booked);
  assert.deepStrictEqual(applyAction(booked, "disconnect"), { ...booked, online: false });
  assert.deepStrictEqual(run("book", "disconnect", "connect"), booked);
});

test("No path leads to a second booking or a seat too few, and every step has its words", () => {
  const seen = new Set<string>();
  const queue: BookingState[] = [START];
  while (queue.length > 0) {
    const state = queue.pop() as BookingState;
    const key = JSON.stringify(state);
    if (seen.has(key)) continue;
    seen.add(key);

    assert.ok(state.saved <= 1, key);
    assert.strictEqual(state.seats, 3 - state.saved, key);
    if (state.phone === "confirmed") assert.strictEqual(state.saved, 1, key);
    assert.ok(nextActions(state).length > 0, `${key}: the visitor can always go on`);
    for (const { bookingDemo: t } of [enDictionary.projects, arDictionary.projects]) {
      assert.ok(t.notes[state.last], `note for ${state.last}`);
      assert.ok(t.phone[state.phone], `words on the phone for ${state.phone}`);
      for (const action of nextActions(state)) assert.ok(t.actions[action], `button for ${action}`);
    }
    // Also the steps that no button offers now.
    for (const action of ACTIONS) queue.push(applyAction(state, action));
  }
  assert.ok(seen.size >= 9, `${seen.size} states`);
});

test("The map shows no closed stop, and the trip follows the coastal road", () => {
  // From data/gaza-gazetteer.json of Mishwar on 27 December 2026: closed, or open with a warning.
  const notOpen = [
    "rafah_crossing",
    "rafah_al_awda",
    "rafah_khirbat_al_adas",
    "rafah_tal_al_sultan_coast",
    "khan_younis_morag",
    "khan_younis_bani_suheila",
    "khan_younis_center_jalal",
    "gaza_netzarim",
    "gaza_kuwait_roundabout",
    "gaza_al_shujaia",
    "gaza_asqula",
    "gaza_al_sidra",
    "north_jabalia_camp",
    "north_al_falouja",
    "north_beit_lahia",
    "north_beit_hanoun",
  ];
  const drawn = Object.keys(map.stops);
  assert.deepStrictEqual(drawn.filter((stop) => notOpen.includes(stop)), []);
  assert.deepStrictEqual(map.trip, ["deir_al_balah_beach", "gaza_al_nabulsi", "gaza_roundabout_17", "gaza_seaport"]);
  const named = [...map.roads.flatMap((road) => road.stops), ...map.trip, map.car, ...map.towns.map((town) => town.stop)];
  assert.deepStrictEqual(named.filter((stop) => !drawn.includes(stop)), []);
  // The list of stops changes, so no text counts them.
  assert.doesNotMatch(JSON.stringify([enDictionary.projects.bookingDemo, arDictionary.projects.bookingDemo]), /\d+ stops|\d+ محطة|الـ\d+/);
});
