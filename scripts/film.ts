/** npm run film -- <project-slug> <folder of the finished video> */
import { prepareFilm } from "./lib/film";

const USAGE = "Usage: npm run film -- <project-slug> <folder of the finished video>";

async function main() {
  const [slug, folder, ...rest] = process.argv.slice(2);
  if (!slug || !folder || rest.length > 0) throw new Error(USAGE);

  const { files, missingLinks } = await prepareFilm(slug, folder, { log: (line) => console.log(line) });

  for (const { name, bytes } of files) console.log(`${name.padEnd(14)} ${(bytes / 1e6).toFixed(1)} MB`);
  console.log(`\nThe video is on the page of "${slug}". Now, in the dashboard:`);
  if (missingLinks.length > 0) console.log(`- add the YouTube links (missing: ${missingLinks.join(", ")})`);
  console.log("- describe the new wide picture in both languages");
  console.log("- choose where the light falls first, and look at the card");
  console.log(`  http://localhost:3000/keystatic/collection/projects/item/${slug}`);
}

main().catch((err: unknown) => {
  console.error(err instanceof Error ? err.message : err);
  process.exitCode = 1;
});
