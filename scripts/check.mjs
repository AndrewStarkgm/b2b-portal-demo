// Проверка поиска и счётчиков на запущенном демо: node scripts/check.mjs
import assert from "node:assert/strict";
const URL_ = process.env.DEMO_URL ?? "http://localhost:3100/demo/b2b";
const get = async (p) => { const r = await fetch(`${URL_}/api/search?` + new URLSearchParams(p)); assert.equal(r.status, 200, JSON.stringify(p)); return r.json(); };
const show = (q, r) => console.log(q.padEnd(22), String(r.total).padStart(6), `${r.ms} мс`.padStart(9), r.fixed ? `[${r.fixed}]` : "", r.items[0]?.name ?? "—");

// запрос → что обязано быть в первых пяти названиях
const CASES = [
  ["ключ динамометрический", /^Ключ динамометрический/], ["рожковый ключ", /^Ключ/], ["отвёртка", /отвёртк/i], ["отвертка", /отвёртк/i], ["плоскогубцы", /губцев/], ["имбусовый ключ", /шестигранные/], ["мешки для мусора", /^Мешки/], ["шуруповерт", /^Винтовёрт/],
  ["молаток", /молоток/i], ["vjkjnjr", /молоток/i], ["перчатки нитриловые xl", /^Перчатки нитриловые.*XL/], ["лампа gu10", /GU10/], ["лампочка тёплый свет", /^Лампа.*тёплый свет/], ["ручка скоба 127 мм", /^Ручка-скоба.*127 мм/],
  ["батарейки aaa", /^Батарейка.*AAA/], ["зарядка", /^(Зарядное|Аккумулятор)/], ["дверная ручка латунь", /^Ручка дверная.*латунь/], ["стремянка", /^Стремянка/], ["коврик 91х152", /^Коврик.*91×152/], ["наколенники", /^Наколенники/],
  ["резмонт ключ", /люч/], ["TK-101234", /./], ["тк101234", /./], ["101234", /./],
];
for (const [q, re] of CASES) {
  const r = await get({ q }); show(q, r);
  assert.ok(r.total > 0 && r.total < 50000, q);
  for (const x of r.items.slice(0, 5)) assert.match(x.name, re, q);
  if (/\d{6}$/.test(q)) { assert.equal(r.total, 1); assert.equal(r.items[0].sku, "TK-101234"); }
}
for (const q of ["'; drop table products", "\\", "\"(|", "@s_name x", "*", "💥", "а".repeat(500)]) show(JSON.stringify(q).slice(0, 20), await get({ q }));

// пока печатают, список не должен пустеть ни на одной букве
for (const q of ["ключ динамометрический", "перчатки нитриловые xl", "лампа gu10", "ручка скоба 127 мм", "коврик 91х152", "TK-101234", "101234", "шуруповерт"]) for (let i = 1; i <= q.length; i++) assert.ok((await get({ q: q.slice(0, i) })).total > 0, `пусто на «${q.slice(0, i)}»`);

// счётчик у фильтра обязан совпасть с тем, что получится после клика
let n = 0;
for (const base of [{}, { cat: 3 }, { cat: 8, sub: 801 }, { q: "ручка" }, { brand: "1.2", cat: 6 }, { stock: 1, wh: "msk", org: "b", pmin: 500, pmax: 5000 }]) {
  const r = await get(base);
  for (const k of ["cat", "sub", "brand", "color", "size", "watt", "light", "len", "qty", "promo"]) for (const [v, c] of r.facets[k].slice(0, 4)) {
    const p = { ...base, [k]: v }; if (k === "cat") delete p.sub;
    assert.equal((await get(p)).total, c, `${JSON.stringify(base)} + ${k}=${v}`); n++;
  }
}
// цены: у двух организаций разные, порядок по цене верный, страницы не повторяются
const a = await get({ cat: 1 }), b = await get({ cat: 1, org: "b" });
assert.ok(a.items.every((x, i) => x.id === b.items[i].id && x.price !== b.items[i].price));
const ch = await get({ sort: "cheap", cat: 5 }); assert.ok(ch.items.every((x, i, l) => !i || x.price >= l[i - 1].price));
const p1 = await get({ page: 1 }), p0 = await get({}); assert.equal(new Set([...p0.items, ...p1.items].map((x) => x.id)).size, 100);
console.log(`\nвсё сошлось: запросов ${CASES.length}, счётчиков ${n}`);
