import test from "node:test";
import assert from "node:assert/strict";
import { guide } from "./public/guide.mjs";
const ask = (...turns) => guide(turns);
test("型号与包装分开确认，精确查价直接回答", () => {
  assert.equal(ask("200多少钱").key, "model");
  assert.equal(ask("200多少钱", "雨虹 200").key, "pack");
  assert.equal(ask("200多少钱", "雨虹 200", "18 kg"), null);
  assert.equal(ask("雨虹200 18kg多少钱"), null);
  assert.equal(ask("雨虹100和雨虹200有什么区别？"), null);
});
test("选品只问缺项，允许跳过", () => {
  let q = ["卫生间翻新用什么防水"];
  assert.equal(ask(...q).key, "part");
  q.push("墙面和地面");
  assert.equal(ask(...q).key, "base");
  assert.equal(ask(...q, "水泥砂浆"), null);
  assert.equal(ask(...q, "暂不确定"), null);
  assert.equal(ask("卫生间地面水泥砂浆基层，推荐防水材料"), null);
});
test("面积含义先于预算，分别确认净面积", () => {
  assert.equal(ask("雨虹200 18kg，100平需要几桶？").key, "areaType");
  assert.equal(
    ask("雨虹200 18kg，100平需要几桶？", "房屋建筑面积").key,
    "area",
  );
  assert.equal(ask("雨虹200 18kg，100平需要几桶？", "涂刷净面积"), null);
  assert.equal(
    ask("卫生间墙地面地面5㎡，需要多少钱？", "水泥砂浆").key,
    "wall",
  );
});
test("场景专用追问", () => {
  for (const [q, key] of [
    ["家里漏水怎么办", "scene"],
    ["屋顶漏水怎么修", "roof"],
    ["窗台漏水用什么", "window"],
    ["瓷砖胶选哪个", "tile"],
    ["美缝剂推荐", "joint"],
    ["卫生间漏水", "leak"],
  ])
    assert.equal(ask(q).key, key, q);
});
test("单位价格和数量明确时不问面积，面积补充沿用已知条件", () => {
  assert.equal(ask("雨虹200 18kg 2桶需要多少钱"), null);
  assert.equal(ask("卫生间墙面防水怎么选", "厨房墙面水泥砂浆"), null);
  assert.equal(
    ask("我家卫生间5平，要做墙地防水，大概多少钱？", "水泥砂浆").key,
    "areaType",
  );
  assert.equal(ask("卫生间墙面和地面防水多少钱", "水泥砂浆").key, "area");
  assert.equal(ask("雨虹 200 9kg 和 18kg 怎么选"), null);
});
test("一般知识直接答，缺少目标时只确认用途或产品", () => {
  assert.equal(ask("卫生间防水有哪些注意事项"), null);
  assert.equal(ask("多少钱？").key, "product");
  assert.equal(ask("卫生间").key, "goal");
  assert.equal(ask("屋顶", "新做防水").key, "roof");
  assert.equal(ask("雨虹200要刷多少遍"), null);
});
