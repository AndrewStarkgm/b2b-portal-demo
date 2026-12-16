"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { CATS } from "@/lib/dict.mjs";
import { addLines, canBuy, cartOf, dealerOf, debtOf, lateOf, ordersOf, poolLine, purchases, rub, sent, useDemo, type DB } from "@/lib/demo";
import { cover, shot } from "./Rows";

const Pic = ({ id }: { id: number }) => <img className="b-pic" src={shot(poolLine(id, 1).img, "l")} alt="" width={320} height={320} />;

/** Баннеры главной: акции и заказ из файла, гостю — заявка на опт */
export function Banners({ guest }: { guest: boolean }) {
  return <div className="banners">
    {guest
      ? <Link href="/lk" className="bn sun"><b>Станьте дилером</b><span>Оптовые цены, отсрочка и документы в кабинете</span><i>Подать заявку</i><Pic id={1227} /></Link>
      : <Link href="/promo" className="bn sun"><b>Рулетка за 1 ₽</b><span>К каждым пяти наборам отвёрток</span><i>Все акции</i><Pic id={1747} /></Link>}
    <Link href="/cart#list" className="bn dark"><b>Заказ из Excel</b><span>Загрузите заявку, товары найдём сами</span><i>Загрузить файл</i>
      <div className="sheet" aria-hidden="true"><em>TK-101430<u>12</u></em><em>TK-100463<u>20</u></em><em>Ключ 305 мм<u>4</u></em><em>Перчатки XL<u>30</u></em></div></Link>
    {!guest && <Link href="/promo" className="bn clay"><b>Перчатки −7%</b><span>Нитриловые, от 20 упаковок любых размеров</span><i>Взять по акции</i><Pic id={517} /></Link>}
  </div>;
}

/** Лимит и долг одной карточкой */
export function Purse({ d }: { d: DB }) {
  const me = dealerOf(d), debt = debtOf(d), late = lateOf(d), free = Math.max(0, me.limit - debt);
  return <div className="purse">
    <p>Свободный лимит<b>{rub(free)}</b></p>
    <div className="lim" role="img" aria-label={`Занято ${rub(debt)} из ${rub(me.limit)}`}><i style={{ width: `${me.limit ? Math.min(100, (debt / me.limit) * 100) : 0}%` }} /></div>
    <dl><div><dt>Долг</dt><dd>{rub(debt)}</dd></div>{late > 0 && <div className="late"><dt>Просрочено</dt><dd>{rub(late)}</dd></div>}<div><dt>Лимит</dt><dd>{rub(me.limit)}</dd></div></dl>
    <Link href="/lk/money">Взаиморасчёты</Link>
  </div>;
}

/** Телефон, главная: то, что пора взять снова */
export function Again({ d }: { d: DB }) {
  const { due } = purchases(d);
  if (!due.length) return null;
  return <section className="again-s"><h2>Пора дозаказать</h2><ul>{due.slice(0, 6).map((x) => <li key={x.l.id}>
    <img src={shot(x.l.img, "s")} alt="" width={120} height={120} loading="lazy" /><b>{x.l.name}</b><small>Прошло {x.since} дн., обычно {x.gap}</small>
    <button type="button" disabled={!canBuy(d)} onClick={() => addLines([{ ...x.l, q: x.lastQ }])}>Взять {x.lastQ} шт.</button></li>)}</ul></section>;
}

