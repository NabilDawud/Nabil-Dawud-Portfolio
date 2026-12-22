/** npm run project:new -- <github-repo-url> [--slug my-project] */
import path from "node:path";
import { parseArgs } from "node:util";
import { createProjectDraft } from "./lib/project-draft";

const USAGE = "Usage: npm run project:new -- https://github.com/owner/repo [--slug my-project]";

async function main() {
  const { values, positionals } = parseArgs({
    options: { slug: { type: "string" } },
    allowPositionals: true,
  });
  if (positionals.length !== 1) throw new Error(USAGE);

  const { slug, file, skippedTopics } = await createProjectDraft(positionals[0], {
    slug: values.slug,
    token: process.env.GITHUB_TOKEN || undefined,
  });

  console.log(`Created draft ${path.relative(process.cwd(), file)} (not published).`);
  if (skippedTopics.length > 0) {
    console.log(`Topics not added to the tech stack: ${skippedTopics.join(", ")}`);
  }
  console.log("Next: replace every TODO and add the Arabic text, by hand or at");
  console.log(`  http://localhost:3000/keystatic/collection/projects/item/${slug}`);
  console.log("Check the category, team and status fields, then tick Published.");
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
