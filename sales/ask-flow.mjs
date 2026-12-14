import { chromium } from "./browser-test.mjs";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 890 } });
  p.setDefaultTimeout(45000);
  await p.goto("http://127.0.0.1:58420/");
  const ask = async (q) => {
    await p.fill("#question", q);
    await p.click("#send");
  };
  const choose = async (text) =>
    p.locator(".followPanel").getByText(text, { exact: true }).click();
  const last = () => p.locator(".answer").last().innerText();
  await ask("卫生间翻新，墙地面怎么选？");
  assert.match(await last(), /表面/);
  await p.screenshot({ path: "/tmp/follow.png" });
  await p.reload();
  await choose("水泥砂浆");
  await p.locator(".answer").nth(1).waitFor();
  console.log(await last());
  assert.match(await last(), /DeepSeek/);
  assert.equal(await p.locator(".followPanel").count(), 0);
  await p.click("[data-act=new]");
  await ask("200多少钱？");
  await choose("雨虹 200");
  await choose("18 kg");
  await p.locator(".answer").nth(2).waitFor();
  console.log(await last());
  assert.match(await last(), /229.48/);
  assert.doesNotMatch(await last(), /124.20/);
  await p.click("header [data-act=history]");
  assert.equal(await p.locator("[data-done]").count(), 0);
  await p.click("[data-act=close]");
  await p.click("[data-act=new]");
  await p.setViewportSize({ width: 375, height: 812 });
  await ask("我家漏水怎么办？");
  assert.match(await last(), /位置/);
  await choose("卫生间");
  await choose("暂不确定");
  await p.locator(".answer").nth(2).waitFor();
  assert.equal(await p.locator(".followPanel").count(), 0);
  assert.ok(
    await p.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth + 1,
    ),
  );
  console.log(await last());
} finally {
  await b.close();
}
