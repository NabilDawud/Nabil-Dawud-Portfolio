/**
 * Runtime validation for content stored in `content/*.json`.
 *
 * Pure functions with no Node imports: the singleton facades in `src/data/`
 * call these from client bundles too. A failure throws ContentValidationError
 * naming the file and every broken field, so a bad dashboard save fails
 * `next build` instead of shipping.
 */
import type {
  CertificationsContent,
  JourneyContent,
  ProfileContent,
  Project,
  SkillsContent,
} from "@/data/types";

export class ContentValidationError extends Error {
  constructor(
    public readonly file: string,
    public readonly issues: string[]
  ) {
    super(`Invalid content in ${file}: ${issues.join("; ")}`);
    this.name = "ContentValidationError";
  }
}

const PROJECT_STATUSES = [
  "verified-production",
  "verified-demo",
  "verified-code",
  "pending-verification",
  "provisional",
] as const;
const PROJECT_CATEGORIES = ["flagship", "backend-api", "fullstack", "academic"] as const;
const PROJECT_DIAGRAMS = ["mishwar", "storefront", "approvals"] as const;
const SKILL_LEVELS = ["core", "familiar", "workflow"] as const;
const JOURNEY_TYPES = ["experience", "program", "education"] as const;

const SLUG_RE = /^[a-z0-9-]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const EMAIL_RE = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/;
const MAILTO_RE = /mailto:/i;
const YOUTUBE_RE = /^https:\/\/(?:youtu\.be|(?:www\.)?youtube\.com)\/\S+$/;
const VERSION_RE = /^[0-9a-f]{8}$/;
const PICTURE_RE = /^\/assets\/(?:[A-Za-z0-9_-]+\/)*[A-Za-z0-9_-]+\.(?:png|jpe?g|webp|avif)$/i;

const PROJECT_KEYS = new Set([
  "id", "slug", "title", "tagline", "category", "ownership", "role", "period",
  "featured", "status", "links", "techStack", "keyFeatures", "verifiedHighlights",
  "architectureHighlights", "overview", "problem", "solution", "challenges",
  "lessonsLearned", "disclaimers", "published", "order", "homeOrder", "team",
  "updatedAt", "diagram", "cover", "phone", "film",
]);
const LINK_KEYS = ["liveDemo", "github", "cicd"] as const;
const FILM_KEYS = ["youtube", "seconds", "date", "version"];
const LOCALES = ["en", "ar"] as const;

type Rec = Record<string, unknown>;

const isRecord = (v: unknown): v is Rec =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Collects issues for one file; `strict` means text must be non-empty. */
class Checker {
  issues: string[] = [];
  constructor(private strict: boolean) {}

  add(issue: string) {
    this.issues.push(issue);
  }

  string(obj: Rec, key: string, path: string, { optional = false } = {}) {
    const v = obj[key];
    if (v === undefined && optional) return;
    if (typeof v !== "string") return this.add(`${path} must be a string`);
    if (this.strict && v.trim() === "") this.add(`${path} must not be empty`);
  }

  boolean(obj: Rec, key: string, path: string, { optional = false } = {}) {
    const v = obj[key];
    if (v === undefined && optional) return;
    if (typeof v !== "boolean") this.add(`${path} must be true or false`);
  }

  number(obj: Rec, key: string, path: string, { optional = false } = {}) {
    const v = obj[key];
    if (v === undefined && optional) return;
    if (typeof v !== "number" || !Number.isFinite(v)) this.add(`${path} must be a number`);
  }

  oneOf(obj: Rec, key: string, path: string, allowed: readonly string[]) {
    const v = obj[key];
    if (typeof v !== "string" || !allowed.includes(v)) {
      this.add(`${path} must be one of ${allowed.join(", ")}`);
    }
  }

  httpsUrl(obj: Rec, key: string, path: string) {
    const v = obj[key];
    if (v === undefined) return;
    if (typeof v !== "string" || !/^https:\/\/[^\s]+$/.test(v)) this.add(`${path} must be an https URL`);
  }

  stringList(v: unknown, path: string) {
    if (!Array.isArray(v)) return this.add(`${path} must be a list`);
    v.forEach((item, i) => {
      if (typeof item !== "string") this.add(`${path}[${i}] must be a string`);
      else if (this.strict && item.trim() === "") this.add(`${path}[${i}] must not be empty`);
    });
  }

  localized(obj: Rec, key: string, path: string, { optional = false } = {}) {
    const v = obj[key];
    if (v === undefined && optional) return;
    if (!isRecord(v)) return this.add(`${path} must be an object with en and ar`);
    this.string(v, "en", `${path}.en`);
    this.string(v, "ar", `${path}.ar`);
  }

