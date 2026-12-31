export type Locale = "en" | "ar";
export type Direction = "ltr" | "rtl";

export interface Localized<T = string> {
  en: T;
  ar: T;
}

export type ProjectCategory =
  | "flagship"
  | "backend-api"
  | "fullstack"
  | "academic";

export type ProjectVerificationStatus =
  | "verified-production"
  | "verified-demo"
  | "verified-code"
  | "pending-verification"
  | "provisional";

/**
 * Special drawings (`ProjectArt.tsx`) and demos (`DEMOS` in `CaseStudyView.tsx`).
 * A project without one shows its pictures.
 */
export type ProjectDiagram = "mishwar" | "storefront" | "approvals";

export interface ProjectLinks {
  liveDemo?: string;
  github?: string;
  cicd?: string;
}

/** A screenshot shown on the home page and the project page. */
export interface ProjectPicture {
  /** Address under /assets, e.g. /assets/projects/orbit/cover/image.webp */
  image: string;
  /** The same screen in Arabic; the Arabic site falls back to `image`. */
  imageAr?: string;
  alt: Localized;
  /** Where the light falls first, in percent from the left and from the top. */
  light?: { x: number; y: number };
}

/**
 * A project's video. The files are in public/films/<slug>/ and are made by
 * `npm run film`, which also fills in everything here except the links.
 */
export interface ProjectFilm {
  youtube: Partial<Localized>;
  /** Length of each language's video. */
  seconds: Localized<number>;
  /** The day the files were made, YYYY-MM-DD. */
  date: string;
  /** Changes when the files change, so nobody gets an old one from a cache. */
  version: string;
}

export interface Project {
  id: string;
  slug: string;
  title: Localized;
  tagline: Localized;
  category: ProjectCategory;
  ownership: Localized;
  role: Localized;
  period?: Localized;
  featured: boolean;
  status: ProjectVerificationStatus;
  links: ProjectLinks;
  techStack: string[];
  keyFeatures: Localized<string[]>;
  verifiedHighlights: Localized<string[]>;
  architectureHighlights: Localized<string[]>;
  overview: Localized;
  problem: Localized;
  solution: Localized;
  challenges: Localized<string[]>;
  lessonsLearned: Localized<string[]>;
  disclaimers?: Localized<string[]>;
  /** Drafts (false) are never rendered, listed, or included in the sitemap. */
  published: boolean;
  /** Directory order and prev/next navigation, ascending. */
  order: number;
  /** Slot in the home "Selected Work" grid, ascending; null keeps it off the home page. */
  homeOrder: number | null;
  /** Built within a team (shows the team badge). */
  team: boolean;
  /** Last content update, YYYY-MM-DD (sitemap lastModified). */
  updatedAt: string;
  diagram: ProjectDiagram | null;
  /** Wide screenshot. */
  cover?: ProjectPicture;
  /** Phone screenshot. */
  phone?: ProjectPicture;
  /** Video in both languages, with a silent loop for the card. Needs a `cover`. */
  film?: ProjectFilm;
}

/** A project whose video is ready (see `hasFilm` in src/lib/films.ts). */
export type FilmProject = Project & { film: ProjectFilm; cover: ProjectPicture };

export type SkillLevel = "core" | "familiar" | "workflow";

export interface SkillItem {
  name: string;
  /** For the Arabic site, when the name is a phrase. Product names (Laravel, React) don't need one. */
  nameAr?: string;
  level: SkillLevel;
  verifiedInProjects?: string[]; // IDs of projects referencing this competency
}

export interface SkillGroup {
  id: string;
  title: Localized;
  description: Localized;
  skills: SkillItem[];
}

export type JourneyType = "experience" | "program" | "education";

export interface JourneyEntry {
  id: string;
  type: JourneyType;
  title: Localized;
  organization: Localized;
  period: Localized;
  location: Localized;
  role?: Localized;
  description: Localized;
  highlights: Localized<string[]>;
  verified: boolean;
  disclaimer?: Localized;
}

export interface TawjihiHighlight {
  title: Localized;
  score: number;
  displayScore: Localized;
  context: Localized;
  /** Scan with the private details covered. */
  document: string;
}

export interface EducationEntry {
  degree: Localized;
  institution: Localized;
  faculty: Localized;
  grade: Localized;
  percentage: number;
  location: Localized;
  period: Localized;
  /** Scan of the degree in each language, with the private details covered. */
  document: Localized;
  tawjihiHighlight?: TawjihiHighlight;
}

export interface Certification {
  id: string;
  title: Localized;
  issuer: Localized;
  trainingCenter?: Localized;
  hours?: number;
  grade?: Localized;
  /** Left out when the certificate shows no date. */
  dateRange?: Localized;
  /** Scan of the certificate; without it the site shows the details only. */
  image?: string;
  /** Opens this certificate on the issuer's own checking page. */
  verifyUrl?: string;
  /** How many courses the whole program has, when it isn't finished yet. */
  totalParts?: number;
  /** Certificates that share this card; visitors slide through them. */
  parts?: CertificatePart[];
  verified: boolean;
}

/** One certificate in a group, such as one course of a program. */
export interface CertificatePart {
  title: Localized;
  hours?: number;
  dateRange?: Localized;
  image: string;
}

export interface AIWorkflowTool {
  name: string;
  category: Localized;
  description: Localized;
  tasks: Localized<string[]>;
}

/** Shape of content/profile.json */
export interface ProfileContent {
  portrait: {
    /** Transparent background, face in the upper middle (see docs/content-guide.md). */
    image: string;
    alt: Localized;
  };
}

/** Shape of content/skills.json */
export interface SkillsContent {
  groups: SkillGroup[];
  aiWorkflowTools: AIWorkflowTool[];
}

/** Shape of content/journey.json */
export interface JourneyContent {
  entries: JourneyEntry[];
}

/** Shape of content/certifications.json */
export interface CertificationsContent {
  items: Certification[];
}
