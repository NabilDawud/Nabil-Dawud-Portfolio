import test from "node:test";
import assert from "node:assert";
import http from "node:http";
import type { AddressInfo } from "node:net";
import { createApprovalToken, verifyApprovalToken } from "@/lib/cv-approval/token";
import {
  handleApprovalGet,
  handleApprovalPost,
  type ApprovalOptions,
  type CvEmailPayload,
} from "@/lib/cv-approval/handler";
import { createMemoryStore, getApprovalStore, type ApprovalStore } from "@/lib/cv-approval/store";
import { handleCVRequestPost, type ResendSendPayload } from "@/app/api/cv-request/route";

const NOW = new Date("2026-12-22T10:00:00Z");
const DAY = 86400_000;
const SECRET = "test-secret-that-is-at-least-32-characters";
const env = {
  RESEND_API_KEY: "re_test",
  RESEND_FROM_EMAIL: "Site <site@example.com>",
  CONTACT_RECEIVING_EMAIL: "owner@example.com",
  CV_APPROVAL_SECRET: SECRET,
  CV_PDF_URL: "https://files.example.com/private/cv.pdf",
  UPSTASH_REDIS_REST_URL: "https://redis.example.com",
  UPSTASH_REDIS_REST_TOKEN: "t",
};
const request = {
  requestId: "req-1",
  name: "Marcus Vance",
  email: "marcus@example.com",
  organization: "TechCorp",
  locale: "en" as const,
};
const token = (over = {}, secret = SECRET) => createApprovalToken({ ...request, ...over }, secret, NOW);

function setup(over: Partial<ApprovalOptions> & { sendError?: string; pdf?: () => Response } = {}) {
  const sent: { payload: CvEmailPayload; key?: string }[] = [];
  const fetched: string[] = [];
  const state = { sendError: over.sendError };
  const options: ApprovalOptions = {
    env,
    now: NOW,
    isProduction: true,
    store: createMemoryStore(),
    fetch: async (url) => {
      fetched.push(String(url));
      return over.pdf ? over.pdf() : new Response("%PDF-1.7 test");
    },
    resendClient: {
      emails: {
        send: async (payload, opts) => {
          if (state.sendError) return { data: null, error: { message: state.sendError } };
          sent.push({ payload, key: opts?.idempotencyKey });
          return { data: { id: "1" }, error: null };
        },
      },
    },
    ...over,
  };
  return { options, sent, fetched, state };
}

const get = (t: string, o: ApprovalOptions) =>
  handleApprovalGet(new Request(`https://site.example/api/cv-request/approve?token=${encodeURIComponent(t)}`), o);
const post = (t: string, o: ApprovalOptions) =>
  handleApprovalPost(
    new Request("https://site.example/api/cv-request/approve", {
      method: "POST",
      body: new URLSearchParams({ token: t }),
    }),
    o
  );

test("Token: round-trips, expires after 14 days, and rejects tampering or another secret", () => {
  const t = token();
  assert.deepStrictEqual(verifyApprovalToken(t, SECRET, NOW), {
    ...request,
    exp: Math.floor((NOW.getTime() + 14 * DAY) / 1000),
  });
  assert.ok(verifyApprovalToken(t, SECRET, new Date(NOW.getTime() + 14 * DAY - 1000)));
  assert.strictEqual(verifyApprovalToken(t, SECRET, new Date(NOW.getTime() + 14 * DAY)), null);
  assert.strictEqual(verifyApprovalToken(t, `${SECRET}x`, NOW), null);

  // Swapping in another recipient while keeping the signature must fail
  const [, sig] = t.split(".");
  const forged = Buffer.from(JSON.stringify({ ...request, email: "thief@example.com", exp: 9999999999 })).toString("base64url");
  assert.strictEqual(verifyApprovalToken(`${forged}.${sig}`, SECRET, NOW), null);
  for (const bad of ["", ".", "a.b", t.slice(0, -2), `${t}.x`]) {
    assert.strictEqual(verifyApprovalToken(bad, SECRET, NOW), null, `"${bad}"`);
  }
});

