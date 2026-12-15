import mysql, { type Pool } from "mysql2/promise";
import { queryTokens } from "./text.mjs";
import { MULTI, type Facets, type Item, type Result, type State } from "./state";

const g = globalThis as unknown as { mt?: Pool };
const pool = () => (g.mt ??= mysql.createPool({
  host: process.env.MANTICORE_HOST ?? "127.0.0.1", port: Number(process.env.MANTICORE_PORT ?? 19306),
  database: "Manticore", multipleStatements: true, connectionLimit: 8, enableKeepAlive: true,
}));
export const PAGE = 50;
export const MAX_DEPTH = 1000;
const LIMITS: Record<string, number> = { cat: 20, sub: 80, brand: 20, color: 40, size: 8, watt: 20, light: 5, len: 80, qty: 40, promo: 2 };
// гость видит только розничную цену: оптовые ему не отправляем вовсе
const PRICE = { a: "price_a", b: "price_b", r: "retail" };
const FIELDS = "(s_name,s_kind,s_brand)";

// артикул — это «TK-» и номер 100000 + id, поэтому недописанный артикул ищем диапазоном, а не перебором слов
const SKU = /^(?:(?:tk|тк)-?(\d{0,6})|(\d{5,6}))$/;
function skuRange(tokens: string[]): string | undefined {
  const m = tokens.map((w) => w.match(SKU)).find(Boolean); if (!m) return;
  const d = m[1] ?? m[2] ?? ""; if (!d) return "id>0";
  const k = 10 ** (6 - d.length);
  return `id BETWEEN ${Number(d) * k - 100000} AND ${(Number(d) + 1) * k - 100001}`;
}

// токены состоят только из букв, цифр, «_» и «-» (lib/text.mjs), поэтому спецсимволов запроса в них нет
function match(tokens: string[], typing = false): string {
  return tokens.map((w, i) => {
    if (SKU.test(w)) return "";
    if (/^\d{4}$/.test(w)) return `(@(s_name,s_sku) (${w}|*${w}*))`;
    if (/^[\d_]+[а-яa-z]*$/.test(w)) return typing && i === tokens.length - 1 ? `(@s_name ${w}*)` : `(@${FIELDS} ${w})`;
    const parts = w.split("-").filter(Boolean);
    return parts.map((x) => `(@${FIELDS} (${x}|${x}*))`).join(" ");
  }).filter(Boolean).join(" ");
}

type Where = Record<string, string>;
function conditions(s: State, m: string): Where {
  const price = PRICE[s.org], w: Where = {};
  if (m) w.q = `MATCH('${m}')`;
  if (s.sub) w.sub = `sub=${s.sub}`; else if (s.cat) w.cat = `cat=${s.cat}`;
  for (const k of MULTI) if (s[k].length) w[k] = `${k} IN (${s[k].join(",")})`;
  if (s.stock) w.stock = `${s.wh}>0`;
  if (s.promo) w.promo = "promo=1";
  if (s.pmin) w.pmin = `${price}>=${s.pmin}`;
  if (s.pmax) w.pmax = `${price}<=${s.pmax}`;
  return w;
}
const sql = (w: Where, skip: string[] = []) => {
  const c = Object.entries(w).filter(([k]) => !skip.includes(k)).map(([, v]) => v);
  return c.length ? " WHERE " + c.join(" AND ") : "";
};

