"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { approve, buyerMax, canBuy, cartOf, dealerOf, debtOf, dropLines, headOf, ME, num, place, rub, say, setQty, STATUS, toggleFav, typeOf, update, useDemo, word } from "@/lib/demo";
import { calc, type Line } from "@/lib/promo";
import { BossBar } from "./Boss";
import { SaveSet } from "./Sets";
import { AskPrice } from "./Bids";
import { Find, Foot, Offer, Top } from "./Shell";
import { shot } from "./Rows";
import Upload from "./Upload";

export default function Cart() {
  const d = useDemo(), [sel, setSel] = useState<number[]>([]), [way, setWay] = useState("Транспортная компания"), [addr, setAddr] = useState(""), [own, setOwn] = useState(""), [comment, setComment] = useState(""), [done, setDone] = useState(""), [list, setList] = useState(false);
  useEffect(() => { if (location.hash === "#list") { setList(true); } }, []);
  if (!d) return <><Top find={<Find />} /><main className="page" /><Foot /></>;
  const t = typeOf(d), lines = cartOf(d), me = dealerOf(d), mgr = d.role === "manager";
  if (d.role === "guest" || d.view) return <><Top find={<Find />} /><main className="page"><h1>Корзина</h1><p className="box">{d.view ? "В режиме просмотра корзина дилера закрыта. Чтобы оформить заказ за него, вернитесь к себе и нажмите «Заказ за дилера»." : <>Оптовые цены и заказ доступны после регистрации. <Link href="/lk">Подать заявку</Link></>}</p></main><Foot /></>;
  const ty = t as "a" | "b", c = calc(lines, ty), debt = debtOf(d), free = me.limit - debt, over = c.sum > free, retail = lines.reduce((s, l) => s + l.q * l.r, 0), max = buyerMax(d), boss = max !== null && c.sum > max;
  const address = me.addr.includes(addr) ? addr : me.addr[0], order = done && d.orders.find((o) => o.no === done);
  const on = sel.filter((id) => lines.some((l) => l.id === id)), all = on.length === lines.length && lines.length > 0;
  const rowsOf = (l: Line) => c.rows.filter((r) => r.l.id === l.id);

  const terms = { way, address: way === "Самовывоз" ? "Склад, г. Красноярск, ул. Примерная, 1" : address, comment: comment.trim(), own: own.trim() };

  if (order) return (
    <><Top find={<Find />} /><main className="page">
      <h1>Заказ № {order.no} {order.status === "boss" ? "ждёт руководителя" : order.boss?.no !== undefined ? "возвращён" : "оформлен"}</h1>
      <div className="box thanks">
        <p>{rub(order.sum)}, {order.lines.length} {word(order.lines.length, "позиция", "позиции", "позиций")}. Статус: <b>{STATUS[order.status]}</b>.</p>
        {order.status === "boss" || order.status === "no" ? <BossBar o={order} d={d} /> : order.status === "check"
          ? <><p>{order.over ? "Сумма выше свободного лимита, поэтому решает менеджер." : "Менеджер проверит наличие и согласует заказ."} После этого откроется счёт.</p>
            <p className="mute">В демо менеджера можно сыграть самому.</p>
            <div className="line"><button type="button" className="btn" onClick={() => { approve(order.no); say("Менеджер согласовал заказ, счёт открыт"); }}>Согласовать за менеджера</button><Link className="btn ghost" href={`/lk/orders/${order.no}`}>Открыть заказ</Link></div></>
          : <><p>{mgr ? `Заказ оформлен на «${me.name}» по ценам дилера. Счёт сразу доступен в его кабинете.` : "Счёт готов. Номер из 1С появится в заказе, в демо обмен показан имитацией."}</p>
            <div className="line"><Link className="btn" href={`/lk/doc/schet/${order.no}`}>Открыть счёт</Link><Link className="btn ghost" href={`/lk/orders/${order.no}`}>Открыть заказ</Link></div></>}
        <Link className="link" href="/" onClick={() => setDone("")}>Вернуться в каталог</Link>
      </div>
      <Offer />
    </main><Foot show={false} /></>
  );

  return (
    <><Top find={<Find />} />
      <main className="page">
        <div className="head"><h1>Корзина</h1>{lines.length > 0 && <p className="tot">{num(lines.length)} {word(lines.length, "позиция", "позиции", "позиций")}</p>}
          {mgr && <label className="tools">Заказ за дилера <select value={d.dealer} onChange={(e) => { const id = e.target.value; update(() => ({ dealer: id })); }}>{d.dealers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></label>}
        </div>
        <Upload open={list || !lines.length} />
        {!lines.length ? <p className="box">В корзине пока пусто. Отметьте товары галочками в <Link href="/">каталоге</Link>, вставьте список выше повторите <Link href="/lk/orders">прошлый заказ</Link> или возьмите <Link href="/lk/sets">шаблон</Link>.</p> :
          <div className="cartgrid">
            <section>
              <div className="cartbar">
                <label><input type="checkbox" checked={all} onChange={() => setSel(all ? [] : lines.map((l) => l.id))} />{on.length ? `Выбрано: ${on.length}` : "Выбрать все"}</label>
                {on.length > 0 && <><button type="button" className="link" onClick={() => { dropLines(on); setSel([]); }}>Удалить выбранные</button><button type="button" className="link" onClick={() => { toggleFav(lines.filter((l) => on.includes(l.id)), true); say("Добавлено в избранное"); }}>В избранное</button></>}
                {!mgr && <SaveSet lines={lines} />}
                <button type="button" className="link end" onClick={() => { const was = lines; dropLines(lines.map((l) => l.id)); setSel([]); say(`Корзина очищена, было позиций: ${was.length}`); }}>Очистить корзину</button>
              </div>
              <ul className="clist">{lines.map((l) => {
                const rs = rowsOf(l), sum = rs.reduce((s, r) => s + r.q * r.price, 0), base = l[ty] * l.q;
                return <li key={l.id}>
                  <input type="checkbox" aria-label={`Выбрать ${l.sku}`} checked={on.includes(l.id)} onChange={() => setSel(on.includes(l.id) ? on.filter((x) => x !== l.id) : [...on, l.id])} />
                  <img src={shot(l.img, "s")} alt="" width={72} height={72} />
                  <div className="cn"><Link href={`/?q=${l.sku}`}>{l.name}</Link><small>{l.sku}{l.pack > 1 ? `, упаковка ${l.pack} шт.` : ""}</small>{rs.filter((r) => r.note).map((r) => <small className="promo" key={r.note}>{r.note}{r.q < l.q ? `, ${r.q} шт.` : ""}</small>)}</div>
                  <span className="cp">{rub(l[ty])}</span>
                  <Qty l={l} />
                  <div className="cs">{sum < base && <s>{rub(base)}</s>}<b>{rub(sum)}</b></div>
                  <button type="button" className="x" aria-label={`Убрать ${l.sku}`} onClick={() => dropLines([l.id])}>×</button>
                </li>;
              })}</ul>
              <div className="gobar"><p>Итого<b>{rub(c.sum)}</b></p><a className="add" href="#order">К оформлению</a></div>
            </section>
            <form id="order" className="box sum" onSubmit={(e) => { e.preventDefault(); if (!canBuy(d)) return; setDone(place(terms)); scrollTo({ top: 0 }); }}>
              <h2>Оформление</h2>
              <label>Покупатель{mgr ? <b>{me.name}</b> : <select value={d.dealer} onChange={(e) => { const id = e.target.value; update(() => ({ dealer: id })); }}>{d.dealers.filter((x) => ME.includes(x.id)).map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>}</label>
              <fieldset className="two"><legend>Получение</legend>{["Транспортная компания", "Самовывоз"].map((w) => <label key={w}><input type="radio" name="way" checked={way === w} onChange={() => setWay(w)} />{w}</label>)}</fieldset>
              {way !== "Самовывоз" && <label>Адрес доставки<select value={address} onChange={(e) => setAddr(e.target.value)}>{me.addr.map((a) => <option key={a}>{a}</option>)}</select></label>}
              <label>Ваш номер заявки<input value={own} maxLength={30} onChange={(e) => setOwn(e.target.value)} placeholder="необязательно, попадёт в документы" /></label>
              <label>Комментарий<textarea rows={2} maxLength={300} value={comment} onChange={(e) => setComment(e.target.value)} /></label>
              <dl>
                <div><dt>По розничным ценам</dt><dd>{rub(retail)}</dd></div>
                <div><dt>Ваша скидка</dt><dd>−{rub(retail - c.full)}</dd></div>
                {c.full > c.sum && <div className="promo"><dt>Акции</dt><dd>−{rub(c.full - c.sum)}</dd></div>}
                <div className="big"><dt>Итого с НДС</dt><dd>{rub(c.sum)}</dd></div>
                <div className={over ? "over" : ""}><dt>{over ? "Больше лимита на" : "Останется по лимиту"}</dt><dd>{rub(Math.abs(free - c.sum))}</dd></div>
                {max !== null && <div className={boss ? "over" : ""}><dt>Можете заказать сами до</dt><dd>{rub(max)}</dd></div>}
              </dl>
              {boss && <p className="mute">Сумма больше вашего лимита. Сначала заказ подтвердит {headOf(d)!.name}, потом его увидит поставщик.</p>}
              {over && <p className="mute">Заказ можно отправить, решение примет менеджер.</p>}
              <button className="add">{mgr ? "Оформить за дилера" : boss ? "Отправить руководителю" : over ? "Отправить на согласование" : "Оформить заказ"}</button>
              {!mgr && <AskPrice sum={c.sum} terms={terms} />}
              <p className="mute">Оплата по счёту, отсрочка {me.days} дн. от даты отгрузки.</p>
            </form>
          </div>}
      </main><Foot /></>
  );
}
function Qty({ l }: { l: Line }) {
  const [v, setV] = useState<string | null>(null);
  return <div className="qty">
    <button type="button" aria-label="Меньше" onClick={() => setQty(l.id, l.q - l.pack)}>−</button>
    <input inputMode="numeric" aria-label={`Количество, ${l.sku}`} value={v ?? l.q} onChange={(e) => setV(e.target.value.replace(/\D/g, "").slice(0, 5))} onBlur={() => { if (v !== null) setQty(l.id, Number(v)); setV(null); }} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); e.currentTarget.blur(); } }} />
    <button type="button" aria-label="Больше" onClick={() => setQty(l.id, l.q + l.pack)}>+</button>
  </div>;
}
