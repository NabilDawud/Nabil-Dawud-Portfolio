/**
 * The page behind the "Review and approve" link in a CV request email.
 *
 * GET only shows the request: mail scanners open links on their own. The CV
 * is sent by the POST from the page's button, once per request. Clicking the
 * button again shows what happened to the first click.
 */
import { Resend } from "resend";
import { personalBrand } from "@/data/personal";
import { escapeHtml } from "@/lib/html";
import { APPROVAL_PATH, getApprovalConfig, type ApprovalConfig } from "./config";
import { getApprovalStore, type ApprovalStore } from "./store";
import { verifyApprovalToken, type ApprovalClaims } from "./token";

export interface CvEmailPayload {
  from: string;
  to: string;
  replyTo: string;
  subject: string;
  text: string;
  html: string;
  attachments: { filename: string; content: Buffer; contentType: string }[];
}

export interface CvEmailClient {
  emails: {
    send(
      payload: CvEmailPayload,
      options?: { idempotencyKey?: string }
    ): Promise<{ data?: unknown; error?: { message: string } | null }>;
  };
}

export interface ApprovalOptions {
  env?: Record<string, string | undefined>;
  isProduction?: boolean;
  now?: Date;
  store?: ApprovalStore;
  fetch?: (url: string, init?: RequestInit) => Promise<Response>;
  resendClient?: CvEmailClient;
  /** How long a second click waits for the first one, in milliseconds. */
  waitMs?: number;
}

const MAX_PDF_BYTES = 10 * 1024 * 1024;

