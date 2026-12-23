import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";

const folders = ["src", "tests", "content", "public"];
const code = /\.(d\.ts|tsx?|mjs|cjs|jsx?)$/;

/** Code is imported without its ending, so "Dust.tsx" and "dust.ts" are both "./dust" on a Mac. */
const importedAs = (file: string) => file.replace(code, "");

test("No two files differ only in capital letters, or the site cannot be built on a Mac or on Windows", () => {
  const seen = new Map<string, string>();
  const clashes: string[] = [];
  for (const folder of folders) {
    for (const entry of fs.readdirSync(folder, { recursive: true, encoding: "utf8" })) {
      const file = importedAs(path.join(folder, entry));
      const other = seen.get(file.toLowerCase());
      if (other !== undefined && other !== file) clashes.push(`${other} and ${file}`);
      seen.set(file.toLowerCase(), file);
    }
  }
  assert.ok(seen.size > 100, `only ${seen.size} files were looked at`);
  assert.deepStrictEqual(clashes, []);
});
