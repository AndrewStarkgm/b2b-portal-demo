"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";
import { calc } from "@/lib/promo";
import { Dock } from "./Home";
import { HeadStrip } from "./Boss";
import { TourStart } from "./Tour";
import { cartOf, dealerOf, headOf, reset, rub, say, typeOf, update, useDemo, useSay, word, type Role } from "@/lib/demo";

const ROLES: [Role, string][] = [["dealer", "Дилер"], ["manager", "Менеджер"], ["guest", "Гость"]];
export const Glass = () => <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>;

export function Find() {
  const go = useRouter();
  return (
    <form className="find" role="search" onSubmit={(e) => { e.preventDefault(); const q = String(new FormData(e.currentTarget).get("q")).trim(); go.push("/" + (q ? "?q=" + encodeURIComponent(q) : "")); }}>
      <Glass /><input name="q" type="search" enterKeyHint="search" autoComplete="off" maxLength={80} aria-label="Поиск по каталогу" placeholder="Артикул или название: ключ комбинированный" />
    </form>
  );
}

export function Top({ find, onLogo }: { find: ReactNode; onLogo?: () => void }) {
  const d = useDemo(), go = useRouter(), cart = cartOf(d), t = typeOf(d), n = cart.length;
  const role = (r: Role) => { update(() => ({ role: r, dealer: "zav", view: false, chief: false })); say(r === "dealer" ? "Вы дилер: свои цены, заказы и документы" : r === "manager" ? "Вы менеджер поставщика: дилеры, согласование, отгрузки" : "Вы гость: розничные цены, без кабинета"); if (r !== "guest" && location.pathname.includes("/lk")) go.push("/lk"); };
  return (
    <header className="top">
      <div className="strip"><div>
        <span>Демо. Смотреть как</span>
        <div role="group" aria-label="Роль">{ROLES.map(([r, name]) => <button type="button" key={r} aria-pressed={d?.role === r} onClick={() => role(r)}>{name}</button>)}</div>
        <TourStart className="to-tour">Путь на 2 минуты</TourStart>
        <Link className="to-show" href="/show">Показать на ваших товарах</Link>
        <button type="button" className="again" onClick={() => { reset(); say("Демо собрано заново"); go.push("/"); }}>Начать заново</button>
      </div></div>
      {d?.view && <div className="spy"><div>Вы смотрите кабинет дилера «{dealerOf(d).name}». Заказать и изменить ничего нельзя. <button type="button" onClick={() => { update(() => ({ role: "manager", view: false })); go.push("/lk/dealers"); }}>Вернуться к себе</button></div></div>}
      {d?.role === "dealer" && d.chief && <HeadStrip d={d} />}
      <div className="bar">
        <Link className="logo" href="/" onClick={onLogo && ((e) => { e.preventDefault(); onLogo(); })}><span>Инструмент<em>Опт</em></span><small>оптовый портал</small></Link>
        <Link className="to-cat" href="/" onClick={onLogo && ((e) => { e.preventDefault(); onLogo(); })}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h10" /></svg>Каталог</Link>
        {find}
        <nav className="acts">
          <Link href="/lk" className="cart"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4" /><path d="M4 21c0-4 4-6 8-6s8 2 8 6" /></svg><div><span>{d?.role === "manager" ? MAN : d?.role === "guest" ? "Гость" : d ? (d.chief && headOf(d)?.name) || dealerOf(d).contact : " "}</span><b>{d?.role === "guest" ? "Стать дилером" : "Кабинет"}</b></div></Link>
          {d?.role === "dealer" && <Link href="/lk/fav" className="cart"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20S4 15 4 9.500A4.500 4.500 0 0112 7a4.500 4.500 0 018 2.500C20 15 12 20 12 20z" /></svg><div><b>Избранное</b></div>{d.fav.length > 0 && <i>{d.fav.length}</i>}</Link>}
          <Link href="/cart" className="cart"><svg viewBox="0 0 26 24" aria-hidden="true"><path d="M1 2h4l3.500 13h12L24 6H6" /><circle cx="10" cy="20" r="1.8" /><circle cx="19" cy="20" r="1.8" /></svg><div><span>Корзина{n ? `, ${n} ${word(n, "позиция", "позиции", "позиций")}` : ""}</span><b>{n && t !== "r" ? rub(calc(cart, t).sum) : "Корзина"}</b></div>{n > 0 && <i>{n}</i>}</Link>
        </nav>
      </div>
    </header>
  );
}
const MAN = "Ирина Соколова";
/** Приглашение к заявке: подвал, главная телефона, после заказа */
export const Offer = () => <div className="offer"><div><b>Покажем портал на ваших товарах</b><span>Пришлите сайт или прайс, соберём каталог из 20–30 позиций и пройдём по нему на созвоне</span></div><Link className="btn" href="/show">Показать на ваших товарах</Link></div>;
export function Foot({ show = true, ...dock }: { show?: boolean; onHome?: () => void; onCats?: () => void; cats?: boolean; inner?: boolean }) {
  const t = useSay();
  return <>
    <footer className="foot"><div>{show && <Offer />}<p>Демо B2B-портала от goodmg на Next.js. Марки, цены, остатки и компании вымышленные, обмен с 1С показан имитацией. <TourStart className="link">Путь на 2 минуты</TourStart> <TourStart className="link" more>Скидка, согласование, доставка и чат</TourStart> <Link href="/sources">Источники фото</Link> <a href="https://goodmg.ru/services/b2b-platform">О разработке порталов</a></p></div></footer>
    <Dock {...dock} />
    <div className="say" role="status" aria-live="polite">{t && <p>{t}</p>}</div>
  </>;
}
