import { chromium } from "./browser-test.mjs";
import assert from "node:assert/strict";
import test from "node:test";
const b = await chromium.launch({ channel: "chrome" });
const page = async () => {
  const p = await b.newPage();
  p.setDefaultTimeout(1800);
  await p.goto("http://127.0.0.1:58420/");
  return p;
};
await test("快捷打印与切换咨询", async () => {
  let p = await page();
  await p.locator('[data-add="y200"]').click();
  await p.fill('[data-line="area"]', "8");
  await p.fill('[data-line="loss"]', "0");
  await p.evaluate(() => dispatchEvent(new Event("beforeprint")));
  assert.match(await p.locator("#print").textContent(), /229.48/);
  await p.click('[data-act="new"]');
  await p.evaluate(() => dispatchEvent(new Event("beforeprint")));
  assert.doesNotMatch(await p.locator("#print").textContent(), /229.48/);
});
await test("已知部位参考价", async () => {
  let p = await page();
  await p.click('[data-go="1"]');
  await p.selectOption('[data-field="part"]', "墙面和地面");
  await p.fill('[data-field="area"]', "5");
  await p.click("#match");
  await p.click('[data-add="y200"]');
  await p.locator('[data-line="loss"]').first().fill("0");
  assert.match(await p.locator("#summary").innerText(), /地面.*229.48/);
  assert.ok(await p.locator("#saveQuote").isDisabled());
  await p.selectOption("#addPick", "j200");
  assert.equal(await p.locator('[data-line="qty"]').count(), 2);
});
await test("省略系列与裸型号", async () => {
  let p = await page();
  await p.route("**/ask", (r) => r.abort());
  await p.fill("#question", "嘉仕涂200和201有什么区别");
  await p.click("#send");
  assert.match(await p.locator(".answer").first().innerText(), /嘉仕涂 201/);
  await p.fill("#question", "200多少钱");
  await p.click("#send");
  await p.locator(".answer").nth(1).waitFor();
  assert.doesNotMatch(await p.locator(".answer").last().innerText(), /¥/);
});
await b.close();
