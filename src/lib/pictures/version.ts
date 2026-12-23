/**
 * Build time only (next.config.ts): a short code made from every uploaded
 * picture and from the code that draws the others. It goes in the address of
 * the pictures, so a replaced one is never served from an old cache.
 */
import { createHash } from "node:crypto";
import fs from "node:fs";
import path from "node:path";

export function picturesVersion(folders = ["public/assets", "src/lib/pictures"], root = process.cwd()): string {
  const hash = createHash("sha256");
  for (const folder of folders) {
    const files = fs.readdirSync(path.join(root, folder), { recursive: true, withFileTypes: true });
    const names = files.filter((f) => f.isFile()).map((f) => path.join(f.parentPath, f.name));
    for (const name of names.sort()) {
      hash.update(path.relative(root, name)).update(fs.readFileSync(name));
    }
  }
  return hash.digest("hex").slice(0, 8);
}
