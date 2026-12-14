import test from "node:test";
import assert from "node:assert/strict";
import { products, quote, value } from "./public/core.mjs";
test("产品来源、同号异款", () => {
  assert.ok(
    products.length >= 20 &&
      products.every((p) => p.url.startsWith("https://")),
  );
  assert.equal(new Set(products.map((p) => p.id)).size, products.length);
  assert.equal(products.find((p) => p.id === "j200").price, null);
  assert.equal(products.find((p) => p.id === "y200").price, 229.48);
});
const q = (id, x = {}) => ({ id, area: 8, loss: 0, ...x });
test("同 SKU 合并取整、损耗、区间", () => {
  assert.equal(
    quote([q("y200", { area: 4 }), q("y200", { area: 4 })]).hi,
    229.48,
  );
  assert.equal(quote([q("y200", { loss: 5 })]).lo, 458.96);
  assert.equal(quote([q("window")]).hi, 81.2);
  assert.equal(quote([q("window")]).lo, 40.6);
});
test("缺价缺用量、负数及空值", () => {
  for (let l of [
    q("j200"),
    q("j200", { qty: 1 }),
    q("y100", { area: -1 }),
    q("y100", { loss: "" }),
    q("y100", { area: "" }),
    q("y100", { qty: 1.5 }),
  ])
    assert.equal(quote([l]).hi, null);
  assert.equal(quote([q("j200", { qty: 3, price: 10.11 })]).hi, 30.33);
});
test("年度工时允许为负", () =>
  assert.equal(value([100, 20, 50, 1, 5, 300, 40]), -20000));