function page(status: number, title: string, body: string): Response {
  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${title}</title>
<style>
  body { font-family: system-ui, sans-serif; line-height: 1.6; max-width: 32rem; margin: 3rem auto; padding: 0 1.25rem; color: #1e293b; }
  dt { font-weight: 600; } dd { margin: 0 0 .75rem; overflow-wrap: anywhere; }
  button { font: inherit; font-weight: 600; padding: .75rem 1.25rem; border: 0; border-radius: .5rem; background: #0f172a; color: #fff; cursor: pointer; }
</style>
</head>
<body>
<h1>${title}</h1>
${body}
</body>
</html>`;
  return new Response(html, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "Referrer-Policy": "no-referrer",
      "X-Robots-Tag": "noindex, nofollow",
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy":
        "default-src 'none'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    },
  });
}

/** One answer for invalid and expired links, so it reveals nothing. */
const unusableLink = () =>
  page(
    400,
    "This link can't be used",
    "<p>It has expired (links work for 14 days) or part of it is missing. Nothing was sent. You can still reply to the request email yourself.</p>"
  );

const approveForm = (token: string, label: string) =>
  `<form method="post" action="${APPROVAL_PATH}">
<input type="hidden" name="token" value="${escapeHtml(token)}">
<button type="submit">${label}</button>
</form>`;

const sentPage = (email: string, at: Date) =>
  page(
    200,
    "CV sent",
    `<p>Your CV was sent to ${escapeHtml(email)} on ${sentAt.format(at)} (UTC). Each request gets it once, so clicking again sends nothing.</p>`
  );

const sentAt = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeStyle: "short", timeZone: "UTC" });

const stillSending = (token: string) =>
  page(
    202,
    "Still sending",
    `<p>An earlier click is still sending your CV. Wait two minutes, then check again. It is safe: the CV won't be sent twice.</p>${approveForm(token, "Check again")}`
  );

const sendFailed = (token: string) =>
  page(
    502,
    "The CV wasn't sent",
    `<p>Something went wrong while sending. The link still works, and it is safe to try again.</p>${approveForm(token, "Try again")}`
  );

function resolve(options: ApprovalOptions) {
  const env = options.env ?? process.env;
  const isProduction = options.isProduction ?? process.env.NODE_ENV === "production";
  return { env, isProduction, now: options.now ?? new Date(), config: getApprovalConfig(env, isProduction) };
}

export async function handleApprovalGet(req: Request, options: ApprovalOptions = {}): Promise<Response> {
  const { config, now } = resolve(options);
  const token = new URL(req.url).searchParams.get("token") ?? "";
  const claims = config && verifyApprovalToken(token, config.secret, now);
  if (!claims) return unusableLink();

  return page(
    200,
    "Send your CV?",
    `<dl>
<dt>Name</dt><dd dir="auto">${escapeHtml(claims.name)}</dd>
<dt>Email</dt><dd>${escapeHtml(claims.email)}</dd>
<dt>Organization</dt><dd dir="auto">${escapeHtml(claims.organization || "Not provided")}</dd>
</dl>
<p>Your CV will be emailed to this address as a PDF. To decline, just close this page.</p>
${approveForm(token, "Approve and send")}`
  );
}

async function fetchCv(
  { pdfUrl, pdfToken }: ApprovalConfig,
  fetch: NonNullable<ApprovalOptions["fetch"]>
): Promise<Buffer> {
  const res = await fetch(pdfUrl, {
    headers: pdfToken ? { authorization: `Bearer ${pdfToken}` } : {},
    cache: "no-store",
    signal: AbortSignal.timeout(15000),
  });
  if (!res.ok) throw new Error(`CV_PDF_URL answered ${res.status}`);
  const pdf = Buffer.from(await res.arrayBuffer());
  // Sharing links often answer with a web page instead of the file.
  if (pdf.subarray(0, 5).toString("latin1") !== "%PDF-") throw new Error("CV_PDF_URL is not a PDF file");
  if (pdf.length > MAX_PDF_BYTES) throw new Error("The CV is larger than 10 MB");
  return pdf;
}

function cvEmail(claims: ApprovalClaims) {
  const ar = claims.locale === "ar";
  const name = personalBrand.name[claims.locale];
  const lines = ar
    ? [
        `مرحباً ${claims.name}،`,
        "شكراً على الاهتمام. سيرتي الذاتية مرفقة بهذه الرسالة بصيغة PDF.",
        "لأي استفسار، يمكن الرد مباشرةً على هذه الرسالة.",
        name,
      ]
    : [
        `Hello ${claims.name},`,
        "Thank you for your interest. My CV is attached to this email as a PDF.",
        "If you have any questions, just reply to this email.",
        name,
      ];
  return {
    subject: ar ? `السيرة الذاتية - ${name}` : `${name} - CV`,
    text: `${lines.join("\n\n")}\n`,
    html: `<div dir="${ar ? "rtl" : "ltr"}" lang="${claims.locale}" style="font-family: sans-serif; line-height: 1.6; color: #1e293b;">${lines
      .map((line) => `<p>${escapeHtml(line)}</p>`)
      .join("")}</div>`,
  };
}

export async function handleApprovalPost(req: Request, options: ApprovalOptions = {}): Promise<Response> {
  const { env, isProduction, now, config } = resolve(options);
  const token = await req
    .formData()
    .then((form) => form.get("token"))
    .catch(() => null);
  const claims = config && typeof token === "string" && verifyApprovalToken(token, config.secret, now);
  if (!claims) return unusableLink();

  const { RESEND_API_KEY: apiKey, RESEND_FROM_EMAIL: from, CONTACT_RECEIVING_EMAIL: owner } = env;
  const store = options.store ?? getApprovalStore(env, isProduction);
  const failed = (reason: unknown) => {
    console.error("CV approval failed:", reason instanceof Error ? reason.message : reason);
    return sendFailed(token as string);
  };
  if (!store || !apiKey || !from || !owner) return failed("missing server configuration");

  // Fetch first: a missing PDF shouldn't use up the link.
  let pdf: Buffer;
  try {
    pdf = await fetchCv(config, options.fetch ?? globalThis.fetch);
  } catch (err) {
    return failed(err);
  }

  const release = () =>
    store.release(claims.requestId).catch(() => console.error("CV approval: could not release the claim"));

  try {
    const giveUpAt = Date.now() + (options.waitMs ?? 20000);
    let claim = await store.claim(claims.requestId);
    while (claim.state === "sending" && Date.now() < giveUpAt) {
      await new Promise((done) => setTimeout(done, 500));
      claim = await store.claim(claims.requestId);
    }
    if (claim.state === "sending") return stillSending(token);
    if (claim.state === "sent") return sentPage(claims.email, claim.at);
  } catch (err) {
    // Without the store, sending only once can't be guaranteed.
    return failed(err);
  }

  try {
    const resend: CvEmailClient = options.resendClient ?? new Resend(apiKey);
    const { error } = await resend.emails.send(
      {
        from,
        to: claims.email,
        replyTo: owner,
        ...cvEmail(claims),
        attachments: [{ filename: "Nabil-Dawud-CV.pdf", content: pdf, contentType: "application/pdf" }],
      },
      // If a send succeeded but looked like a failure, a retry won't send twice.
      { idempotencyKey: `cv-approval/${claims.requestId}` }
    );
    if (error) throw new Error(error.message);
  } catch (err) {
    await release();
    return failed(err);
  }

  // The CV is out, so a failure here must not look like a failed send.
  await store
    .markSent(claims.requestId, now)
    .catch(() => console.error("CV approval: could not record that the CV was sent"));
  return sentPage(claims.email, now);
}
