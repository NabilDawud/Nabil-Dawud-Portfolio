import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import { handleKeepAlive } from "@/lib/keep-alive";

const env = {
  CRON_SECRET: "0123456789abcdef0123",
  UPSTASH_REDIS_REST_URL: "https://redis.example",
  UPSTASH_REDIS_REST_TOKEN: "redis-token",
};
const request = (auth?: string) =>
  new Request("https://site.example/api/keep-alive", { headers: auth ? { authorization: auth } : {} });
const good = `Bearer ${env.CRON_SECRET}`;

test("Only Vercel's daily task can reach Redis", async () => {
  let pings = 0;
  const ping = async () => void pings++;
  for (const [auth, e] of [
    [undefined, env],
    ["Bearer wrong", env],
    ["Bearer undefined", { ...env, CRON_SECRET: undefined }],
    ["Bearer ", { ...env, CRON_SECRET: "" }],
  ] as const) {
    assert.strictEqual((await handleKeepAlive(request(auth), { env: e, ping })).status, 401);
  }
  assert.strictEqual(pings, 0);

  assert.strictEqual((await handleKeepAlive(request(good), { env, ping })).status, 200);
  assert.strictEqual(pings, 1);
});

test("A Redis failure is reported as a failed run and logged", async (t) => {
  const log = t.mock.method(console, "error", () => {});
  const ping = async () => {
    throw new Error("fetch failed", { cause: { code: "ENOTFOUND" } });
  };
  assert.strictEqual((await handleKeepAlive(request(good), { env, ping })).status, 503);
  assert.strictEqual(
    (await handleKeepAlive(request(good), { env: { CRON_SECRET: env.CRON_SECRET } })).status,
    503
  );
  assert.strictEqual(log.mock.callCount(), 2);
  assert.match(log.mock.calls[0].arguments.join(" "), /ENOTFOUND/);
});

test("vercel.json runs the task once a day against the real route", () => {
  const { schedules } = JSON.parse(fs.readFileSync("vercel.json", "utf8"));
  const task = schedules["redis-keep-alive"];
  assert.match(task.schedule, /^\d+ \d+ \* \* \*$/);
  assert.strictEqual(task.requestMethod, "GET");
  assert.ok(fs.existsSync(`src/app${task.path}/route.ts`));
});