  localizedList(obj: Rec, key: string, path: string, { optional = false } = {}) {
    const v = obj[key];
    if (v === undefined && optional) return;
    if (!isRecord(v)) return this.add(`${path} must be an object with en and ar lists`);
    this.stringList(v.en, `${path}.en`);
    this.stringList(v.ar, `${path}.ar`);
  }

  picture(obj: Rec, key: string, path: string, { optional = false } = {}) {
    const v = obj[key];
    if (v === undefined && optional) return;
    if (typeof v !== "string" || !PICTURE_RE.test(v)) {
      this.add(`${path} must be a PNG, JPG, WebP or AVIF under /assets`);
    }
  }

  /** Published content can't keep the "TODO:" prompts `project:new` writes. */
  noTodos(value: unknown, path: string) {
    if (!this.strict) return;
    if (typeof value === "string") {
      if (/^\s*TODO:/i.test(value)) this.add(`${path} still has TODO text`);
    } else if (typeof value === "object" && value !== null) {
      for (const [key, v] of Object.entries(value)) this.noTodos(v, path ? `${path}.${key}` : key);
    }
  }

  noEmails(value: unknown, path: string) {
    const text = JSON.stringify(value);
    if (EMAIL_RE.test(text)) this.add(`${path} must not contain an email address`);
    if (MAILTO_RE.test(text)) this.add(`${path} must not contain a mailto: link`);
  }

  done<T>(file: string, value: unknown): T {
    if (this.issues.length > 0) throw new ContentValidationError(file, this.issues);
    return value as T;
  }
}

function checkFilm(c: Checker, film: unknown, hasCover: boolean) {
  if (film === undefined) return;
  if (!isRecord(film)) return c.add("film must be an object");
  for (const key of Object.keys(film)) {
    if (!FILM_KEYS.includes(key)) c.add(`unknown field "film.${key}"`);
  }
  if (!film.version) return c.add('film has no files yet: run "npm run film -- <slug> <folder>"');

  const youtube = isRecord(film.youtube) ? film.youtube : {};
  const seconds = isRecord(film.seconds) ? film.seconds : {};
  for (const locale of LOCALES) {
    const link = youtube[locale];
    if (link !== undefined && !(typeof link === "string" && YOUTUBE_RE.test(link))) {
      c.add(`film.youtube.${locale} must be a https link to YouTube`);
    }
    if (!Number.isInteger(seconds[locale]) || (seconds[locale] as number) < 1) {
      c.add(`film.seconds.${locale} must be a whole number above 0`);
    }
  }
  if (typeof film.date !== "string" || !DATE_RE.test(film.date)) {
    c.add("film.date must be a YYYY-MM-DD date");
  }
  if (typeof film.version !== "string" || !VERSION_RE.test(film.version)) {
    c.add("film.version must be the 8 characters npm run film writes");
  }
  if (!hasCover) c.add("film needs a wide picture to stand in");
}

