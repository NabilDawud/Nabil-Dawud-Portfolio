/**
 * Turn a public GitHub repository into an unpublished project file.
 *
 * Only facts GitHub reports are filled in. Everything else becomes a "TODO:"
 * prompt, which the validator refuses to publish.
 */
import fs from "node:fs";
import path from "node:path";
import { normalizeProject } from "@/lib/content/normalize";
import { loadProjects } from "@/lib/content/projects";
import { validateProject } from "@/lib/content/validate";
import { parseGitHubRepo } from "@/lib/github/signals";

export interface CreateDraftOptions {
  /** Directory of project JSON files. */
  dir?: string;
  /** Overrides the slug derived from the repository name. */
  slug?: string;
  fetch?: (url: string, init?: RequestInit) => Promise<Response>;
  now?: Date;
  /** Optional GitHub token, for a higher rate limit. */
  token?: string;
}

export interface DraftResult {
  slug: string;
  file: string;
  /** Repository topics that weren't recognized as technologies. */
  skippedTopics: string[];
}

interface RepoMetadata {
  name: string;
  html_url: string;
  description: string | null;
  homepage: string | null;
  topics?: string[];
  private: boolean;
}

const MIN_LANGUAGE_SHARE = 0.05;
const ARABIC_RE = /[\u0600-\u06FF]/;
const EMAIL_RE = /\S+@\S+\.\S+|mailto:/i;

/** Topics that name a technology, with the spelling to show on the site. */
const TECH_TOPICS: Record<string, string> = {
  alpinejs: "Alpine.js", bootstrap: "Bootstrap", docker: "Docker", express: "Express",
  expressjs: "Express", filament: "Filament", firebase: "Firebase", frankenphp: "FrankenPHP",
  inertiajs: "Inertia.js", jquery: "jQuery", laravel: "Laravel", livewire: "Livewire",
  maplibre: "MapLibre", mongodb: "MongoDB", mysql: "MySQL", nextjs: "Next.js",
  nodejs: "Node.js", postgresql: "PostgreSQL", prisma: "Prisma ORM", pwa: "PWA",
  react: "React", reactjs: "React", redis: "Redis", sqlite: "SQLite", supabase: "Supabase",
  tailwind: "Tailwind CSS", "tailwind-css": "Tailwind CSS", tailwindcss: "Tailwind CSS",
  typescript: "TypeScript", vite: "Vite", vue: "Vue.js", vuejs: "Vue.js",
};

const todo = (what: string) => ({ en: `TODO: ${what}` });
const todoList = (what: string) => ({ en: [`TODO: ${what}`], ar: [] as string[] });

const slugify = (name: string) =>
  name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

const words = (text: string): string[] => text.toLowerCase().match(/[a-z0-9]+/g) ?? [];

