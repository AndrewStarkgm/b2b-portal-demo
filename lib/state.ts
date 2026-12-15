// Состояние каталога ↔ строка адреса. Одна и та же строка — ключ памяти в браузере и запрос к серверу.
import { queryTokens } from "./text.mjs";
export const MULTI = ["brand", "color", "size", "watt", "light", "len", "qty"] as const;
export type Multi = (typeof MULTI)[number];
export type Sort = "" | "cheap" | "dear";
export type State = {
  q: string; cat: number; sub: number; org: "a" | "b" | "r"; wh: "krs" | "nsk" | "msk";
  stock: boolean; promo: boolean; pmin: number; pmax: number; sort: Sort;
} & Record<Multi, number[]>;
export const EMPTY: State = { q: "", cat: 0, sub: 0, org: "a", wh: "krs", stock: false, promo: false, pmin: 0, pmax: 0, sort: "", brand: [], color: [], size: [], watt: [], light: [], len: [], qty: [] };

export type Item = {
  id: number; sku: string; name: string; model: string; cat: number; sub: number; brand: number;
  retail: number; price: number; price_a: number; price_b: number; pack: number; promo: number; krs: number; nsk: number; msk: number;
  color: number; size: number; watt: number; light: number; len: number; qty: number; img: string; more: string; en: string;
};
export type Facets = Record<Multi | "cat" | "sub" | "promo", [number, number][]>;
export type Result = { total: number; items: Item[]; facets: Facets; ms: number; fixed?: string };

export function toParams(s: State): string {
  const p = new URLSearchParams();
  if (s.q.trim()) p.set("q", s.q.trim());
  if (s.cat) p.set("cat", String(s.cat));
  if (s.sub) p.set("sub", String(s.sub));
  for (const k of MULTI) if (s[k].length) p.set(k, [...s[k]].sort((a, b) => a - b).join("."));
  if (s.stock) p.set("stock", "1");
  if (s.promo) p.set("promo", "1");
  if (s.pmin) p.set("pmin", String(s.pmin));
  if (s.pmax) p.set("pmax", String(s.pmax));
  if (s.sort) p.set("sort", s.sort);
  if (s.org !== "a") p.set("org", s.org);
  if (s.wh !== "krs") p.set("wh", s.wh);
  return p.toString();
}
// Склад влияет на ответ, только когда включено «есть на складе»: без этого не ходим на сервер зря
// Запрос приводим к одному виду: «болгарка», «болгарка » и «болгарка 1 2 5м» с хвостом из одной буквы — не разные походы на сервер.
// Латиницу не трогаем: это может быть русское слово в чужой раскладке, где «;» и «,» — буквы.
export const apiKey = (s: State) => {
  const q = s.q.replace(/(^|\s)[a-zа-яё]$/i, "");
  return toParams({ ...s, wh: s.stock ? s.wh : "krs", q: /[a-z]/i.test(q) ? q : queryTokens(q).join(" ") });
};
const int = (v: string | null, max = 1e7) => { const n = Math.floor(Number(v)); return Number.isFinite(n) && n > 0 && n <= max ? n : 0; };
export function fromParams(p: URLSearchParams): State {
  const s: State = { ...EMPTY };
  s.q = (p.get("q") ?? "").slice(0, 80);
  s.cat = int(p.get("cat"), 99); s.sub = int(p.get("sub"), 9999);
  for (const k of MULTI) s[k] = (p.get(k) ?? "").split(".").map((v) => int(v)).filter(Boolean).slice(0, 40);
  s.stock = p.get("stock") === "1"; s.promo = p.get("promo") === "1";
  s.pmin = int(p.get("pmin")); s.pmax = int(p.get("pmax"));
  const so = p.get("sort"); s.sort = so === "cheap" || so === "dear" ? so : "";
  const o = p.get("org"); s.org = o === "b" || o === "r" ? o : "a";
  const w = p.get("wh"); s.wh = w === "nsk" || w === "msk" ? w : "krs";
  return s;
}
