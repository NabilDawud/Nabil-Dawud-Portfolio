/**
 * Keystatic dashboard schema for content/ (open /keystatic in dev).
 *
 * Field order mirrors the JSON files so dashboard saves give minimal diffs.
 * Empty optional values that Keystatic writes (null, empty en/ar pairs) are
 * normalized away by src/lib/content/normalize.ts, and every file is
 * validated by src/lib/content/validate.ts at build time.
 */
import { collection, config, fields, singleton } from "@keystatic/core";

const SLUG_PATTERN = {
  regex: /^[a-z0-9-]+$/,
  message: "Lowercase letters, digits and hyphens only",
};

/** English and Arabic side by side. */
function localized(label: string, opts: { multiline?: boolean; description?: string } = {}) {
  return fields.object(
    {
      en: fields.text({ label: "English", multiline: opts.multiline }),
      ar: fields.text({ label: "العربية", multiline: opts.multiline }),
    },
    { label, description: opts.description, layout: [6, 6] }
  );
}

/** One list per language (they may differ in length). */
function localizedList(label: string, description?: string) {
  const list = (lang: string) =>
    fields.array(fields.text({ label: "Item", multiline: true }), {
      label: lang,
      itemLabel: (props) => props.value || "(empty)",
    });
  return fields.object({ en: list("English"), ar: list("العربية") }, { label, description, layout: [6, 6] });
}

const OPTIONAL_HINT = "Leave both empty to hide.";

const PUBLIC_HINT =
  "Uploads are saved in a public repository: cover ID numbers, phone numbers and other private details first. PNG, JPG or WebP, 4 MB at most.";

/** A project screenshot, with an optional Arabic version of the same screen. */
function screenshot(label: string, description: string) {
  const file = (name: string, hint?: string) =>
    fields.image({
      label: name,
      description: hint,
      directory: "public/assets/projects",
      publicPath: "/assets/projects/",
    });
  return fields.object(
    {
      image: file("Picture", PUBLIC_HINT),
      imageAr: file("Picture for the Arabic site", "Only if the app itself has an Arabic screen."),
      alt: localized("Description", { description: "One sentence for people who can't see the picture." }),
      light: fields.object(
        {
          x: fields.integer({ label: "From the left, in percent", validation: { min: 0, max: 100 } }),
          y: fields.integer({ label: "From the top, in percent", validation: { min: 0, max: 100 } }),
        },
        { label: "Where the light falls first", description: "Leave empty for the middle.", layout: [6, 6] }
      ),
    },
    { label, description }
  );
}

const FILLED_IN = "Filled in by npm run film. Leave it as it is.";

/** The files are too large for the dashboard, so only the links are added here. */
const film = fields.object(
  {
    youtube: fields.object(
      { en: fields.url({ label: "English video" }), ar: fields.url({ label: "Arabic video" }) },
      { label: "On YouTube", description: "Leave empty to hide the link.", layout: [6, 6] }
    ),
    seconds: fields.object(
      { en: fields.integer({ label: "English" }), ar: fields.integer({ label: "Arabic" }) },
      { label: "Length in seconds", description: FILLED_IN, layout: [6, 6] }
    ),
    date: fields.date({ label: "Day the video was added", description: FILLED_IN }),
    version: fields.text({ label: "Version of the files", description: FILLED_IN }),
  },
  {
    label: "Video",
    description: "A new video is prepared on your computer first; docs/content-guide.md shows how. Then add its YouTube links here.",
  }
);

