import test from "node:test";
import assert from "node:assert";
import fs from "node:fs";
import path from "node:path";

const read = (dir: string): string[] =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const file = path.join(dir, entry.name);
    if (entry.isDirectory()) return read(file);
    return /\.(tsx?|json)$/.test(entry.name) ? [file] : [];
  });

/** Everything a visitor or a search engine can read. */
const files = [...read("content"), ...read("src")].map((file) => ({ file, text: fs.readFileSync(file, "utf8") }));

function assertNowhere(pattern: RegExp, why: string) {
  const found = files.flatMap(({ file, text }) =>
    text.split("\n").flatMap((line, i) => (pattern.test(line) ? [`${file}:${i + 1} ${line.trim().slice(0, 90)}`] : []))
  );
  assert.deepStrictEqual(found, [], why);
}

test("The Arabic text is plain: no heavy or word-for-word terms", () => {
  assertNowhere(
    /رصين|صارم|لاحال|الأنظمة الوكيلة|لوجستي|الشفرة|الشيفرة|شفرة|محدد المعدل|دراسة حالة|دراسة الحالة|المعماريات|إنتاجي فعال|لنقم ب|كافة/,
    "Say it the way a person would, for example الكود, واضح, دون جلسات, كل"
  );
});

test("The degree is described as on the certificate: excellent, without honors", () => {
  assertNowhere(/\bHonou?rs\b|with distinction|مرتبة الشرف/i, "The certificate says Excellent, 91.44%, and nothing more");
});

test("No page claims what no project shows", () => {
  assertNowhere(/distributed system|الأنظمة الموزعة|high concurrency|low latency|high-throughput/i, "No project proves this");
  assertNowhere(/encrypted inbox|Private Transmission|intermediary logging|مباشر مشفر|مباشر ومشفر/i, "Messages arrive by ordinary email");
});

test("The repair app has one name everywhere: Siyana", () => {
  assertNowhere(/Apartment Maintenance Marketplace|سوق صيانة/, "The app is called Siyana, and only its address keeps the old name");
});

test("A joined letter such as بـ or الـ never sits alone at the end of a line", async () => {
  const { keepJoined } = await import("@/lib/utils");
  assert.strictEqual(keepJoined("أنظمة بـ Laravel"), "أنظمة بـ\u00a0Laravel");
  assert.deepStrictEqual(keepJoined(["إلى الـ API", "نص"]), ["إلى الـ\u00a0API", "نص"]);
  assert.strictEqual(keepJoined("Plain English"), "Plain English");
});
