import test, { mock } from "node:test";
import assert from "node:assert";
import { createPatience, type Waiting } from "@/components/films/patience";

mock.timers.enable({ apis: ["setInterval"] });

function stuck() {
  let shown: Waiting = "no";
  let given = 0;
  const patience = createPatience((waiting) => (shown = waiting));
  return {
    patience,
    wait: () => patience.wait(() => given++),
    after: (seconds: number) => {
      mock.timers.tick(seconds * 1000);
      return shown;
    },
    givenUp: () => given,
  };
}

test("A film that waits is loading, after 15 seconds the internet is slow, after 60 it is given up", () => {
  const { patience, wait, after, givenUp } = stuck();
  wait();
  assert.strictEqual(after(0), "loading");
  assert.strictEqual(after(14), "loading");
  assert.strictEqual(after(1), "slow");
  assert.strictEqual(after(44), "slow");
  assert.strictEqual(givenUp(), 0);
  after(1);
  assert.strictEqual(givenUp(), 1);
  patience.clear();
  assert.strictEqual(after(120), "no");
  assert.strictEqual(givenUp(), 1);
});

test("When the film plays, the time starts again from zero", () => {
  const { patience, wait, after, givenUp } = stuck();
  for (let stop = 0; stop < 5; stop++) {
    wait();
    assert.strictEqual(after(14), "loading");
    assert.strictEqual(after(30), "slow");
    patience.clear();
    assert.strictEqual(after(100), "no");
  }
  assert.strictEqual(givenUp(), 0);
});

test("A pause does not count, and does not give the film new time", () => {
  const { patience, wait, after, givenUp } = stuck();
  wait();
  after(10);
  patience.rest();
  assert.strictEqual(after(600), "no");
  wait();
  assert.strictEqual(after(4), "loading");
  assert.strictEqual(after(1), "slow");
  patience.rest();
  after(600);
  wait();
  assert.strictEqual(after(0), "slow", "it was slow already");
  after(44);
  assert.strictEqual(givenUp(), 0);
  after(1);
  assert.strictEqual(givenUp(), 1);
});

test("A browser that says twice that it waits gets no new time", () => {
  const { wait, after, givenUp } = stuck();
  wait();
  after(10);
  wait();
  assert.strictEqual(after(5), "slow");
  wait();
  after(45);
  assert.strictEqual(givenUp(), 1);
});
