import test from "node:test";
import assert from "node:assert";
import { getAllProjects } from "@/lib/content/projects";
import { portraitWords, wordText } from "../../scripts/lib/portrait-words";

const projects = getAllProjects();

test("The portrait is drawn with the short names of every project, in the language of the page", () => {
  for (const locale of ["en", "ar"] as const) {
    const words = portraitWords(projects, locale);
    assert.strictEqual(words.length, projects.length);
    projects.forEach(({ title, techStack }, i) => {
      assert.strictEqual(words[i][0], title[locale]);
      assert.ok(words[i].includes(techStack[0]), `${title.en} without its techniques`);
    });
    for (const word of words.flat()) {
      assert.ok(word.length <= 46, `"${word}" is too long: it leaves a hole at the end of a line`);
      assert.doesNotMatch(word, /[()]|\s$|\.$/, word);
    }
  }
});

test("Every project is met again and again, not one after the other", () => {
  const text = wordText([["Siyana", "Next.js"], ["Orbit", "Laravel"]], 200);
  assert.ok(text.length >= 200);
  assert.match(text, /^(Siyana  Next\.js  ){2}Siyana  (Orbit  Laravel  ){2}Orbit  Next\.js  Siyana/);
});
