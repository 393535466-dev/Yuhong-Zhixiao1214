// Each turn asks for the highest-impact missing detail. Never treat suggestions as facts.
const fields = {
  scene: [
    "使用场景",
    "具体是哪个位置需要处理？",
    "不同部位对防水材料的要求不同。",
    ["卫生间", "厨房", "屋顶", "窗台外墙", "阳台"],
  ],
  part: [
    "施工部位",
    "要处理的是墙面、地面，还是两处都做？",
    "施工部位会影响选材和用量。",
    ["墙面", "地面", "墙面和地面"],
  ],
  base: [
    "基层材料",
    "准备在哪种表面施工？",
    "原砖保留和拆除后的基层，适用材料不同。",
    ["水泥砂浆", "混凝土", "保留旧瓷砖", "拆砖后重新施工"],
  ],
  leak: [
    "漏水位置",
    "目前在哪个位置发现渗水？",
    "先区分漏水迹象，再判断是否适合表面修补。",
    ["管根或地漏周围", "砖缝附近", "墙角渗水", "楼下天花板"],
  ],
  roof: [
    "屋面材质",
    "屋面现在是什么材质？",
    "混凝土和金属屋面的材料适配条件不同。",
    ["混凝土屋面", "彩钢瓦", "已有防水卷材"],
  ],
  window: [
    "窗边漏点",
    "主要是哪里渗水？",
    "窗框接缝密封和墙面防水是不同用途。",
    ["窗框接缝", "窗台细裂缝", "外墙大面", "玻璃边角"],
  ],
  tile: [
    "砖材规格",
    "准备铺贴哪类砖或石材？",
    "尺寸和吸水率会影响粘结材料的选择。",
    ["普通陶瓷砖", "玻化砖", "陶瓷大板", "天然石材"],
  ],
  joint: [
    "美缝位置",
    "美缝位置的使用环境怎么样？",
    "阳光直晒和潮湿环境需要关注不同性能。",
    ["室内干区", "厨卫湿区", "阳台有日晒"],
  ],
  pack: [
    "包装规格",
    "需要哪种规格的雨虹 200？",
    "两款包装的参考价和标称涂刷遍数不同。",
    ["9 kg", "18 kg", "两种都看"],
  ],
  areaType: [
    "面积口径",
    "这个面积指的是哪一项？",
    "房屋面积不能直接用于计算防水材料用量。",
    ["涂刷净面积", "房屋建筑面积", "房间占地面积"],
  ],
  area: [
    "涂刷净面积",
    "实际需要涂刷多少平方米？",
    "只算要施工的表面。墙地都做时，请分别填写净面积。",
    [],
  ],
  wall: [
    "墙面净面积",
    "墙面实际要涂刷多少平方米？",
    "地面面积已知，还需要墙面净面积才能算整单。",
    [],
  ],
  floor: [
    "地面净面积",
    "地面实际要涂刷多少平方米？",
    "墙面面积已知，还需要地面净面积才能算整单。",
    [],
  ],
};
function follow(key, custom) {
  const [need, question, reason, options] = custom || fields[key];
  return { key, need, question, reason, options };
}
export const unknown =
  /不清楚|不知道|暂不确定|还没量|没测|跳过|先给.*建议|不确定|不太清楚/;
