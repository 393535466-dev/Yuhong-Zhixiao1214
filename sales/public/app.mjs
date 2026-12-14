import { guide, unknown } from "./guide.mjs";
import { products as P, find, quote, value } from "./core.mjs";
import icons from "./icons.mjs";
const $ = (s) => document.querySelector(s),
  E = (x) =>
    String(x ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll(">", "&gt;")
      .replaceAll('"', "&quot;");
const icon = (n, size = 18) =>
  '<svg width="' +
  size +
  '" height="' +
  size +
  '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
  icons[n] +
  "</svg>";
const fmt = (x, n = 0) =>
    Number(x).toLocaleString("zh-CN", {
      maximumFractionDigits: n,
      minimumFractionDigits: n,
    }),
  money = (x) => (x == null ? "待询价" : "¥" + fmt(x, 2));
const range = (a, b, f = money) => (a === b ? f(a) : f(a) + " – " + f(b));
const date = () => new Date().toLocaleDateString("sv-SE"),
  key = "yh-sales-1";
const names = ["知识问答", "场景选品", "产品对比", "智能报价", "经营看板"],
  symbols = [
    "MessagesSquare",
    "LayoutGrid",
    "GitCompareArrows",
    "Calculator",
    "ChartNoAxesCombined",
  ];
const scenes = [...new Set(P.map((x) => x.scene))];
const fresh = () => ({
  id: crypto.randomUUID(),
  day: date(),
  chat: [],
  compare: [],
  lines: [],
  seen: [],
  scene: scenes[0],
  area: "",
  wall: "",
  base: "未确认",
  budget: "",
  prices: {},
  part: "地面",
  memo: "",
  needs: [],
  region: "",
  channel: "",
  tax: "未确认",
  on: date(),
});
let db = JSON.parse(localStorage.getItem(key) || "null") || {
    records: [fresh()],
    params: [100, 20, 50, 5, 1, 300, 40, 0, 0],
  },
  c = db.records[0];
let view = 0,
  category = "",
  term = "",
  busy = false,
  configured = false,
  draft = "",
  matching = false,
  toastTimer,
  day = "",
  panel = "";
const save = () => {
  try {
    localStorage.setItem(key, JSON.stringify(db));
  } catch {
    toast("本机空间不足，请导出后清理记录");
  }
};
function toast(s) {
  $("#toast").textContent = s;
  $("#toast").className = "open";
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => ($("#toast").className = ""), 3000);
}
const btn = (label, attr, cl = "sub") =>
  '<button class="' + cl + '" ' + attr + ">" + label + "</button>";
function modal(title, html) {
  $("#modal").innerHTML =
    '<div class="row"><h2>' +
    E(title) +
    "</h2>" +
    btn(icon("X"), 'data-act="close" aria-label="关闭"', "plain right") +
    "</div>" +
    html;
  $("#modal").showModal();
}
const link = (p) =>
  '<a target="_blank" rel="noopener" href="' +
  p.url +
  '">' +
  (p.sku ? "京东指南 · " + p.date : "雨虹技术资料") +
  icon("ArrowUpRight", 14) +
  "</a>";
const cover = (p) =>
  p.cover.length
    ? p.coat + "约 " + p.cover.join("–") + " ㎡/件"
    : "按确认件数询价";
const stamp = (p) => (p.sku ? "京东参考价" : "官方技术资料");
function refs(p) {
  const url = p.sku
    ? "https://item.jd.com/" + p.sku + ".html"
    : "https://search.jd.com/Search?keyword=" +
      encodeURIComponent("雨虹 " + p.name);
  return (
    '<div class="refs">' +
    link(p) +
    '<a class="shop" target="_blank" rel="noopener noreferrer" href="' +
    url +
    '">' +
    icon(p.sku ? "ShoppingBag" : "Search", 14) +
    (p.sku ? "查看商品" : "搜索同款") +
    "</a></div>"
  );
}
function human(id) {
  id = id || c.humanFocus;
  const last = c.chat.filter((m) => !m.human).at(-1);
  const ids = [
    ...new Set(
      [
        id,
        ...c.lines.map((l) => l.id),
        ...c.compare,
        ...(last?.ids || []),
      ].filter(Boolean),
    ),
  ];
  const summary = [
    "咨询单 " + c.id.slice(0, 6).toUpperCase(),
    last
      ? "客户问题：" +
        (last.follow?.turns || last.turns || [last.q]).join(" · ")
      : "",
    draft ? "补充：" + draft : "",
    c.used
      ? [
          c.scene,
          c.base,
          ...scope().map(([part, v]) => part + " " + (v ? v + "㎡" : "待确认")),
          c.memo,
        ]
          .filter(Boolean)
          .join(" · ")
      : "",
    ...ids.map((k) => {
      const p = find(k);
      return (
        p.name +
        " / " +
        p.size +
        " · " +
        money(c.prices[k] ?? p.price) +
        (c.prices[k] ? " 人工价" : p.sku ? " 京东参考价 " + p.sku : "")
      );
    }),
    c.saved ? "已保存预算：" + moneyRange(c.saved) : "",
    ...c.needs.map((t) => "待确认：" + t),
  ]
    .filter(Boolean)
    .join("\n");
  modal(
    "人工介入",
    "<p>本机由店员接手，或联系雨虹客服。摘要不会自动发送给外部人员。</p>" +
      '<div class="support"><div class="row"><strong>家装防水热线</strong><a class="right" target="_blank" rel="noopener" href="https://www.yuhong.com.cn/Customer/">官网核对 ↗</a></div><a class="phone" href="tel:4007005756">400-700-5756　<span>点击拨号 ↗</span></a><small>转 4 产品咨询 · 转 2 门店查询 · 转 5 维修施工<br>周一至周六 08:00–18:00</small></div>' +
      '<div class="row"><b>本单摘要</b>' +
      btn("复制摘要", 'id="copyBrief"', "plain right") +
      '</div><textarea rows="4" id="brief" aria-label="本单摘要" readonly>' +
      E(summary) +
      "</textarea>" +
      (c.human
        ? '<div class="row"><b>店员接管中 · AI 已暂停</b>' +
          btn("恢复 AI", 'id="resume"', "sub right") +
          '</div><textarea rows="3" id="reply" maxlength="1000" placeholder="输入店员答复，保存在本机咨询记录中"></textarea>' +
          btn("记录人工答复", 'id="respond"', "primary full")
        : btn(
            "店员接管此单",
            'id="take" data-focus="' + (id || "") + '"',
            "primary full",
          )),
  );
}

