import { chromium } from "./browser-test.mjs";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [width, height] of [
    [1440, 900],
    [390, 844],
    [320, 568],
  ]) {
    const page = await browser.newPage({ viewport: { width, height } });
    await page.goto("http://127.0.0.1:58420/");
    await page.waitForSelector(".browse");
    const bottom = () =>
      page.locator(".hero").evaluate((el) => el.getBoundingClientRect().bottom);
    assert.ok(Math.abs((await bottom()) - height) < 2);
    await page.evaluate(() => scrollTo(0, innerHeight * 0.2));
    await page.waitForFunction(
      () => {
        const opacity = +getComputedStyle(document.querySelector(".library"))
          .opacity;
        return opacity > 0.2 && opacity < 1;
      },
      null,
      { timeout: 2000 },
    );
    await page.evaluate(() => scrollTo(0, 0));
    if (width === 320) await page.emulateMedia({ reducedMotion: "reduce" });
    await page.click(".browse");
    await page.waitForFunction(
      () =>
        document.querySelector(".catalog").getBoundingClientRect().top < 200,
      null,
      { timeout: 2000 },
    );
    await page.waitForTimeout(350);
    const gap = await page.evaluate(
      () =>
        document.querySelector(".catalog").getBoundingClientRect().top -
        document.querySelector("header").getBoundingClientRect().bottom,
    );
    console.log(width, "catalog gap", gap);
    assert.ok(gap >= 0 && gap < 45);
    await page.evaluate(() => scrollTo(0, 0));
    await page.route("**/ask", (r) =>
      r.fulfill({ json: { answer: "测试回答".repeat(300), ids: ["y200"] } }),
    );
    await page.fill("#question", "雨虹100有哪些特点");
    await page.click("#send");
    await page.waitForSelector(".answer");
    assert.ok((await bottom()) <= height + 2);
    await page.close();
  }
} finally {
  await browser.close();
}