export function validateProject(raw: unknown, file: string): Project {
  if (!isRecord(raw)) throw new ContentValidationError(file, ["project must be an object"]);

  const published = raw.published;
  const c = new Checker(published === true);
  c.boolean(raw, "published", "published");

  for (const key of Object.keys(raw)) {
    if (!PROJECT_KEYS.has(key)) c.add(`unknown field "${key}"`);
  }

  c.string(raw, "slug", "slug");
  if (typeof raw.slug === "string" && !SLUG_RE.test(raw.slug)) {
    c.add("slug must be lowercase letters, digits and hyphens");
  }
  if (raw.id !== raw.slug) c.add("id must equal slug");

  c.localized(raw, "title", "title");
  c.localized(raw, "tagline", "tagline");
  c.oneOf(raw, "category", "category", PROJECT_CATEGORIES);
  c.localized(raw, "ownership", "ownership");
  c.localized(raw, "role", "role");
  c.localized(raw, "period", "period", { optional: true });
  c.boolean(raw, "featured", "featured");
  c.oneOf(raw, "status", "status", PROJECT_STATUSES);

  if (!isRecord(raw.links)) {
    c.add("links must be an object");
  } else {
    for (const key of Object.keys(raw.links)) {
      if (!(LINK_KEYS as readonly string[]).includes(key)) c.add(`unknown field "links.${key}"`);
    }
    for (const key of LINK_KEYS) c.httpsUrl(raw.links, key, `links.${key}`);
  }

  c.stringList(raw.techStack, "techStack");
  c.localizedList(raw, "keyFeatures", "keyFeatures");
  c.localizedList(raw, "verifiedHighlights", "verifiedHighlights");
  c.localizedList(raw, "architectureHighlights", "architectureHighlights");
  c.localized(raw, "overview", "overview");
  c.localized(raw, "problem", "problem");
  c.localized(raw, "solution", "solution");
  c.localizedList(raw, "challenges", "challenges");
  c.localizedList(raw, "lessonsLearned", "lessonsLearned");
  c.localizedList(raw, "disclaimers", "disclaimers", { optional: true });

  c.number(raw, "order", "order");
  if (raw.homeOrder !== null) c.number(raw, "homeOrder", "homeOrder (number or null)");
  c.boolean(raw, "team", "team");
  if (typeof raw.updatedAt !== "string" || !DATE_RE.test(raw.updatedAt)) {
    c.add("updatedAt must be a YYYY-MM-DD date");
  }
  if (raw.diagram !== null && !(PROJECT_DIAGRAMS as readonly unknown[]).includes(raw.diagram)) {
    c.add(`diagram must be null or one of ${PROJECT_DIAGRAMS.join(", ")}`);
  }

  for (const key of ["cover", "phone"] as const) {
    const picture = raw[key];
    if (picture === undefined) continue;
    if (!isRecord(picture)) {
      c.add(`${key} must be an object with image and alt`);
      continue;
    }
    c.picture(picture, "image", `${key}.image`);
    c.picture(picture, "imageAr", `${key}.imageAr`, { optional: true });
    c.localized(picture, "alt", `${key}.alt`);
    const light = picture.light;
    const percent = (v: unknown) => typeof v === "number" && v >= 0 && v <= 100;
    if (light !== undefined && !(isRecord(light) && percent(light.x) && percent(light.y))) {
      c.add(`${key}.light must have x and y between 0 and 100`);
    }
  }

  if (raw.diagram === "storefront" && !(raw.cover && raw.phone)) {
    c.add('diagram "storefront" needs a wide picture and a phone picture');
  }

  checkFilm(c, raw.film, raw.cover !== undefined);

  c.noTodos(raw, "");

  // Drafts are committed to a public repo too, so the privacy rule always applies.
  c.noEmails(raw, "project");

  return c.done<Project>(file, raw);
}

export function validateProjectSet(projects: Project[], file = "content/projects"): void {
  const issues: string[] = [];
  const seen = new Set<string>();
  const homeSlots = new Map<number, string>();

  for (const p of projects) {
    if (seen.has(p.id)) issues.push(`duplicate project id "${p.id}"`);
    seen.add(p.id);

    if (p.published && p.homeOrder !== null) {
      const other = homeSlots.get(p.homeOrder);
      if (other) issues.push(`homeOrder ${p.homeOrder} is used by both "${other}" and "${p.id}"`);
      homeSlots.set(p.homeOrder, p.id);
    }
  }

  if (issues.length > 0) throw new ContentValidationError(file, issues);
}

function checkUniqueIds(c: Checker, items: unknown[], path: string) {
  const seen = new Set<unknown>();
  items.forEach((item, i) => {
    const id = isRecord(item) ? item.id : undefined;
    if (typeof id !== "string" || id === "") c.add(`${path}[${i}].id must be a non-empty string`);
    else if (seen.has(id)) c.add(`duplicate id "${id}" in ${path}`);
    seen.add(id);
  });
}

export function validateSkills(
  raw: unknown,
  projectIds: string[] | null,
  file: string
): SkillsContent {
  const c = new Checker(true);
  if (!isRecord(raw) || !Array.isArray(raw.groups) || !Array.isArray(raw.aiWorkflowTools)) {
    throw new ContentValidationError(file, ["must have groups and aiWorkflowTools lists"]);
  }

  checkUniqueIds(c, raw.groups, "groups");
  raw.groups.forEach((g, gi) => {
    const path = `groups[${gi}]`;
    if (!isRecord(g)) return c.add(`${path} must be an object`);
    c.localized(g, "title", `${path}.title`);
    c.localized(g, "description", `${path}.description`);
    if (!Array.isArray(g.skills)) return c.add(`${path}.skills must be a list`);
    g.skills.forEach((s, si) => {
      const sp = `${path}.skills[${si}]`;
      if (!isRecord(s)) return c.add(`${sp} must be an object`);
      c.string(s, "name", `${sp}.name`);
      c.string(s, "nameAr", `${sp}.nameAr`, { optional: true });
      c.oneOf(s, "level", `${sp}.level`, SKILL_LEVELS);
      if (s.verifiedInProjects === undefined) return;
      c.stringList(s.verifiedInProjects, `${sp}.verifiedInProjects`);
      if (projectIds && Array.isArray(s.verifiedInProjects)) {
        for (const ref of s.verifiedInProjects) {
          if (!projectIds.includes(ref as string)) {
            c.add(`${sp}.verifiedInProjects references unknown project "${ref}"`);
          }
        }
      }
    });
  });

  raw.aiWorkflowTools.forEach((t, ti) => {
    const path = `aiWorkflowTools[${ti}]`;
    if (!isRecord(t)) return c.add(`${path} must be an object`);
    c.string(t, "name", `${path}.name`);
    c.localized(t, "category", `${path}.category`);
    c.localized(t, "description", `${path}.description`);
    c.localizedList(t, "tasks", `${path}.tasks`);
  });

  c.noEmails(raw, "skills");
  return c.done<SkillsContent>(file, raw);
}

