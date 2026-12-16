"use client";
import Link from "next/link";
import type { ReactNode } from "react";
import { day, DAY, dealerOf, num, ordersOf, SELLER, sent, type DB } from "@/lib/demo";
const r2 = (n: number) => n.toLocaleString("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const vat = (s: number) => Math.round((s * 22 * 100) / 122) / 100;
export default function Doc({ d, type, id }: { d: DB; type: string; id: string }) {
  const o = type === "akt" ? undefined : d.orders.find((x) => x.no === id && (d.role === "manager" ? sent(x) : x.dealer === d.dealer && (!d.view || sent(x)))), me = dealerOf(d, o?.dealer);
  const side = <p><b>Поставщик:</b> {SELLER.name}, ИНН {SELLER.inn}, КПП {SELLER.kpp}, {SELLER.addr}<br /><b>Покупатель:</b> {me.name}, ИНН {me.inn}, КПП {me.kpp}, {me.addr[0]}</p>;
  let title = "", body: ReactNode = null;
  if (type === "akt") {
    const from = new Date(Date.now() - (id === "365" ? 365 : 90) * DAY).setHours(0, 0, 0, 0), all = ordersOf(d).filter((x) => x.upd);
    const open = all.reduce((s, x) => s + (x.shipAt! < from ? x.sum : 0) - (x.paidAt && x.paidAt < from ? x.sum : 0), 0);
    const ops = all.flatMap((x) => [{ at: x.shipAt!, t: `Отгрузка, УПД ${x.upd}`, a: x.sum, b: 0 }, ...(x.paidAt ? [{ at: x.paidAt, t: `Оплата по счёту № ${x.no}`, a: 0, b: x.sum }] : [])]).filter((x) => x.at >= from).sort((x, y) => x.at - y.at);
    const A = ops.reduce((s, x) => s + x.a, 0), B = ops.reduce((s, x) => s + x.b, 0);
    title = `Акт сверки взаимных расчётов с ${day(from)} по ${day(Date.now())}`;
    body = <>{side}<table><thead><tr><th>Дата</th><th>Операция</th><th>Отгружено, ₽</th><th>Оплачено, ₽</th></tr></thead><tbody>
      <tr><td /><td>Сальдо на начало</td><td className="n">{r2(open)}</td><td /></tr>
      {ops.map((x, i) => <tr key={i}><td>{day(x.at)}</td><td>{x.t}</td><td className="n">{x.a ? r2(x.a) : ""}</td><td className="n">{x.b ? r2(x.b) : ""}</td></tr>)}
      <tr><td /><td>Обороты за период</td><td className="n">{r2(A)}</td><td className="n">{r2(B)}</td></tr>
      <tr><td /><td><b>Долг покупателя на {day(Date.now())}</b></td><td className="n"><b>{r2(open + A - B)}</b></td><td /></tr></tbody></table></>;
  } else if (o && ((type === "schet" && o.status !== "boss" && o.status !== "check" && o.status !== "no") || (type === "upd" && o.upd))) {
    const upd = type === "upd";
    title = upd ? `Универсальный передаточный документ № ${o.upd} от ${day(o.shipAt!)}` : `Счёт на оплату № ${o.no} от ${day(o.at)}`;
    body = <>{side}<p>Основание: заказ № {o.no} от {day(o.at)}{o.own && `, номер покупателя ${o.own}`}</p>
      <table><thead><tr><th>№</th><th>Артикул</th><th>Наименование</th><th>Кол-во, шт.</th><th>Цена, ₽</th>{upd && <th>НДС 22%, ₽</th>}<th>Сумма, ₽</th></tr></thead><tbody>
        {o.lines.map((l, i) => <tr key={i}><td>{i + 1}</td><td>{l.sku}</td><td>{l.name}</td><td className="n">{num(l.q)}</td><td className="n">{r2(l.price)}</td>{upd && <td className="n">{r2(vat(l.q * l.price))}</td>}<td className="n">{r2(l.q * l.price)}</td></tr>)}</tbody></table>
      <p className="n"><b>Всего к оплате: {r2(o.sum)} ₽</b><br />в том числе НДС 22%: {r2(upd ? o.lines.reduce((s, l) => s + vat(l.q * l.price), 0) : vat(o.sum))} ₽</p>
      <p>{!me.days ? "Предоплата 100%." : upd ? `Оплатить до ${day(o.due!)}.` : `Оплата в течение ${me.days} дней после отгрузки.`}</p></>;
  }
  return <main className="doc"><div className="noprint"><Link href={o ? `/lk/orders/${o.no}` : type === "akt" ? "/lk/money" : "/lk/orders"}>Назад в кабинет</Link>{body && <button type="button" className="btn" onClick={() => print()}>Печать или PDF</button>}</div>
    {body ? <article><p className="mark">Образец из демо. Компании, суммы и документ вымышленные</p><h1>{title}</h1>{body}<div className="sign"><span>Поставщик ____________________</span><span>Покупатель ____________________</span></div></article> : <p>Документ ещё не готов или относится к другой организации.</p>}</main>;
}
