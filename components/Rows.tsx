"use client";
import Link from "next/link";
import { memo, useState } from "react";
import { BRANDS, WH } from "@/lib/dict.mjs";
import type { Item } from "@/lib/state";

export const rub = (n: number) => n.toLocaleString("ru-RU") + " ₽";
export const shot = (id: string, size: "s" | "l") => `/demo/b2b/p/${id}-${size}.webp?v=3`;
/** обложка раздела: квадрат 480, предметы одного видимого размера (scripts/covers.mjs) */
export const cover = (id: string) => `/demo/b2b/c/${id}.webp?v=3`;
export const priceOf = (p: Item, t: "a" | "b" | "r") => (t === "a" ? p.price_a : t === "b" ? p.price_b : p.retail);
export const gain = (p: Item, t: "a" | "b" | "r") => Math.round((1 - priceOf(p, t) / p.retail) * 100);
/** срок вместо «нет»: свой склад, соседний, под заказ */
export function term(p: Pick<Item, "krs" | "nsk" | "msk">, wh: string) {
  if (p[wh as "krs"] > 0) return "Отгрузим завтра";
  const o = WH.find((w) => p[w.id as "krs"] > 0);
  return o ? `Привезём со склада ${o.name}, ${wh === "msk" || o.id === "msk" ? 7 : 3} дн.` : "Под заказ, 14–20 дн.";
}

/** одна строка для телефона: где есть и когда приедет */
export function near(p: Pick<Item, "krs" | "nsk" | "msk">, wh: string): [boolean, string] {
  const w = WH.find((x) => x.id === wh && p[x.id as "krs"] > 0) ?? WH.find((x) => p[x.id as "krs"] > 0);
  return w ? [w.id === wh, `${w.name} ${p[w.id as "krs"]}, ${w.id === wh ? "завтра" : `${wh === "msk" || w.id === "msk" ? 7 : 3} дн.`}`] : [false, "Под заказ, 14–20 дн."];
}

export function Stock({ p, wh, full }: { p: Item; wh: string; full?: boolean }) {
  return (
    <dl className="st">
      {WH.map((w) => {
        const n = p[w.id as "krs"];
        return <div key={w.id} className={(w.id === wh ? "cur" : "") + (n ? "" : " zero")}><dt>{w.name}</dt><dd>{n ? (full ? `${n} шт.` : n) : "нет"}</dd></div>;
      })}
      <dd className="term">{term(p, wh)}</dd>
    </dl>
  );
}

type BuyProps = { p: Item; inCart: number; buy: boolean; guest: boolean; onAdd: (p: Item, q: number) => void; onQty?: (id: number, q: number) => void };
export function Buy({ p, inCart, onAdd, buy, guest, onQty }: BuyProps) {
  const [q, setQ] = useState(p.pack);
  const fit = (v: number) => Math.max(p.pack, Math.ceil((v || 0) / p.pack) * p.pack);
  const put = (v: number) => { setQ(v); onQty?.(p.id, v); };
  if (guest) return <div className="buy"><Link className="link" href="/lk">Оптовая цена после регистрации</Link></div>;
  return (
      <div className="buy">
        <div className="qty">
          <button type="button" aria-label="Меньше" onClick={() => put(fit(q - p.pack))}>−</button>
          <input inputMode="numeric" aria-label={`Количество, ${p.sku}`} value={q} onChange={(e) => setQ(Number(e.target.value.replace(/\D/g, "").slice(0, 5)))} onBlur={() => put(fit(q))} />
          <button type="button" aria-label="Больше" onClick={() => put(fit(q + 1))}>+</button>
        </div>
        <button type="button" aria-label={`В корзину, ${p.sku}`} disabled={!buy} className={"add" + (inCart ? " in" : "")} onClick={() => { const n = fit(q); put(n); onAdd(p, n); }}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 4h3l3 11h10l3-8H6M9 20h.01M17 20h.01" /></svg><span>{inCart ? `В корзине ${inCart}` : "В корзину"}</span>{inCart > 0 && <i>{inCart}</i>}</button>
        {p.pack > 1 && <small>упаковка {p.pack} шт.</small>}
      </div>
  );
}

type RowProps = BuyProps & { wh: string; on: boolean; onPick: (p: Item, range: boolean) => void; onOpen: (p: Item) => void };
const Row = memo(function Row({ p, wh, inCart, onAdd, onOpen, on, onPick, onQty, buy, guest }: RowProps) {
  const [own, where] = near(p, wh), off = Math.round((1 - p.price / p.retail) * 100);
  return (
    <li className={"row" + (on ? " on" : "")}>
      <label className="ck"><input type="checkbox" aria-label={`Выбрать ${p.sku}`} checked={on} onChange={(e) => onPick(p, (e.nativeEvent as MouseEvent).shiftKey)} /></label>
      <div className="pic" onClick={() => onOpen(p)}><img src={shot(p.img, "s")} alt="" width={320} height={320} loading="lazy" decoding="async" />{!guest && off > 0 && <em className="off">−{off}%</em>}</div>
      <div className="nm"><button type="button" onClick={() => onOpen(p)}>{p.name}</button><span>{p.sku} · {BRANDS[p.brand - 1]}</span>{p.promo && !guest ? <span className="promo">Акция</span> : null}</div>
      <Stock p={p} wh={wh} />
      <p className={"st-s" + (own ? " own" : "")}>{where}</p>
      {guest ? <div className="pr"><b>{rub(p.retail)}</b></div> : <div className="pr"><s>{rub(p.retail)}</s><b>{rub(p.price)}</b><em className="gain">−{off}%</em></div>}
      <Buy p={p} inCart={inCart} onAdd={onAdd} onQty={onQty} buy={buy} guest={guest} />
    </li>
  );
});

type Props = Omit<RowProps, "p" | "inCart" | "on"> & { items: Item[]; cart: Record<number, number>; sel: Map<number, Item>; view: string; small: string };
export default memo(function Rows({ items, cart, sel, view, small, ...rest }: Props) {
  return <ul className={`rows ${view} m-${small}`}>{items.map((p) => <Row key={p.id} p={p} inCart={cart[p.id] ?? 0} on={sel.has(p.id)} {...rest} />)}</ul>;
});