const I: Record<string, string> = {
  home: "M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6", cat: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z", cart: "M2 4h3l3 11h10l3-8H6M9 20h.01M17 20h.01",
  orders: "M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6", me: "M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c0-4 4-6 8-6s8 2 8 6", bought: "M4 12a8 8 0 108-8c-3 0-5 1-7 4M4 3v5h5M12 8v5l3 2",
  sets: "M7 3h10v4H7zM5 5H4v16h16V5h-1M8 12h8M8 16h5",
  bids: "M6 18L18 6M8 9a2 2 0 100-4 2 2 0 000 4zM16 19a2 2 0 100-4 2 2 0 000 4z",
  chat: "M4 5h16v11H10l-4 4v-4H4zM8 9h8M8 12h5",
  docs: "M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 16h6",
  fav: "M12 20S4 15 4 9a4 4 0 018-1 4 4 0 018 1c0 6-8 11-8 11z", money: "M3 6h18v12H3zM3 10h18M7 15h4", price: "M6 3h9l4 4v14H6zM9 11h7M9 15h7M12 11v7", company: "M4 21V5l8-2v18M12 9h8v12M2 21h20M7 8h2M7 12h2M7 16h2M15 13h2M15 17h2",
  help: "M5 14v-2a7 7 0 0114 0v2M5 13h3v6H5zM16 13h3v6h-3zM19 19c0 2-3 2-5 2", dealers: "M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2 20c0-4 3-6 7-6s7 2 7 6M16 4a3.5 3.5 0 010 7M18 14c3 1 4 3 4 6",
  ships: "M2 6h12v10H2zM14 10h4l4 3v3h-8M6 19a2 2 0 100-4 2 2 0 000 4zM18 19a2 2 0 100-4 2 2 0 000 4z", requests: "M4 4h16v16H4zM8 12l3 3 5-6",
};
export const Ico = ({ n }: { n: string }) => <svg className="ico" viewBox="0 0 24 24" aria-hidden="true"><path d={I[n] ?? I.orders} /></svg>;

/** Нижнее меню телефона */
export function Dock({ onHome, onCats, cats, inner }: { inner?: boolean; onHome?: () => void; onCats?: () => void; cats?: boolean }) {
  const d = useDemo(), at = usePathname(), n = cartOf(d).length, staff = d?.role === "manager", guest = d?.role === "guest";
  const wait = staff ? d!.orders.filter((o) => o.status === "check").length : d?.chief ? ordersOf(d).filter((o) => o.status === "boss").length : 0, orders = at.startsWith("/lk/orders");
  const cls = (on: boolean) => (on ? "on" : "");
  return <nav className="dock" aria-label="Основное меню">
    <Link href="/" className={cls(at === "/" && !cats && !inner)} onClick={onHome && ((e) => { e.preventDefault(); onHome(); })}><Ico n="home" />Главная</Link>
    {onCats ? <button type="button" className={cls(!!cats || !!inner)} onClick={onCats}><Ico n="cat" />Каталог</button> : <Link href="/#cats"><Ico n="cat" />Каталог</Link>}
    <Link href="/cart" className={cls(at === "/cart")}><Ico n="cart" />Корзина{n > 0 && <i>{n}</i>}</Link>
    {guest ? <Link href="/promo" className={cls(at === "/promo")}><Ico n="price" />Акции</Link> : <Link href="/lk/orders" className={cls(orders)}><Ico n="orders" />Заказы{wait > 0 && <i>{wait}</i>}</Link>}
    <Link href="/lk" className={cls(at.startsWith("/lk") && !orders)}><Ico n="me" />{guest ? "Дилерам" : "Кабинет"}</Link>
  </nav>;
}

/** Телефон: разделы с фото на весь экран */
export function CatSheet({ count, onPick, onClose }: { count: Record<number, number>; onPick: (id: number) => void; onClose: () => void }) {
  return <div className="cats-s" role="dialog" aria-label="Каталог"><div className="a-head"><b>Каталог</b><button type="button" aria-label="Закрыть" onClick={onClose}>×</button></div>
    <ul>{CATS.map((c) => <li key={c.id}><button type="button" onClick={() => onPick(c.id)}><img src={cover(c.img)} alt="" width={64} height={64} /><span>{c.name}</span><small>{count[c.id] ?? ""}</small></button></li>)}</ul></div>;
}

/** Подпись под разделом кабинета на телефоне */
export function hint(d: DB, k: string): string {
  if (k === "orders") return `всего ${(d.role === "manager" ? d.orders.filter(sent) : ordersOf(d)).length}`;
  if (k === "bought") return `товаров ${purchases(d).all.length}`;
  if (k === "fav") return d.fav.length ? `товаров ${d.fav.length}` : "пока пусто";
  if (k === "dealers") return `всего ${d.dealers.length}`;
  return ({ sets: "заказ в один клик", bids: "скидки", chat: d.role === "manager" ? "дилеры" : "чат и контакты", docs: "УПД, накладные", money: "долг и акты", price: "файл Excel", company: "адреса, люди", help: "материалы", ships: "накладные", requests: "новые дилеры" } as Record<string, string>)[k] ?? "";
}
