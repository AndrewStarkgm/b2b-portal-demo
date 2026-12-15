// Заливает каталог в Manticore. Товары настоящие (data/products.json), цены, остатки, акции и артикулы вымышлены и всегда одинаковы.
import fs from "node:fs";
import mysql from "mysql2/promise";
import { BRANDS, COLORS, SIZES_, LIGHTS, aka } from "../lib/dict.mjs";
import { docText } from "../lib/text.mjs";
let seed = 20261215;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const P = JSON.parse(fs.readFileSync("data/products.json"));
const at = (a, v) => a.indexOf(v) + 1;
const rows = P.map((p, i) => {
  const id = i + 1, sku = `TK-${100000 + id}`, promo = rnd() < 0.06 ? 1 : 0;
  // два договора: у «а» лучше цены на инструмент и двери, у «b» — на расходники
  const heavy = p.cat <= 5, price = (b) => Math.max(1, Math.round(p.retail * (b + ((id * 37) % 60) / 1000) * (promo ? 0.88 : 1)));
  const pack = p.retail < 150 ? 10 : p.retail < 400 ? 5 : 1;
  const st = [0.28, 0.35, 0.16].map((z, w) => (rnd() < z ? 0 : pack * Math.ceil(rnd() ** 2 * 40 * (w === 2 ? 2 : 1))));
  const more = p.more.filter((m) => fs.existsSync(`public/p/${m}-l.webp`)).join(",");
  return [id, docText(p.name), docText(`${p.kind} ${aka(p)} ${p.en}`), docText(`${p.brand} ${p.brand.replace(/ /g, "")} ${p.model}`), sku.toLowerCase(), p.name, sku, p.model, p.en,
    p.cat, p.sub, at(BRANDS, p.brand), at(COLORS, p.color), at(SIZES_, p.size), p.watt, at(LIGHTS, p.light), p.len, p.qty, p.retail, price(heavy ? 0.68 : 0.74), price(heavy ? 0.77 : 0.66), pack, promo, ...st,
    Math.floor(rnd() ** 2 * 6000) + (p.cat <= 2 ? 4500 : p.cat === 4 || p.cat === 8 ? 1200 : 0), p.img, more];
}).filter((_, i) => !P[i].hide); // скрытые пропускаем после нумерации, чтобы артикулы не сдвигались
const db = await mysql.createConnection({ host: process.env.MANTICORE_HOST ?? "127.0.0.1", port: Number(process.env.MANTICORE_PORT ?? 19306), database: "Manticore" });
await db.query("DROP TABLE IF EXISTS products");
await db.query(`CREATE TABLE products (
  s_name text indexed, s_kind text indexed, s_brand text indexed, s_sku text indexed,
  name string, sku string, model string, en string,
  cat int, sub int, brand int, color int, size int, watt int, light int, len int, qty int,
  retail int, price_a int, price_b int, pack int, promo int, krs int, nsk int, msk int, pop int, img string, more string
) morphology='stem_enru' min_infix_len='2' index_exact_words='1' charset_table='non_cjk' blend_chars='-'`);
const COLS = "id,s_name,s_kind,s_brand,s_sku,name,sku,model,en,cat,sub,brand,color,size,watt,light,len,qty,retail,price_a,price_b,pack,promo,krs,nsk,msk,pop,img,more";
const esc = (v) => (typeof v === "number" ? v : db.escape(v));
for (let i = 0; i < rows.length; i += 500) await db.query(`INSERT INTO products (${COLS}) VALUES ` + rows.slice(i, i + 500).map((r) => "(" + r.map(esc).join(",") + ")").join(","));
await db.query("FLUSH RAMCHUNK products");
const [[c]] = await db.query("SELECT COUNT(*) n FROM products");
console.log("залито", c.n);
await db.end();
