/** The words the portrait on the home page is drawn with. */
import map from "@/components/projects/art/mishwar-map.json";
import type { Locale, Project } from "@/data/types";

/** Longer ones do not fit the end of a line, which would leave a hole in the portrait. */
const LONGEST: Record<Locale, number> = { en: 44, ar: 46 };

/** For each project: its name, what it is, its techniques, and the names of its parts and features. */
export function portraitWords(projects: Project[], locale: Locale): string[][] {
  const name = (line: string) => line.split(":")[0];
  return projects.map(({ title, tagline, techStack, architectureHighlights, keyFeatures, diagram }) =>
    [
      title[locale],
      tagline[locale],
      ...techStack,
      ...architectureHighlights[locale].map(name),
      ...keyFeatures[locale].map(name),
      ...(diagram === "mishwar" ? map.towns.map((town) => town.name[locale]) : []),
    ]
      .map((word) => word.replace(/\s+/g, " ").replace(/[ .]+$/, ""))
      .filter((word) => word.length <= LONGEST[locale] && !/[()]/.test(word))
  );
}

/** At least `length` letters: five words of each project in turn, so that every part of the portrait has all of them. */
export function wordText(words: string[][], length: number): string {
  const next = words.map(() => 0);
  let text = "";
  for (let i = 0; text.length < length; i++) {
    const project = i % words.length;
    for (let j = 0; j < 5; j++) text += `${words[project][next[project]++ % words[project].length]}  `;
  }
  return text;
}
