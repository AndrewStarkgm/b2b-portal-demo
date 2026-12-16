"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { day, DAY, dealerOf, num, ordersOf, SELLER, sent, type DB } from "@/lib/demo";
import { cargoOf, dueSum, rub } from "@/lib/demo";
const r2 = (n: number) => n.toLocaleString("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const vat = (s: number) => Math.round((s * 22 * 100) / 122) / 100;
export default function Doc({ d, type, id }: { d: DB; type: string; id: string }) {
  const o = type === "akt" ? undefined : d.orders.find((x) => x.no === id && (d.role === "manager" ? sent(x) : x.dealer === d.dealer && (!d.view || sent(x)))), me = dealerOf(d, o?.dealer);
  const side = <p><b>Поставщик:</b> {SELLER.name}, ИНН {SELLER.inn}, КПП {SELLER.kpp}, {SELLER.addr}<br /><b>Покупатель:</b> {me.name}, ИНН {me.inn}, КПП {me.kpp}, {me.addr[0]}</p>;
  let title = "", body: ReactNode = null;
  if (type === "akt") {
    const from = new Date(Date.now() - (id === "365" ? 365 : 90) * DAY).setHours(0, 0, 0, 0), all = ordersOf(d).filter((x) => x.upd);
    const open = all.reduce((s, x) => s + (x.shipAt! < from ? x.sum : 0) - (x.paidAt && x.paidAt < from ? x.sum : 0), 0);
    const ops = all.flatMap((x) => [{ at: x.shipAt!, t: `Отгрузка, УПД ${x.upd}`, a: x.sum, b: 0 }, ...(x.claim?.ok ? [{ at: x.claim.at, t: `Корректировка по акту о расхождениях, УПД ${x.upd}`, a: 0, b: x.sum - dueSum(x) }] : []), ...(x.paidAt ? [{ at: x.paidAt, t: `Оплата по счёту № ${x.no}`, a: 0, b: x.claim?.ok && x.paidAt > x.claim.at ? dueSum(x) : x.sum }] : [])]).filter((x) => x.at >= from).sort((x, y) => x.at - y.at);
    const A = ops.reduce((s, x) => s + x.a, 0), B = ops.reduce((s, x) => s + x.b, 0);
    title = `Акт сверки взаимных расчётов с ${day(from)} по ${day(Date.now())}`;
    body = <>{side}<table><thead><tr><th>Дата</th><th>Операция</th><th>Отгружено, ₽</th><th>Оплачено, ₽</th></tr></thead><tbody>
      <tr><td /><td>Сальдо на начало</td><td className="n">{r2(open)}</td><td /></tr>
      {ops.map((x, i) => <tr key={i}><td>{day(x.at)}</td><td>{x.t}</td><td className="n">{x.a ? r2(x.a) : ""}</td><td className="n">{x.b ? r2(x.b) : ""}</td></tr>)}
      <tr><td /><td>Обороты за период</td><td className="n">{r2(A)}</td><td className="n">{r2(B)}</td></tr>
      <tr><td /><td><b>Долг покупателя на {day(Date.now())}</b></td><td className="n"><b>{r2(open + A - B)}</b></td><td /></tr></tbody></table></>;
  } else if (o && ((type === "schet" && o.log?.ok && o.status !== "no") || (type === "upd" && o.upd))) {
    const upd = type === "upd";
    title = upd ? `Универсальный передаточный документ № ${o.upd} от ${day(o.shipAt!)}` : `Счёт на оплату № ${o.no} от ${day(o.at)}`;
    body = <>{side}<p>Основание: заказ № {o.no} от {day(o.at)}{o.own && `, номер покупателя ${o.own}`}</p>
      <table><thead><tr><th>№</th><th>Артикул</th><th>Наименование</th><th>Кол-во, шт.</th><th>Цена, ₽</th>{upd && <th>НДС 22%, ₽</th>}<th>Сумма, ₽</th></tr></thead><tbody>
        {o.lines.map((l, i) => <tr key={i}><td>{i + 1}</td><td>{l.sku}</td><td>{l.name}</td><td className="n">{num(l.q)}</td><td className="n">{r2(l.price)}</td>{upd && <td className="n">{r2(vat(l.q * l.price))}</td>}<td className="n">{r2(l.q * l.price)}</td></tr>)}</tbody></table>
      <p className="n"><b>Всего к оплате: {r2(o.sum)} ₽</b><br />в том числе НДС 22%: {r2(upd ? o.lines.reduce((s, l) => s + vat(l.q * l.price), 0) : vat(o.sum))} ₽</p>
      <p>{!me.days ? "Предоплата 100%." : upd ? `Оплатить до ${day(o.due!)}.` : `Оплата в течение ${me.days} дней после отгрузки.`}</p></>;
  } else if (o && type === "tn" && o.track) {
    const c = cargoOf(o, d), n = o.lines.reduce((s, l) => s + Math.ceil(l.q / Math.max(l.pack, 10)), 0);
    title = `Транспортная накладная № ${o.track} от ${day(o.shipAt!)}`;
    body = <><p><b>Грузоотправитель:</b> {SELLER.name}, ИНН {SELLER.inn}, склад {c.from}<br /><b>Грузополучатель:</b> {me.name}, ИНН {me.inn}<br /><b>Перевозчик:</b> {o.carrier}<br /><b>Адрес доставки:</b> {o.address}<br /><b>Маршрут:</b> {c.from} – {c.to}</p>
      <table><thead><tr><th>Груз</th><th>Мест</th><th>Объявленная ценность, ₽</th><th>Сопроводительный документ</th></tr></thead><tbody><tr><td>Инструмент и хозяйственные товары, позиций: {o.lines.length}</td><td className="n">{num(n)}</td><td className="n">{r2(o.sum)}</td><td>УПД № {o.upd} от {day(o.shipAt!)}</td></tr></tbody></table>
      <p>Принят к перевозке {day(o.shipAt!)}. {o.status === "done" ? `Выдан получателю ${day(o.log?.done ?? c.eta)}.` : `Ожидаемая дата доставки ${day(c.eta)}.`}</p></>;
  } else if (o?.claim && type === "rash") {
    const c = o.claim, l = o.lines[c.i];
    title = `Акт о расхождениях при приёмке товара к УПД № ${o.upd} от ${day(c.at)}`;
    body = <>{side}<p>Основание: УПД № {o.upd} от {day(o.shipAt!)}, заказ № {o.no}</p>
      <table><thead><tr><th>Артикул</th><th>Наименование</th><th>По документам, шт.</th><th>{c.kind}, шт.</th><th>Цена, ₽</th><th>Сумма, ₽</th></tr></thead><tbody><tr><td>{l.sku}</td><td>{l.name}</td><td className="n">{num(l.q)}</td><td className="n">{num(c.q)}</td><td className="n">{r2(l.price)}</td><td className="n">{r2(c.q * l.price)}</td></tr></tbody></table>
      <p>{c.ok ? `Поставщик согласен. К оплате по УПД ${rub(dueSum(o))} вместо ${rub(o.sum)}.` : "Ждёт решения поставщика."}</p></>;
  }
  return <main className="doc"><div className="noprint"><Link href={o ? `/lk/orders/${o.no}` : type === "akt" ? "/lk/money" : "/lk/orders"}>Назад в кабинет</Link>{body && <button type="button" className="btn" onClick={() => print()}>Печать или PDF</button>}</div>
    {body ? <article><p className="mark">Образец из демо. Компании, суммы и документ вымышленные</p><h1>{title}</h1>{body}<div className="sign"><span>Поставщик ____________________</span><span>Покупатель ____________________</span></div></article> : <p>Документ ещё не готов или относится к другой организации.</p>}</main>;
}
