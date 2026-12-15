// Акции корзины: цена от объёма, подарок, набор. Одни правила для корзины, заказа и страницы «Акции».
export type Line = { id: number; sku: string; name: string; img: string; sub: number; pack: number; q: number; a: number; b: number; r: number };
export type Price = "a" | "b";
export type Priced = { l: Line; q: number; price: number; note: string };
export type Promo = { id: string; title: string; text: string; add: [number, number][] } & (
  | { kind: "volume"; sub: number; from: number; off: number }
  | { kind: "gift"; buy: number; each: number; get: number }
  | { kind: "kit"; off: number });
export const PROMOS: Promo[] = [
  { id: "v1", kind: "volume", sub: 801, from: 20, off: 0.07, title: "Нитриловые перчатки от 20 упаковок: −7%", text: "Считаем все размеры и цвета вместе. Скидка появится в корзине сама.", add: [[112, 10], [109, 10]] },
  { id: "g1", kind: "gift", buy: 1747, each: 5, get: 463, title: "Рулетка за 1 ₽ к пяти наборам отвёрток", text: "На каждые пять наборов одна рулетка 8 м. Обе позиции должны быть в корзине.", add: [[1747, 5], [463, 1]] },
  { id: "k1", kind: "kit", off: 0.1, title: "Набор монтажника: −10%", text: "Молоток, рулетка и ящик. В заказ уйдут тремя строками, как обычные товары.", add: [[1430, 1], [463, 1], [1227, 1]] },
  { id: "k2", kind: "kit", off: 0.1, title: "Комплект новичка на участок: −10%", text: "Очки, пять пар перчаток и фонарь.", add: [[707, 1], [1002, 5], [1628, 1]] },
];
export function calc(lines: Line[], type: Price): { rows: Priced[]; sum: number; full: number } {
  const left = new Map(lines.map((l) => [l.id, l.q])), rows: Priced[] = [], by = new Map(lines.map((l) => [l.id, l]));
  const take = (id: number, q: number, price: number, note: string) => { if (q > 0) { left.set(id, left.get(id)! - q); rows.push({ l: by.get(id)!, q, price, note }); } };
  for (const p of PROMOS) {
    if (p.kind === "gift") { const n = Math.min(left.get(p.get) ?? 0, Math.floor((by.get(p.buy)?.q ?? 0) / p.each)); if (n) take(p.get, n, 1, "Подарок за 1 ₽"); }
    if (p.kind === "kit") { const n = Math.min(...p.add.map(([id, q]) => Math.floor((left.get(id) ?? 0) / q))); if (n) for (const [id, q] of p.add) take(id, n * q, Math.round(by.get(id)![type] * (1 - p.off)), "Набор −10%"); }
    if (p.kind === "volume") { const g = lines.filter((l) => l.sub === p.sub); if (g.reduce((s, l) => s + l.q, 0) >= p.from) for (const l of g) take(l.id, left.get(l.id)!, Math.round(l[type] * (1 - p.off)), `От ${p.from} шт. −7%`); }
  }
  for (const l of lines) take(l.id, left.get(l.id)!, l[type], "");
  const at = new Map(lines.map((l, i) => [l.id, i]));
  rows.sort((x, y) => at.get(x.l.id)! - at.get(y.l.id)!);
  return { rows, sum: rows.reduce((s, r) => s + r.q * r.price, 0), full: lines.reduce((s, l) => s + l.q * l[type], 0) };
}
