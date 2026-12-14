import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
export async function nearby(
  address,
  key = process.env.AMAP_WEB_KEY,
  request = fetch,
) {
  if (!key)
    key = (
      await readFile(homedir() + "/.config/yuhong/amap.key", "utf8").catch(
        () => "",
      )
    ).trim();
  if (!key) return { error: "尚未配置高德 Web 服务 Key" };
  const get = (path, args) =>
    request(
      "https://restapi.amap.com/v3/" +
        path +
        "?" +
        new URLSearchParams({ ...args, key }),
      { signal: AbortSignal.timeout(8000) },
    );
  async function json(path, args) {
    const data = await (await get(path, args)).json();
    if (data.status !== "1") throw Error("高德服务不可用");
    return data;
  }
  const { geocodes } = await json("geocode/geo", { address });
  if (geocodes?.length !== 1)
    return { error: "请补充城市、区县或街道以确定位置" };
  const { location, formatted_address: label } = geocodes[0];
  const { pois } = await json("place/around", {
    location,
    keywords: "雨虹防水",
    radius: 10000,
    sortrule: "distance",
    extensions: "all",
    offset: 20,
  });
  const shops = pois
    .filter(
      (p) =>
        p.name.includes("雨虹") && p.name.includes("防水") &&
        p.location &&
        /^\d+$/.test(p.distance) &&
        +p.distance <= 10000,
    )
    .sort((a, b) => a.distance - b.distance)
    .slice(0, 6)
    .map((p) => ({
      name: p.name,
      address: [p.cityname, p.adname, p.address].filter(Boolean).join(""),
      location: p.location,
      distance: +p.distance,
      phones: String(p.tel || "")
        .split(/[;,，；]/)
        .filter((t) => /^[0-9+ -]{7,22}$/.test(t)),
    }));
  const markers = [
    "mid,0x2563EB,A:" + location,
    ...shops.map((p, i) => "mid,0xD7000F," + (i + 1) + ":" + p.location),
  ].join("|");
  const result = { label, shops };
  try {
    const res = await get("staticmap", {
      markers,
      size: "700*340",
      ...(shops.length ? {} : { location, zoom: 13 }),
    });
    const mime = res.headers.get("content-type")?.split(";")[0];
    if (res.ok && ["image/png", "image/jpeg", "image/gif"].includes(mime))
      result.image =
        "data:" +
        mime +
        ";base64," +
        Buffer.from(await res.arrayBuffer()).toString("base64");
  } catch {}
  return result;
}
