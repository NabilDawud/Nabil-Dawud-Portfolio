/** Remembers which CV requests were approved, so each link works once. */
import { Redis } from "@upstash/redis";
import { APPROVAL_TTL_SECONDS } from "./token";

export interface ApprovalStore {
  /** True for the first caller only. Throws if the store can't be reached. */
  claim(requestId: string): Promise<boolean>;
  /** Undo a claim after a failed send, so the link can be used again. */
  release(requestId: string): Promise<void>;
}

export function createMemoryStore(): ApprovalStore {
  const claimed = new Set<string>();
  return {
    async claim(id) {
      if (claimed.has(id)) return false;
      claimed.add(id);
      return true;
    },
    async release(id) {
      claimed.delete(id);
    },
  };
}

function createRedisStore(url: string, token: string): ApprovalStore {
  const redis = new Redis({
    url,
    token,
    retry: { retries: 1 },
    signal: () => AbortSignal.timeout(5000),
  });
  const key = (id: string) => `cv:approved:${id}`;
  return {
    async claim(id) {
      return (await redis.set(key(id), 1, { nx: true, ex: APPROVAL_TTL_SECONDS })) === "OK";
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