/** The README's first heading, unless it is framework boilerplate or not English. */
function readmeTitle(readme: string, repoName: string): string | null {
  const m = /^#[ \t]+(.+)$|<h1[^>]*>([\s\S]*?)<\/h1>/im.exec(readme);
  const heading = (m?.[1] ?? m?.[2] ?? "").replace(/<[^>]*>/g, "").replace(/[*_`]/g, "").trim();
  if (!heading || heading.length > 80 || ARABIC_RE.test(heading) || EMAIL_RE.test(heading)) return null;
  const nameWords = words(repoName);
  return words(heading).some((w) => nameWords.includes(w)) ? heading : null;
}

function repoNameTitle(name: string): string {
  return name
    .split(/[-_.\s]+/)
    .filter(Boolean)
    .map((w) => w[0].toUpperCase() + w.slice(1))
    .join(" ");
}

function taglineFrom(description: string | null): { en: string; ar?: string } {
  const missing = todo("one-sentence tagline");
  const text = description?.trim();
  if (!text || EMAIL_RE.test(text)) return missing;
  if (!ARABIC_RE.test(text)) return { en: text };
  const parts = text.split(/\s+\|\s+/);
  const ar = parts.filter((p) => ARABIC_RE.test(p)).join(" | ");
  const en = parts.filter((p) => !ARABIC_RE.test(p)).join(" | ");
  return en ? { en, ar } : { ...missing, ar };
}

function techFrom(languages: Record<string, number>, topics: string[]) {
  const total = Object.values(languages).reduce((sum, n) => sum + n, 0);
  const main = Object.entries(languages)
    .filter(([, n]) => n / total >= MIN_LANGUAGE_SHARE)
    .sort((a, b) => b[1] - a[1])
    .map(([name]) => name);
  const isTech = (t: string) => Object.hasOwn(TECH_TOPICS, t);
  return {
    techStack: [...new Set([...main, ...topics.filter(isTech).map((t) => TECH_TOPICS[t])])],
    skippedTopics: topics.filter((t) => !isTech(t)),
  };
}

export async function createProjectDraft(
  repoUrl: string,
  options: CreateDraftOptions = {}
): Promise<DraftResult> {
  const { dir = path.join(process.cwd(), "content", "projects"), now = new Date(), token } = options;
  const fetch = options.fetch ?? globalThis.fetch;

  const parsed = parseGitHubRepo(repoUrl);
  if (!parsed) throw new Error(`Expected a URL like https://github.com/owner/repo, got "${repoUrl}"`);

  const get = (suffix: string, accept = "application/vnd.github+json") => {
    const headers: Record<string, string> = { accept, "x-github-api-version": "2022-11-28" };
    if (token) headers.authorization = `Bearer ${token}`;
    return fetch(`https://api.github.com/repos/${parsed.owner}/${parsed.repo}${suffix}`, {
      headers,
      signal: AbortSignal.timeout(15000),
    });
  };

  const res = await get("");
  if (res.status === 404) throw new Error(`${repoUrl} was not found or private`);
  if (res.status === 403 || res.status === 429) {
    throw new Error("GitHub refused the request, probably its rate limit. Set GITHUB_TOKEN or try again in an hour");
  }
  if (!res.ok) throw new Error(`GitHub answered ${res.status} for ${repoUrl}`);
  const repo = (await res.json()) as RepoMetadata;
  if (repo.private) {
    throw new Error("That repository is private, and drafts are committed to this public one. Add it by hand in the dashboard");
  }

  const slug = options.slug ?? slugify(repo.name);
  if (!/^[a-z0-9-]+$/.test(slug)) {
    throw new Error(`"${slug}" is not a valid slug: use lowercase letters, digits and hyphens (--slug my-project)`);
  }

  const existing = loadProjects({ dir, includeDrafts: true });
  // html_url is the current address, so renamed repos match too.
  const sameRepo = existing.find((p) => {
    const link = parseGitHubRepo(p.links.github);
    return link && `https://github.com/${link.owner}/${link.repo}`.toLowerCase() === repo.html_url.toLowerCase();
  });
  if (sameRepo) throw new Error(`That repository is already in the portfolio as "${sameRepo.slug}"`);
  if (existing.some((p) => p.slug === slug)) {
    throw new Error(`A project named "${slug}" already exists. Pick another with --slug`);
  }

  // Extras: the draft is still useful without them.
  const [languages, readme] = await Promise.all([
    get("/languages")
      .then(async (r) => (r.ok ? ((await r.json()) as Record<string, number>) : {}))
      .catch(() => ({})),
    get("/readme", "application/vnd.github.raw+json")
      .then((r) => (r.ok ? r.text() : ""))
      .catch(() => ""),
  ]);

  const { techStack, skippedTopics } = techFrom(languages, repo.topics ?? []);
  const homepage = repo.homepage?.trim() ?? "";

  // Same shape and key order as a dashboard save: no id, no empty homeOrder.
  const draft = {
    slug,
    published: false,
    order: Math.max(0, ...existing.map((p) => p.order)) + 1,
    team: false,
    updatedAt: now.toISOString().slice(0, 10),
    diagram: "none",
    title: { en: readmeTitle(readme, repo.name) ?? repoNameTitle(repo.name) },
    tagline: taglineFrom(repo.description),
    category: "fullstack",
    ownership: todo("who built it, e.g. solo project or team of 4"),
    role: todo("your role"),
    featured: false,
    status: "pending-verification",
    links: {
      ...(/^https:\/\/\S+$/.test(homepage) ? { liveDemo: homepage } : {}),
      github: repo.html_url,
    },
    techStack,
    keyFeatures: todoList("features you can point to in the code"),
    verifiedHighlights: todoList("claims with evidence (live link, CI, tests)"),
    architectureHighlights: todoList("notable technical decisions"),
    overview: todo("what it is and who it is for"),
    problem: todo("the problem it solves"),
    solution: todo("how it solves it"),
    challenges: todoList("what was hard"),
    lessonsLearned: todoList("what you learned"),
  };

  const file = path.join(dir, `${slug}.json`);
  validateProject(normalizeProject(draft), file);
  fs.writeFileSync(file, `${JSON.stringify(draft, null, 2)}\n`, { flag: "wx" });
  return { slug, file, skippedTopics };
}