function token(p) {
  const i = scenes.indexOf(p.scene);
  return '<span class="token t' + i + '">' + miniature(i) + "</span>";
}
function actions(p) {
  let yes = c.compare.includes(p.id);
  return (
    '<div class="row acts">' +
    btn(
      icon(yes ? "Check" : "GitCompareArrows", 15) +
        (yes ? "已选对比" : "对比"),
      'data-compare="' + p.id + '"',
      yes ? "sel" : "sub",
    ) +
    btn(icon("Plus", 15) + "报价", 'data-add="' + p.id + '"', "light") +
    "</div>"
  );
}
function item(p) {
  return (
    '<div class="product"><button class="cardtop" data-detail="' +
    p.id +
    '">' +
    token(p) +
    "<span><strong>" +
    p.name +
    "</strong><small>" +
    p.size +
    " · " +
    p.scene +
    "</small></span></button><p>" +
    p.benefit +
    '</p><div class="row"><b class="price">' +
    money(p.price) +
    "</b><small>" +
    stamp(p) +
    "</small></div>" +
    refs(p) +
    actions(p) +
    "</div>"
  );
}
function detail(p) {
  modal(
    p.name,
    '<div class="row box">' +
      token(p) +
      "<div><h2>" +
      money(p.price) +
      "</h2>" +
      p.size +
      " · " +
      p.scene +
      "</div></div>" +
      [
        ["适用与特点", p.benefit],
        ["使用要点", p.note],
        ["用量依据", cover(p)],
        [
          "资料来源与购买",
          refs(p) +
            (p.sku
              ? "京东商品号 " + p.sku + " · 下单前核对规格与实时价格"
              : "仅提供关键词检索，请向门店确认包装、渠道及库存。"),
        ],
      ]
        .map(([k, v]) => "<h4>" + k + "</h4><p>" + v + "</p>")
        .join("") +
      "<small>采集于 2026-12-14 · 公开价有效期与税费未披露，门店成交前需复核。施工以当前包装、技术说明和现场条件为准。</small>" +
      actions(p) +
      btn("请人工核实此款", 'data-handoff="' + p.id + '"', "full light") +
      btn(
        "向 AI 咨询此款 →",
        'data-prompt="' +
          p.name +
          " " +
          p.size +
          ' 适合什么场景？使用时需要注意什么？"',
        "full sub",
      ),
  );
}
// Brand asset from https://www.iyuhong.com.cn/Public/Cn/images/com_logo03.svg
const logo = `<svg role="img" aria-label="东方雨虹" width="167" height="37" viewBox="0 0 167 37" fill="none" xmlns="http://www.w3.org/2000/svg">
<g clip-path="url(#clip0_3081_420)">
<path fill-rule="evenodd" clip-rule="evenodd" d="M78.7416 33.7784C78.7416 34.4672 78.6771 34.9121 78.5482 35.1273C78.4121 35.3282 78.1615 35.4358 77.8177 35.4358C77.474 35.4358 77.2305 35.3282 77.0873 35.1273C76.9584 34.9192 76.8939 34.4672 76.8939 33.7784V31.7552C76.8939 31.0664 76.9584 30.6216 77.0873 30.4135C77.2233 30.2054 77.4668 30.105 77.8177 30.105C78.1687 30.105 78.405 30.2126 78.5482 30.4135C78.6771 30.6216 78.7416 31.0664 78.7416 31.7552V33.7784ZM134.501 10.0947H142.465L142.458 8.20777H123.437L123.444 10.0947H131.443L131.458 11.544H128.901L127.046 13.3449V11.544H123.909V24.724H127.046V13.3664H131.465L131.443 24.724H134.516L134.509 13.3664H138.956V23.2675C138.956 24.028 138.447 24.645 137.703 24.7096C137.674 24.7096 137.581 24.724 137.552 24.724H140.581C141.391 24.724 142.057 24.0639 142.057 23.2603V11.5512H134.509L134.501 10.0947ZM134.859 19.8882H137.652L138.569 22.1482H135.783L134.859 19.8882ZM134.859 15.6336H137.652L138.569 17.8936H135.783L134.859 15.6336ZM127.411 19.8882H130.204L131.128 22.1482H128.335L127.411 19.8882ZM127.411 15.6336H130.204L131.128 17.8936H128.335L127.411 15.6336ZM107.187 7.74141H110.474V9.22658H118.796V11.2714H107.202L106.929 12.9H117.278V22.9231C117.278 23.8415 116.819 24.7024 115.917 24.7024H111.599C112.952 23.9921 113.597 23.0738 113.597 21.8325V14.9663H106.493L104.867 22.4065C104.58 23.6765 104.086 24.724 103.521 24.724H100.19C100.756 24.0495 100.992 23.6477 101.293 22.4639L103.7 11.2714H99.066V9.22658H107.187V7.74141ZM94.6474 9.20505V11.2785H82.043L80.3601 14.9018H83.2605V12.2256H86.827V14.9018H93.9097V17.0972H86.827V22.794C86.7768 23.5401 86.5477 24.7383 85.9676 24.7383H82.2794C82.9669 24.2074 83.2605 23.6047 83.2605 22.715V17.0972H75.7695L78.4265 11.2785H75.1035V9.20505H79.4291L80.1238 7.63379H83.7833L83.0457 9.20505H94.6402H94.6474ZM81.8855 18.8479H78.2689L75.4258 24.2935H79.0424L81.8855 18.8479ZM87.9442 18.8479L90.8231 24.2935H94.4683L91.5965 18.8479H87.9442ZM154.274 23.0236V21.1294L155.427 23.0164H154.274V23.0236ZM154.267 11.3575H155.205V17.8075L154.267 17.786V11.3575ZM167 23.0379H164.451L164.444 9.74315L166.914 9.72163V7.97818L158.099 7.96383V9.72881H160.956V23.0379H158.185V24.7168L155.993 20.9357H154.282L154.274 19.7806H156.731C156.731 19.7806 156.774 19.7806 156.795 19.7734C157.211 19.7232 157.54 19.3716 157.54 18.9411V9.72881H154.282V7.69836H151.188L151.202 9.72881L150.285 11.3575H151.202V17.8075H150.278V11.3575V9.72881H147.328V19.7806H151.202V23.0307H147.363V24.7311H167.008V23.0307L167 23.0379ZM88.5457 36.7918H90.329V28.7633H88.5457V36.7918ZM161.565 32.0709C161.565 31.2529 161.615 30.6503 161.722 30.27C161.837 29.8969 162.016 29.5669 162.274 29.3014C162.51 29.0503 162.797 28.8709 163.133 28.7418C163.477 28.6198 163.864 28.5553 164.286 28.5553C165.095 28.5553 165.74 28.7777 166.22 29.2153C166.707 29.6458 166.965 30.2557 167.008 31.0305H165.21C165.189 30.722 165.095 30.4924 164.938 30.3346C164.78 30.1839 164.565 30.105 164.286 30.105C163.942 30.105 163.699 30.1983 163.563 30.3992C163.434 30.5929 163.355 31.0449 163.355 31.7552V33.7784C163.355 34.4887 163.427 34.9408 163.563 35.1416C163.692 35.3354 163.935 35.4358 164.286 35.4358C164.608 35.4358 164.845 35.3354 164.981 35.1488C165.138 34.9479 165.21 34.6394 165.21 34.2233V33.9148H164.272V32.5444H167.015V36.8923H166.22L165.976 36.2466C165.733 36.512 165.475 36.7057 165.203 36.8205C164.931 36.9425 164.616 36.9999 164.243 36.9999C163.842 36.9999 163.477 36.9353 163.133 36.8062C162.797 36.677 162.517 36.4977 162.281 36.2537C162.023 35.9811 161.844 35.6582 161.73 35.2851C161.622 34.9121 161.572 34.3094 161.572 33.4843V32.0637L161.565 32.0709ZM154.726 36.7918V28.7633H156.43L158.987 33.6421L158.958 28.7633H160.505V36.7918H159.058L156.237 31.3677L156.265 36.7918H154.726ZM151.868 33.7856C151.868 34.4744 151.804 34.9192 151.66 35.1345C151.531 35.3354 151.295 35.443 150.937 35.443C150.579 35.443 150.35 35.3354 150.214 35.1345C150.085 34.9264 150.013 34.4744 150.013 33.7856V31.7624C150.013 31.0736 150.085 30.6287 150.214 30.4207C150.343 30.2126 150.579 30.1122 150.937 30.1122C151.295 30.1122 151.524 30.2198 151.66 30.4207C151.796 30.6287 151.868 31.0736 151.868 31.7624V33.7856ZM153.515 30.27C153.415 29.8969 153.229 29.5669 152.964 29.3014C152.727 29.0503 152.434 28.8709 152.09 28.7418C151.746 28.6198 151.367 28.5553 150.944 28.5553C150.522 28.5553 150.142 28.6198 149.813 28.7418C149.469 28.8709 149.183 29.0503 148.946 29.3014C148.681 29.5669 148.495 29.8969 148.395 30.27C148.28 30.6503 148.23 31.2529 148.23 32.0709V33.4915C148.23 34.3094 148.28 34.9121 148.395 35.2923C148.495 35.6726 148.681 35.9883 148.946 36.2609C149.183 36.5048 149.469 36.6914 149.813 36.8134C150.149 36.9425 150.529 37.0071 150.944 37.0071C151.36 37.0071 151.746 36.9425 152.09 36.8134C152.434 36.6842 152.727 36.5048 152.964 36.2609C153.229 35.9883 153.415 35.6726 153.515 35.2923C153.63 34.9192 153.68 34.3166 153.68 33.4915V32.0709C153.68 31.2529 153.63 30.6503 153.515 30.27ZM141.298 36.7918V28.7633H143.074V31.7624H145.394V28.7633H147.17V36.7918H145.394V33.3264H143.074V36.7918H141.298ZM136.27 28.7633V33.7784C136.27 34.4313 136.349 34.8762 136.507 35.0986C136.664 35.321 136.951 35.4358 137.366 35.4358C137.781 35.4358 138.061 35.3282 138.225 35.0986C138.383 34.8762 138.462 34.4313 138.462 33.7784V28.7633H140.238V34.1874C140.238 35.1345 140.009 35.8376 139.536 36.2968C139.07 36.756 138.34 36.9855 137.373 36.9855C136.406 36.9855 135.69 36.756 135.203 36.2896C134.738 35.8304 134.501 35.1273 134.501 34.1802V28.7561H136.277L136.27 28.7633ZM129.223 36.7918V33.5919L126.76 28.7705H128.636L130.097 31.7695L131.565 28.7705H133.427L130.992 33.5919V36.7918H129.216H129.223ZM118.524 36.7918V28.7633H120.3V35.2493H123.809V36.7918H118.524ZM113.26 33.8143L114.12 30.1911L114.979 33.8143H113.26ZM115.165 28.7633H113.067L110.768 36.7918H112.494L112.909 35.1919H115.316L115.752 36.7918H117.478L115.172 28.7633H115.165ZM106.965 36.7918V30.3202H104.938V28.7705H110.768V30.3202H108.741V36.7918H106.965ZM98.0921 36.7918V28.7633H99.7965L102.368 33.6421L102.339 28.7633H103.886V36.7918H102.432L99.6103 31.3677L99.639 36.7918H98.0921ZM91.396 36.7918V28.7633H96.803V30.3131H93.1721V31.748H95.6571V33.2977H93.1721V35.2421H97.0393V36.7847H91.396V36.7918ZM85.1297 32.0063C84.9148 32.157 84.4995 32.2359 83.8764 32.2359H83.3894V30.1265H83.8764C84.4995 30.1265 84.9148 30.1983 85.1297 30.3561C85.3374 30.5068 85.4376 30.7938 85.4376 31.1812C85.4376 31.5686 85.3302 31.8485 85.1297 32.0063ZM85.7527 33.3121C86.2254 33.1471 86.5835 32.8744 86.8413 32.5013C87.0919 32.1283 87.2208 31.6763 87.2208 31.131C87.2208 30.6646 87.1349 30.2628 86.9344 29.9113C86.7482 29.5669 86.4689 29.2943 86.1036 29.1005C85.8745 28.9786 85.588 28.8925 85.2371 28.8351C84.8933 28.7848 84.3634 28.7633 83.6329 28.7633H81.6205V36.7847H83.3966V33.5202H83.991L85.545 36.7847H87.5073L85.7599 33.3121H85.7527ZM80.3959 30.2628C80.2885 29.8898 80.1094 29.5597 79.8445 29.2943C79.6081 29.0431 79.3145 28.8638 78.9707 28.7346C78.627 28.6127 78.2474 28.5481 77.8249 28.5481C77.4024 28.5481 77.0228 28.6127 76.6791 28.7346C76.3425 28.8638 76.056 29.0431 75.8197 29.2943C75.5619 29.5597 75.3685 29.8898 75.2682 30.2628C75.1608 30.6431 75.1107 31.2458 75.1107 32.0637V33.4843C75.1107 34.3022 75.1608 34.9049 75.2682 35.2851C75.3757 35.6654 75.5619 35.9811 75.8197 36.2537C76.056 36.4977 76.3425 36.6842 76.6791 36.8062C77.0228 36.9353 77.4024 36.9999 77.8249 36.9999C78.2474 36.9999 78.627 36.9353 78.9707 36.8062C79.3145 36.677 79.6081 36.4977 79.8445 36.2537C80.1094 35.9811 80.2885 35.6654 80.3959 35.2851C80.5033 34.9121 80.5534 34.3094 80.5534 33.4843V32.0637C80.5534 31.2458 80.5033 30.6431 80.3959 30.2628Z" fill="#D7000F" style="fill:#D7000F;fill:color(display-p3 0.8431 0.0000 0.0588);fill-opacity:1;"/>
<path fill-rule="evenodd" clip-rule="evenodd" d="M53.3606 37H63.7234V36.9426C63.7234 16.5377 52.4941 0 38.6508 0C32.0551 0 26.0537 3.75237 21.5777 9.89393C24.5426 7.83479 27.887 6.67248 31.432 6.67248C43.5493 6.67248 53.3678 20.2542 53.3678 37.0072M36.9249 36.7632C36.9249 23.3465 30.2289 12.2114 21.4703 10.1163C31.654 10.3603 39.854 22.2775 39.854 36.9354C39.854 36.9641 39.854 36.9856 39.854 37.0072H36.9321V36.7632H36.9249ZM7.20451 37.0072H4.19666C4.3757 22.5214 11.8738 10.7836 21.234 10.1594H21.2483H21.2268L21.3056 10.1092C21.2411 10.1092 21.1767 10.1092 21.1194 10.1092C10.7853 10.0948 2.41344 22.1053 2.41344 36.9211V37H0V36.7489C0 21.8327 8.25726 9.75044 18.4481 9.75044C19.4293 9.75044 20.3889 9.85806 21.3342 10.0805L21.37 10.0589L21.5777 9.91545L21.5562 9.94415C24.0126 8.38007 26.7269 7.51193 29.5772 7.51193C40.6704 7.51193 49.6581 20.6417 49.6581 36.835V37.0072H42.8833V36.8852C42.8833 21.7824 34.8839 9.53519 25.0224 9.53519C23.7906 9.53519 22.6018 9.72174 21.4488 10.0805C16.6076 16.8175 13.5711 26.3742 13.5711 36.9641V37H9.48904C9.48904 25.3626 14.2371 15.2678 21.1838 10.1809C13.1772 12.8858 7.19019 23.8129 7.19019 36.8852V37L7.20451 37.0072Z" fill="#D7000F" style="fill:#D7000F;fill:color(display-p3 0.8431 0.0000 0.0588);fill-opacity:1;"/>
</g>
<defs>
<clipPath id="clip0_3081_420">
<rect width="167" height="37" fill="white" style="fill:white;fill-opacity:1;"/>
</clipPath>
</defs>
</svg>
`;
const miniatures = [
  // Coating pail
  `<path fill="url(#white)" d="M16 28h68l-5 54c0 15-58 15-58 0Z"/><path fill="url(#ruby)" d="M17 38q30 13 66 0l-3 35q-28 13-60 0Z"/><ellipse fill="#bd0010" cx="50" cy="29" rx="36" ry="12"/><path d="M14 22v8q34 21 72 0v-8" fill="url(#ruby)"/><ellipse fill="#ff493d" cx="50" cy="22" rx="36" ry="11"/><ellipse fill="#e40010" stroke="#ff8b78" stroke-width="1.5" cx="50" cy="22" rx="31" ry="8"/><path d="M17 40C-6 88 56 91 80 43" fill="none" stroke="#94989f" stroke-width="2"/><path d="M51 46q-19 23 0 24 19-1 0-24" fill="white"/>`,
  // Window
  `<path d="M13 20L77 7l10 5v64L23 92l-10-7Z" fill="#9faabb"/><path d="M13 20L77 7l10 5-64 14Z" fill="#ebeff4"/><path d="M23 26l64-14v64L23 92Z" fill="#fcfcfc"/><path d="M29 31l52-12v52L29 84Z" fill="url(#glass)"/><path d="M29 62l36-39 10-3-46 51M52 78l29-33v7L60 76" fill="white" opacity=".7"/><path d="M55 24v55" stroke="#f9fafc" stroke-width="5"/><path d="M19 87l73-18v6L19 94Z" fill="#b9bfcd"/>`,
  // Tool roll
  `<path d="M14 43L40 22 79 68 51 87Z" fill="url(#ruby)"/><ellipse cx="35" cy="61" rx="23" ry="33" transform="rotate(-39 35 61)" fill="#bd0015"/><ellipse cx="60" cy="43" rx="24" ry="33" transform="rotate(-39 60 43)" fill="#ff624f"/><ellipse cx="60" cy="43" rx="16" ry="23" transform="rotate(-39 60 43)" fill="#f5ebe0"/><ellipse cx="56" cy="46" rx="12" ry="19" transform="rotate(-39 56 46)" fill="#892f2a"/><path fill="url(#ruby)" d="M42 85q10 9 46 4l8-22q-16 6-23 4Z"/>`,
  // House
  `<path d="M10 46L35 19l27 20v46l-52-9Z" fill="#fff2df"/><path d="M62 39l29-7v40L62 85Z" fill="#e9ccb1"/><path d="M2 45l32-34 36 32v8L34 22 2 52Z" fill="#cf1a21"/><path d="M34 11l29-5 35 26-28 11Z" fill="#ff6450"/><path d="M70 43l28-11v8L70 51Z" fill="#98091b"/><path d="M27 79V51l15 3v28Z" fill="#a87559"/><path d="M69 55l14-5v14l-14 5Z" fill="#5a8fa8"/><path d="M14 51l9 2v11l-9-2Z" fill="#90c2cf"/>`,
  // Tiles
  [32, 16, 0]
    .map(
      (dy, i) =>
        '<g transform="translate(0 ' +
        dy +
        ')"><path d="M5 29l45 21 45-21v8L50 59 5 37Z" fill="#989eae"/><path d="M5 29l45 21v9L5 37Z" fill="#c5cbd7"/><path d="M5 29 50 7l45 22-45 21Z" fill="' +
        ["#b6bfcd", "#f9e5d9", "#ebeff4"][i] +
        '"/></g>',
    )
    .join("") +
    '<path d="M18 35l24-6 8-10 17-4M35 43l14-5 9-8 20-6" stroke="#b5c2cc" fill="none"/>',
  // Sealant cartridges
  [0, 22]
    .map(
      (dx, i) =>
        '<g transform="translate(' +
        dx +
        ' 0)"><path d="M33 4h3l5 26H28Z" fill="#e1dfe0"/><rect x="24" y="26" rx="4" width="21" height="65" fill="url(#white)"/><rect x="24" y="35" width="21" height="45" fill="' +
        (i ? "#efb43f" : "url(#ruby)") +
        '"/><path d="M30 42v23m5-23v15" stroke="white" stroke-width="2"/><ellipse cx="34.5" cy="90" rx="10.5" ry="3" fill="#bfc4ce"/></g>',
    )
    .join(""),
];
function artwork() {
  return (
    '<svg class="definitions" width="0" height="0" aria-hidden="true"><defs><linearGradient id="white"><stop stop-color="#b7bfce"/><stop offset=".32" stop-color="#ffffff"/><stop offset="1" stop-color="#c9cdd6"/></linearGradient><linearGradient id="ruby"><stop stop-color="#ad0014"/><stop offset=".36" stop-color="#ff4339"/><stop offset="1" stop-color="#c20019"/></linearGradient><linearGradient id="glass" x2="1" y2="1"><stop stop-color="#a9ddf0"/><stop offset="1" stop-color="#4985b0"/></linearGradient>' +
    miniatures
      .map(
        (s, i) =>
          '<symbol id="mini' + i + '" viewBox="0 0 100 100">' + s + "</symbol>",
      )
      .join("") +
    "</defs></svg>"
  );
}
function miniature(i) {
  return (
    '<svg class="mini" aria-hidden="true" viewBox="0 0 100 100"><use href="#mini' +
    i +
    '"/></svg>'
  );
}
function orbit() {
  return (
    '<div class="orbit">' +
    scenes
      .map((x, i) =>
        btn(
          miniature(i),
          'title="' + x + '" aria-label="筛选' + x + '" data-orbit="' + x + '"',
          "satellite s" + i,
        ),
      )
      .join("") +
    "</div>"
  );
}
function topbar() {
  return (
    artwork() +
    '<header><div class="brand">' +
    logo +
    "<span>雨虹智销</span></div><nav>" +
    names
      .slice(0, 4)
      .map((x, i) =>
        btn(
          icon(symbols[i], 16) +
            x +
            ([2, 3].includes(i) && (i === 2 ? c.compare : c.lines).length
              ? "<em>" + (i === 2 ? c.compare : c.lines).length + "</em>"
              : ""),
          'data-go="' + i + '" ' + (view === i ? 'aria-current="page"' : ""),
          "nav " + (view === i ? "active" : ""),
        ),
      )
      .join("") +
    '</nav><div class="tools">' +
    btn(
      icon("History", 19),
      'data-act="history" title="咨询记录" aria-label="咨询记录"',
      "plain",
    ) +
    btn(
      icon("CircleHelp", 19),
      'data-act="sources" title="数据说明" aria-label="数据说明"',
      "plain",
    ) +
    btn(
      icon(symbols[4], 16) + "<span>经营看板</span>",
      'data-go="4" aria-label="经营看板" title="经营看板"' +
        (view === 4 ? ' aria-current="page"' : ""),
      "boardLink nav " + (view === 4 ? "active" : ""),
    ) +
    btn(
      icon("MessagesSquare", 16) + (c.human ? "接管中" : "人工介入"),
      'data-act="human"',
      "human" + (c.human ? " handling" : ""),
    ) +
    btn(icon("Plus", 17) + "新建咨询", 'data-act="new"', "new") +
    "</div></header>"
  );
}
function measureHeader(header) {
  document.documentElement.style.setProperty(
    "--header-height",
    header.getBoundingClientRect().height + "px",
  );
}
const headerObserver = new ResizeObserver(([entry]) =>
  measureHeader(entry.target),
);
function render() {
  $("#print").textContent = "";
  $("#shell").innerHTML =
    topbar() +
    '<main class="page' +
    view +
    '"><div class="body">' +
    [home, choose, comparison, budget, board][view]() +
    '</div></main><footer><span class="status"><i></i>' +
    (configured ? "DeepSeek 已配置" : "本地检索模式") +
    "</span><span>" +
    c.day +
    " · #" +
    c.id.slice(0, 6).toUpperCase() +
    "</span></footer>";
  headerObserver.disconnect();
  const header = $("header");
  measureHeader(header);
  headerObserver.observe(header);
  if (view === 0 && $("#feed")) {
    const feed = $("#feed"),
      latest = feed.querySelector(".answer:last-child");
    feed.scrollTop = latest
      ? Math.min(feed.scrollHeight, latest.offsetTop - feed.offsetTop)
      : feed.scrollHeight;
  }
  if (view === 3) {
    summary();
  }
  if (view === 4) measure();
  save();
}
function sourceInfo() {
  modal(
    "数据说明",
    "<h3>" +
      P.length +
      " 款商品 · " +
      P.filter((p) => p.sku).length +
      " 个公开价格</h3><p>京东消费决策中心 2026 年 10–12 月指南，采集日 2026-12-14。逐款按商品编号匹配，均为人民币公开参考价，地区、促销、运费及税费未确认。报价前请向当地渠道核价。</p><p>其余产品采用雨虹技术资料，未核实价格的款式仅提供同款搜索，购买前请确认型号和规格。点击商品名称查看各自资料。</p><h3>数据与隐私</h3><p>记录仅存当前浏览器。提交问题时会向 DeepSeek 发送产品摘要、近期对话以及选品条件，请勿填写个人信息或商业机密。AI 说明和渠道资料需人工核对。</p>" +
      P.map(
        (p) =>
          '<div class="row log"><span>' +
          p.name +
          " · " +
          p.size +
          '</span><span class="right">' +
          refs(p) +
          "</span></div>",
      ).join(""),
  );
}
const prompts = [
  "雨虹 100 和雨虹 200 有什么区别？",
  "卫生间翻新，墙地面怎么选？",
  "窗台补漏，透明款多少钱？",
];
function home() {
  return (
    '<section class="hero ' +
    (c.chat.length || busy ? "talk" : "") +
    '">' +
    (!c.chat.length && !busy
      ? orbit() +
        '<div class="eyebrow">' +
        icon("Sparkles", 16) +
        "雨虹防水 · AI 产品顾问</div><h1>今天想了解<em>哪款产品？</em></h1><p>查价格、比性能，或说说你的施工场景。</p>"
      : '<div id="feed">' +
        c.chat
          .map(
            (m) =>
              (m.q ? '<div class="bubble">' + E(m.q) + "</div>" : "") +
              '<div class="answer"><b>' +
              icon("Sparkles", 16) +
              (m.cancelled
                ? "已跳过"
                : m.human
                  ? "店员答复"
                  : m.ai
                    ? "DeepSeek"
                    : m.follow
                      ? "本地检索 · 补充信息"
                      : "本地检索") +
              "</b><p>" +
              (m.ai
                ? E(m.a).replace(/\[(\d+)\]/g, (_, n) =>
                    m.ids[n - 1]
                      ? '<a class="footref" target="_blank" rel="noopener" href="' +
                        find(m.ids[n - 1]).url +
                        '">[' +
                        n +
                        "]</a>"
                      : "",
                  )
                : E(m.a)) +
              '</p><div class="row">' +
              m.ids
                .map((id, i) => {
                  const p = find(id);
                  return (
                    '<div class="refCard">' +
                    btn(
                      "[" +
                        (i + 1) +
                        "] " +
                        p.name +
                        " · " +
                        p.size +
                        "　" +
                        money(p.price),
                      'data-detail="' + id + '"',
                      "cite",
                    ) +
                    refs(p) +
                    "</div>"
                  );
                })
                .join("") +
              "</div></div>",
          )
          .join("") +
        (busy ? '<p class="pulse">正在核对产品资料…</p>' : "") +
        "</div>") +
    (c.human
      ? btn(
          "店员接管中 · 点击填写答复或恢复 AI",
          'data-act="human"',
          "light full",
        )
      : "") +
    followPanel() +
    '<form id="ask"><input id="question" aria-label="产品问题" maxlength="600" placeholder="' +
    (c.chat.at(-1)?.follow
      ? "补充现场情况或选择上方答案…"
      : "查产品、问价格或描述场景…") +
    '" value="' +
    E(draft) +
    '"><button id="send" aria-label="发送" ' +
    (busy || c.human ? "disabled" : "") +
    ">" +
    icon("ArrowUp", 21) +
    '</button></form><div class="row prompts">' +
    (c.chat.length ? [] : prompts)
      .map((s) => btn(s, 'data-prompt="' + s + '"', "plain"))
      .join("") +
    "</div>" +
    btn(
      "浏览产品资料库" + icon("ChevronDown", 18),
      'data-act="browse"',
      "plain browse",
    ) +
    "</section>" +
    (c.chat.at(-1)?.ids.length
      ? '<div class="title"><h2>本轮相关产品</h2>' +
        btn("查看对比 →", 'data-go="2"') +
        '</div><div class="grid">' +
        c.chat
          .at(-1)
          .ids.map((id) => item(find(id)))
          .join("") +
        "</div>"
      : "") +
    '<section class="library"><div class="title catalog" tabindex="-1"><h2>产品资料库 <small>' +
    P.length +
    ' 款</small></h2><label class="search">' +
    icon("Search", 16) +
    '<input id="search" placeholder="搜索产品、规格、商品编号" value="' +
    E(term) +
    '"></label></div><div class="row chips">' +
    ["", ...scenes]
      .map((x) =>
        btn(
          x || "全部",
          'data-cat="' + x + '"',
          x === category ? "sel" : "plain",
        ),
      )
      .join("") +
    '</div><div class="grid" id="results">' +
    results() +
    "</div></section>"
  );
}
const normalize = (t) => t.toLowerCase().replace(/\s/g, "");
function results() {
  return (
    P.filter(
      (p) =>
        (!category || p.scene === category) &&
        normalize(
          [p.name, p.size, p.scene, p.sku, p.benefit, p.note].join(""),
        ).includes(normalize(term)),
    )
      .map(item)
      .join("") || "<p>当前分类未找到匹配商品，请尝试其他名称或查看全部。</p>"
  );
}
function local(q) {
  const t = normalize(q),
    exact = P.filter(
      (p) =>
        t.includes(
          normalize(
            p.name.split(" ")[0] +
              (["雨虹", "嘉仕涂", "吉仕涂", "好仕涂"].includes(
                p.name.split(" ")[0],
              )
                ? p.name.split(" ")[1]
                : ""),
          ),
        ) ||
        (p.sku && t.includes(p.sku)),
    );
  if (
    t.includes("嘉仕涂") &&
    /200/.test(t) &&
    /201/.test(t) &&
    !t.includes("雨虹200")
  ) {
    for (const id of ["j200", "j201"])
      if (!exact.includes(find(id))) exact.push(find(id));
  }
  if (!exact.length && /(^|[^a-z0-9])200(?![0-9])/.test(t))
    return {
      answer:
        "模型暂不可用。请确认完整型号：雨虹 200、嘉仕涂 200、好仕涂 200 或 C200 瓷砖胶？",
      ids: [],
      need: "200 型号待确认",
    };
  const size = q
    .toLowerCase()
    .replace(/(雨虹|好仕涂|吉仕涂|嘉仕涂)\s*(100|200|201)/g, " ")
    .match(/(\d+(?:\.\d+)?)\s*(kg|公斤|ml|g)/)?.[0]
    .replace(/\s/g, "")
    .replace("公斤", "kg");
  if (size && exact.length) {
    const relevant = exact.filter(
      (p) => normalize(p.size).match(/\d+(?:\.\d+)?(?:kg|ml|g)/)?.[0] === size,
    );
    if (!relevant.length)
      return {
        answer: "未核实该规格，建议人工询价。",
        ids: [],
        need: "包装规格待核实",
      };
    exact.splice(0, exact.length, ...relevant);
  }
  const matches = exact.length
    ? exact
    : P.map((p) => [
        p,
        Array.from(t.slice(1), (_, i) =>
          normalize(p.name + p.scene + p.benefit).includes(t.slice(i, i + 2))
            ? 1
            : 0,
        ).reduce((a, b) => a + b, 0),
      ])
        .filter((x) => x[1])
        .sort((a, b) => b[1] - a[1])
        .map((x) => x[0]);
  const items = matches.slice(0, 3);
  return {
    answer:
      "模型暂不可用。以下为本地匹配结果，请核对型号。\n" +
      (items
        .map((p) => p.name + " · " + p.benefit + "。" + p.note)
        .join("\n") || "没有匹配资料，请补充商品全名或联系技术人员。"),
    ids: items.map((p) => p.id),
    need: "需人工核实",
  };
}
function followPanel() {
  const f = c.chat.at(-1)?.follow;
  if (!f || busy || c.human) return "";
  return (
    '<div class="followPanel"><div class="row">' +
    f.options
      .map((x, i) => btn(E(x), 'data-reply="' + i + '"', "choice"))
      .join("") +
    btn("暂不确定", 'data-reply="unknown"', "plain") +
    btn("换个问题", 'data-act="changeQuestion"', "plain right") +
    "</div></div>"
  );
}
function finishFollow(target, previous) {
  if (previous) target.needs = target.needs.filter((n) => n !== previous.need);
}
function clarify(target, q, turns, f, ai = false) {
  target.chat.push({
    q,
    a: f.reason + "\n" + f.question,
    ids: [],
    follow: { ...f, turns },
    ai,
  });
  if (!target.needs.includes(f.need)) target.needs.push(f.need);
  render();
}
async function ask(q) {
  if (c.human) return human(c.humanFocus);
  if (busy || !q.trim()) return;
  const target = c;
  const last = target.chat.at(-1);
  const previous = last?.follow;
  const switched =
    previous &&
    (/^(请根据以下条件|请比较|换个问题|另外|改问|不问|再问)/.test(q) ||
      /区别|对比|差异/.test(q) ||
      (/多少钱|怎么卖|推荐|怎么选|怎么办/.test(q) &&
        /(雨虹|嘉仕涂|ws|hd|yh|屋顶|窗台|厨房|卫生间|美缝|瓷砖胶)/i.test(q)));
  const pending = switched ? null : previous;
  const skipped = !!pending && unknown.test(q);
  let answer = q;
  if (
    pending &&
    ["area", "wall", "floor"].includes(pending.key) &&
    /^\d+(\.\d+)?\s*(平方(米)?|㎡|平米?|m²|m2)?$/.test(q)
  ) {
    answer = pending.need + parseFloat(q) + "㎡";
  }
  const turns = [...(pending?.turns || []), answer];
  const asked = pending?.asked || [];
  const f = guide(turns);
  draft = "";
  if (f && !asked.includes(f.key) && !skipped && asked.length < 4) {
    if (!switched) finishFollow(target, previous);
    return clarify(target, q, turns, { ...f, asked: [...asked, f.key] });
  }
  const active = target.chat
    .filter((m) => !m.human && !m.follow && !m.cancelled)
    .slice(-3);
  const stop = skipped || !!f || asked.length >= 4;
  busy = true;
  render();
  let obj,
    ai = false;
  try {
    const r = await fetch("/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        前文: switched
          ? []
          : active.map((m) => [
              (m.turns?.join("；") || m.q).slice(0, 700),
              m.a.slice(0, 350),
            ]),
        选品条件: target.used
          ? [
              target.scene,
              target.part,
              target.base,
              target.area,
              target.wall,
              target.memo,
            ]
          : null,
        本轮原始需求: turns[0],
        本轮补充: turns.slice(1),
        上一追问: pending?.question,
        结束追问: stop,
        已询问: asked,
        问题: q,
      }),
    });
    if (!r.ok) throw Error();
    obj = await r.json();
    ai = true;
  } catch {
    obj = local(turns.join("，"));
    if (
      skipped ||
      f ||
      (!statedSpecific(turns) && pending && pending.key !== "pack")
    ) {
      obj = {
        answer:
          "当前无法联网复核选型。请保留已确认条件，通过场景选品筛选，或请店员核实后再报价。",
        ids: [],
        need: pending?.need || "需确认选型",
      };
    }
  }
  busy = false;
  if (target.human || !db.records.includes(target)) return render();
  if (!skipped && !f && !switched) finishFollow(target, previous);
  if (ai && !stop && obj.question && obj.need && !asked.includes(obj.need)) {
    return clarify(
      target,
      q,
      turns,
      {
        key: obj.need,
        need: obj.need,
        reason: obj.answer,
        question: obj.question,
        options: obj.options,
        asked: [...asked, obj.need],
      },
      true,
    );
  }
  target.chat.push({ q, a: obj.answer, ids: obj.ids, ai, turns });
  target.seen = [...new Set([...target.seen, ...obj.ids])];
  if (obj.need && !skipped && !target.needs.includes(obj.need))
    target.needs.push(obj.need);
  render();
}
function statedSpecific(turns) {
  return /(?:雨虹|嘉仕涂|吉仕涂|好仕涂|ws|c|hd|yh)\s*\d+/i.test(turns.join(""));
}
const select = (attrs, options, val) =>
  "<select " +
  attrs +
  ">" +
  options
    .map((row) => {
      let [k, v] = Array.isArray(row) ? row : [row, row];
      return (
        '<option value="' +
        E(k) +
        '" ' +
        (k === val ? "selected" : "") +
        ">" +
        E(v) +
        "</option>"
      );
    })
    .join("") +
  "</select>";