export function guide(turns) {
  const last = turns.at(-1),
    t = turns.join("，").replace(/\s+/g, "").toLowerCase();
  if (unknown.test(last) || turns.length > 5) return null;
  const compare = /对比|区别|差异|分别|两种都看|两款都看|哪个好/.test(t);
  const price =
    /多少|几桶|几件|几袋|价格|报价|费用|用量|预算|算一下|多少钱|怎么卖|多重|单价/.test(
      t,
    );
  const amount =
    /几桶|几件|几袋|用量|多少桶|多少袋|多少公斤|总价|预算|报价|需要多少|买多少|多少材料|算一下|\d+(?:平|㎡|m²|m2).*(?:钱|价)/.test(
      t,
    );
  const model = t.match(/(?:^|[^a-z0-9])(100|200|201)(?![0-9元块平㎡斤万])/);
  if (
    model &&
    !compare &&
    !/(雨虹|嘉仕涂|吉仕涂|好仕涂|yh|hd|c)(100|200|201)/.test(t) &&
    (price || /^(100|200|201)$/.test(t) || /这款|这桶|型号/.test(t))
  ) {
    const choices = {
      100: ["雨虹 100", "YH100 瓷砖胶"],
      200: ["雨虹 200", "嘉仕涂 200", "好仕涂 200", "C200 瓷砖胶"],
      201: ["嘉仕涂 201", "吉仕涂 201"],
    };
    return follow("model", [
      "产品全名",
      "你指的是哪一款 " + model[1] + "？",
      "相同编号可能属于不同系列，先核对包装上的完整名称。",
      choices[model[1]],
    ]);
  }
  if (compare || /几种规格|有哪些规格|什么规格|规格有哪些|产品手册/.test(t))
    return null;
  if (
    /雨虹200/.test(t) &&
    price &&
    !/公斤|千克|kg|斤|大小桶|所有规格|有哪些规格|什么规格/.test(t)
  )
    return follow("pack");
  const numeric = "[0-9]+(?:[.][0-9]+)?(?:平米|平方米|平|㎡|m²|m2)";
  const measured = new RegExp(numeric).test(t);
  const sizeFor = (part) =>
    new RegExp(
      part + "面?(?:净面积|面积|约|是|有|为|共|涂刷|大概|[:：]){0,3}" + numeric,
    ).test(t);
  const wall = sizeFor("墙"),
    floor = sizeFor("地");
  const both =
    /墙地|墙和地|墙面和地面|墙面地面|墙面、地面|地面和墙面|两处都做/.test(t);
  const statedProduct =
    /(雨虹|嘉仕涂|好仕涂|吉仕涂|hd|yh|ws|awr|c|hca)\d+|瓷小美|堵漏宝|\d+(kg|公斤|ml|克)/.test(
      t,
    );
  const selection =
    /推荐|用什|用哪|选什|选哪|怎么选|防水|渗水|漏水|补漏|美缝|贴砖|瓷砖胶|多少钱|需要多少|怎么修|几桶|买哪|修补/.test(
      t,
    );
  const leak = /漏水|渗水|漏雨|补漏|渗漏/.test(t);
  const indoor = /卫生间|卫浴|厨卫|厕所|洗手间|厨房|阳台|浴室/.test(t);
  if (!statedProduct && selection) {
    if (/美缝|彩砂/.test(t)) {
      if (!/厨卫|卫生间|厨房|阳台|室外|日晒|潮湿|室内|客厅|干区|湿区/.test(t))
        return follow("joint");
    } else if (/瓷砖胶|铺贴|贴砖|背胶/.test(t)) {
      if (!/陶瓷砖|大板|玻化砖|石材|吸水率|岩板|\d+[×x*]\d+/.test(t))
        return follow("tile");
    } else if (/屋顶|屋面|楼顶/.test(t)) {
      if (!/混凝土|金属|彩钢|铁皮|卷材|瓦片|水泥/.test(t))
        return follow("roof");
    } else if (/窗|外墙/.test(t)) {
      if (!/接缝|裂缝|大面|玻璃|窗框|墙角/.test(t)) return follow("window");
    } else if (indoor) {
      if (leak && !/地漏|管根|管道|砖缝|墙角|天花板|漏点|墙面|地面/.test(t))
        return follow("leak");
      if (
        !leak &&
        !both &&
        !/墙面|地面|地上|墙上|刷墙|刷地|地砖|墙砖|地板|地暖/.test(t)
      )
        return follow("part");
      if (
        !/水泥|砂浆|混凝土|瓷砖|拆砖|旧砖|砖面|砖缝|管根|地漏|天花板|毛坯|地砖|墙砖|保留原砖|免砸砖/.test(
          t,
        )
      )
        return follow("base");
    } else if (
      /防水|漏水|渗水|补漏|修补|买哪款|推荐一款|怎么选/.test(t) &&
      !/是什么|原理|优点|保质期|怎么用|品牌|产品介绍|资料|说明书|有哪些|使用要点|施工方法|胶带|密封胶|地下|泳池|水池|水管|墙面|地面|木材|堵漏|防水胶|防水剂/.test(
        t,
      )
    )
      return follow("scene");
  }
  if (
    (amount || (indoor && /多少钱|花费|算钱/.test(t))) &&
    !/(?:[0-9]+|[一二两三四五六七八九十]+)(?:桶|件|袋|包|支|组)|每桶|单价|一桶多少|一件多少|每平|每平方|一平方/.test(
      t,
    )
  ) {
    if (both && floor && !wall) return follow("wall");
    if (both && wall && !floor) return follow("floor");
    if (
      !measured ||
      (/建筑面积|房屋面积|占地面积/.test(t) && !/净面积/.test(t))
    )
      return follow("area");
    if (
      !wall &&
      !floor &&
      !/净面积|实际涂刷|涂刷面积|涂刷净|施工面积|刷[0-9]/.test(t)
    )
      return follow("areaType");
  }
  return null;
}
