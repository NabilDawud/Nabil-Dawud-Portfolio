// Shared browser settings for the Puppeteer-based tests and QA scripts.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const WINDOWS_CHROME = "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

/**
 * Chrome binary to launch: $CHROME_PATH, else the newest Playwright Chromium
 * in ~/.cache/ms-playwright, else common system installs.
 */
export function resolveChromePath() {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH;

  const cache = path.join(os.homedir(), ".cache", "ms-playwright");
  if (fs.existsSync(cache)) {
    const builds = fs
      .readdirSync(cache)
      .filter((d) => /^chromium-\d+$/.test(d))
      .sort((a, b) => Number(b.split("-")[1]) - Number(a.split("-")[1]));
    for (const build of builds) {
      for (const sub of ["chrome-linux64/chrome", "chrome-linux/chrome"]) {
        const candidate = path.join(cache, build, sub);
        if (fs.existsSync(candidate)) return candidate;
      }
    }
  }

  const system = [
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    WINDOWS_CHROME,
  ];
  return system.find((p) => fs.existsSync(p)) ?? WINDOWS_CHROME;
}

/** Where QA scripts write screenshots: $QA_OUTPUT_DIR or tests/.qa-output/<name>. */
export function qaOutputDir(name = "") {
  return path.join(process.env.QA_OUTPUT_DIR ?? path.join("tests", ".qa-output"), name);
}