const productOptions = P.map((p) => [
  p.id,
  p.name + " · " + p.size + "　" + money(p.price),
]);
const field = (key, title, type = "text", placeholder = "") =>
  "<label>" +
  title +
  '<input type="' +
  type +
  '" data-field="' +
  key +
  '" value="' +
  E(c[key]) +
  '" placeholder="' +
  placeholder +
  '" ' +
  (type === "number" ? 'min="0" step="any"' : 'maxlength="200"') +
  "></label>";
const pick = (key, title, options) =>
  "<label>" +
  title +
  select('data-field="' + key + '"', options, c[key]) +
  "</label>";
const heading = (title, desc) => "<h1>" + title + "</h1><p>" + desc + "</p>";
function choose() {
  const indoor = c.scene === scenes[0];
  return (
    heading("场景选品", "先明确施工部位与条件，再选择候选产品。") +
    '<div class="split"><section class="box fields">' +
    pick("scene", "应用场景", scenes) +
    (indoor ? pick("part", "施工部位", ["地面", "墙面", "墙面和地面"]) : "") +
    (indoor && c.part !== "地面"
      ? field("wall", "墙面净面积（㎡）", "number", "待确认")
      : "") +
    (!indoor || c.part !== "墙面"
      ? field(
          "area",
          indoor ? "地面净面积（㎡）" : "施工净面积（㎡）",
          "number",
          "待确认",
        )
      : "") +
    pick("base", "基层或饰面", [
      "未确认",
      "水泥砂浆",
      "旧瓷砖",
      "玻化砖",
      "金属板",
      "其他",
    ]) +
    field("budget", "材料预算（元，可选）", "number", "不限") +
    field("memo", "其他条件", "text", "如地暖、透明、外露、设计厚度") +
    btn(
      icon("SlidersHorizontal") + "筛选候选产品",
      'id="match"',
      "primary full",
    ) +
    "</section><section><h2>" +
    c.scene +
    ' · 选型建议</h2><div id="matches">' +
    (matching
      ? matches()
      : '<p class="box">确认条件后，按场景、预算和覆盖面积筛选。支持将结果加入对比，或让 DeepSeek 复核现场限制。</p>') +
    "</div></section></div>"
  );
}
function scope() {
  const indoor = c.scene === scenes[0];
  return indoor
    ? [
        ...(c.part.includes("地") ? [["地面", c.area]] : []),
        ...(c.part.includes("墙") ? [["墙面", c.wall]] : []),
      ]
    : [[c.scene, c.area]];
}
function matches() {
  const a = scope(),
    complete = a.every(([, v]) => +v > 0);
  let area = a.reduce((sum, [, v]) => sum + Number(v), 0);
  if (a.some(([, v]) => v !== "" && !(+v > 0)) || +c.budget < 0)
    return "<p>面积须大于 0，预算不能为负。</p>";
  const unsure =
    c.base === "金属板" ||
    c.base === "其他" ||
    (c.base === "旧瓷砖" && c.scene === scenes[0]) ||
    /饮用水|泳池|水池|鱼池|地下室/.test(c.memo);
  const candidates = P.filter(
    (p) =>
      p.scene === c.scene &&
      !unsure &&
      (!/透明/.test(c.memo) || /透明/.test(p.name + p.benefit)) &&
      (!/地暖/.test(c.memo) || p.benefit.includes("地暖")) &&
      (!/外露/.test(c.memo) || p.benefit.includes("外露")),
  );
  let list = candidates
    .map((p) => {
      let r = quote([{ id: p.id, area, loss: 0 }]);
      let over =
        c.budget !== "" && complete && r.lo != null && r.lo > +c.budget;
      return {
        p,
        over,
        info:
          complete && r.hi != null
            ? range(r.lo, r.hi) +
              (over
                ? " · 超预算"
                : c.budget !== "" && r.hi > +c.budget
                  ? " · 可能超预算"
                  : "")
            : "待确认用量或价格",
      };
    })
    .sort((x, y) => Number(x.over) - Number(y.over));
  return (
    "<p>" +
    E(a.map(([k, v]) => k + " " + (v ? v + " ㎡" : "待确认")).join(" · ")) +
    "　" +
    E(c.base) +
    "<br>仅按场景初筛，基层适配和厚度需复核。预估未计损耗，单遍价不能代表整套成本。</p>" +
    btn(
      icon("Sparkles") + "让 DeepSeek 复核条件",
      'data-act="assess"',
      "light",
    ) +
    '<div class="grid two">' +
    (list
      .map(
        ({ p, info }) =>
          "<div>" +
          item(p) +
          "<small>" +
          cover(p) +
          " · " +
          info +
          "</small></div>",
      )
      .join("") || "<p>资料不足，暂无符合条件的候选，请联系技术人员。</p>") +
    "</div>"
  );
}
function comparison() {
  const picks = c.compare.map(find);
  const fields = [
    ["规格", (p) => p.size],
    ["适用场景", (p) => p.scene],
    ["优势", (p) => p.benefit],
    ["使用要点", (p) => p.note],
    ["参考覆盖", cover],
    ["每件参考价", (p) => money(p.price)],
    [
      "标称每平方米",
      (p) =>
        p.cover.length
          ? range(p.price / p.cover.at(-1), p.price / p.cover[0]) +
            " · " +
            p.coat
          : "缺少覆盖数据",
    ],
    ["出处与购买", refs],
    ["操作", (p) => btn("加入报价", 'data-add="' + p.id + '"', "light")],
  ];
  return (
    heading("产品对比", "可同时对比 2–3 款。单遍和两遍的覆盖价格请分开评估。") +
    '<div class="row">' +
    select(
      'id="comparePick" aria-label="添加对比"',
      [
        ["", "＋ 选择一款产品"],
        ...productOptions.filter(([id]) => !c.compare.includes(id)),
      ],
      "",
    ) +
    btn("对比雨虹 100 / 200", 'data-pair="y100,y200"') +
    btn("对比嘉仕涂系列", 'data-pair="j200,j201"') +
    "</div>" +
    (picks.length
      ? '<div class="box scroll"><table><thead><tr><th>产品</th>' +
        picks
          .map(
            (p) =>
              "<th>" +
              token(p) +
              "<br>" +
              p.name +
              btn(
                icon("X", 14),
                'data-compare="' + p.id + '" aria-label="移除"',
                "plain",
              ) +
              "</th>",
          )
          .join("") +
        "</tr></thead><tbody>" +
        fields
          .map(
            ([name, get]) =>
              "<tr><td>" +
              name +
              "</td>" +
              picks.map((p) => "<td>" + get(p) + "</td>").join("") +
              "</tr>",
          )
          .join("") +
        "</tbody></table></div>" +
        (picks.length > 1
          ? btn(
              icon("Sparkles") + "AI 解读差异",
              'data-act="analyze"',
              "primary",
            )
          : "<p>再选一款即可对比。</p>")
      : '<div class="box">从上方添加产品，或使用快捷组合。</div>')
  );
}
function add(id) {
  let p = find(id),
    same = c.used && c.scene === p.scene;
  if (c.lines.length >= 40) return toast("已达到本单行数上限");
  const a =
    same && !c.lines.some((l) => l.id === id) ? scope() : [["材料", ""]];
  for (let [part, area] of a)
    c.lines.push({
      id,
      part,
      ...(p.cover.length ? { area, loss: "" } : { qty: "" }),
    });
  touch([id]);
  invalidate();
  view = 3;
  render();
  toast("已加入报价，请确认用量与价格");
}
function invalidate() {
  delete c.saved;
}
function budget() {
  return (
    heading(
      "智能报价",
      "有标称覆盖率时按面积估算，其他产品按确认件数询价。缺价或缺量时不出总价。",
    ) +
    '<div class="row">' +
    select(
      'id="addPick" aria-label="新增材料"',
      [["", "＋ 添加材料"], ...productOptions],
      "",
    ) +
    btn("返回产品库", 'data-go="0"') +
    '</div><div class="quoteGrid"><section><div class="box fields twoFields">' +
    '<div class="regionField">' +
    field("region", "地区", "text", "请输入地区，如北京亦庄") +
    btn("地图选取", 'data-act="mapRegion" aria-haspopup="dialog"', "plain") +
    "</div>" +
    field("channel", "人工价格来源", "text", "如门店价目表") +
    field("on", "核价日期", "date") +
    pick("tax", "人工价税费口径", ["未确认", "含税", "未税"]) +
    "</div>" +
    (c.lines
      .map((l, i) => {
        const p = find(l.id),
          unit = l.qty != null;
        const inp = (k, t) =>
          "<label>" +
          t +
          '<input min="0" step="any" type="number" data-i="' +
          i +
          '" data-line="' +
          k +
          '" value="' +
          E(l[k]) +
          '" placeholder="待确认"></label>';
        return (
          '<div class="box"><div class="row"><b>' +
          p.name +
          " · " +
          p.size +
          "</b>" +
          refs(p) +
          btn(
            icon("Trash2"),
            'data-remove="' + i + '" title="移除"',
            "plain right",
          ) +
          "</div><p>" +
          cover(p) +
          "　" +
          stamp(p) +
          " " +
          money(p.price) +
          '</p><div class="fields twoFields"><label>部位<input maxlength="24" data-i="' +
          i +
          '" data-line="part" value="' +
          E(l.part) +
          '"></label>' +
          (p.cover.length
            ? "<label>计量方式" +
              select(
                'data-mode="' + i + '"',
                [
                  ["area", "按面积"],
                  ["qty", "按件数"],
                ],
                unit ? "qty" : "area",
              ) +
              "</label>"
            : "") +
          (unit
            ? inp("qty", "件数（整数）")
            : inp("area", "净面积（㎡）") + inp("loss", "损耗率（0–100%）")) +
          "</div></div>"
        );
      })
      .join("") || '<p class="box">请选择产品添加到预算单。</p>') +
    '</section><section class="box stick"><h2>材料预算</h2>' +
    [...new Set(c.lines.map((l) => l.id))]
      .map(
        (id) =>
          "<label>" +
          find(id).name +
          ' · 单价（元）<input type="number" min="0.01" step=".01" data-price="' +
          id +
          '" placeholder="' +
          (find(id).price ?? "请录入核实价格") +
          '" value="' +
          E(c.prices[id]) +
          '"></label>',
      )
      .join("") +
    '<div id="summary"></div>' +
    btn(icon("Check") + "保存预算", 'id="saveQuote"', "primary full") +
    btn(icon("Printer") + "打印 / 存为 PDF", 'data-act="print"', "sub full") +
    "</section></div>"
  );
}
function totals() {
  const r = quote(c.lines.map((l) => ({ ...l, price: c.prices[l.id] })));
  const custom = r.items.filter((g) => c.prices[g.p.id] != null);
  const missing =
    custom.length &&
    (!c.region.trim() ||
      !c.channel.trim() ||
      !c.on ||
      c.on > date() ||
      c.tax === "未确认");
  const mixed = custom.length > 0 && custom.length !== r.items.length;
  r.issue = missing
    ? "人工价请补全地区、来源、核价日期及税费口径。"
    : mixed
      ? "人工价与公开价税费口径不同，请统一核价。"
      : r.hi == null
        ? "请确认每行数量、损耗和单价。"
        : "";
  return r;
}
function partial() {
  return c.lines
    .map((l) => {
      const r = quote([{ ...l, price: c.prices[l.id] }]);
      if (!r.hi) return "";
      return (
        "<div>" +
        E(l.part) +
        " · " +
        find(l.id).name +
        "　" +
        moneyRange(r) +
        "</div>"
      );
    })
    .join("");
}
function summary() {
  const r = totals();
  $("#summary").innerHTML =
    (r.issue && partial()
      ? "<h4>已知分项 · 单独估算，勿相加</h4>" + partial()
      : "") +
    r.items
      .map(
        (g) =>
          '<div class="log">' +
          g.p.name +
          "<br>" +
          (g.bad
            ? "用量待确认"
            : range(g.min, g.max, String) + " 件 × " + money(g.price)) +
          '<b class="amount">' +
          moneyRange(g) +
          "</b></div>",
      )
      .join("") +
    '<small>同款合并后向上取整。面积 ×（1 + 损耗率）÷ 每件覆盖面积。单遍仅计一次。</small><h4>参考合计 · 不含人工及运费</h4><h2 class="price">' +
    (r.issue ? "暂不合计" : moneyRange(r)) +
    "</h2><p>" +
    (r.issue || "公开价和覆盖量仅作估算，成交前须复核。") +
    "</p>";
  $("#saveQuote").disabled = !!r.issue;
  $("#saveQuote").textContent = c.saved ? "预算已保存" : "保存预算";
  $('[data-act="print"]').disabled = !!r.issue;
}
const moneyRange = (r) => (r.hi == null ? "待确认" : range(r.lo, r.hi));
function printQuote() {
  $("#print").textContent = "";
  const r = totals();
  if (view !== 3 || r.issue) {
    $("#print").textContent =
      "请打开当前咨询的智能报价，补齐数量和价格后再打印。";
    return;
  }
  $("#print").innerHTML =
    "<h1>雨虹智销 · 材料预算单</h1><p>" +
    date() +
    "　" +
    E(c.region || "地区未确认") +
    "　单号 " +
    c.id.slice(0, 6) +
    "</p>" +
    r.items
      .map(
        (g) =>
          "<h3>" +
          g.p.name +
          "　" +
          g.p.size +
          "</h3>" +
          c.lines
            .filter((l) => l.id === g.p.id)
            .map(
              (l) =>
                E(l.part) +
                "　" +
                (l.qty != null
                  ? E(l.qty) + " 件"
                  : E(l.area) +
                    " ㎡ × (1 + " +
                    E(l.loss) +
                    "%) ÷ " +
                    cover(g.p)),
            )
            .join("<br>") +
          "<p>" +
          range(g.min, g.max, String) +
          " 件 × " +
          money(g.price) +
          " = " +
          moneyRange(g) +
          "</p>" +
          (c.prices[g.p.id]
            ? E(c.channel + " · " + c.on + " · " + c.tax)
            : "京东指南 " + g.p.date + " · 商品 " + g.p.sku + " · 税费未确认") +
          refs(g.p),
      )
      .join("") +
    "<h2>材料合计 " +
    moneyRange(r) +
    "</h2>同款合并向上取整。仅含列出的部位和遍数，不含施工、运输。公开价非实时成交价，需人工复核。";
}
window.addEventListener("beforeprint", printQuote);
const used = (x) =>
  x.handled || x.chat.length || x.lines.length || x.seen.length || x.used;
