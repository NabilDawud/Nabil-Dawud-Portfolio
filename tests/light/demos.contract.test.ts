// The demos on the project pages. They need a running site: TEST_BASE_URL=http://localhost:3000
import test from "node:test";
import assert from "node:assert";
import type { Page } from "puppeteer-core";
import { enDictionary, arDictionary } from "@/i18n";
import { START, applyAction, nextActions, type BookingAction, type BookingState } from "@/components/projects/demos/booking-machine";
import * as order from "@/components/projects/demos/order-machine";
import { launch, visit } from "../support/film-page";

const LANGUAGES = [
  { prefix: "", projects: enDictionary.projects },
  { prefix: "/ar", projects: arDictionary.projects },
];

const focused = (page: Page) => page.evaluate(() => document.activeElement?.textContent ?? "");

/** What a visitor reads: the explanation, and every label with its value. */
const readDemo = (page: Page, demo: string) =>
  page.$eval(demo, (section) => ({
    text: (section as HTMLElement).innerText,
    note: section.querySelector("[aria-live]")?.textContent,
    values: Object.fromEntries([...section.querySelectorAll("dt")].map((dt) => [dt.textContent, dt.nextElementSibling?.textContent])),
  }));

test("A booking without internet runs with one key, in both languages", async () => {
  const demo = 'section[aria-labelledby="booking-demo-heading"]';
  const browser = await launch();
  try {
    for (const { prefix, projects } of LANGUAGES) {
      const t = projects.bookingDemo;
      const { page, errors } = await visit(browser, `${prefix}/projects/meshwar`, { ready: `${demo} button` });

      const check = async (state: BookingState, step: string) => {
        const seen = await readDemo(page, demo);
        assert.strictEqual(seen.note, t.notes[state.last], step);
        assert.ok(seen.text.includes(t.phone[state.phone]), `${step}: the phone says "${t.phone[state.phone]}"`);
        assert.deepStrictEqual(
          seen.values,
          { [t.rows.saved]: String(state.saved), [t.rows.sent]: String(state.sent), [t.rows.seats]: String(state.seats) },
          step
        );
      };

      await page.focus(`${demo} button`);
      let state = START;
      await check(state, "start");
      for (const step of ["disconnect", "book", "connect", "restart"] as BookingAction[]) {
        // The first button holds the next step and keeps the focus.
        assert.strictEqual(nextActions(state)[0], step);
        assert.strictEqual(await focused(page), t.actions[step], `before ${step}`);
        await page.keyboard.press("Enter");
        state = applyAction(state, step);
        await check(state, step);
      }
      assert.deepStrictEqual(errors, []);
      await page.close();
    }
  } finally {
    await browser.close();
  }
});

test("The last bag is sold with one key, and Aya's cart knows at once, in both languages", async () => {
  const demo = 'section[aria-labelledby="order-demo-heading"]';
  const browser = await launch();
  try {
    for (const { prefix, projects } of LANGUAGES) {
      const t = projects.orderDemo;
      const { page, errors } = await visit(browser, `${prefix}/projects/dukkanak`, { ready: `${demo} button` });

      const check = async (state: order.OrderState, step: string) => {
        const { note, values } = await readDemo(page, demo);
        assert.strictEqual(note, t.notes[state.last], step);
        assert.strictEqual(values[t.shelf], String(state.shelf), step);
        assert.strictEqual(values[t.otherCart], state.shelf > 0 ? t.available : t.gone, step);
        assert.strictEqual(values[t.rows.order], state.order ? t.states[state.order] : t.notPlaced, step);
      };

      await page.focus(`${demo} button`);
      let state = order.START;
      await check(state, "start");
      for (let step = order.nextActions(state)[0]; step; step = order.nextActions(state)[0]) {
        assert.strictEqual(await focused(page), t.actions[step], `before ${step}`);
        await page.keyboard.press("Enter");
        state = order.applyAction(state, step);
        await check(state, step);
      }
      assert.strictEqual(state.order, "Completed");
      assert.strictEqual(await focused(page), t.restart);
      await page.keyboard.press("Enter");
      await check(order.START, "restart");
      assert.deepStrictEqual(errors, []);
      await page.close();
    }
  } finally {
    await browser.close();
  }
});