const projects = collection({
  label: "Projects",
  slugField: "slug",
  path: "content/projects/*",
  format: { data: "json" },
  columns: ["slug"],
  schema: {
    slug: fields.slug({
      name: {
        label: "Slug",
        description: "URL name, e.g. meshwar → /projects/meshwar. Can't be changed later without breaking links.",
        validation: { isRequired: true, pattern: SLUG_PATTERN },
      },
      slug: { generate: (name) => name },
    }),
    published: fields.checkbox({
      label: "Published",
      description: "Unchecked = draft: hidden from every page, the sitemap and the build.",
      defaultValue: false,
    }),
    order: fields.integer({
      label: "Order",
      description: "Position in the project directory (ascending).",
      validation: { isRequired: true },
    }),
    homeOrder: fields.integer({
      label: "Home slot",
      description: "Place on the home page, two projects in a row. 1 and 2 are the largest. Empty = not on the home page.",
    }),
    team: fields.checkbox({ label: "Team project", description: "Shows the team badge." }),
    updatedAt: fields.date({
      label: "Updated",
      description: "Last content update (sitemap).",
      validation: { isRequired: true },
    }),
    diagram: fields.select({
      label: "Special drawing or demo",
      description: "Drawings made in code for one kind of project. Choose None to show the pictures below.",
      options: [
        { label: "None", value: "none" },
        { label: "A seat booked with the internet off (Mishwar)", value: "mishwar" },
        { label: "Shop front with an order to run (needs a phone picture)", value: "storefront" },
        { label: "Approval route with a stamp", value: "approvals" },
      ],
      defaultValue: "none",
    }),
    cover: screenshot("Wide picture", "A real screen of the project, about 1240 × 730. The gold version is made for you."),
    phone: screenshot("Phone picture", "A real phone screen of the project, about 780 × 1690."),
    film,
    title: localized("Title"),
    tagline: localized("Tagline", { multiline: true }),
    category: fields.select({
      label: "Category",
      options: [
        { label: "Flagship", value: "flagship" },
        { label: "Backend & APIs", value: "backend-api" },
        { label: "Full stack", value: "fullstack" },
        { label: "Academic", value: "academic" },
      ],
      defaultValue: "fullstack",
    }),
    ownership: localized("Ownership", { description: 'Say "team" here for team projects.' }),
    role: localized("Role"),
    period: localized("Period", { description: OPTIONAL_HINT }),
    featured: fields.checkbox({ label: "Flagship", description: "The current design does not show this." }),
    status: fields.select({
      label: "Verification status",
      options: [
        { label: "Verified: in production", value: "verified-production" },
        { label: "Verified: working demo", value: "verified-demo" },
        { label: "Verified: code only", value: "verified-code" },
        { label: "Pending verification", value: "pending-verification" },
        { label: "Provisional", value: "provisional" },
      ],
      defaultValue: "pending-verification",
    }),
    links: fields.object(
      {
        liveDemo: fields.url({ label: "Live demo" }),
        github: fields.url({ label: "GitHub repository", description: "Public repos only." }),
        cicd: fields.url({ label: "CI/CD workflow" }),
      },
      { label: "Links", description: "https only. Leave empty to hide." }
    ),
    techStack: fields.array(fields.text({ label: "Technology" }), {
      label: "Tech stack",
      itemLabel: (props) => props.value || "(empty)",
    }),
    keyFeatures: localizedList("Key features"),
    verifiedHighlights: localizedList("Verified highlights"),
    architectureHighlights: localizedList("Architecture highlights"),
    overview: localized("Overview", { multiline: true }),
    problem: localized("Problem", { multiline: true }),
    solution: localized("Solution", { multiline: true }),
    challenges: localizedList("Challenges"),
    lessonsLearned: localizedList("Lessons learned"),
    disclaimers: localizedList("Disclaimers", OPTIONAL_HINT),
  },
});

const skills = singleton({
  label: "Skills",
  path: "content/skills",
  format: { data: "json" },
  schema: {
    groups: fields.array(
      fields.object({
        id: fields.text({ label: "ID", validation: { isRequired: true, pattern: SLUG_PATTERN } }),
        title: localized("Title"),
        description: localized("Description", { multiline: true }),
        skills: fields.array(
          fields.object({
            name: fields.text({ label: "Skill", validation: { isRequired: true } }),
            nameAr: fields.text({
              label: "Skill in Arabic",
              description: "Only when the name is a phrase. Leave it empty for product names such as Laravel.",
            }),
            level: fields.select({
              label: "Level",
              options: [
                { label: "Core", value: "core" },
                { label: "Familiar", value: "familiar" },
                { label: "Workflow", value: "workflow" },
              ],
              defaultValue: "core",
            }),
            verifiedInProjects: fields.array(
              fields.relationship({ label: "Project", collection: "projects" }),
              { label: "Proven in projects", itemLabel: (props) => props.value ?? "(none)" }
            ),
          }),
          { label: "Skills", itemLabel: (props) => props.fields.name.value || "(new skill)" }
        ),
      }),
      { label: "Skill groups", itemLabel: (props) => props.fields.title.fields.en.value || "(new group)" }
    ),
    aiWorkflowTools: fields.array(
      fields.object({
        name: fields.text({ label: "Tool", validation: { isRequired: true } }),
        category: localized("Category"),
        description: localized("Description", { multiline: true }),
        tasks: localizedList("Tasks"),
      }),
      { label: "AI workflow tools", itemLabel: (props) => props.fields.name.value || "(new tool)" }
    ),
  },
});