const records = () =>
  db.records.filter((x) => used(x) && (!day || x.day === day));
const tags = [
  "试点门店数",
  "日均适用单 / 店",
  "使用率 %",
  "人工分钟 / 单",
  "AI 辅助分钟 / 单",
  "年工作日",
  "小时成本 ¥",
  "年模型费 ¥",
  "年维护费 ¥",
];
function board() {
  let rows = records(),
    ai = rows.filter((r) => r.chat.some((m) => m.ai)),
    hot = P.map((p) => [p, rows.filter((r) => r.seen.includes(p.id)).length])
      .filter((x) => x[1])
      .sort((a, b) => b[1] - a[1]);
  const issues = [...new Set(rows.flatMap((x) => x.needs))];
  return (
    '<div class="title"><h1>经营看板</h1><div class="row"><input type="date" aria-label="咨询创建日期" id="day" value="' +
    day +
    '">' +
    btn("全部日期", 'data-act="all"') +
    '</div></div><p>本机实际记录 · 按咨询创建日和唯一单号统计。生成预算不代表成交。</p><div class="stats">' +
    [
      ["咨询单", rows.length],
      ["AI 应答单", ai.length],
      ["已保存预算", rows.filter((x) => x.saved).length],
      ["待核实事项", rows.reduce((n, x) => n + x.needs.length, 0)],
    ]
      .map(
        ([k, v], i) =>
          '<button class="stat" data-stat="' +
          i +
          '"><span>' +
          k +
          icon("ArrowUpRight", 15) +
          '</span><strong id="' +
          (i === 2 ? "budgetCount" : "stat" + i) +
          '">' +
          v +
          "</strong></button>",
      )
      .join("") +
    "</div>" +
    trialPanel() +
    '<section class="box"><div class="title"><h2>AI 试点收益测算</h2><span class="badge">假设模拟 · 可修改</span></div><p>与上方记录分开计算。试点时请用同一组任务的平均完成时间，包含人工核对与改错。</p><div class="calc"><div class="params">' +
    tags
      .map(
        (x, i) =>
          "<label>" +
          x +
          '<input type="number" min="0" step="any" data-param="' +
          i +
          '" value="' +
          E(db.params[i]) +
          '"></label>',
      )
      .join("") +
    '</div><div id="effect"></div></div></section>' +
    '<div class="grid two"><section class="box"><h2>产品关注度</h2><p>按咨询中被返回、对比或报价的单数统计</p>' +
    hot
      .slice(0, 6)
      .map(
        ([p, n]) =>
          '<button class="bar" data-hot="' +
          p.id +
          '">' +
          p.name +
          "　" +
          n +
          ' 单<i style="width:' +
          (n / hot[0][1]) * 100 +
          '%"></i></button>',
      )
      .join("") +
    (hot.length ? "" : "<small>尚无产品记录</small>") +
    '</section><section class="box"><h2>待核实需求</h2><p>点击回看原始咨询，可人工标记解决</p>' +
    issues
      .map((t) =>
        btn(
          E(t) + "　" + rows.filter((x) => x.needs.includes(t)).length + " 单",
          'data-issue="' + E(t) + '"',
          "log plain",
        ),
      )
      .join("") +
    (issues.length ? "" : "<small>暂无待核实问题</small>") +
    "</section></div>"
  );
}
function trialPanel() {
  const data = (db.trials || []).filter((t) => !day || t.day === day);
  let n = data.length,
    avg = (k) => data.reduce((sum, x) => sum + x[k], 0) / n;
  return (
    '<section class="box"><div class="title"><h2>配对试测 · ' +
    n +
    " 组</h2>" +
    btn(icon("Timer") + "录入试测", 'id="recordTrial"', "light") +
    "</div>" +
    (n
      ? "<p>人工均时 " +
        fmt(avg("before"), 2) +
        " 分钟　 AI 辅助 " +
        fmt(avg("after"), 2) +
        " 分钟　 每单节约 " +
        fmt(avg("before") - avg("after"), 2) +
        " 分钟<br>首次复核通过率　人工 " +
        fmt(avg("manualOK") * 100, 1) +
        "%　AI 辅助 " +
        fmt(avg("aiOK") * 100, 1) +
        "%</p>" +
        btn("用试测均时更新下方测算 ↓", 'data-act="applyTrial"', "light") +
        "<details><summary>查看本机录入记录</summary>" +
        data
          .map(
            (t) =>
              '<div class="row log">' +
              t.day +
              " · " +
              t.task +
              " · 人工 " +
              t.before +
              " 分 / AI " +
              t.after +
              " 分" +
              btn("删除", 'data-delete-trial="' + t.id + '"', "plain right") +
              "</div>",
          )
          .join("") +
        "</details>"
      : "<p>暂无试测。用同一道题分别计时，记录人工和 AI 辅助的完成时长与首次复核结果。</p>") +
    "</section>"
  );
}
function recordTrial() {
  modal(
    "录入一次配对试测",
    '<p>用相同输入与验收标准。时长包含复核与修正，首次复核结果用于比较质量。</p><form id="trial" class="fields"><label>任务' +
      select('name="task"', names.slice(0, 4), names[0]) +
      "</label>" +
      ["人工", "AI 辅助"]
        .map(
          (k, i) =>
            "<label>" +
            k +
            '完成时长（分钟）<input required type="number" name="t' +
            i +
            '" min="0.01" max="1440" step=".01"></label><label>' +
            k +
            "首次复核" +
            select(
              'name="ok' + i + '" required',
              [
                ["", "请选择"],
                ["1", "通过"],
                ["0", "需修正"],
              ],
              "",
            ) +
            "</label>",
        )
        .join("") +
      '<button class="primary">保存试测</button></form>',
  );
}
function measure() {
  const p = db.params.map(Number),
    [stores, orders, rate, before, after, days, cost, model, maint] = p;
  if (
    db.params.some((v) => v === "" || !Number.isFinite(+v) || +v < 0) ||
    rate > 100 ||
    days > 366 ||
    !Number.isInteger(stores) ||
    !Number.isInteger(days) ||
    p.some((v) => v > 1e9)
  )
    return ($("#effect").textContent =
      "请填写有效的非负参数。使用率最多 100%，门店和天数为整数，全年最多 366 天。");
  let h = value(p),
    v = h * cost;
  $("#effect").innerHTML =
    "<small>预计年释放工时</small><h1>" +
    fmt(h, 1) +
    " 小时</h1>" +
    [
      ["人工", before],
      ["AI 辅助", after],
    ]
      .map(
        ([k, n]) =>
          '<div class="bar">' +
          k +
          "　" +
          n +
          ' 分钟<i style="width:' +
          (n / Math.max(before, after, 1)) * 100 +
          '%"></i></div>',
      )
      .join("") +
    "<p>年工时价值　" +
    money(v) +
    "<br>扣除模型及维护费　" +
    money(v - model - maint) +
    "</p><small>门店 × 日单 × 使用率 × 工作日 × 分钟差 ÷ 60。工时折算价值不等同现金节省。</small>";
}
function history(rows = db.records.filter(used), title = "咨询记录") {
  modal(
    title,
    (rows
      .map(
        (x) =>
          '<div class="log"><button class="plain" data-open="' +
          x.id +
          '">' +
          x.day +
          " · " +
          x.id.slice(0, 6) +
          "　" +
          (x.human ? "【接管中】" : "") +
          E(x.chat[0]?.q || x.scene) +
          " ↗</button><p>" +
          E(x.seen.map((id) => find(id).name).join("、")) +
          (x.saved ? " · 已保存 " + moneyRange(x.saved) : "") +
          "</p>" +
          x.needs
            .map(
              (n, i) =>
                '<div class="need"><span>' +
                E(n) +
                "</span>" +
                btn("标记解决", 'data-done="' + x.id + ":" + i + '"', "light") +
                "</div>",
            )
            .join("") +
          "</div>",
      )
      .join("") || "<p>暂无符合条件的记录。</p>") +
      btn("清空本机咨询记录", 'data-act="clear"', "sub full"),
  );
}
function touch(ids) {
  c.seen = [...new Set([...c.seen, ...ids])];
}
function saveQuote() {
  let r = totals();
  if (r.issue) return toast(r.issue);
  c.saved = { lo: r.lo, hi: r.hi };
  save();
  summary();
  toast("已按咨询单号保存，可在经营看板查看");
}
document.addEventListener("click", (ev) => {
  if (ev.target.closest('[data-act="mapRegion"]')) {
    const address = c.region.trim() || "北京亦庄";
    modal(
      "地图选取",
      '<label>地区<input id="mapQuery" maxlength="100" value="' +
        E(address) +
        '"></label><div id="mapResults" aria-live="polite"></div>',
    );
    const results = $("#mapResults");
    $("#modal").scrollTop = 0;
    $("#modal").addEventListener(
      "close",
      () => {
        clearTimeout(results.timer);
        results.pending?.abort();
        results.remove();
      },
      { once: true },
    );
    locateRegion(address, results, 0);
    return;
  }
  const b = ev.target.closest("button");
  if (!b) return;
  const d = b.dataset,
    a = d.act;
  if (a === "useRegion") {
    $("#modal").close();
    const region = $('[data-field="region"]');
    region.value = d.region;
    region.dispatchEvent(new Event("input", { bubbles: true }));
    return;
  }
  if (d.reply != null) {
    const f = c.chat.at(-1)?.follow;
    if (f) return ask(d.reply === "unknown" ? "暂不确定" : f.options[+d.reply]);
    return;
  }
  if (a === "changeQuestion") {
    const m = c.chat.at(-1);
    finishFollow(c, m.follow);
    delete m.follow;
    m.cancelled = true;
    render();
    $("#question").focus();
    return;
  }
  if (a === "human" || d.handoff) return human(d.handoff);
  if (b.id === "copyBrief") {
    const box = $("#brief");
    Promise.resolve()
      .then(() => navigator.clipboard.writeText(box.value))
      .then(() => (b.textContent = "已复制"))
      .catch(() => {
        box.select();
        b.textContent = "请手动复制";
      });
    return;
  }
  if (b.id === "take" || b.id === "resume") {
    c.human = b.id === "take";
    c.handled = true;
    c.humanFocus = c.human ? d.focus : "";
    $("#modal").close();
    render();
    if (c.human) human(c.humanFocus);
    return;
  }
  if (b.id === "respond") {
    const a = $("#reply").value.trim();
    if (!a) return $("#reply").focus();
    c.chat.push({
      q: draft,
      a,
      human: true,
      ids: c.humanFocus ? [c.humanFocus] : [],
      ai: false,
    });
    draft = "";
    view = 0;
    $("#modal").close();
    render();
    scrollTo(0, 0);
    return;
  }
  if (b.closest("#trial")) return;
  if (b.id === "recordTrial") return recordTrial();
  if (d.deleteTrial) {
    db.trials = db.trials.filter((t) => t.id !== d.deleteTrial);
    render();
    return;
  }
  if (a === "applyTrial") {
    const rows = db.trials.filter((t) => !day || t.day === day);
    ["before", "after"].forEach(
      (k, i) =>
        (db.params[3 + i] = +(
          rows.reduce((s, t) => s + t[k], 0) / rows.length
        ).toFixed(4)),
    );
    render();
    toast("已带入试测均时，其他参数仍为假设");
    return;
  }
  if (b.id === "send") return;
  if (a === "close") return $("#modal").close();
  if (a === "sources") return sourceInfo();
  if (a === "history") return history();
  if (d.hot)
    return history(
      records().filter((x) => x.seen.includes(d.hot)),
      find(d.hot).name,
    );
  if (d.issue)
    return history(
      records().filter((x) => x.needs.includes(d.issue)),
      d.issue,
    );
  if (d.stat != null)
    return history(
      records().filter(
        (x) =>
          [true, x.chat.some((m) => m.ai), x.saved, x.needs.length][+d.stat],
      ),
      b.querySelector("span").textContent,
    );
  if (d.done) {
    let [id, i] = d.done.split(":");
    db.records.find((x) => x.id === id).needs.splice(i, 1);
    render();
    history();
    return;
  }
  if (d.detail) return detail(find(d.detail));
  if (d.prompt) {
    $("#modal").close();
    view = 0;
    draft = d.prompt;
    render();
    $("#question").focus();
    return;
  }
  if (d.open) {
    $("#modal").close();
    c = db.records.find((x) => x.id === d.open);
    view = c.lines.length ? 3 : 0;
    draft = "";
    matching = false;
    render();
    return;
  }
  if (d.compare) {
    $("#modal").close();
    if (c.compare.includes(d.compare))
      c.compare = c.compare.filter((id) => id !== d.compare);
    else if (c.compare.length < 3) {
      c.compare.push(d.compare);
      touch(c.compare);
      toast("已加入对比 · " + c.compare.length + "/3");
    } else return toast("最多对比三款，请先移除一款");
    render();
    return;
  }
  if (d.add) {
    $("#modal").close();
    return add(d.add);
  }
  if (d.act === "browse") {
    const catalog = $(".catalog");
    catalog.focus({ preventScroll: true });
    const start = scrollY;
    const distance =
      catalog.getBoundingClientRect().top - $("header").offsetHeight - 20;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      scrollBy(0, distance);
      return;
    }
    const began = performance.now();
    const stop = new AbortController();
    for (const event of ["wheel", "touchstart", "keydown", "pointerdown"])
      window.addEventListener(event, () => stop.abort(), {
        once: true,
        passive: true,
        signal: stop.signal,
      });
    function slide(now) {
      if (stop.signal.aborted || !catalog.isConnected) return stop.abort();
      const t = Math.min(1, Math.max(0, (now - began) / 950));
      scrollTo(0, start + (distance * (1 - Math.cos(Math.PI * t))) / 2);
      if (t < 1) requestAnimationFrame(slide);
      else stop.abort();
    }
    requestAnimationFrame(slide);
    return;
  }
  if (d.orbit) {
    category = d.orbit;
    term = "";
    render();
    $(".chips").scrollIntoView({ block: "start" });
    return;
  }
  if (d.cat != null) {
    category = d.cat;
    render();
    return;
  }
  if (d.pair) {
    c.compare = d.pair.split(",");
    touch(c.compare);
    render();
    return;
  }
  if (d.remove != null) {
    const [l] = c.lines.splice(+d.remove, 1);
    if (!c.lines.some((x) => x.id === l.id)) delete c.prices[l.id];
    invalidate();
    render();
    return;
  }
  if (b.id === "match") {
    matching = c.used = true;
    render();
    return;
  }
  if (b.id === "saveQuote") return saveQuote();
  if (a === "print") {
    saveQuote();
    printQuote();
    window.print();
    return;
  }
  if (a === "assess" || a === "analyze") {
    if (c.human) return human(c.humanFocus);
    if (busy) return toast("请等待上一条回答完成");
    const q =
      a === "assess"
        ? "请根据以下条件推荐产品并指出限制。" +
          [
            c.scene,
            c.base,
            ...scope().map(([k, v]) => k + (v ? v + "㎡" : "面积待定")),
            c.memo,
            c.budget ? "预算" + c.budget + "元" : "预算待定",
          ].join("，")
        : "请比较" +
          c.compare
            .map((id) => find(id).name + " " + find(id).size)
            .join("和") +
          "的适用场景、优势和限制。";
    view = 0;
    ask(q);
    scrollTo(0, 0);
    return;
  }
  if (a === "new" || a === "clear") {
    if (a === "clear") {
      if (!confirm("确认清空全部本机咨询与报价记录？")) return;
      db.records = [];
      $("#modal").close();
    }
    c = fresh();
    db.records = [c, ...db.records.filter(used)];
    view = 0;
    matching = false;
    draft = term = category = "";
    toast("已新建咨询");
  }
  if (a === "all") day = "";
  if (d.go != null) view = +d.go;
  render();
  scrollTo(0, 0);
});
document.addEventListener("submit", (e) => {
  e.preventDefault();
  if (e.target.id === "trial") {
    const f = Object.fromEntries(new FormData(e.target));
    db.trials ??= [];
    db.trials.unshift({
      id: crypto.randomUUID(),
      day: date(),
      task: f.task,
      before: +f.t0,
      after: +f.t1,
      manualOK: +f.ok0,
      aiOK: +f.ok1,
    });
    day = "";
    $("#modal").close();
    render();
    return;
  }
  if (e.target.id === "ask") ask($("#question").value.trim());
});
document.addEventListener("input", (e) => {
  const { id, dataset: d, value: v } = e.target;
  if (id === "mapQuery" && !e.isComposing) locateRegion(v, $("#mapResults"));
  if (id === "question") draft = v;
  if (id === "search") {
    term = v;
    $("#results").innerHTML = results();
    return;
  }
  if (d.param != null) {
    db.params[+d.param] = v;
    measure();
  }
  if (d.field) {
    c[d.field] = v;
    if (view === 1) {
      c.used = true;
      matching = false;
      if ($("#matches"))
        $("#matches").innerHTML = "<p>条件已变化，请重新筛选。</p>";
    }
    if (view === 3) {
      invalidate();
      summary();
    }
  }
  if (d.line) {
    c.lines[d.i][d.line] = v;
    invalidate();
    summary();
  }
  if (d.price) {
    if (v === "") delete c.prices[d.price];
    else c.prices[d.price] = v;
    invalidate();
    summary();
  }
  save();
});
document.addEventListener("change", (e) => {
  const { id, dataset: d, value: v } = e.target;
  if (id === "day") {
    day = v;
    render();
  }
  if (id === "addPick" && v) add(v);
  if (id === "comparePick" && v) {
    if (c.compare.length < 3) {
      c.compare.push(v);
      touch([v]);
    } else toast("最多对比三款");
    render();
  }
  if (["scene", "part"].includes(d.field)) {
    if (d.field === "scene") {
      c.area = c.wall = c.memo = "";
      c.base = "未确认";
    }
    render();
  }
  if (d.mode != null) {
    let l = c.lines[d.mode];
    c.lines[d.mode] = {
      id: l.id,
      part: l.part,
      ...(v === "qty" ? { qty: "" } : { area: "", loss: "" }),
    };
    invalidate();
    render();
  }
});
fetch("/status")
  .then((r) => r.json())
  .then((x) => {
    configured = x.configured;
    $(".status").innerHTML =
      "<i></i>" + (configured ? "DeepSeek 已配置" : "本地检索模式");
  })
  .catch(() => {});
