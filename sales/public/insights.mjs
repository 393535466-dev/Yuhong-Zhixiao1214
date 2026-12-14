const scenes = [
  ["厨卫防水", /卫生间|厨房|厨卫|浴室|淋浴/],
  ["屋面防水", /屋面|屋顶|楼顶|天台/],
  ["窗台外墙", /窗台|外墙|窗框|飘窗/],
  ["瓷砖铺贴", /铺贴|贴砖|瓷砖胶/],
  ["美缝密封", /美缝|密封胶/],
  ["局部修补", /局部|补漏|裂缝/],
];
const concerns = [
  ["价格预算", /价格|预算\d|多少钱|报价|便宜|性价比/],
  ["翻新免拆", /翻新|免拆|旧砖|旧瓷砖|不砸/],
  ["环保气味", /环保|气味|甲醛|无味/],
  ["施工用量", /用量|几桶|多少桶|几遍|怎么刷/],
  ["购买渠道", /哪里买|门店|有货|配送|现货/],
  ["耐候外露", /耐候|暴晒|外露/],
];
export function profile(r) {
  const text = [
    ...r.chat.filter((m) => !m.cancelled).map((m) => m.turns?.at(-1) || m.q),
    r.memo,
  ].join(" ");
  const area =
    [
      ...new Set(
        r.lines
          .filter((l) => +l.area > 0)
          .map((l) => (l.part === "材料" ? "" : l.part) + l.area + "㎡"),
      ),
    ].join(" / ") ||
    [r.area && r.area + "㎡", r.wall && "墙" + r.wall + "㎡"]
      .filter(Boolean)
      .join(" / ") ||
    text.match(/\d+(?:\.\d+)?\s*(?:㎡|平米|平方米|平|m²)/i)?.[0];
  const budget =
    r.budget || text.match(/预算\s*(?:约|为|不超过)?\s*(\d+)/)?.[1];
  const types = scenes.filter(([, re]) => re.test(text)).map(([k]) => k);
  if (r.used && !types.includes(r.scene)) types.push(r.scene);
  const tags = concerns.filter(([, re]) => re.test(text)).map(([k]) => k);
  if (budget && !tags.includes("价格预算")) tags.push("价格预算");
  const region =
    r.region ||
    text.match(
      /北京亦庄|亦庄|北京|上海|广州|深圳|杭州|成都|南京|武汉|重庆|天津/,
    )?.[0];
  const stage = r.saved
    ? "已存预算"
    : r.lines.length
      ? "报价中"
      : r.compare.length
        ? "对比中"
        : "咨询中";
  const action = r.needs.length
    ? "核实待办"
    : r.chat.at(-1)?.follow
      ? "补充条件"
      : r.saved
        ? "回访预算"
        : r.lines.length
          ? "完善报价"
          : tags.includes("购买渠道")
            ? "核对门店"
            : !types.length
              ? "确认场景"
              : !area
                ? "确认面积"
                : "核对选型";
  return { r, types, tags, region, area, budget, stage, action };
}
export function summarize(rows) {
  const leads = rows.map(profile);
  function rank(key) {
    const counts = new Map();
    for (const l of leads)
      for (const k of new Set(l[key])) counts.set(k, (counts.get(k) || 0) + 1);
    return [...counts].sort((a, b) => b[1] - a[1]);
  }
  const metrics = {
    咨询单: rows.length,
    已跟进: rows.filter((r) => r.contacted).length,
    场景报价: rank("types").map(([type, n]) => {
      const group = leads.filter((l) => l.types.includes(type));
      return {
        场景: type,
        咨询: n,
        已加材料: group.filter((l) => l.r.lines.length).length,
        已存预算: group.filter((l) => l.r.saved).length,
      };
    }),
    已保存预算: rows.filter((r) => r.saved).length,
    待核实单: rows.filter((r) => r.needs.length).length,
    场景: rank("types"),
    关注点: rank("tags"),
    未明确场景: leads.filter((l) => !l.types.length).length,
    报价未保存: leads.filter((l) => l.stage === "报价中").length,
  };
  return { leads, metrics };
}
export function samples(day) {
  const questions = [
    "卫生间翻新，预算1200元，20㎡，哪里买？",
    "顶楼屋面外露，需要几桶？",
    "窗台补漏，附近有门店吗？",
    "厨房旧砖免拆，环保吗？",
    "卫生间地面8㎡多少钱？",
    "瓷砖胶有现货吗？",
    "屋顶裂缝，预算800元",
    "卫生间怎么刷，刷几遍？",
  ];
  const products = [
    "y200",
    "bit",
    "window",
    "clear",
    "y100",
    "c200",
    "roof",
    "y200",
  ];
  return Array.from({ length: 24 }, (_, i) => ({
    caseNote: examples[i],
    id: "示例" + (i + 1),
    day,
    scene: "",
    chat: [{ q: questions[i % 8], ai: i % 5 !== 0 }],
    region: [
      "亦庄",
      "旧宫",
      "马驹桥",
      "亦庄",
      "旧宫",
      "马驹桥",
      "亦庄",
      "旧宫",
      "亦庄",
      "马驹桥",
      "亦庄",
      "",
    ][i % 12],
    seen: [products[i % 8]],
    contacted: i < 8,
    needs: i % 6 ? [] : ["基层状况"],
    lines: i < 12 ? [{ id: products[i % 8] }] : [],
    compare: [],
    saved: i < 7 ? { lo: 200 + i * 100, hi: 200 + i * 100 } : null,
  }));
}

