import assert from "node:assert/strict";
import { chromium } from "./browser-test.mjs";
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage({ viewport: { width: 1440, height: 920 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(9000);
  await p.goto("http://127.0.0.1:58420/");
  const click = (s) => p.locator(s).first().click();
  await p.screenshot({ path: "/tmp/yh-sales.png" });
  if (process.env.LIVE) {
    await p.fill("#question", "雨虹200 18kg 多少钱，厨卫内墙可以用吗？");
    await click("#send");
    await p.locator(".answer").waitFor({ timeout: 55000 });
    const reply = await p.locator(".answer").innerText();
    console.log(reply.slice(0, 160));
    assert.match(reply, /DeepSeek/);
    assert.match(reply, /229.48/);
  }
  await click('[data-go="1"]');
  await click("#match");
  await click('[data-compare="y200"]');
  await click('[data-compare="y100"]');
  await click('[data-go="2"]');
  assert.match(await p.locator("table").innerText(), /166.32/);
  await click('[data-add="y200"]');
  await click('[data-go="3"]');
  await p.fill('[data-line="area"]', "16");
  await p.fill('[data-line="loss"]', "5");
  assert.match(await p.locator("#summary").innerText(), /688.44/);
  await click("#saveQuote");
  await p.evaluate(() => dispatchEvent(new Event("beforeprint")));
  assert.match(await p.locator("#print").textContent(), /688.44/);
  await p.emulateMedia({ media: "print" });
  await p.pdf({ path: "/tmp/yh-quote.pdf", format: "A4" });
  await p.emulateMedia({ media: "screen" });
  await p.reload();
  await click('[data-go="4"]');
  await p.screenshot({ path: "/tmp/yh-board.png" });
  assert.match(await p.locator("#budgetCount").innerText(), /1/);
  await click('[data-go="0"]');
  await p.route("**/ask", (r) => r.abort());
  await p.fill("#question", "雨虹200多少钱");
  await click("#send");
  await p.getByText("本地检索", { exact: false }).first().waitFor();
  await p.setViewportSize({ width: 390, height: 844 });
  for (let i = 0; i < 5; i++) {
    await click('[data-go="' + i + '"]');
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      "mobile " + i,
    );
  }
  assert.deepEqual(errors, []);
  console.log("PASS");
} finally {
  await b.close();
}