test("GET shows the request and never sends, claims or fetches anything", async () => {
  const { options, sent, fetched } = setup();
  let claims = 0;
  options.store = { ...createMemoryStore(), claim: async () => (claims++, { state: "claimed" }) };
  const res = await get(token({ name: `<script>alert("x")</script>` }), options);
  const html = await res.text();

  assert.strictEqual(res.status, 200);
  assert.match(res.headers.get("content-type") ?? "", /text\/html/);
  assert.ok(html.includes("marcus@example.com") && html.includes("TechCorp"));
  assert.ok(!html.includes("<script"), "visitor input is escaped");
  assert.match(html, /<form method="post"/);
  assert.deepStrictEqual([sent.length, fetched.length, claims], [0, 0, 0]);

  // The URL and page hold a visitor's personal data
  assert.match(res.headers.get("cache-control") ?? "", /no-store/);
  assert.strictEqual(res.headers.get("referrer-policy"), "no-referrer");
  assert.match(res.headers.get("x-robots-tag") ?? "", /noindex/);
  assert.match(res.headers.get("content-security-policy") ?? "", /frame-ancestors 'none'/);
});

test("POST sends the PDF to the requester once", async () => {
  const { options, sent, fetched } = setup();
  const t = token();
  const res = await post(t, options);
  assert.strictEqual(res.status, 200);
  assert.match(await res.text(), /CV sent/);

  assert.strictEqual(sent.length, 1);
  const { payload, key } = sent[0];
  assert.strictEqual(payload.to, "marcus@example.com");
  assert.strictEqual(payload.replyTo, "owner@example.com");
  assert.match(payload.text, /Marcus Vance/);
  assert.strictEqual(payload.attachments.length, 1);
  assert.strictEqual(payload.attachments[0].filename, "Nabil-Dawud-CV.pdf");
  assert.strictEqual(Buffer.from(payload.attachments[0].content).toString(), "%PDF-1.7 test");
  assert.match(key ?? "", /req-1/);
  assert.deepStrictEqual(fetched, [env.CV_PDF_URL]);
  assert.ok(!JSON.stringify([payload.text, payload.html]).includes("files.example.com"), "PDF address stays private");

  const again = await post(t, options);
  assert.strictEqual(again.status, 200);
  assert.match(await again.text(), /CV sent[\s\S]*marcus@example\.com on 22 December 2026/);
  assert.strictEqual(sent.length, 1, "second approval sends nothing");
});

test("A double click sends one email, and both clicks end on \"CV sent\"", async () => {
  const { options, sent } = setup();
  const pages = await Promise.all([post(token(), options), post(token(), options)]);
  assert.strictEqual(sent.length, 1);
  for (const res of pages) assert.match(await res.text(), /<h1>CV sent/);
});

test("A click during a very slow send says so, and never claims the link is dead", async () => {
  const { options, sent } = setup({ waitMs: 0 });
  await options.store!.claim("req-1");
  const res = await post(token(), options);
  assert.strictEqual(res.status, 202);
  assert.match(await res.text(), /Still sending[\s\S]*<form method="post"/);
  assert.strictEqual(sent.length, 0);
});

test("A CV that was sent is never reported as failed", async () => {
  const { options, sent } = setup();
  options.store = { ...options.store!, markSent: async () => { throw new Error("down"); } };
  const res = await post(token(), options);
  assert.strictEqual(res.status, 200);
  assert.match(await res.text(), /CV sent/);
  assert.strictEqual(sent.length, 1);
});