type Row = Record<string, number | string>;
async function run(s: State, tokens: string[], offset: number, typing = false): Promise<{ total: number; items: Item[]; facets: Facets }> {
  const w = conditions(s, match(tokens, typing)), range = skuRange(tokens), price = PRICE[s.org];
  if (range) w.sku = range;
  const order = s.sort === "cheap" ? `${price} ASC, id ASC` : s.sort === "dear" ? `${price} DESC, id ASC` : w.q ? "w DESC, pop DESC, id ASC" : "pop DESC, id ASC";
  const dims = offset ? [] : Object.keys(LIMITS);
  // счётчик группы считается без её собственного выбора, иначе вторую марку не добавить;
  // у разделов — ещё и без размеров: клик по разделу их сбрасывает
  const own = (d: string) => (d === "cat" || d === "sub" ? ["cat", "sub", "color", "size", "watt", "light", "len", "qty"] : [d]).filter((k) => w[k]);
  const plain = dims.filter((d) => !own(d).length), extra = dims.filter((d) => own(d).length);
  const q = [
    `SELECT id,sku,name,model,cat,sub,brand,retail,${price} price,price_a,price_b,pack,promo,krs,nsk,msk,color,size,watt,light,len,qty,img,more,en,weight() w FROM products${sql(w)} ORDER BY ${order} LIMIT ${offset},${PAGE} OPTION max_matches=${MAX_DEPTH},field_weights=(s_name=10,s_kind=6,s_brand=4,s_sku=20)`
      + plain.map((d) => ` FACET ${d} ORDER BY COUNT(*) DESC LIMIT ${LIMITS[d]}`).join(""),
    "SHOW META LIKE 'total_found'",
    ...extra.map((d) => `SELECT ${d}, COUNT(*) c FROM products${sql(w, own(d))} GROUP BY ${d} ORDER BY c DESC LIMIT ${LIMITS[d]}`),
  ].join("; ");
  const [raw] = await pool().query(q);
  const sets = raw as unknown as Row[][];
  const facets = Object.fromEntries(Object.keys(LIMITS).map((d) => [d, []])) as unknown as Facets;
  const pairs = (rows: Row[]) => rows.map((r) => Object.values(r).map(Number) as [number, number]).filter(([v]) => v > 0);
  plain.forEach((d, i) => { facets[d as keyof Facets] = pairs(sets[1 + i]); });
  const meta = sets[1 + plain.length];
  extra.forEach((d, i) => { facets[d as keyof Facets] = pairs(sets[2 + plain.length + i]); });
  for (const d of ["size", "watt", "light", "len", "qty"] as const) facets[d].sort((a, b) => a[0] - b[0]);
  const items = sets[0].map(({ w: _w, ...r }) => ({ ...r, id: Number(r.id), ...(s.org === "r" ? { price_a: 0, price_b: 0 } : {}) })) as unknown as Item[];
  return { total: Number(Object.values(meta[0] ?? { v: 0 }).at(-1)), items, facets };
}

const EN = "qwertyuiop[]asdfghjkl;'zxcvbnm,.`", RU = "йцукенгшщзхъфывапролджэячсмитьбюе";
const relayout = (s: string) => s.toLowerCase().replace(/./g, (c) => { const i = EN.indexOf(c); return i < 0 ? c : RU[i]; });

export async function search(s: State, offset = 0): Promise<Result> {
  const t = performance.now();
  let tokens = queryTokens(s.q.replace(/(^|\s)[a-zа-яё]$/i, "")), fixed: string | undefined;
  let r = await run(s, tokens, offset);
  // недописанное число: «болгарка 12…» ищем по началу, «болгарка 1…» — пока без него
  if (!r.total && /^[\d_]{2,}[а-я]*$/.test(tokens.at(-1) ?? "")) r = await run(s, tokens, offset, true);
  if (!r.total && tokens.length > 1 && /^\d$/.test(tokens.at(-1)!)) { tokens = tokens.slice(0, -1); r = await run(s, tokens, offset); }
  if (!r.total && tokens.length) {
    // «ljhtkm» вместо «дрель», затем опечатки по словам самого каталога
    const alt = /[a-z]/i.test(s.q) ? relayout(s.q) : "";
    if (alt) {
      const tk = queryTokens(alt), x = await run(s, tk, offset);
      if (x.total) { r = x; fixed = alt; tokens = tk; }
    }
    if (!r.total) {
      const better = await Promise.all(tokens.map(async (w) => {
        if (!/^[а-яa-z]{4,}$/.test(w)) return w;
        const [rows] = await pool().query(`CALL SUGGEST('${w}','products',1 as limit,2 as max_edits)`);
        return String((rows as Row[])[0]?.suggest ?? w);
      }));
      if (better.join() !== tokens.join()) {
        const x = await run(s, better, offset);
        if (x.total) { r = x; fixed = better.join(" ").replace(/_/g, ","); }
      }
    }
  }
  return { ...r, fixed, ms: Math.round((performance.now() - t) * 10) / 10 };
}

export async function allItems() {
  const [rows] = await pool().query("SELECT id,sku,name,cat,sub,brand,retail,price_a,price_b,pack,promo,krs,nsk,msk,img FROM products ORDER BY cat ASC, sub ASC, name ASC LIMIT 5000 OPTION max_matches=5000");
  return (rows as Row[]).map((r) => ({ ...r, id: Number(r.id) }));
}
