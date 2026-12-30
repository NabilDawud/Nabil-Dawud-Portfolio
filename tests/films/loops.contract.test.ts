import test from "node:test";
import assert from "node:assert";
import { createLoops, type Loop } from "@/components/films/loops";

/** Loops that only remember whether they play. */
function tiles(...names: string[]) {
  const playing = new Set<string>();
  const plays: string[] = [];
  const made = names.map((name): Loop => ({
    play: () => {
      playing.add(name);
      plays.push(name);
    },
    pause: () => playing.delete(name),
  }));
  return { made, plays, now: () => [...playing].join("+") };
}

test("Only one loop plays at a time; the next one starts when it leaves", () => {
  const loops = createLoops();
  const { made: [a, b], now } = tiles("a", "b");
  loops.want(a);
  loops.want(b);
  assert.strictEqual(now(), "a");
  loops.leave(a);
  assert.strictEqual(now(), "b");
  loops.leave(b);
  assert.strictEqual(now(), "");
});

test("The one under the pointer goes first", () => {
  const loops = createLoops();
  const { made: [a, b, c], now } = tiles("a", "b", "c");
  loops.want(a);
  loops.want(b, true);
  assert.strictEqual(now(), "b");
  loops.want(c);
  assert.strictEqual(now(), "b", "a card that scrolls into view does not take over");
  loops.leave(b);
  assert.strictEqual(now(), "a");
});

test("When the pointer leaves a card that is still in view, that card keeps its turn", () => {
  const loops = createLoops();
  const { made: [a], now } = tiles("a");
  loops.want(a);
  loops.want(a, true);
  loops.want(a);
  assert.strictEqual(now(), "a");
  loops.leave(a);
  assert.strictEqual(now(), "", "it was in the list only once");
});

test("Two cards side by side take turns, and one alone starts again", () => {
  const loops = createLoops();
  const { made: [a, b], plays, now } = tiles("a", "b");
  loops.want(a);
  loops.ended(a);
  assert.deepStrictEqual([now(), plays.join("")], ["a", "aa"]);
  loops.want(b);
  loops.ended(a);
  assert.strictEqual(now(), "b");
  loops.ended(b);
  assert.strictEqual(now(), "a");
});

test("Under the pointer a loop starts again and does not give its turn away", () => {
  const loops = createLoops();
  const { made: [a, b], plays, now } = tiles("a", "b");
  loops.want(a);
  loops.want(b, true);
  loops.ended(b);
  assert.deepStrictEqual([now(), plays.join("")], ["b", "abb"]);
});

test("The button stops them all until it is pressed again", () => {
  const loops = createLoops();
  const { made: [a, b], now } = tiles("a", "b");
  let told = 0;
  const forget = loops.subscribe(() => told++);
  loops.want(a);
  loops.toggle();
  loops.want(b, true);
  assert.deepStrictEqual([now(), loops.stopped(), told], ["", true, 1]);
  loops.toggle();
  assert.deepStrictEqual([now(), loops.stopped(), told], ["b", false, 2]);
  forget();
  loops.toggle();
  assert.strictEqual(told, 2);
});

test("Nothing moves behind an open film", () => {
  const loops = createLoops();
  const { made: [a, b], now } = tiles("a", "b");
  loops.want(a);
  const letGo = loops.hold();
  assert.strictEqual(now(), "");
  loops.want(b, true);
  assert.strictEqual(now(), "");
  letGo();
  letGo();
  assert.strictEqual(now(), "b");
  const again = loops.hold();
  assert.strictEqual(now(), "", "letting go twice counts once");
  again();
});