/** A tiny Upstash: runs SET (with NX), GET and DEL, and can lose an answer. */
async function fakeRedis(loseFirstAnswer: boolean) {
  const db = new Map<string, string>();
  const ttl = new Map<string, number>();
  let calls = 0;
  const run = ([name, key, value, ...flags]: (string | number)[]) => {
    const k = String(key);
    if (/^get$/i.test(String(name))) return db.get(k) ?? null;
    if (/^del$/i.test(String(name))) return Number(db.delete(k));
    if (flags.some((f) => /^nx$/i.test(String(f))) && db.has(k)) return null;
    db.set(k, String(value));
    ttl.set(k, Number(flags.at(-1)));
    return "OK";
  };
  const server = http.createServer((req, res) => {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      const input = JSON.parse(body);
      const many = req.url!.endsWith("pipeline");
      const out = (many ? input : [input]).map((command: string[]) => ({ result: run(command) }));
      if (loseFirstAnswer && calls++ === 0) return void req.socket.destroy();
      res.setHeader("content-type", "application/json");
      res.end(JSON.stringify(many ? out : out[0]));
    });
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const store = getApprovalStore(
    { UPSTASH_REDIS_REST_URL: `http://127.0.0.1:${(server.address() as AddressInfo).port}`, UPSTASH_REDIS_REST_TOKEN: "t" },
    true
  )!;
  const close = () => {
    server.close();
    server.closeAllConnections();
  };
  return { store, ttl, close };
}

for (const lost of [false, true]) {
  test(`Redis: sends once and remembers it${lost ? ", even when the first answer gets lost" : ""}`, async () => {
    const { store, ttl, close } = await fakeRedis(lost);
    try {
      const { options, sent } = setup({ store, waitMs: 0 });
      assert.match(await (await post(token(), options)).text(), /<h1>CV sent/);
      assert.match(await (await post(token(), options)).text(), /on 22 December 2026/);
      assert.strictEqual(sent.length, 1);
      assert.deepStrictEqual([...ttl.values()], [(14 * DAY) / 1000], "remembered as long as the link works");
    } finally {
      close();
    }
  });
}

test("Redis: a send that stopped halfway frees the link after two minutes", async () => {
  const { store, ttl, close } = await fakeRedis(false);
  try {
    assert.deepStrictEqual(await store.claim("req-1"), { state: "claimed" });
    assert.deepStrictEqual(await store.claim("req-1"), { state: "sending" });
    assert.deepStrictEqual([...ttl.values()], [120]);
    await store.release("req-1");
    assert.deepStrictEqual(await store.claim("req-1"), { state: "claimed" });
  } finally {
    close();
  }
});

test("Arabic requests get an Arabic email", async () => {
  const { options, sent } = setup();
  await post(token({ locale: "ar", name: "سارة" }), options);
  assert.match(sent[0].payload.subject, /السيرة الذاتية/);
  assert.match(sent[0].payload.text, /سارة/);
  assert.match(sent[0].payload.html, /dir="rtl"/);
});

test("Invalid and expired links get the same answer", async () => {
  const { options, sent } = setup();
  const bodies = await Promise.all([
    post("nonsense", options),
    get("nonsense", options),
    post(token(), { ...options, now: new Date(NOW.getTime() + 15 * DAY) }),
  ].map(async (r) => { const res = await r; return [res.status, await res.text()]; }));
  for (const b of bodies) assert.deepStrictEqual(b, bodies[0]);
  assert.strictEqual(bodies[0][0], 400);
  assert.strictEqual(sent.length, 0);
});

test("A failure sends nothing, says so, and leaves the link usable", async () => {
  const t = token();
  // Provider error
  const a = setup({ sendError: "provider secret detail" });
  const failed = await post(t, a.options);
  const html = await failed.text();
  assert.strictEqual(failed.status, 502);
  assert.ok(!html.includes("provider secret detail"));
  assert.doesNotMatch(html, /CV sent/);
  a.state.sendError = undefined;
  assert.strictEqual((await post(t, a.options)).status, 200, "retry works");

  // PDF missing, or a web page instead of a PDF (e.g. a sharing link)
  for (const pdf of [() => new Response("no", { status: 404 }), () => new Response("<html>")]) {
    const b = setup({ pdf });
    assert.strictEqual((await post(t, b.options)).status, 502);
    assert.strictEqual(b.sent.length, 0);
    assert.deepStrictEqual(await b.options.store!.claim("req-1"), { state: "claimed" }, "link not used up");
  }

  // Redis down: single use can't be guaranteed, so don't send
  const down: ApprovalStore = { ...createMemoryStore(), claim: async () => { throw new Error("down"); } };
  const c = setup({ store: down });
  assert.strictEqual((await post(t, c.options)).status, 502);
  assert.strictEqual(c.sent.length, 0);
});

