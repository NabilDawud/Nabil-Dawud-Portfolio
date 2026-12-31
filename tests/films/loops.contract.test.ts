import test, { mock } from "node:test";
import assert from "node:assert";
import { createLoops, REST_MS, type Loop } from "@/components/films/loops";

mock.timers.enable({ apis: ["setTimeout"] });

/** Loops that only remember whether they play. `now` looks a moment later. */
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
  const now = () => {
    mock.timers.tick(REST_MS);
    return [...playing].join("+");
  };
  return { made, plays, now };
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

test("A card that only passes by while scrolling starts nothing", () => {
  const loops = createLoops();
  const { made: [a], plays, now } = tiles("a");
  loops.want(a);
  mock.timers.tick(REST_MS - 1);
  loops.leave(a);
  assert.deepStrictEqual([now(), plays], ["", []]);
});

test("When a whole row leaves the screen, its second card does not start", () => {
  const loops = createLoops();
  const { made: [a, b], plays, now } = tiles("a", "b");
  loops.want(a);
  loops.want(b);
  assert.strictEqual(now(), "a");
  loops.leave(a);
  loops.leave(b);
  assert.deepStrictEqual([now(), plays], ["", ["a"]]);
});

test("Under the pointer or the keyboard a loop starts at once", () => {
  const loops = createLoops();
  const { made: [a, b], plays } = tiles("a", "b");
  loops.want(a);
  loops.want(b, true);
  assert.deepStrictEqual(plays, ["b"]);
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
  assert.strictEqual(now(), "a");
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

test("When a film opens, the cards hear it, so that an unfinished loop leaves the line to the film", () => {
  const loops = createLoops();
  const heard: string[] = [];
  loops.whenHeld(() => heard.push("a"));
  const leave = loops.whenHeld(() => heard.push("b"));
  const release = loops.hold();
  assert.deepStrictEqual(heard, ["a", "b"]);
  release();
  leave();
  loops.hold();
  assert.deepStrictEqual(heard, ["a", "b", "a"]);
});
