import { chromium } from "./browser-test.mjs";
import assert from "node:assert/strict";
import { products as P } from "./public/core.mjs";
import test from "node:test";
await test("六类新增与可追溯资料", () => {
  const newer = P.slice(25);
  assert.equal(newer.length, 24);
  for (const s of new Set(P.map((p) => p.scene)))
    assert.equal(newer.filter((p) => p.scene === s).length, 4);
  assert.equal(new Set(P.map((p) => p.id)).size, 49);
  const retail = P.filter((p) => p.sku);
  assert.equal(new Set(retail.map((p) => p.sku)).size, 40);
  assert.ok(
    P.every((p) =>
      p.sku
        ? p.price > 0 && p.date && p.url.startsWith("https://dir.jd.com/")
        : p.price === null &&
          p.url.startsWith("https://aitech.iyuhong.com.cn/"),
    ),
  );
});
const browser = await chromium.launch({ channel: "chrome" });
try {
  const p = await browser.newPage(),
    errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(2200);
  await p.goto("http://127.0.0.1:58420/");
  await test("产品卡、购买与问答引用", async () => {
    assert.equal(await p.locator("#results .refs").count(), 49);
    for (const x of P) {
      const card = p
        .locator(".product")
        .filter({ has: p.locator('[data-detail="' + x.id + '"]') })
        .first();
      assert.equal(
        await card.locator(".refs a").first().getAttribute("href"),
        x.url,
      );
      const url = await card.locator(".refs a").last().getAttribute("href");
      assert.equal(
        url,
        x.sku
          ? "https://item.jd.com/" + x.sku + ".html"
          : "https://search.jd.com/Search?keyword=" +
              encodeURIComponent("雨虹 " + x.name),
      );
    }
    if (!process.env.LIVE) await p.route("**/ask", (r) => r.abort());
    await p.fill("#question", "WS301 透明款多少钱？");
    await p.click("#send");
    await p.locator(".answer .refs").first().waitFor({ timeout: 45000 });
    assert.match(await p.locator(".answer").innerText(), /19.90/);
    if (process.env.LIVE)
      assert.match(await p.locator(".answer").innerText(), /DeepSeek/);
  });
  await test("接管与恢复", async () => {
    await p.click("header [data-act=human]");
    assert.match(await p.locator("#brief").inputValue(), /WS301/);
    assert.match(
      await p.locator('#modal a[href^="tel:"]').getAttribute("href"),
      /4007005756/,
    );
    await p.click("#take");
    await p.fill("#reply", "请到店核对包装。");
    await p.click("#respond");
    await p.reload();
    assert.match(await p.locator("#feed").innerText(), /请到店核对包装/);
    assert.ok(await p.locator("#send").isDisabled());
    await p.click("header [data-act=human]");
    await p.click("#resume");
    assert.ok(await p.locator("#send").isEnabled());
    assert.deepEqual(errors, []);
  });
} finally {
  await browser.close();
}
