/**
 * Live, verifiable project signals read from public sources: the GitHub API
 * (last push, language shares, CI result) and the live demo URL (reachable
 * or not). Server-only.
 *
 * These only add to a page, so nothing here throws: any error, rate limit or
 * timeout returns null and the UI simply leaves the signal out. Responses are
 * cached by Next's data cache for a day (pages use ISR with the same window).
 */
import type { ProjectLinks } from "@/data/types";

export interface LanguageShare {
  name: string;
  /** Share of the repository's bytes, one decimal place. */
  percent: number;
}

export interface RepoSignals {
  /** ISO time of the last push to any branch. */
  pushedAt: string;
  languages: LanguageShare[];
  /** "passing" only when the latest completed run on the default branch succeeded. */
  ci: "passing" | null;
  checkedAt: string;
}

export interface DemoSignal {
  /** ISO time the demo answered with a success status. */
  checkedAt: string;
}

export interface ProjectSignals {
  repo: RepoSignals | null;
  demo: DemoSignal | null;
}

export type FetchLike = (
  input: string,
  init?: RequestInit & { next?: { revalidate?: number | false; tags?: string[] } }
) => Promise<Response>;

export interface SignalDeps {
  fetch?: FetchLike;
  now?: Date;
  /** GitHub token for higher rate limits; defaults to process.env.GITHUB_TOKEN. */
  token?: string;
  timeoutMs?: number;
}

export const SIGNALS_REVALIDATE_SECONDS = 86400;
const CACHE = { revalidate: SIGNALS_REVALIDATE_SECONDS, tags: ["github-signals"] };
const MAX_LANGUAGES = 4;

export function parseGitHubRepo(url: string | undefined): { owner: string; repo: string } | null {
  if (!url) return null;
  const m = /^https:\/\/github\.com\/([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+?)(?:\.git)?\/?$/.exec(url);
  return m ? { owner: m[1], repo: m[2] } : null;
}

function resolve(deps: SignalDeps) {
  return {
    fetch: deps.fetch ?? (globalThis.fetch as FetchLike),
    now: deps.now ?? new Date(),
    token: "token" in deps ? deps.token : process.env.GITHUB_TOKEN,
    timeoutMs: deps.timeoutMs ?? 8000,
  };
}

/** Resolve to null instead of rejecting or hanging. */
async function settle<T>(work: Promise<T>, timeoutMs: number): Promise<T | null> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<null>((r) => {
    timer = setTimeout(() => r(null), timeoutMs);
  });
  try {
    return await Promise.race([work.catch(() => null), timeout]);
  } finally {
    clearTimeout(timer);
  }
}

function languageShares(bytes: Record<string, number>): LanguageShare[] {
  const entries = Object.entries(bytes).filter(([, n]) => typeof n === "number" && n > 0);
  const total = entries.reduce((sum, [, n]) => sum + n, 0);
  if (total === 0) return [];
  const pct = (n: number) => Math.round((n / total) * 1000) / 10;
  const sorted = entries.sort((a, b) => b[1] - a[1]);
  const shares = sorted.slice(0, MAX_LANGUAGES).map(([name, n]) => ({ name, percent: pct(n) }));
  const rest = sorted.slice(MAX_LANGUAGES).reduce((sum, [, n]) => sum + n, 0);
  if (rest > 0) shares.push({ name: "Other", percent: pct(rest) });
  return shares;
}

export async function getRepoSignals(
  githubUrl: string | undefined,
  deps: SignalDeps = {}
): Promise<RepoSignals | null> {
  const parsed = parseGitHubRepo(githubUrl);
  if (!parsed) return null;
  const { fetch, now, token, timeoutMs } = resolve(deps);
  const base = `https://api.github.com/repos/${parsed.owner}/${parsed.repo}`;

  const headers: Record<string, string> = {
    accept: "application/vnd.github+json",
    "x-github-api-version": "2022-11-28",
  };
  if (token) headers.authorization = `Bearer ${token}`;

  const getJson = async (url: string): Promise<unknown> => {
    const res = await fetch(url, { headers, next: CACHE });
    if (!res.ok) throw new Error(`GitHub ${res.status}`);
    return res.json();
  };

  const repo = (await settle(getJson(base), timeoutMs)) as
    | { pushed_at?: unknown; default_branch?: unknown }
    | null;
  if (!repo || typeof repo.pushed_at !== "string") return null;
  const branch = typeof repo.default_branch === "string" ? repo.default_branch : "main";

  const [languages, runs] = await Promise.all([
    settle(getJson(`${base}/languages`), timeoutMs),
    settle(
      getJson(
        `${base}/actions/runs?branch=${encodeURIComponent(branch)}&status=completed&per_page=1&exclude_pull_requests=true`
      ),
      timeoutMs
    ),
  ]);

  const latestRun = (runs as { workflow_runs?: { conclusion?: unknown }[] } | null)?.workflow_runs?.[0];

  return {
    pushedAt: repo.pushed_at,
    languages: languages && typeof languages === "object" ? languageShares(languages as Record<string, number>) : [],
    ci: latestRun?.conclusion === "success" ? "passing" : null,
    checkedAt: now.toISOString(),
  };
}

export async function getDemoSignal(
  demoUrl: string | undefined,
  deps: SignalDeps = {}
): Promise<DemoSignal | null> {
  if (!demoUrl || !demoUrl.startsWith("https://")) return null;
  const { fetch, now, timeoutMs } = resolve(deps);

  const probe = async (method: "HEAD" | "GET") => {
    const res = await fetch(demoUrl, { method, redirect: "follow", next: CACHE });
    return res.status;
  };

  const reachable = await settle(
    (async () => {
      let status = await probe("HEAD");
      // Some hosts refuse HEAD; ask again with GET before giving up.
      if (status === 405 || status === 403 || status === 501) status = await probe("GET");
      return status >= 200 && status < 400;
    })(),
    timeoutMs
  );

  return reachable ? { checkedAt: now.toISOString() } : null;
}

export async function getProjectSignals(
  project: { links: ProjectLinks },
  deps: SignalDeps = {}
): Promise<ProjectSignals> {
  const [repo, demo] = await Promise.all([
    getRepoSignals(project.links.github, deps),
    getDemoSignal(project.links.liveDemo, deps),
  ]);
  return { repo, demo };
}

/** Signals for many projects, keyed by slug. */
export async function getSignalsBySlug(
  projects: { slug: string; links: ProjectLinks }[],
  deps: SignalDeps = {}
): Promise<Record<string, ProjectSignals>> {
  const results = await Promise.all(projects.map((p) => getProjectSignals(p, deps)));
  return Object.fromEntries(projects.map((p, i) => [p.slug, results[i]]));
}
