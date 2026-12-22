import { SITE_URL } from "@/lib/seo";
import { createApprovalToken, type ApprovalRequest } from "./token";

type Env = Record<string, string | undefined>;

export const APPROVAL_PATH = "/api/cv-request/approve";
const MIN_SECRET_LENGTH = 32;

export interface ApprovalConfig {
  secret: string;
  pdfUrl: string;
  /** Sent only when the PDF is in a private Vercel Blob store. */
  pdfToken?: string;
}

const isPrivateBlob = (url: string) =>
  URL.canParse(url) && new URL(url).hostname.endsWith(".private.blob.vercel-storage.com");

/** Approval settings, or null when the feature isn't (fully) set up. */
export function getApprovalConfig(env: Env, isProduction: boolean): ApprovalConfig | null {
  const secret = env.CV_APPROVAL_SECRET ?? "";
  const pdfUrl = env.CV_PDF_URL ?? "";
  const hasRedis = Boolean(env.UPSTASH_REDIS_REST_URL && env.UPSTASH_REDIS_REST_TOKEN);
  const safeUrl =
    /^https:\/\/\S+$/.test(pdfUrl) ||
    (!isProduction && /^http:\/\/(localhost|127\.0\.0\.1)[:/]/.test(pdfUrl));

  if (secret.length < MIN_SECRET_LENGTH || !safeUrl || (isProduction && !hasRedis)) return null;
  if (!isPrivateBlob(pdfUrl)) return { secret, pdfUrl };
  const pdfToken = env.BLOB_READ_WRITE_TOKEN;
  return pdfToken ? { secret, pdfUrl, pdfToken } : null;
}

/**
 * The link for the owner's email, or null when approval isn't set up.
 * Production uses the configured site address: the request's Host header can
 * be forged, which would send a valid link to someone else's server.
 */
export function buildApprovalUrl(
  request: ApprovalRequest,
  requestUrl: string,
  env: Env,
  isProduction: boolean
): string | null {
  const config = getApprovalConfig(env, isProduction);
  if (!config) return null;
  const base = isProduction ? env.NEXT_PUBLIC_SITE_URL || SITE_URL : new URL(requestUrl).origin;
  const url = new URL(APPROVAL_PATH, base);
  url.searchParams.set("token", createApprovalToken(request, config.secret));
  return url.toString();
}
