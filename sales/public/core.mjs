import products from "./products.mjs";
export { products };
export const find = (id) => products.find((p) => p.id === id);
const valid = (v, min, max) =>
  v != null &&
  String(v).trim() !== "" &&
  Number.isFinite(+v) &&
  +v >= min &&
  +v <= max;
export function quote(lines) {
  const groups = new Map();
  for (const l of lines) {
    const p = find(l.id);
    if (!p) return { items: [], lo: null, hi: null };
    const g = groups.get(p.id) || {
      p,
      min: 0,
      max: 0,
      price: l.price ?? p.price,
    };
    if (g.price !== (l.price ?? p.price)) g.price = null;
    if (l.qty != null) {
      if (!valid(l.qty, 1, 100000) || !Number.isInteger(+l.qty)) g.bad = true;
      else {
        g.min += +l.qty;
        g.max += +l.qty;
      }
    } else if (
      p.cover.length &&
      valid(l.area, 0.01, 100000) &&
      valid(l.loss, 0, 100)
    ) {
      let n = l.area * (1 + l.loss / 100);
      g.min += n / p.cover.at(-1);
      g.max += n / p.cover[0];
    } else g.bad = true;
    groups.set(p.id, g);
  }
  const items = [...groups.values()];
  let low = 0,
    high = 0,
    ok = items.length > 0;
  for (const g of items) {
    g.min = Math.ceil(g.min - 1e-9);
    g.max = Math.ceil(g.max - 1e-9);
    if (
      g.bad ||
      !valid(g.price, 0.01, 1000000) ||
      !/^\d+(\.\d{1,2})?$/.test(g.price)
    ) {
      ok = false;
      continue;
    }
    let cents = Math.round(g.price * 100);
    low += cents * g.min;
    high += cents * g.max;
    g.lo = (cents * g.min) / 100;
    g.hi = (cents * g.max) / 100;
  }
  return { items, lo: ok ? low / 100 : null, hi: ok ? high / 100 : null };
}
export function value([stores, orders, percent, before, after, days]) {
  return (stores * orders * percent * (before - after) * days) / 6000;
}
