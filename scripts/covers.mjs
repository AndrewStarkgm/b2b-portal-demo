// Обложки разделов: выбранные глазами снимки (data/covers.json) приводятся к одному квадрату — обрезка полей, одинаковый видимый размер, отступ.
import fs from "node:fs";
import sharp from "sharp";
import D from "../lib/catalog-data.mjs";
const S = 480, O = "public/c/"; fs.rmSync(O, { recursive: true, force: true }); fs.mkdirSync(O, { recursive: true });
for (const id of new Set(D.cats.flatMap((c) => [c.img, ...c.subs.map((s) => s.img)]))) {
  const t = await sharp(`public/p/${id}-l.webp`).flatten({ background: "#fff" }).trim({ background: "#fff", threshold: 14 }).toBuffer({ resolveWithObject: true });
  const { width: w, height: h } = t.info, k = Math.min((S * 0.8) / Math.sqrt(w * h), (S * 0.96) / Math.max(w, h)), W = Math.round(w * k), H = Math.round(h * k), x = Math.floor((S - W) / 2), y = Math.floor((S - H) / 2);
  await sharp(t.data).resize(W, H, { kernel: "lanczos3" }).sharpen({ sigma: 0.7 }).extend({ left: x, right: S - W - x, top: y, bottom: S - H - y, background: "#fff" }).webp({ quality: 86 }).toFile(`${O}${id}.webp`);
  if (Math.max(w, h) < 400) console.log("мелкий оригинал", id, w, h);
}
console.log("обложек", fs.readdirSync(O).length);
