/**
 * Upstash deletes free databases after 14 days without use, which takes both
 * forms offline. A daily Vercel schedule (vercel.json) calls this to prevent it.
 */
import { Redis } from "@upstash/redis";

type Env = Record<string, string | undefined>;

export interface KeepAliveOptions {
  env?: Env;
  ping?: () => Promise<unknown>;
}

function pingRedis({ UPSTASH_REDIS_REST_URL: url, UPSTASH_REDIS_REST_TOKEN: token }: Env) {
  if (!url || !token) throw new Error("Redis is not configured");
  const redis = new Redis({ url, token, retry: { retries: 2 }, signal: () => AbortSignal.timeout(5000) });
  return redis.set("keep-alive", new Date().toISOString());
}

export async function handleKeepAlive(req: Request, options: KeepAliveOptions = {}): Promise<Response> {
  const env = options.env ?? process.env;
  if (!env.CRON_SECRET || req.headers.get("authorization") !== `Bearer ${env.CRON_SECRET}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  try {
    await (options.ping ? options.ping() : pingRedis(env));
    return Response.json({ ok: true });
  } catch (err) {
    const { message, cause } = err as Error & { cause?: { code?: string } };
    console.error("Redis keep-alive failed:", cause?.code ?? message);
    return Response.json({ ok: false }, { status: 503 });
  }
}
