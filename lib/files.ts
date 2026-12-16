"use client";
import { BRANDS, CATS, SUBS } from "./dict.mjs";
import { day, dealerOf, pay, purchases, stName, type DB, type Order } from "./demo";
import type { Item } from "./state";
import type { Cell, Sheet } from "./xlsx";
function save(b: Uint8Array, name: string) {
  const a = document.createElement("a"), u = URL.createObjectURL(new Blob([b as BlobPart], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" }));
  a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000);
}
const h = (a: string[]): Cell[] => a.map((v) => ({ v, s: 2 }));
export async function saveOrders(list: Order[], d: DB) {
  const { writeXlsx } = await import("./xlsx");
  save(writeXlsx([
    { name: "Заказы", cols: [10, 12, 34, 18, 26, 14, 12, 16], freeze: 1, rows: [h(["Заказ", "Дата", "Покупатель", "Статус", "Оплата", "Сумма, ₽", "УПД", "Трек-номер"]), ...list.map((o): Cell[] => [o.no, day(o.at), dealerOf(d, o.dealer).name, stName(o), pay(o)[0], { v: o.sum, s: 3 }, o.upd ?? "", o.track ?? ""])] },
    { name: "Состав", cols: [10, 14, 70, 12, 12, 14], freeze: 1, rows: [h(["Заказ", "Артикул", "Наименование", "Кол-во", "Цена, ₽", "Сумма, ₽"]), ...list.flatMap((o) => o.lines.map((l): Cell[] => [o.no, l.sku, l.name, l.q, { v: l.price, s: 3 }, { v: l.q * l.price, s: 3 }]))] },
  ]), "zakazy.xlsx");
}
/** Прайс дилера: «Оглавление», «Вы покупали», «Акции» и лист на раздел. Столбцы везде одинаковые, чтобы заполненный файл читался обратно. */
export function priceSheets(items: Item[], d: DB): Sheet[] {
  const me = dealerOf(d), t = me.type === "a" ? "price_a" : "price_b", was = new Map(purchases(d).all.map((x) => [x.l.id, x]));
  const stock = (p: Item) => (p.krs ? "Красноярск" : p.nsk ? "Новосибирск, 3 дн." : p.msk ? "Москва, 7 дн." : "под заказ, 14–20 дн.");
  const sheet = (name: string, ps: Item[], groups: boolean): Sheet => {
    const rows: Cell[][] = [];
    let g = 0;
    for (const p of ps) {
      if (groups && p.sub !== g) { g = p.sub; rows.push([{ v: SUBS.find((x) => x.id === g)!.name, s: 1 }]); }
      const n = rows.length + 4, w = was.get(p.id);
      rows.push([p.sku, p.name, BRANDS[p.brand - 1], { v: p.retail, s: 3 }, { v: p[t], s: 3 }, { v: 1 - p[t] / p.retail, s: 4 }, stock(p), { s: 5 }, { f: `E${n}*H${n}`, s: 3 }, p.pack, w ? `брали ${day(w.last)}, ${w.lastQ} шт.` : p.promo ? "акция" : ""]);
    }
    const top: Cell[][] = [[{ v: name, s: 7 }], [{ v: "К оглавлению", s: 6, to: "'Оглавление'!A1" }, null, null, null, null, null, { v: "Итого, ₽", s: 1 }, null, { f: `SUM(I4:I${rows.length + 4})`, s: 8 }], h(["Артикул", "Наименование", "Марка", "Розница, ₽", "Ваша цена, ₽", "Выгода", "Наличие", "Кол-во", "Сумма, ₽", "Упаковка", "Отметка"])];
    return { name, cols: [12, 72, 16, 12, 13, 9, 20, 10, 13, 10, 26], rows: [...top, ...rows], freeze: 3 };
  };
  const body = [sheet("Вы покупали", items.filter((p) => was.has(p.id)), false), sheet("Акции", items.filter((p) => p.promo), false), ...CATS.map((c) => sheet(c.name.replace(/[\\/?*[\]:]/g, " ").slice(0, 31), items.filter((p) => p.cat === c.id), true))];
  const count = (s: Sheet) => s.rows.filter((r) => typeof r[0] === "string").length;
  return [{ name: "Оглавление", cols: [44, 12, 16], rows: [
    [{ v: "Прайс-лист ИнструментОпт", s: 7 }], [`${me.name}, ${day(Date.now())}. Демо: цены и остатки вымышленные.`], ["Впишите количество в жёлтый столбец на любых листах и загрузите файл в корзину."],
    h(["Лист", "Позиций", "Сумма, ₽"]), ...body.map((s): Cell[] => [{ v: s.name, s: 6, to: `'${s.name}'!A1` }, count(s), { f: `'${s.name}'!I2`, s: 3 }]), [{ v: "Итого", s: 1 }, null, { f: `SUM(C5:C${4 + body.length})`, s: 8 }]] }, ...body];
}
export async function savePrice(d: DB) {
  const [{ writeXlsx }, r] = await Promise.all([import("./xlsx"), fetch("/demo/b2b/api/price")]);
  if (!r.ok) throw new Error("price");
  save(writeXlsx(priceSheets(await r.json(), d)), "price-instrumentopt.xlsx");
}
