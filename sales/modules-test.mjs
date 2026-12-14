import { chromium } from "./browser-test.mjs";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 950 } });
  p.setDefaultTimeout(4000);
  const errors = [];
  p.on("pageerror", (e) => {
    console.log(e.message);
    errors.push(e.message);
  });
  await p.goto("http://127.0.0.1:58420/");
  const click = (s) => p.locator(s).first().click(),
    board = () => click('[data-go="4"]'),
    tab = (i) => click('[data-tab="' + i + '"]');
  await board();
  await click('[data-mode="1"]');
  for (const i of [1, 2, 3]) {
    await tab(i);
    if (i === 1 && process.env.LIVE) {
      await click("[data-act=insight]");
      await p.waitForSelector("[data-act=insight]:enabled", { timeout: 45000 });
      console.log(await p.innerText("#advice"));
    }
    await p.screenshot({ path: "/tmp/ops" + i + ".png" });
    await p.setViewportSize({ width: 375, height: 844 });
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    await p.setViewportSize({ width: 1440, height: 950 });
  }
  await click("[data-case-id]");
  assert.equal(await p.locator("#caseForm").count(), 0);
  await p.keyboard.press("Escape");
  await click('[data-mode="0"]');
  assert.equal(await p.locator("[data-case-id]").count(), 0);
  await click('[data-go="3"]');
  await p.selectOption("#addPick", "y200");
  await p.fill("[data-field=region]", "北京亦庄");
  await board();
  await tab(2);
  if (process.env.LIVE) {
    await click("[data-act=coverage]");
    await p.waitForSelector("#coverage img", { timeout: 15000 });
    console.log("shops", await p.locator("#coverage .nearShop").count());
  }
  await tab(3);
  await click("[data-case-id]");
  for (const name of ["title", "conditions", "revision", "solution"])
    await p.fill("#caseForm [name=" + name + "]", name + "测试");
  await p.selectOption("#caseForm select", "已解决");
  await p.check("#caseForm input");
  await click("#caseForm button");
  await p.reload();
  await board();
  await tab(3);
  await p.waitForSelector("[data-reuse]");
  await p.fill("#caseSearch", "不匹配");
  assert.equal(await p.locator("[data-reuse]").count(), 0);
  assert.deepEqual(errors, []);
  console.log("modules PASS");
} finally {
  await b.close();
}
