/**
 * Bring content saved by the Keystatic dashboard into the shapes the site
 * uses. Runs before validation; pure, client-safe, never mutates its input.
 *
 * What Keystatic actually writes (observed on real saves, 2026-12-21):
 * - empty strings are left out, so an empty en/ar pair is `{}` and a pair
 *   with only English is `{ "en": "..." }`
 * - empty integer and URL fields are left out or written as `null`
 * - select fields can't be null (`diagram: "none"`)
 * - there is no `id` field for projects; it always equals the slug
 * - an image field that was never filled in is left out, but the object
 *   around it is still written (`"cover": { "alt": {} }`)
 */

type Rec = Record<string, unknown>;
type PairKind = "text" | "list";

const isRecord = (v: unknown): v is Rec =>
  typeof v === "object" && v !== null && !Array.isArray(v);

/** Fill a missing side of an en/ar pair with "" (text) or [] (list). */
function fillPair(v: unknown, kind: PairKind): unknown {
  if (!isRecord(v)) return v;
  const empty = () => (kind === "list" ? [] : "");
  return { ...v, en: v.en ?? empty(), ar: v.ar ?? empty() };
}

function isEmptyPair(v: unknown): boolean {
  if (!isRecord(v)) return false;
  const empty = (x: unknown) =>
    x === undefined ||
    (typeof x === "string" && x.trim() === "") ||
    (Array.isArray(x) && x.length === 0);
  return empty(v.en) && empty(v.ar);
}

interface Shape {
  text?: string[];
  lists?: string[];
  /** Optional keys removed when null or an empty pair. */
  optional?: string[];
}

function normalizeRecord(obj: Rec, shape: Shape): Rec {
  const out: Rec = { ...obj };
  for (const key of shape.optional ?? []) {
    if (out[key] === null || isEmptyPair(out[key])) delete out[key];
  }
  for (const key of shape.text ?? []) if (key in out) out[key] = fillPair(out[key], "text");
  for (const key of shape.lists ?? []) if (key in out) out[key] = fillPair(out[key], "list");
  return out;
}

const PROJECT: Shape = {
  text: ["title", "tagline", "ownership", "role", "period", "overview", "problem", "solution"],
  lists: ["keyFeatures", "verifiedHighlights", "architectureHighlights", "challenges", "lessonsLearned", "disclaimers"],
  optional: ["period", "disclaimers"],
};

const JOURNEY_ENTRY: Shape = {
  text: ["title", "organization", "period", "location", "role", "description", "disclaimer"],
  lists: ["highlights"],
  optional: ["role", "disclaimer"],
};

const CERTIFICATION: Shape = {
  text: ["title", "issuer", "trainingCenter", "grade", "dateRange"],
  optional: ["trainingCenter", "hours", "grade", "dateRange", "image", "verifyUrl", "totalParts"],
};

const CERTIFICATE_PART: Shape = {
  text: ["title", "dateRange"],
  optional: ["hours", "dateRange"],
};

function normalizeCertification(raw: Rec): Rec {
  const { parts, ...cert } = normalizeRecord(raw, CERTIFICATION);
  // Keystatic writes an empty list for a single certificate.
  if (!Array.isArray(parts) || parts.length === 0) return cert;
  return { ...cert, parts: parts.map((p) => (isRecord(p) ? normalizeRecord(p, CERTIFICATE_PART) : p)) };
}

const SKILL_GROUP: Shape = { text: ["title", "description"] };
const AI_TOOL: Shape = { text: ["category", "description"], lists: ["tasks"] };

/** Keystatic saves an empty field as `null` or ""; the site expects no key. */
const filled = (obj: Rec): Rec =>
  Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== null && v !== ""));

/** Drop a picture nobody uploaded; otherwise complete its description. */
function normalizePicture(v: unknown): unknown {
  if (!isRecord(v)) return v ?? undefined;
  if (!v.image) return undefined;
  const out: Rec = { ...v, alt: fillPair(v.alt ?? {}, "text") };
  if (!out.imageAr) delete out.imageAr;
  const light = out.light;
  if (!isRecord(light) || typeof light.x !== "number" || typeof light.y !== "number") delete out.light;
  return out;
}

/** Drop a film nobody prepared; otherwise leave out only its empty parts. */
function normalizeFilm(v: unknown): unknown {
  if (!isRecord(v)) return v ?? undefined;
  const { youtube = {}, seconds = {}, ...rest } = filled(v);
  const out: Rec = {
    youtube: isRecord(youtube) ? filled(youtube) : youtube,
    seconds: isRecord(seconds) ? filled(seconds) : seconds,
    ...rest,
  };
  const isEmpty = Object.values(out).every((part) => isRecord(part) && Object.keys(part).length === 0);
  return isEmpty ? undefined : out;
}

export function normalizeProject(raw: unknown): unknown {
  if (!isRecord(raw)) return raw;
  const out = normalizeRecord(raw, PROJECT);

  if (out.id === undefined && typeof out.slug === "string") out.id = out.slug;
  if (isRecord(out.links)) out.links = filled(out.links);
  for (const [key, normalize] of [
    ["cover", normalizePicture],
    ["phone", normalizePicture],
    ["film", normalizeFilm],
  ] as const) {
    const value = normalize(out[key]);
    if (value === undefined) delete out[key];
    else out[key] = value;
  }
  if (out.diagram === "none") out.diagram = null;
  if (out.homeOrder === undefined) out.homeOrder = null;
  return out;
}

export function normalizeSkills(raw: unknown): unknown {
  if (!isRecord(raw) || !Array.isArray(raw.groups)) return raw;
  return {
    ...raw,
    groups: raw.groups.map((g) => {
      if (!isRecord(g)) return g;
      const group = normalizeRecord(g, SKILL_GROUP);
      if (Array.isArray(group.skills)) {
        group.skills = group.skills.map((s) => {
          if (!isRecord(s)) return s;
          const skill = { ...s };
          if (!skill.nameAr) delete skill.nameAr;
          const refs = Array.isArray(skill.verifiedInProjects)
            ? skill.verifiedInProjects.filter((r) => typeof r === "string" && r !== "")
            : skill.verifiedInProjects;
          if (refs === null || refs === undefined || (Array.isArray(refs) && refs.length === 0)) {
            delete skill.verifiedInProjects;
          } else {
            skill.verifiedInProjects = refs;
          }
          return skill;
        });
      }
      return group;
    }),
    aiWorkflowTools: Array.isArray(raw.aiWorkflowTools)
      ? raw.aiWorkflowTools.map((t) => (isRecord(t) ? normalizeRecord(t, AI_TOOL) : t))
      : raw.aiWorkflowTools,
  };
}

export function normalizeJourney(raw: unknown): unknown {
  if (!isRecord(raw) || !Array.isArray(raw.entries)) return raw;
  return {
    ...raw,
    entries: raw.entries.map((e) => (isRecord(e) ? normalizeRecord(e, JOURNEY_ENTRY) : e)),
  };
}

export function normalizeCertifications(raw: unknown): unknown {
  if (!isRecord(raw) || !Array.isArray(raw.items)) return raw;
  return {
    ...raw,
    items: raw.items.map((c) => (isRecord(c) ? normalizeCertification(c) : c)),
  };
}

export function normalizeProfile(raw: unknown): unknown {
  if (!isRecord(raw) || !isRecord(raw.portrait)) return raw;
  return { ...raw, portrait: { ...raw.portrait, alt: fillPair(raw.portrait.alt ?? {}, "text") } };
}
