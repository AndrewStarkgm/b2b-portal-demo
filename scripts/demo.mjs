// Товары для вымышленной истории заказов и акций: node scripts/demo.mjs → lib/pool.json. Запускать после npm run seed.
import fs from "node:fs";
import mysql from "mysql2/promise";
const db = await mysql.createConnection({ host: process.env.MANTICORE_HOST ?? "127.0.0.1", port: Number(process.env.MANTICORE_PORT ?? 19306), database: "Manticore" });
const F = "id,sku,name,img,cat,sub,retail,price_a,price_b,pack";
const FIX = [1747, 463, 1430, 1227, 707, 1002, 1628, 130, 112, 109]; // участвуют в акциях, lib/promo.ts
const [fix] = await db.query(`SELECT ${F} FROM products WHERE id IN (${FIX}) LIMIT 50`);
const [all] = await db.query(`SELECT ${F} FROM products WHERE retail BETWEEN 120 AND 6000 AND promo=0 ORDER BY pop DESC LIMIT 1800 OPTION max_matches=1800`);
const per = {}, rows = [...fix];
for (const r of all) if (!FIX.includes(Number(r.id)) && (per[r.sub] = (per[r.sub] ?? 0) + 1) <= 3) rows.push(r);
fs.writeFileSync("lib/pool.json", JSON.stringify(rows.map((r) => ({ id: Number(r.id), sku: r.sku, name: r.name, img: r.img, cat: r.cat, sub: r.sub, r: r.retail, a: r.price_a, b: r.price_b, pack: r.pack }))));
console.log("товаров для истории", rows.length);
await db.end();