render();
function locateRegion(value, target, delay = 700) {
  if (!target) return;
  clearTimeout(target.timer);
  target.pending?.abort();
  target.replaceChildren();
  const address = value.trim();
  if (address.length < 2) return;
  const controller = (target.pending = new AbortController());
  const link =
    '<a target="_blank" rel="noopener" href="https://uri.amap.com/search?keyword=' +
    encodeURIComponent(address + " 雨虹防水") +
    '">高德地图搜索 ↗</a>';
  target.timer = setTimeout(async () => {
    if (!target.isConnected) return;
    target.textContent = "正在定位并查找附近雨虹门店…";
    let data;
    try {
      const r = await fetch("/nearby?address=" + encodeURIComponent(address), {
        signal: controller.signal,
      });
      data =
        r.status === 404
          ? { error: "当前服务尚未启用高德接口" }
          : await r.json();
    } catch {
      data = { error: "暂时无法连接高德地图" };
    }
    if (controller.signal.aborted || !target.isConnected) return;
    if (data.error || !data.shops) {
      target.innerHTML =
        '<span class="mapUnavailable">' +
        E(data.error || "门店查询不可用") +
        "</span> · " +
        link;
      return;
    }
    target.innerHTML =
      '<div class="row"><b>' +
      E(data.label) +
      "</b>" +
      link +
      "</div>" +
      (data.image
        ? '<img alt="高德地图，A 为输入位置，数字对应下方门店" src="' +
          E(data.image) +
          '">'
        : "<p>地图暂不可用</p>") +
      "<small>高德地图 · 距定位点 A 的直线距离 · 10 公里内 · 到店前请核实</small>" +
      (data.shops
        .map(
          (p, i) =>
            '<div class="nearShop"><b>' +
            (i + 1) +
            " · " +
            E(p.name) +
            "</b>　" +
            (p.distance < 1000
              ? p.distance + " 米"
              : (p.distance / 1000).toFixed(1) + " 公里") +
            "<br>" +
            E(p.address) +
            '<div class="row">' +
            (p.phones
              .map((t) => '<a href="tel:' + E(t) + '">' + E(t) + "</a>")
              .join(" ") || "电话未公开") +
            '<a target="_blank" rel="noopener" href="https://uri.amap.com/marker?position=' +
            encodeURIComponent(p.location) +
            "&name=" +
            encodeURIComponent(p.name) +
            '">查看位置 ↗</a>' +
            btn(
              "选此位置",
              'data-act="useRegion" data-region="' +
                E(p.address || p.name) +
                '"',
            ) +
            "</div></div>",
        )
        .join("") || "<p>未找到附近雨虹门店，可尝试更具体的地址。</p>") +
      btn(
        "使用该地区",
        'data-act="useRegion" data-region="' + E(address) + '"',
        "primary",
      );
  }, delay);
}
document.addEventListener("compositionend", ({ target }) => {
  if (target.id === "mapQuery") locateRegion(target.value, $("#mapResults"));
});
