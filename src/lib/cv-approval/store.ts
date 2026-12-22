/** Remembers which CV requests were approved, so each CV is sent once. */
import { randomUUID } from "node:crypto";
import { Redis } from "@upstash/redis";
import { APPROVAL_TTL_SECONDS } from "./token";

/**
 * How long one approval may take. Longer than the route's `maxDuration`, so a
 * send that stopped halfway frees the link instead of using it up.
 */
const SENDING_SECONDS = 120;

export type ClaimResult =
  /** This caller sends the CV. */
  | { state: "claimed" }
  /** Another click is sending it right now. */
  | { state: "sending" }
  | { state: "sent"; at: Date };

export interface ApprovalStore {
  /** Throws if the store can't be reached. */
  claim(requestId: string): Promise<ClaimResult>;
  markSent(requestId: string, at: Date): Promise<void>;
  /** Undo a claim after a failed send, so the link can be used again. */
  release(requestId: string): Promise<void>;
}

export function createMemoryStore(): ApprovalStore {
  const records = new Map<string, Date | "sending">();
  return {
    async claim(id) {
      const record = records.get(id);
      if (record instanceof Date) return { state: "sent", at: record };
      if (record) return { state: "sending" };
      records.set(id, "sending");
      return { state: "claimed" };
    },
    async markSent(id, at) {
      records.set(id, at);
    },
    async release(id) {
      records.delete(id);
    },
  };
}

const SENT = "sent:";

function createRedisStore(url: string, token: string): ApprovalStore {
  const redis = new Redis({
    url,
    token,
    retry: { retries: 1 },
    signal: () => AbortSignal.timeout(5000),
  });
  const key = (id: string) => `cv:approval:${id}`;
  return {
    async claim(id) {
      const mine = `sending:${randomUUID()}`;
      if ((await redis.set(key(id), mine, { nx: true, ex: SENDING_SECONDS })) === "OK") {
        return { state: "claimed" };
      }
      // The client repeats a command when its answer gets lost, and then the
      // second try is refused because of our own first one.
      const record = await redis.get<string>(key(id));
      if (record === mine) return { state: "claimed" };
      return record?.startsWith(SENT)
        ? { state: "sent", at: new Date(record.slice(SENT.length)) }
        : { state: "sending" };
    },
    async markSent(id, at) {
      await redis.set(key(id), `${SENT}${at.toISOString()}`, { ex: APPROVAL_TTL_SECONDS });
    },
    async release(id) {
      await redis.del(key(id));
    },
  };
}

const devStore = createMemoryStore();

/** Null in production without Redis: memory isn't shared between instances. */
export function getApprovalStore(
  env: Record<string, string | undefined>,
  isProduction: boolean
): ApprovalStore | null {
  const { UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token } = env;
  if (url && token) return createRedisStore(url, token);
  return isProduction ? null : devStore;
}
