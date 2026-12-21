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

/** Registered per-project visuals rendered on the case study page. */
export type ProjectDiagram = "mishwar";

export interface ProjectLinks {
  liveDemo?: string;
  github?: string;
  cicd?: string;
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
}

export type SkillLevel = "core" | "familiar" | "workflow";

export interface SkillItem {
  name: string;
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
}

export interface EducationEntry {
  degree: Localized;
  institution: Localized;
  faculty: Localized;
  grade: Localized;
  percentage: number;
  location: Localized;
  period: Localized;
  tawjihiHighlight?: TawjihiHighlight;
}

export interface Certification {
  id: string;
  title: Localized;
  issuer: Localized;
  trainingCenter?: Localized;
  hours?: number;
  grade?: Localized;
  dateRange: Localized;
  imagePlaceholder: string;
  verified: boolean;
}

export interface AIWorkflowTool {
  name: string;
  category: Localized;
  description: Localized;
  tasks: Localized<string[]>;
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
