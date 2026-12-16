"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { approve, claimOk, day, DAY, dealerOf, debtOf, lateOf, num, patch, rub, say, sent, ship, update, type DB, type Dealer, type Order, type Request } from "@/lib/demo";
import { BidRows } from "./Bids";
import { OrderRows, Tot } from "./Lk";

export function StaffBar({ o, d }: { o: Order; d: DB }) {
  const me = dealerOf(d, o.dealer), free = me.limit - debtOf(d, me.id), pays = o.upd && !o.paidAt;
  return <div className="box staff"><p><b>{me.name}</b>, {me.city}. Свободный лимит {rub(Math.max(0, free))}{o.status === "check" && o.sum > free && <span className="warn">, заказ больше на {rub(o.sum - Math.max(0, free))}</span>}</p>
    {(o.status === "check" || o.status === "ok" || o.status === "pack" || pays || (o.claim && !o.claim.ok)) && <><div className="line">
      {o.status === "check" && <><button type="button" className="add" onClick={() => { approve(o.no); say("Согласовано, дилеру открыт счёт"); }}>Согласовать и открыть счёт</button><button type="button" className="btn ghost" onClick={() => { patch(o.no, () => ({ status: "no" })); say("Заказ отменён"); }}>Отменить заказ</button></>}
      {o.status === "ok" && <button type="button" className="btn ghost" onClick={() => { patch(o.no, () => ({ status: "pack" })); say("Заказ в сборке, дилер это видит"); }}>Начать сборку</button>}
      {(o.status === "ok" || o.status === "pack") && <button type="button" className="add" onClick={() => { ship(o.no); say("Отгружено, дилеру открыт УПД"); }}>Отгрузить</button>}
      {o.status === "ship" && o.carrier && !o.track && <Link className="btn ghost" href="/lk/ships">Прикрепить накладную</Link>}
      {o.claim && !o.claim.ok && <button type="button" className="add" onClick={() => { claimOk(o.no); say("Акт принят, долг дилера уменьшился"); }}>Принять акт: {o.claim.kind.toLowerCase()}, {o.claim.q} шт.</button>}
      {pays && <button type="button" className="btn" onClick={() => { patch(o.no, () => ({ paidAt: Date.now() })); say("Оплата учтена, долг уменьшился"); }}>Поступила оплата</button>}
    </div><p className="mute">На рабочем портале отгрузка и оплата приходят из 1С сами. Здесь это имитация.</p></>}</div>;
}
export function Board({ d }: { d: DB }) {
  const wait = d.orders.filter((o) => o.status === "check"), month = d.orders.filter((o) => sent(o) && o.at > Date.now() - 30 * DAY && o.status !== "no");
  const bids = d.bids.filter((b) => b.state === "new");
  const late = d.dealers.map((x) => ({ x, late: lateOf(d, x.id) })).filter((x) => x.late).sort((a, b) => b.late - a.late);
  return <><h1>Обзор</h1>
    <Tot items={[["Ждут согласования", wait.length, wait.length ? "bad" : ""], [`Заказы за 30 дней: ${month.length}`, rub(month.reduce((s, o) => s + o.sum, 0))], ["Долг дилеров", rub(d.dealers.reduce((s, x) => s + debtOf(d, x.id), 0))], ["Просрочено", rub(late.reduce((s, x) => s + x.late, 0))]]} />
    <h2>Согласовать</h2>{wait.length ? <OrderRows list={wait} d={d} /> : <p className="box">Всё согласовано.</p>}
    {bids.length > 0 && <><h2>Просят свою цену</h2><BidRows list={bids} d={d} /></>}
    {late.length > 0 && <><h2>Просрочка</h2><div className="scroll"><table className="tb"><tbody>{late.map(({ x, late: n }) => <tr key={x.id}><td>{x.name}<small>{x.city}, {x.contact}</small></td><td className="n"><b className="warn">{rub(n)}</b></td></tr>)}</tbody></table></div></>}
  </>;
}
const ACCESS: [string, string][] = [["", "Все"], ["late", "С просрочкой"], ["не входил", "Не входили"], ["нет доступа", "Без доступа"]];
export function Dealers({ d }: { d: DB }) {
  const go = useRouter(), [q, setQ] = useState(""), [f, setF] = useState(""), low = q.trim().toLowerCase();
  const hit = d.dealers.filter((x) => !low || `${x.name} ${x.inn} ${x.city}`.toLowerCase().includes(low)), is = (x: Dealer, k: string) => !k || (k === "late" ? lateOf(d, x.id) > 0 : x.access === k);
  const row = (x: Dealer) => {
    const late = lateOf(d, x.id);
    return <tr key={x.id}>
      <td><b>{x.name}</b><small>ИНН {x.inn}, {x.city}, {x.contact}</small></td>
      <td>{x.access}{x.access !== "активен" && <small><button type="button" className="link" onClick={() => { update((y) => ({ dealers: y.dealers.map((z) => (z.id === x.id ? { ...z, access: "не входил" as const } : z)) })); say("Доступ создан. В демо письмо не отправляется"); }}>{x.access === "нет доступа" ? "Создать доступ" : "Выслать ещё раз"}</button></small>}</td>
      <td className="n"><b>{rub(debtOf(d, x.id))}</b><small>из {rub(x.limit)}</small>{late > 0 && <small className="warn">просрочено {rub(late)}</small>}</td>
      <td><div className="line"><button type="button" className="btn" onClick={() => { update(() => ({ dealer: x.id })); say(`Цены: ${x.name}`); go.push("/"); }}>Заказ за дилера</button><button type="button" className="btn ghost" onClick={() => { update(() => ({ role: "dealer", dealer: x.id, view: true, chief: false })); go.push("/lk"); }}>Войти как дилер</button></div></td>
    </tr>;
  };
  return <><h1>Мои дилеры</h1>
    <div className="filt"><input type="search" aria-label="Поиск дилера" placeholder="Название, ИНН или город" value={q} onChange={(e) => setQ(e.target.value)} /></div>
    <div className="tabs">{ACCESS.map(([k, t]) => <button type="button" key={k} aria-pressed={f === k} onClick={() => setF(k)}>{t} <small>{hit.filter((x) => is(x, k)).length}</small></button>)}</div>
    <div className="scroll"><table className="tb cards"><thead><tr><th>Дилер</th><th>Доступ</th><th className="n">Долг и лимит</th><th>Действия</th></tr></thead><tbody>{hit.filter((x) => is(x, f)).map(row)}</tbody></table></div></>;
}
export function Ships({ d }: { d: DB }) {
  const all = d.orders.filter((o) => o.shipAt && o.shipAt > Date.now() - 60 * DAY), wait = all.filter((o) => o.carrier && !o.track), sent = all.filter((o) => o.track || !o.carrier);
  const form = (o: Order) => <form className="inl" onSubmit={(e) => { e.preventDefault(); const v = String(new FormData(e.currentTarget).get("t")).trim(); if (!v) return; patch(o.no, () => ({ track: v, status: "road" })); say("Груз в пути, дилер видит трек-номер"); }}><input name="t" maxLength={20} aria-label={`Накладная для заказа ${o.no}`} placeholder="Номер накладной" /><button className="btn">Прикрепить</button></form>;
  const table = (l: Order[]) => <div className="scroll"><table className="tb cards"><thead><tr><th>Отгрузка</th><th>Дилер</th><th>Перевозчик</th><th>Накладная</th></tr></thead><tbody>{l.map((o) => <tr key={o.no}><td><Link href={`/lk/orders/${o.no}`}>№ {o.no}</Link><small>{o.upd}, {day(o.shipAt!)}</small></td><td>{dealerOf(d, o.dealer).name}<small>{o.address}</small></td><td>{o.carrier ?? "Самовывоз"}</td><td>{o.track ?? (o.carrier ? form(o) : "—")}</td></tr>)}</tbody></table></div>;
  return <><h1>Отправки</h1><p className="lead">Отгрузки за 60 дней: {num(all.length)}. Видно, что ушло, а что ещё без накладной.</p><h2>Ждут накладную: {wait.length}</h2>{wait.length ? table(wait) : <p className="box">Все накладные на месте.</p>}<h2>Отправлены: {sent.length}</h2>{table(sent)}</>;
}
export function Requests({ d }: { d: DB }) {
  const mark = (r: Request, state: Request["state"]) => d.requests.map((y) => (y.id === r.id ? { ...y, state } : y));
  const open = (r: Request) => {
    const dealer: Dealer = { id: r.id, name: r.name, inn: r.inn, kpp: "—", city: "Город не указан", type: "b", limit: 0, days: 0, mail: `${r.id}@example.ru`, access: "не входил", contact: r.contact, addr: ["Адрес уточняется"] };
    update((x) => ({ requests: mark(r, "ok"), dealers: [...x.dealers, dealer], people: { ...x.people, [r.id]: [{ name: r.contact, role: "Закупщик", mail: dealer.mail, on: true }] } }));
    say("Дилер добавлен, работает по предоплате");
  };
  return <><h1>Заявки на опт</h1>{!d.requests.length ? <p className="box">Новых заявок нет.</p> : <div className="scroll"><table className="tb cards"><thead><tr><th>Компания</th><th>Контакт</th><th>Решение</th></tr></thead><tbody>{d.requests.map((r) => <tr key={r.id}><td><b>{r.name}</b><small>ИНН {r.inn}, {day(r.at)}</small></td><td>{r.contact}<small>{r.phone}</small></td><td>{r.state === "new" ? <div className="line"><button type="button" className="add" onClick={() => open(r)}>Открыть опт</button><button type="button" className="btn ghost" onClick={() => update(() => ({ requests: mark(r, "no") }))}>Отказать</button></div> : r.state === "ok" ? "Опт открыт" : "Отказано"}</td></tr>)}</tbody></table></div>}</>;
}
export function Apply({ d }: { d: DB }) {
  const mine = d.requests.find((r) => r.id.startsWith("g")), [bad, setBad] = useState("");
  if (mine) return <div className="apply"><h1>Стать дилером</h1><div className="box"><p>Заявка «{mine.name}»: <b>{mine.state === "new" ? "на проверке" : mine.state === "ok" ? "опт открыт" : "отказано"}</b>.</p>{mine.state === "new" && <p className="mute">В демо её решает менеджер: переключите роль вверху и откройте «Заявки на опт».</p>}</div></div>;
  return <div className="apply"><h1>Стать дилером</h1>
    <p className="lead">После проверки откроются оптовые цены, акции, заказ и документы. Данные остаются в вашем браузере, нам они не приходят.</p>
    <form className="box sum" noValidate onSubmit={(e) => {
      e.preventDefault();
      const f = new FormData(e.currentTarget), v = (k: string) => String(f.get(k)).trim();
      if (!v("name") || !v("contact")) return setBad("Укажите компанию и контактное лицо.");
      if (!/^\d{10}(\d{2})?$/.test(v("inn"))) return setBad("ИНН состоит из 10 или 12 цифр.");
      update((x) => ({ requests: [{ id: "g" + Date.now(), name: v("name"), inn: v("inn"), contact: v("contact"), phone: v("phone"), at: Date.now(), state: "new" }, ...x.requests] }));
    }}>
      <label>Компания<input name="name" maxLength={80} defaultValue="ООО «Инструмент у дома»" /></label>
      <label>ИНН<input name="inn" inputMode="numeric" maxLength={12} defaultValue="0000000152" /></label>
      <label>Контактное лицо<input name="contact" maxLength={60} defaultValue="Сергей Демидов" /></label>
      <label>Телефон<input name="phone" maxLength={20} defaultValue="+7 000 000-00-52" /></label>
      {bad && <p className="warn" role="alert">{bad}</p>}<button className="add">Отправить заявку</button>
    </form></div>;
}
