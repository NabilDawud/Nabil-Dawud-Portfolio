import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { generateMetadata as generateHomeMetadata } from "@/app/[locale]/page";
import { generateMetadata as generateAboutMetadata } from "@/app/[locale]/about/page";
import { generateMetadata as generateProjectsMetadata } from "@/app/[locale]/projects/page";
import { generateMetadata as generateContactMetadata } from "@/app/[locale]/contact/page";
import { generateMetadata as generatePrivacyMetadata } from "@/app/[locale]/privacy/page";
import { generateMetadata as generateCaseStudyMetadata } from "@/app/[locale]/projects/[slug]/page";
import { getAllProjects } from "@/lib/content/projects";
import { config, proxy } from "@/proxy";
import { shareImages } from "@/lib/seo";
import { NextRequest } from "next/server";
import sharp from "sharp";

test("SEO Contract Gate 1 & 2: Self-referencing canonicals across English and Arabic", async () => {
  const routes = [
    { name: "Home", fn: generateHomeMetadata, enCanonical: "/", arCanonical: "/ar" },
    { name: "About", fn: generateAboutMetadata, enCanonical: "/about", arCanonical: "/ar/about" },
    { name: "Projects", fn: generateProjectsMetadata, enCanonical: "/projects", arCanonical: "/ar/projects" },
    { name: "Contact", fn: generateContactMetadata, enCanonical: "/contact", arCanonical: "/ar/contact" },
    { name: "Privacy", fn: generatePrivacyMetadata, enCanonical: "/privacy", arCanonical: "/ar/privacy" },
  ];

  for (const route of routes) {
    const enMeta = await route.fn({ params: Promise.resolve({ locale: "en" }) });
    const arMeta = await route.fn({ params: Promise.resolve({ locale: "ar" }) });

    assert.strictEqual(
      enMeta.alternates?.canonical,
      route.enCanonical,
      `${route.name} English canonical must be self-referencing (${route.enCanonical})`
    );
    assert.strictEqual(
      arMeta.alternates?.canonical,
      route.arCanonical,
      `${route.name} Arabic canonical must be self-referencing (${route.arCanonical})`
    );
  }

  // Case study
  const enCaseMeta = await generateCaseStudyMetadata({
    params: Promise.resolve({ slug: "meshwar", locale: "en" }),
  });
  const arCaseMeta = await generateCaseStudyMetadata({
    params: Promise.resolve({ slug: "meshwar", locale: "ar" }),
  });

  assert.strictEqual(enCaseMeta.alternates?.canonical, "/projects/meshwar");
  assert.strictEqual(arCaseMeta.alternates?.canonical, "/ar/projects/meshwar");
});

test("SEO Contract Gate 3: Reciprocal hreflang references on every localized page", async () => {
  const meta = await generateAboutMetadata({ params: Promise.resolve({ locale: "en" }) });
  const arMeta = await generateAboutMetadata({ params: Promise.resolve({ locale: "ar" }) });

  const enLangs = meta.alternates?.languages as Record<string, string>;
  const arLangs = arMeta.alternates?.languages as Record<string, string>;

  assert.ok(enLangs && arLangs, "Both English and Arabic metadata must export alternates.languages");
  assert.strictEqual(enLangs.en, "/about");
  assert.strictEqual(enLangs.ar, "/ar/about");
  assert.strictEqual(enLangs["x-default"], "/about");

  assert.strictEqual(arLangs.en, "/about");
  assert.strictEqual(arLangs.ar, "/ar/about");
  assert.strictEqual(arLangs["x-default"], "/about");
});

test("SEO Contract Gate 5: Inner page titles do not duplicate brand template", async () => {
  const aboutMeta = await generateAboutMetadata({ params: Promise.resolve({ locale: "en" }) });
  const projectsMeta = await generateProjectsMetadata({ params: Promise.resolve({ locale: "en" }) });
  const contactMeta = await generateContactMetadata({ params: Promise.resolve({ locale: "en" }) });

  // Title strings should not end with "| Nabil Dawud" because layout template already appends it
  assert.strictEqual(String(aboutMeta.title).includes("| Nabil Dawud"), false);
  assert.strictEqual(String(projectsMeta.title).includes("| Nabil Dawud"), false);
  assert.strictEqual(String(contactMeta.title).includes("| Nabil Dawud"), false);
});

test("Arabic pages have Arabic titles and descriptions, in search results and on shared links", async () => {
  const pages = [generateHomeMetadata, generateAboutMetadata, generateProjectsMetadata, generateContactMetadata, generatePrivacyMetadata];
  const all = await Promise.all(pages.map((page) => page({ params: Promise.resolve({ locale: "ar" }) })));
  for (const project of getAllProjects()) {
    all.push(await generateCaseStudyMetadata({ params: Promise.resolve({ locale: "ar", slug: project.slug }) }));
  }

  for (const meta of all) {
    const title = typeof meta.title === "string" ? meta.title : (meta.title as { absolute: string }).absolute;
    for (const text of [title, meta.description, meta.openGraph?.title, meta.openGraph?.description]) {
      assert.match(String(text), /[\u0600-\u06FF]/);
      assert.doesNotMatch(String(text), /Nabil|Dawud/);
    }
  }
});