// Keep case notes on the source record so clearing records also removes notes.
export const examples = [
  {
    title: "卫生间翻新前核对面积",
    conditions: "墙地面都做，面积口径不清",
    revision: "导购将建筑面积改为分部位净面积",
    solution: "分别记录墙面和地面净面积，再用包装覆盖率重新核价。",
    result: "已解决",
    approved: true,
  },
  {
    title: "外露屋面选型复核",
    conditions: "屋顶长期日晒，基层待确认",
    revision: "暂缓直接选型",
    solution: "收集屋面材质与旧层信息，交技术人员复核。",
    result: "待观察",
    approved: false,
  },
  {
    title: "窗台渗水转交勘察",
    conditions: "窗框接缝与外墙漏点未区分",
    revision: "先确认进水路径",
    solution: "安排现场勘察，按查明的漏点重新选材。",
    result: "未解决",
    approved: false,
  },
];
const issues = [
  [
    "免拆翻新",
    /免砸|免拆|不砸|旧砖|保留.*砖/,
    "技术服务",
    "核实旧基层适配条件，检查是否缺少翻新案例",
  ],
  [
    "快速恢复",
    /快干|速干|当天|多久能|多久可以/,
    "产品",
    "核查固化和可使用时间，区分资料不足与性能缺口",
  ],
  ["小规格采购", /小包装|小桶|小规格|用不完/, "产品", "核对现有规格和单次用量"],
  [
    "自助施工",
    /自己做|自己刷|自己施工|新手|diy/i,
    "营销",
    "检查教程能否覆盖客户的施工问题",
  ],
  [
    "供货与到店",
    /哪里买|缺货|没货|有货|门店|现货|配送/,
    "渠道",
    "核实服务范围和库存，记录未承接原因",
  ],
  [
    "报价条件",
    /多少钱|报价|预算|几桶|用量/,
    "门店",
    "补齐规格、面积与核价信息",
  ],
  ["环保诉求", /环保|气味|甲醛/, "产品", "核对检测报告和适用范围"],
];
export const requiresReview = (r) =>
  r.needs.length > 0 || r.caseNote?.result === "未解决";
export function demandGroups(rows) {
  const groups = [
    ...issues,
    ["其他待核实", null, "门店", "查看原始问题并补录核实结果"],
  ].map(([name, re, owner, action]) => ({
    name,
    re,
    owner,
    action,
    rows: [],
    pending: 0,
  }));
  for (const r of rows) {
    const text = [
      r.memo,
      ...r.chat.filter((m) => !m.cancelled).map((m) => m.q),
    ].join(" ");
    const matches = groups.filter((g) => g.re?.test(text));
    const open = requiresReview(r);
    if (!matches.length && open) matches.push(groups.at(-1));
    for (const g of matches) {
      g.rows.push(r);
      if (open) g.pending++;
    }
  }
  return groups
    .filter((g) => g.rows.length)
    .sort((a, b) => b.pending - a.pending || b.rows.length - a.rows.length);
}
export function districts(rows) {
  const groups = new Map();
  for (const r of rows) {
    const region = profile(r).region?.trim();
    if (!region) continue;
    const name = region.match(/亦庄|旧宫|马驹桥|张家湾|大杜社/)?.[0] || region;
    if (!groups.has(name))
      groups.set(name, { name, rows: [], waiting: 0, saved: 0 });
    const g = groups.get(name);
    g.rows.push(r);
    if (!r.contacted) g.waiting++;
    if (r.saved) g.saved++;
  }
  return [...groups.values()].sort(
    (a, b) => b.waiting - a.waiting || b.rows.length - a.rows.length,
  );
}
