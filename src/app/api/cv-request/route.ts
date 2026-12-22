import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { Resend } from "resend";
import { extractClientIp, type ProxyTrustStrategy } from "@/lib/client-ip";
import { buildApprovalUrl } from "@/lib/cv-approval/config";
import { validateCVRequestPayload } from "@/lib/cv-request-validator";
import { escapeHtml } from "@/lib/html";
import { checkRateLimit, type IRateLimiter } from "@/lib/rate-limiter";

export interface ResendSendPayload {
  from: string;
  to: string | string[];
  replyTo: string;
  subject: string;
  text: string;
  html?: string;
}

export interface ResendClientLike {
  emails: {
    send(payload: ResendSendPayload): Promise<{
      data?: { id: string } | null;
      error?: { message: string } | null;
    }>;
  };
}

export interface CVRouteOptions {
  resendClient?: ResendClientLike;
  rateLimiter?: IRateLimiter;
  env?: Record<string, string | undefined>;
  strategy?: ProxyTrustStrategy;
  isProduction?: boolean;
}

export async function handleCVRequestPost(
  req: Request,
  options?: CVRouteOptions
): Promise<Response> {
  const isProd =
    options?.isProduction ?? process.env.NODE_ENV === "production";
  const env = options?.env ?? process.env;
  const strategy =
    options?.strategy ||
    (env.TRUSTED_PROXY_STRATEGY as ProxyTrustStrategy | undefined);

  // 1. Resolve Client IP for internal abuse prevention / rate limiting only
  const ipResult = extractClientIp(req.headers, {
    strategy,
    isProduction: isProd,
  });

  if (isProd && (!ipResult.isValid || !ipResult.ip)) {
    return NextResponse.json(
      {
        error:
          "Service temporarily unavailable. Please try again shortly.",
      },
      {
        status: 503,
        headers: {
          "Retry-After": "60",
        },
      }
    );
  }

  const clientIp = ipResult.ip || "127.0.0.1";

  // 2. Multi-instance / persistent Rate Limiting
  const rateLimitRes = options?.rateLimiter
    ? await options.rateLimiter.check(clientIp)
    : await checkRateLimit(clientIp, { isProduction: isProd });

  if (!rateLimitRes.allowed) {
    if (rateLimitRes.reason === "service_unavailable") {
      return NextResponse.json(
        {
          error:
            "Service temporarily unavailable. Please try again shortly.",
        },
        {
          status: 503,
          headers: {
            "Retry-After": String(rateLimitRes.resetSeconds || 60),
          },
        }
      );
    }

    return NextResponse.json(
      { error: "Too many requests. Please try again later." },
      {
        status: 429,
        headers: {
          "Retry-After": String(rateLimitRes.resetSeconds || 60),
        },
      }
    );
  }

  // 3. Pre-flight Content-Length Check (< 100KB)
  const contentLength = parseInt(
    req.headers.get("content-length") || "0",
    10
  );
  if (contentLength > 100 * 1024) {
    return NextResponse.json(
      { error: "Payload too large. Maximum size is 100KB." },
      { status: 413 }
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON payload" },
      { status: 400 }
    );
  }

  const rawBody =
    body && typeof body === "object"
      ? (body as Record<string, unknown>)
      : {};

  // 4. Honeypot check (Silent drop: return 200 without sending email)
  if (
    typeof rawBody._hp_website === "string" &&
    rawBody._hp_website.trim().length > 0
  ) {
    return NextResponse.json({ success: true }, { status: 200 });
  }

  // 5. Input Validation
  const url = new URL(req.url);
  const locale =
    (url.searchParams.get("locale") ||
      (typeof rawBody.locale === "string" ? rawBody.locale : null) ||
      "en") === "ar"
      ? "ar"
      : "en";

  const validation = validateCVRequestPayload(body, locale);
  if (!validation.isValid || !validation.sanitized) {
    return NextResponse.json(
      {
        error: "Validation failed",
        errors: validation.errors,
      },
      { status: 400 }
    );
  }

  // 6. Resend Dispatch
  const apiKey = env.RESEND_API_KEY;
  const fromEmail = env.RESEND_FROM_EMAIL;
  const toEmail = env.CONTACT_RECEIVING_EMAIL;

  if (!apiKey || !fromEmail || !toEmail) {
    console.error("Missing Resend server configuration");
    return NextResponse.json(
      { error: "Email service temporarily unconfigured." },
      { status: 500 }
    );
  }

  const resend: ResendClientLike =
    options?.resendClient || new Resend(apiKey);
  const { sanitized } = validation;

  const formattedDate = new Date().toUTCString();

  // Null until CV approval is set up; the owner then replies by hand.
  const approvalUrl = buildApprovalUrl(
    {
      requestId: randomUUID(),
      name: sanitized.fullName,
      email: sanitized.email,
      organization: sanitized.organization,
      locale,
    },
    req.url,
    env,
    isProd
  );

  // Strict Privacy: Do NOT include IP address in email content
  const textContent = `New CV Request:
Full Name: ${sanitized.fullName}
Email Address: ${sanitized.email}
Organization: ${sanitized.organization || "Not provided"}
Purpose of Request:
${sanitized.purpose}

Submission Date & Time: ${formattedDate}
${approvalUrl ? `\nReview and approve (valid for 14 days, nothing is sent until you confirm):\n${approvalUrl}\n` : ""}`;

  const htmlContent = `
<div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; line-height: 1.6; color: #1e293b;">
  <h2 style="color: #0f172a; border-bottom: 1px solid #e2e8f0; padding-bottom: 8px;">New CV Request</h2>
  <p><strong>Full Name:</strong> ${escapeHtml(sanitized.fullName)}</p>
  <p><strong>Email Address:</strong> <a href="mailto:${escapeHtml(sanitized.email)}">${escapeHtml(sanitized.email)}</a></p>
  <p><strong>Organization:</strong> ${escapeHtml(sanitized.organization || "Not provided")}</p>
  <div style="background-color: #f8fafc; padding: 16px; border-radius: 8px; border-left: 4px solid #0284c7; margin-top: 16px;">
    <strong>Purpose of Request:</strong>
    <p style="white-space: pre-wrap; margin-top: 8px;">${escapeHtml(sanitized.purpose)}</p>
  </div>
  ${
    approvalUrl
      ? `<p style="margin-top: 24px;"><a href="${escapeHtml(approvalUrl)}" style="display: inline-block; padding: 12px 20px; border-radius: 8px; background-color: #0f172a; color: #ffffff; text-decoration: none; font-weight: 600;">Review and approve</a></p>
  <p style="font-size: 12px; color: #64748b;">Valid for 14 days. Nothing is sent until you confirm on the next page.</p>`
      : ""
  }
  <p style="font-size: 12px; color: #64748b; margin-top: 24px;">Submission Date &amp; Time: ${escapeHtml(formattedDate)}</p>
</div>
`;

  try {
    const { error } = await resend.emails.send({
      from: fromEmail,
      to: toEmail,
      replyTo: sanitized.email,
      subject: "CV Request", // Strict: Subject must be exactly "CV Request"
      text: textContent,
      html: htmlContent,
    });

    if (error) {
      console.error("Resend delivery failed:", error.message || error);
      return NextResponse.json(
        { error: "Failed to send request. Please try again later." },
        { status: 500 }
      );
    }

    return NextResponse.json({ success: true }, { status: 200 });
  } catch (err: unknown) {
    const errorMsg = err instanceof Error ? err.message : String(err);
    console.error("Resend execution error:", errorMsg);
    return NextResponse.json(
      { error: "Failed to send request. Please try again later." },
      { status: 500 }
    );
  }
}

export async function POST(req: Request): Promise<Response> {
  return handleCVRequestPost(req);
}
