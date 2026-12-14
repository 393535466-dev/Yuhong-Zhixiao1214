import { chromium } from "./browser-test.mjs";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("http://127.0.0.1:58420/");
  await page.route("**/ask", (r) =>
    r.fulfill({
      json: {
        answer: "参考资料[1]",
        ids: ["y200"],
        need: [
          "使用部位（墙面或地面）",
          "使用部位（墙面/地面）",
          "确认100㎡是涂刷净面积还是房屋面积，核实墙面基层材料和地面情况。".repeat(
            3,
          ),
        ][+JSON.parse(r.request().postData()).问题],
      },
    }),
  );
  for (let i = 0; i < 3; i++) {
    await page.fill("#question", String(i));
    await page.click("#send");
    await page.locator(".answer").nth(i).waitFor();
  }
  const removed = await page.getByText("请人工核实", { exact: true }).count();
  await page.locator("header [data-act=history]").click();
  for (let width of [1440, 390, 320]) {
    await page.setViewportSize({ width, height: 860 });
    const boxes = await page
      .locator("[data-done]")
      .evaluateAll((bs) => bs.map((b) => b.getBoundingClientRect().toJSON()));
    assert.equal(boxes.length, 3);
    boxes.slice(1).forEach((b, i) => {
      assert.ok(b.top - boxes[i].bottom >= 8, "标记解决上下间距不足");
      assert.equal(b.right, boxes[0].right);
    });
    assert.ok(
      await page
        .locator("#modal")
        .evaluate((d) => d.scrollWidth <= d.clientWidth),
    );
    await page.screenshot({ path: "/tmp/yh-history-" + width + ".png" });
  }
  assert.equal(removed, 0);
  await page.locator("[data-done]").nth(1).click();
  assert.equal(await page.locator("[data-done]").count(), 2);
  await page.locator("[data-act=close]").click();
  await page.locator("header [data-act=new]").click();
  for (let width of [1440, 1100, 850, 390, 320]) {
    await page.setViewportSize({ width, height: 900 });
    await page.locator('header [data-go="0"]').click();
    await page.screenshot({ path: "/tmp/yh-home-" + width + ".png" });
    assert.ok(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    );
    assert.equal(await page.locator(".brand svg").count(), 1);
  }
  await page.setViewportSize({width:1440,height:900})
  for(const art of await page.locator(".satellite").all()){
    const title=await art.getAttribute("title")
    await art.click({timeout:2000})
    assert.equal(await page.locator(".chips .sel").innerText(),title)
  }
  assert.deepEqual(errors, []);
  console.log("Layout PASS");
} finally {
  await browser.close();
}
