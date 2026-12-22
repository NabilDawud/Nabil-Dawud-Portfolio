import test from "node:test";
import assert from "node:assert";
import {
  START,
  SHELF_SIZE,
  applyAction,
  nextActions,
  type OrderAction,
  type OrderState,
} from "@/components/projects/demos/order-machine";
import { enDictionary, arDictionary } from "@/i18n";

const run = (...actions: OrderAction[]) => actions.reduce(applyAction, START);

test("A normal order takes one box and completes", () => {
  const done = run("place", "accept", "ship", "deliver", "confirm");
  assert.strictEqual(done.order, "Completed");
  assert.strictEqual(done.payment, "Paid");
  assert.strictEqual(done.shelf, SHELF_SIZE - 1);
  assert.deepStrictEqual(nextActions(done), []);
});

test("A rejected receipt puts the box back, and a new receipt takes it again", () => {
  assert.strictEqual(run("place", "reject").shelf, SHELF_SIZE);
  assert.strictEqual(run("place", "reject", "resend").shelf, SHELF_SIZE - 1);
  assert.deepStrictEqual(nextActions(run("place", "reject", "expire")), []);
});

test("A box that comes back counts as stock only after somebody checks it", () => {
  const back = run("place", "accept", "ship", "refuse");
  assert.strictEqual(back.shelf, SHELF_SIZE - 1);
  assert.strictEqual(applyAction(back, "good").shelf, SHELF_SIZE);
  assert.strictEqual(applyAction(back, "bad").shelf, SHELF_SIZE - 1);
});

test("A step that is not allowed changes nothing", () => {
  assert.strictEqual(applyAction(START, "ship"), START);
  const shipped = run("place", "accept", "ship");
  assert.strictEqual(applyAction(shipped, "cancel"), shipped);
});

test("Every reachable state keeps the shelf honest and has texts in both languages", () => {
  const seen = new Set<string>();
  const queue: OrderState[] = [START];
  while (queue.length > 0) {
    const state = queue.pop() as OrderState;
    const key = JSON.stringify(state);
    if (seen.has(key)) continue;
    seen.add(key);
    const away = state.stock === "Reserved" || state.stock === "AwaitingReturn" || state.stock === "NotRestockable";
    assert.strictEqual(state.shelf, away ? SHELF_SIZE - 1 : SHELF_SIZE, key);
    for (const { orderDemo: t } of [enDictionary.projects, arDictionary.projects]) {
      assert.ok(t.notes[state.last], `note for ${state.last}`);
      for (const value of [state.order, state.payment, state.stock, state.refund]) {
        if (value) assert.ok(t.states[value], `label for ${value}`);
      }
      for (const action of nextActions(state)) assert.ok(t.actions[action], `button for ${action}`);
    }
    for (const action of nextActions(state)) queue.push(applyAction(state, action));
  }
  assert.ok(seen.size > 15);
});
