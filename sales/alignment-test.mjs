import { chromium } from "./browser-test.mjs";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage();
  p.setDefaultTimeout(4000);
  await p.goto("http://127.0.0.1:58420/");
  await p.waitForSelector(".product");
  assert.equal(await p.locator(".product .token .mini").count(), 49);
  const go = (i) => p.click('[data-go="' + i + '"]');
  await go(3);
  await p.selectOption("#addPick", "y100");
  await p.fill("[data-line=area]", "15");
  await p.fill("[data-line=loss]", "25");
  await p.fill("[data-field=region]", "北京亦庄");
  for (const width of [1440, 1150, 1024, 768, 390, 320]) {
    await p.setViewportSize({ width, height: 990 });
    for (const i of [0, 1, 2, 3, 4]) {
      await go(i);
      if (i === 4) await p.click('[data-mode="1"]');
      const errors = await p.evaluate(() => {
        const errors = [];
        if (document.documentElement.scrollWidth > innerWidth + 1)
          errors.push("overflow");
        for (const selector of [
          ".product .acts",
          ".page4 .grid.two>.box",
          ".quoteGrid .twoFields input,.quoteGrid .twoFields select",
          ".stats .stat",
        ]) {
          const rows = new Map();
          for (const el of document.querySelectorAll(selector)) {
            const r = el.getBoundingClientRect(),
              key = Math.round(r.top);
            if (rows.has(key) && Math.abs(rows.get(key) - r.bottom) > 1)
              errors.push(selector);
            rows.set(key, r.bottom);
          }
        }
        if (innerWidth > 1120 && document.querySelector(".quoteGrid")) {
          const rect = (s) => document.querySelector(s).getBoundingClientRect();
          const gap =
            rect(".quoteGrid>section:first-child>.box:last-child").bottom -
            rect(".budgetPanel").bottom;
          if (Math.abs(gap) > 1) errors.push("gap " + gap);
        }
        return errors;
      });
      assert.deepEqual(errors, [], width + " page " + i + " " + errors);
      if (i === 3 && width === 1440) {
        await p.locator("#toast").waitFor({ state: "hidden" });
        await p.screenshot({ path: "/tmp/quoteClean.png" });
      }
    }
  }
  await p.setViewportSize({ width: 1440, height: 900 });
  await go(3);
  await p.selectOption("#addPick", "y200");
  assert.equal(
    await p.evaluate(
      () =>
        document
          .querySelector(".quoteGrid>section:first-child>.box:last-child")
          .getBoundingClientRect().bottom -
        document.querySelector(".budgetPanel").getBoundingClientRect().bottom,
    ),
    0,
  );
  await go(0);
  await p.route("**/ask", (route) =>
    route.fulfill({
      json: { answer: "测试说明".repeat(45), ids: ["j200", "y100", "y200"] },
    }),
  );
  await p.fill("#question", "雨虹100有哪些优势？");
  await p.click("#send");
  await p.waitForSelector(".refCard .acts");
  const edges = await p
    .locator(".refCard .acts")
    .evaluateAll((es) => es.map((e) => e.getBoundingClientRect().bottom));
  assert.ok(Math.max(...edges) - Math.min(...edges) < 1);
  console.log("PASS");
} finally {
  await b.close();
}