test("SEO Contract Gate 6: Valid, indexable sitemap with every public route and localized alternates", () => {
  const entries = sitemap();
  assert.strictEqual(
    entries.length,
    5 + getAllProjects().length,
    "Sitemap must contain the 5 core pages and every published project, nothing else"
  );

  const expectedPaths = [
    "https://nabil-dawud.vercel.app",
    "https://nabil-dawud.vercel.app/about",
    "https://nabil-dawud.vercel.app/projects",
    "https://nabil-dawud.vercel.app/contact",
    "https://nabil-dawud.vercel.app/privacy",
    "https://nabil-dawud.vercel.app/projects/meshwar",
    "https://nabil-dawud.vercel.app/projects/masar",
    "https://nabil-dawud.vercel.app/projects/apartment-marketplace",
    "https://nabil-dawud.vercel.app/projects/orbit",
    "https://nabil-dawud.vercel.app/projects/university-issues",
  ];

  for (const expectedUrl of expectedPaths) {
    const entry = entries.find((e) => e.url === expectedUrl);
    assert.ok(entry, `Sitemap must contain entry for ${expectedUrl}`);
    assert.ok(entry.lastModified instanceof Date, "lastModified must be a valid Date object");
    assert.ok(
      (entry.alternates?.languages as Record<string, string>)?.ar,
      `Sitemap entry for ${expectedUrl} must contain Arabic alternate`
    );
  }
});

test("SEO Contract Gate 7: Robots exclusion standard and crawl directives", () => {
  const robotsData = robots();
  assert.ok(robotsData, "Robots handler must return valid configuration");
  assert.strictEqual(robotsData.sitemap, "https://nabil-dawud.vercel.app/sitemap.xml");

  const rules = Array.isArray(robotsData.rules) ? robotsData.rules[0] : robotsData.rules;
  assert.ok(rules);
  assert.strictEqual(rules.userAgent, "*");
  assert.deepStrictEqual(rules.allow, ["/", "/api/pictures/"], "Shared links need their pictures");

  const disallows = Array.isArray(rules.disallow) ? rules.disallow : [rules.disallow];
  assert.ok(disallows.includes("/api/"), "Robots must disallow /api/");
});

test("SEO Contract Gate 8 & 9: each language has a sharing picture of the right size", async () => {
  for (const locale of ["en", "ar"] as const) {
    const [image] = shareImages(locale);
    const file = path.resolve(process.cwd(), `public${new URL(image.url).pathname}`);
    assert.strictEqual(fs.existsSync(file), true, `${file} must exist`);

    const { size } = fs.statSync(file);
    assert.ok(size > 10000, "Sharing picture must not be empty");
    assert.ok(size < 250000, `Sharing picture (${size} bytes) should be under 250 KB`);

    const metadata = await sharp(file).metadata();
    assert.strictEqual(`image/${metadata.format}`, image.type);
    assert.strictEqual(metadata.width, image.width);
    assert.strictEqual(metadata.height, image.height);
  }
});

test("the ND icon: one drawing, made into every size browsers and phones ask for", async () => {
  const icon = fs.readFileSync("src/app/icon.svg", "utf8");
  const tokens = fs.readFileSync("src/app/globals.css", "utf8").toUpperCase();
  for (const [hex] of icon.matchAll(/#[0-9A-F]{6}/gi)) {
    assert.ok(tokens.includes(hex.toUpperCase()), `${hex} must be a color of the site`);
  }

  const ico = fs.readFileSync("src/app/favicon.ico");
  const sizes = Array.from({ length: ico.readUInt16LE(4) }, (_, i) => ico.readUInt8(6 + 16 * i));
  assert.deepStrictEqual(sizes, [16, 32, 48]);

  const apple = await sharp("src/app/apple-icon.png").metadata();
  assert.deepStrictEqual([apple.width, apple.height, apple.hasAlpha], [180, 180, false]);
});

test("the proxy leaves the icons alone, so they are not looked up as English pages", () => {
  const pattern = new RegExp(`^${config.matcher[0]}$`);
  for (const file of ["/favicon.ico", "/icon.svg", "/apple-icon.png"]) assert.doesNotMatch(file, pattern);
  for (const page of ["/", "/projects", "/icons"]) assert.match(page, pattern);
});

test("SEO Contract Gate 10: Next.js 16 proxy rewrite, redirect, and header sanitization", () => {
  // 1. Root / rewrites to /en
  const rootReq = new NextRequest("https://nabil-dawud.vercel.app/");
  const rootRes = proxy(rootReq);
  assert.strictEqual(rootRes?.headers.get("x-middleware-rewrite"), "https://nabil-dawud.vercel.app/en");

  // 2. /about rewrites to /en/about
  const aboutReq = new NextRequest("https://nabil-dawud.vercel.app/about");
  const aboutRes = proxy(aboutReq);
  assert.strictEqual(aboutRes?.headers.get("x-middleware-rewrite"), "https://nabil-dawud.vercel.app/en/about");

  // 3. Explicit /en redirects 308 to /
  const enReq = new NextRequest("https://nabil-dawud.vercel.app/en");
  const enRes = proxy(enReq);
  assert.strictEqual(enRes?.status, 308);
  assert.strictEqual(enRes?.headers.get("location"), "https://nabil-dawud.vercel.app/");

  // 4. /ar allows pass-through with x-locale=ar
  const arReq = new NextRequest("https://nabil-dawud.vercel.app/ar/about");
  const arRes = proxy(arReq);
  assert.strictEqual(arRes?.headers.get("x-middleware-rewrite"), null, "Arabic requests should not rewrite internally");

  // 5. Clean URL with NEXT_LOCALE=ar cookie still rewrites to English (English default enforced)
  const cookieReq = new NextRequest("https://nabil-dawud.vercel.app/", {
    headers: { cookie: "NEXT_LOCALE=ar" },
  });
  const cookieRes = proxy(cookieReq);
  assert.strictEqual(
    cookieRes?.headers.get("x-middleware-rewrite"),
    "https://nabil-dawud.vercel.app/en",
    "Clean root / must rewrite to /en regardless of NEXT_LOCALE cookie"
  );
});