export function validateJourney(raw: unknown, file: string): JourneyContent {
  const c = new Checker(true);
  if (!isRecord(raw) || !Array.isArray(raw.entries)) {
    throw new ContentValidationError(file, ["must have an entries list"]);
  }

  checkUniqueIds(c, raw.entries, "entries");
  raw.entries.forEach((e, i) => {
    const path = `entries[${i}]`;
    if (!isRecord(e)) return c.add(`${path} must be an object`);
    c.oneOf(e, "type", `${path}.type`, JOURNEY_TYPES);
    c.localized(e, "title", `${path}.title`);
    c.localized(e, "organization", `${path}.organization`);
    c.localized(e, "period", `${path}.period`);
    c.localized(e, "location", `${path}.location`);
    c.localized(e, "role", `${path}.role`, { optional: true });
    c.localized(e, "description", `${path}.description`);
    c.localizedList(e, "highlights", `${path}.highlights`);
    c.boolean(e, "verified", `${path}.verified`);
    c.localized(e, "disclaimer", `${path}.disclaimer`, { optional: true });
  });

  c.noEmails(raw, "journey");
  return c.done<JourneyContent>(file, raw);
}

function checkCertificateParts(c: Checker, item: Rec, path: string) {
  const { parts, totalParts } = item;
  if (parts === undefined) return;
  if (!Array.isArray(parts) || parts.length === 0) return c.add(`${path}.parts must be a list with certificates`);
  if (typeof totalParts === "number" && totalParts < parts.length) {
    c.add(`${path}.totalParts is smaller than the number of certificates in the group`);
  }
  parts.forEach((part, i) => {
    const partPath = `${path}.parts[${i}]`;
    if (!isRecord(part)) return c.add(`${partPath} must be an object`);
    c.localized(part, "title", `${partPath}.title`);
    c.number(part, "hours", `${partPath}.hours`, { optional: true });
    c.localized(part, "dateRange", `${partPath}.dateRange`, { optional: true });
    c.picture(part, "image", `${partPath}.image`);
  });
}

export function validateCertifications(raw: unknown, file: string): CertificationsContent {
  const c = new Checker(true);
  if (!isRecord(raw) || !Array.isArray(raw.items)) {
    throw new ContentValidationError(file, ["must have an items list"]);
  }

  checkUniqueIds(c, raw.items, "items");
  raw.items.forEach((item, i) => {
    const path = `items[${i}]`;
    if (!isRecord(item)) return c.add(`${path} must be an object`);
    c.localized(item, "title", `${path}.title`);
    c.localized(item, "issuer", `${path}.issuer`);
    c.localized(item, "trainingCenter", `${path}.trainingCenter`, { optional: true });
    c.number(item, "hours", `${path}.hours`, { optional: true });
    c.localized(item, "grade", `${path}.grade`, { optional: true });
    c.localized(item, "dateRange", `${path}.dateRange`, { optional: true });
    c.picture(item, "image", `${path}.image`, { optional: true });
    c.httpsUrl(item, "verifyUrl", `${path}.verifyUrl`);
    c.number(item, "totalParts", `${path}.totalParts`, { optional: true });
    checkCertificateParts(c, item, path);
    c.boolean(item, "verified", `${path}.verified`);
  });

  c.noEmails(raw, "certifications");
  return c.done<CertificationsContent>(file, raw);
}

export function validateProfile(raw: unknown, file: string): ProfileContent {
  const c = new Checker(true);
  if (!isRecord(raw) || !isRecord(raw.portrait)) {
    throw new ContentValidationError(file, ["must have a portrait"]);
  }
  c.picture(raw.portrait, "image", "portrait.image");
  c.localized(raw.portrait, "alt", "portrait.alt");
  c.noEmails(raw, "profile");
  return c.done<ProfileContent>(file, raw);
}
