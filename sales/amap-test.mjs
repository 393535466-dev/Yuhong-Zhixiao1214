import { nearby } from "./amap.mjs";
import { chromium } from "./browser-test.mjs";
import assert from "node:assert/strict";
const fake = async (url) =>
  url.includes("staticmap")
    ? new Response("test", { headers: { "Content-Type": "image/png" } })
    : Response.json({
        status: "1",
        geocodes: [{ location: "116,39", formatted_address: "北京亦庄" }],
        pois: [
          {
            name: "雨虹防水测试店",
            location: "116,39",
            distance: "120",
            tel: "010-00000000",
          },
        ],
      });
const data = await nearby("北京亦庄", "mock", fake);
assert.ok(data.image.startsWith("data:image/png"));
delete data.image;
const b = await chromium.launch({ channel: "chrome" });
try {
  const p = await b.newPage();
  p.setDefaultTimeout(4000);
  await p.route("**/nearby?*", (r) => r.fulfill({ json: data }));
  await p.goto("http://127.0.0.1:58420/");
  await p.click('[data-go="3"]');
  await p.fill("[data-field=region]", "北京亦庄");
  assert.equal(await p.locator("#nearby").count(), 0);
  await p.click("[data-act=mapRegion]");
  await p.waitForSelector("#mapResults .nearShop");
  assert.match(await p.innerText("#mapResults"), /120 米/);
  assert.equal(await p.getAttribute(".nearShop a", "href"), "tel:010-00000000");
  await p.click(".nearShop button");
  assert.equal(await p.inputValue("[data-field=region]"), "雨虹防水测试店");
  assert.equal(await p.locator("dialog[open]").count(), 0);
  console.log("AMap mock PASS");
} finally {
  await b.close();
}
