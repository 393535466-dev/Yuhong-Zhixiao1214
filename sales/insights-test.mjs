import { chromium } from "./browser-test.mjs";
import { summarize, samples } from "./public/insights.mjs";
import assert from "node:assert/strict";
const metrics = summarize(samples("test")).metrics;
assert.equal(metrics.已保存预算, 7);
assert.equal(metrics.报价未保存, 5);
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 960 } });
  p.setDefaultTimeout(6000);
  p.on("pageerror", (e) => console.log(e.message));
  await p.goto("http://127.0.0.1:58420/");
  const click = (s) => p.locator(s).first().click();
  await click('[data-go="4"]');
  assert.equal(await p.innerText("#stat0"), "0");
  await click('[data-mode="1"]');
  assert.equal(await p.innerText("#stat0"), "24");
  if (!process.env.LIVE)
    await p.route("**/insight", (r) =>
      r.fulfill({ json: { answer: "测试建议" } }),
    );
  await click("[data-act=insight]");
  await p.waitForSelector("[data-act=insight]:enabled", { timeout: 45000 });
  console.log(await p.innerText("#advice"));
  await p.screenshot({ path: "/tmp/boarddemo.png" });
  await click("[data-segment]");
  assert.equal(await p.locator("dialog [data-open]").count(), 0);
  await p.keyboard.press("Escape");
  await p.selectOption("#stage", "报价中");
  assert.equal(await p.locator("#leads .lead").count(), 5);
  await p.setViewportSize({ width: 390, height: 844 });
  assert.ok(
    await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
  );
  await click('[data-mode="0"]');
  assert.equal(await p.innerText("#stat0"), "0");
  await p.setViewportSize({ width: 1440, height: 960 });
  await click('[data-go="3"]');
  await p.selectOption("#addPick", "y200");
  await p.fill("[data-line=area]", "16");
  await p.fill("[data-line=loss]", "5");
  await click("[data-act=solution]");
  assert.match(await p.innerText("dialog"), /688.44/);
  await p.screenshot({ path: "/tmp/planY.png" });
  await p.keyboard.press("Escape");
  await click('[data-go="4"]');
  await click('[data-contact]');
  await p.selectOption("#stage","已跟进");
  assert.equal(await p.locator("#leads .lead").count(),1);
  await click("[data-contact]");
  assert.equal(await p.locator("#leads .lead").count(),0);
  console.log("PASS");
} finally {
  await b.close();
}
