/**
 * Signed CV approval links. The token carries the request itself, so nothing
 * is stored until the owner approves. Server-only.
 */
import { createHmac, timingSafeEqual } from "node:crypto";

export const APPROVAL_TTL_SECONDS = 14 * 24 * 60 * 60;

export interface ApprovalRequest {
  requestId: string;
  name: string;
  email: string;
  organization?: string;
  /** Language of the form, used for the email to the requester. */
  locale: "en" | "ar";
}

export interface ApprovalClaims extends ApprovalRequest {
  /** Expiry, in seconds since the epoch. */
  exp: number;
}

const sign = (body: string, secret: string) =>
  createHmac("sha256", secret).update(`cv-approval:v1:${body}`).digest();

export function createApprovalToken(
  request: ApprovalRequest,
  secret: string,
  now: Date = new Date()
): string {
  const claims: ApprovalClaims = {
    ...request,
    exp: Math.floor(now.getTime() / 1000) + APPROVAL_TTL_SECONDS,
  };
  const body = Buffer.from(JSON.stringify(claims)).toString("base64url");
  return `${body}.${sign(body, secret).toString("base64url")}`;
}

/** The request in the token, or null if it is malformed, forged or expired. */
export function verifyApprovalToken(
  token: string,
  secret: string,
  now: Date = new Date()
): ApprovalClaims | null {
  const [body, signature, ...rest] = token.split(".");
  if (!body || !signature || rest.length > 0) return null;

  const expected = sign(body, secret);
  const actual = Buffer.from(signature, "base64url");
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;

  // Signed by us, so the shape can be trusted from here on.
  const claims = JSON.parse(Buffer.from(body, "base64url").toString()) as ApprovalClaims;
  return claims.exp > now.getTime() / 1000 ? claims : null;
}