const journey = singleton({
  label: "Journey",
  path: "content/journey",
  format: { data: "json" },
  schema: {
    entries: fields.array(
      fields.object({
        id: fields.text({ label: "ID", validation: { isRequired: true, pattern: SLUG_PATTERN } }),
        type: fields.select({
          label: "Type",
          options: [
            { label: "Experience", value: "experience" },
            { label: "Program", value: "program" },
            { label: "Education", value: "education" },
          ],
          defaultValue: "experience",
        }),
        title: localized("Title"),
        organization: localized("Organization"),
        period: localized("Period"),
        location: localized("Location"),
        role: localized("Role", { description: OPTIONAL_HINT }),
        description: localized("Description", { multiline: true }),
        highlights: localizedList("Highlights"),
        verified: fields.checkbox({ label: "Verified" }),
        disclaimer: localized("Disclaimer", { multiline: true, description: OPTIONAL_HINT }),
      }),
      { label: "Entries", itemLabel: (props) => props.fields.title.fields.en.value || "(new entry)" }
    ),
  },
});

function certificateScan({ hint = "", isRequired = false }) {
  return fields.image({
    label: "Scan of the certificate",
    description: hint + PUBLIC_HINT,
    validation: { isRequired },
    directory: "public/assets/certificates",
    publicPath: "/assets/certificates/",
  });
}

const certifications = singleton({
  label: "Certifications",
  path: "content/certifications",
  format: { data: "json" },
  schema: {
    items: fields.array(
      fields.object({
        id: fields.text({ label: "ID", validation: { isRequired: true, pattern: SLUG_PATTERN } }),
        title: localized("Title"),
        issuer: localized("Issuer"),
        trainingCenter: localized("Training center", { description: OPTIONAL_HINT }),
        hours: fields.integer({ label: "Hours", description: "Leave empty to hide." }),
        grade: localized("Grade", { description: OPTIONAL_HINT }),
        dateRange: localized("Dates", { description: OPTIONAL_HINT }),
        image: certificateScan({ hint: "Leave empty for a group. " }),
        verifyUrl: fields.url({
          label: "Checking page",
          description:
            "A link that opens this certificate on the issuer's own website. Open it first and make sure it shows no private details. Leave empty to hide.",
        }),
        totalParts: fields.integer({
          label: "Group: courses in the whole program",
          description: "For a program you haven't finished, such as 24. The site then shows \"5 of 24 courses completed\". Leave empty to hide.",
        }),
        parts: fields.array(
          fields.object({
            title: localized("Title"),
            hours: fields.integer({ label: "Hours", description: "Leave empty to hide." }),
            dateRange: localized("Date", { description: OPTIONAL_HINT }),
            image: certificateScan({ isRequired: true }),
          }),
          {
            label: "Group: certificates",
            description:
              "Several certificates from one place on one card, which visitors slide through. Finished another course? Add it here. Leave empty for a single certificate.",
            itemLabel: (props) => props.fields.title.fields.en.value || "(new)",
          }
        ),
        verified: fields.checkbox({ label: "Verified" }),
      }),
      { label: "Certifications", itemLabel: (props) => props.fields.title.fields.en.value || "(new)" }
    ),
  },
});

const profile = singleton({
  label: "Portrait",
  path: "content/profile",
  format: { data: "json" },
  schema: {
    portrait: fields.object(
      {
        image: fields.image({
          label: "Photo",
          description:
            "PNG or WebP with a transparent background, about 1150 × 1050, face in the upper middle. The version drawn with words is made for you. " +
            PUBLIC_HINT,
          validation: { isRequired: true },
          directory: "public/assets/profile",
          publicPath: "/assets/profile/",
        }),
        alt: localized("Description", { description: "One sentence for people who can't see the photo." }),
      },
      { label: "Portrait" }
    ),
  },
});

/**
 * GitHub storage (each save is a commit on main) once the GitHub App is
 * configured, or when forced with NEXT_PUBLIC_KEYSTATIC_STORAGE=github to run
 * Keystatic's one-time GitHub App setup. Local files otherwise.
 */
export const isGitHubStorage =
  process.env.NEXT_PUBLIC_KEYSTATIC_STORAGE === "github" ||
  Boolean(process.env.NEXT_PUBLIC_KEYSTATIC_GITHUB_APP_SLUG);

export default config({
  storage: isGitHubStorage
    ? { kind: "github", repo: { owner: "NabilDawud", name: "Nabil-Dawud-Portfolio" } }
    : { kind: "local" },
  ui: {
    brand: { name: "Nabil Dawud — Content" },
    navigation: {
      Work: ["projects"],
      Profile: ["profile", "skills", "journey", "certifications"],
    },
  },
  collections: { projects },
  singletons: { profile, skills, journey, certifications },
});