test("Production needs Redis for single use; development falls back to memory", async () => {
  assert.strictEqual(getApprovalStore({}, true), null);
  assert.ok(getApprovalStore({}, false));
  const { options, sent } = setup({ store: undefined, env: { ...env, UPSTASH_REDIS_REST_URL: "" } });
  assert.strictEqual((await post(token(), options)).status, 400);
  assert.strictEqual(sent.length, 0);
});

test("A private Vercel Blob gets the store token; no other host ever does", async () => {
  const BLOB_READ_WRITE_TOKEN = "vercel_blob_rw_test";
  const authFor = async (CV_PDF_URL: string) => {
    let auth: string | null = null;
    const { options, sent } = setup({ env: { ...env, CV_PDF_URL, BLOB_READ_WRITE_TOKEN } });
    options.fetch = async (_url, init) => {
      auth = new Headers(init?.headers).get("authorization");
      return new Response("%PDF-1.7 test");
    };
    assert.strictEqual((await post(token(), options)).status, 200);
    assert.strictEqual(sent.length, 1);
    return auth;
  };
  assert.strictEqual(
    await authFor("https://abc123.private.blob.vercel-storage.com/cv.pdf"),
    `Bearer ${BLOB_READ_WRITE_TOKEN}`
  );
  for (const other of [
    "https://files.example.com/cv.pdf",
    "https://abc123.public.blob.vercel-storage.com/cv.pdf",
    "https://private.blob.vercel-storage.com.evil.example/cv.pdf",
    "https://evil.example/x.private.blob.vercel-storage.com/cv.pdf",
  ]) {
    assert.strictEqual(await authFor(other), null, other);
  }
});

async function ownerEmail(envOver: Record<string, string | undefined>, isProduction = true) {
  let payload: ResendSendPayload | undefined;
  const res = await handleCVRequestPost(
    new Request("http://evil.example/api/cv-request?locale=ar", {
      method: "POST",
      headers: { "x-real-ip": "203.0.113.1" },
      body: JSON.stringify({ fullName: "Marcus Vance", email: "marcus@example.com", purpose: "Hiring for a role" }),
    }),
    {
      env: { ...env, ...envOver },
      strategy: "standard",
      isProduction,
      rateLimiter: { check: async () => ({ allowed: true, remaining: 1, resetSeconds: 1 }) },
      resendClient: { emails: { send: async (p) => ((payload = p), { data: { id: "1" } }) } },
    }
  );
  assert.strictEqual(res.status, 200);
  return payload!;
}

test("The owner's email carries a working link on the configured site, not the request's host", async () => {
  const { text, html, subject } = await ownerEmail({ NEXT_PUBLIC_SITE_URL: "https://my-site.example" });
  assert.strictEqual(subject, "CV Request");
  assert.ok(!text.includes("evil.example") && !html!.includes("evil.example"));
  const link = /https:\/\/my-site\.example\/api\/cv-request\/approve\?token=(\S+)/.exec(text);
  assert.ok(link);
  assert.ok(html!.includes(link[0]));
  const data = verifyApprovalToken(link[1], SECRET, new Date());
  assert.strictEqual(data?.email, "marcus@example.com");
  assert.strictEqual(data?.locale, "ar");
});

test("Without complete setup, the request email arrives without a link", async () => {
  for (const missing of [
    { CV_APPROVAL_SECRET: undefined },
    { CV_APPROVAL_SECRET: "too-short" },
    { CV_PDF_URL: undefined },
    { CV_PDF_URL: "http://files.example.com/cv.pdf" },
    { CV_PDF_URL: "https://abc123.private.blob.vercel-storage.com/cv.pdf" }, // no store token
    { UPSTASH_REDIS_REST_TOKEN: undefined },
  ]) {
    const { text } = await ownerEmail(missing);
    assert.ok(!text.includes("/approve"), JSON.stringify(missing));
    assert.ok(text.includes("marcus@example.com"));
  }
});
