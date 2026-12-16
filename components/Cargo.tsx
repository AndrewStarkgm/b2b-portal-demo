"use client";
// Доставка и бумаги дилера: сборка, отправка, путь груза по накладной, все документы одним списком, акт о расхождениях.
import Link from "next/link";
import { useState } from "react";
import { claim, cargoOf, day, num, ordersOf, patch, rub, say, stName, word, type DB, type Order } from "@/lib/demo";

const time = (t: number) => new Date(t).toLocaleString("ru-RU", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
export const Badge = ({ o }: { o: Order }) => <span className={"badge " + o.status}>{stName(o)}</span>;
export const Track = ({ n }: { n: string }) => <span className="trk"><b>{n}</b> <button type="button" className="link" onClick={() => navigator.clipboard?.writeText(n).then(() => say("Номер скопирован"), () => say("Браузер не дал скопировать"))}>Скопировать</button></span>;

/** Блок «Доставка» в заказе */
export function Cargo({ o, d }: { o: Order; d: DB }) {
  const me = d.role === "dealer" && !d.view, { from, to, eta, events } = cargoOf(o, d), self = o.way === "Самовывоз";
  return <div className="box cargo"><h2>Доставка</h2><p>{o.way}</p><p className="mute">{o.address}</p>
    {o.status === "pack" && <p>Собираем на складе, {num(o.lines.length)} {word(o.lines.length, "позиция", "позиции", "позиций")}.</p>}
    {o.carrier && <p>{o.carrier}<br />{o.track ? <>Трек-номер <Track n={o.track} /></> : <span className="mute">Груз у перевозчика, трек-номер появится здесь.</span>}</p>}
    {o.track && <><p className="mute">{from} → {to}{o.status !== "done" && <>, ждём {day(eta)}</>}</p><ol className="route">{events.map((e) => <li key={e.text}><small>{time(e.at)}</small>{e.text}</li>)}</ol></>}
    {(o.status === "ship" || o.status === "road") && me && <button type="button" className="btn ghost" onClick={() => { patch(o.no, () => ({ status: "done" })); say("Отметили получение"); }}>{self ? "Забрали груз" : "Груз получен"}</button>}</div>;
}

/** Обзор: что собирается и едет прямо сейчас */
export function OnTheWay({ d }: { d: DB }) {
  const list = ordersOf(d).filter((o) => o.status === "pack" || o.status === "ship" || o.status === "road");
  if (!list.length) return null;
  return <><h2>Сборка и доставка</h2><ul className="going">{list.slice(0, 6).map((o) => { const c = cargoOf(o, d); return <li key={o.no} className="box"><div><Link href={`/lk/orders/${o.no}`}><b>№ {o.no}</b></Link><Badge o={o} /></div>
    <p>{o.status === "pack" ? "Собираем на складе" : !o.carrier ? "Можно забирать со склада" : o.track ? c.events.at(-1)!.text : "Передали перевозчику, ждём трек-номер"}</p>
    <p className="mute">{o.track ? <>{o.carrier}<br />Трек-номер <Track n={o.track} /><br />Ждём {day(c.eta)}</> : <>{o.carrier ?? o.way}, {rub(o.sum)}</>}</p></li>; })}</ul></>;
}

type Row = { at: number; kind: string; name: string; href: string; o: Order };
const KINDS = ["Все", "Счета", "УПД", "Накладные", "Акты"];
export function Docs({ d }: { d: DB }) {
  const [k, setK] = useState("Все"), [q, setQ] = useState(""), [n, setN] = useState(20), low = q.trim().toLowerCase();
  const all = ordersOf(d).flatMap((o): Row[] => [
    ...(o.log?.ok ? [{ at: o.log.ok, kind: "Счета", name: `Счёт на оплату № ${o.no}`, href: `schet/${o.no}`, o }] : []),
    ...(o.upd ? [{ at: o.shipAt!, kind: "УПД", name: `УПД № ${o.upd}`, href: `upd/${o.no}`, o }] : []),
    ...(o.track ? [{ at: o.shipAt!, kind: "Накладные", name: `Транспортная накладная № ${o.track}`, href: `tn/${o.no}`, o }] : []),
    ...(o.claim ? [{ at: o.claim.at, kind: "Акты", name: `Акт о расхождениях к заказу № ${o.no}`, href: `rash/${o.no}`, o }] : []),
  ]).sort((a, b) => b.at - a.at).filter((r) => !low || `${r.name} ${r.o.no} ${r.o.own}`.toLowerCase().includes(low));
  const vis = all.filter((r) => k === "Все" || r.kind === k);
  return <><h1>Документы</h1><p className="lead">Счета, УПД, транспортные накладные и акты по всем заказам. На рабочем портале они приходят из 1С, здесь это имитация.</p>
    <div className="line"><Link className="btn" href="/lk/doc/akt/90">Акт сверки за 90 дней</Link><Link className="btn ghost" href="/lk/doc/akt/365">Акт сверки за год</Link></div>
    <div className="filt"><input type="search" aria-label="Поиск по документам" placeholder="Номер документа, заказа или накладной" value={q} onChange={(e) => setQ(e.target.value)} /></div>
    <div className="tabs">{KINDS.map((x) => <button type="button" key={x} aria-pressed={k === x} onClick={() => { setK(x); setN(20); }}>{x} <small>{x === "Все" ? all.length : all.filter((r) => r.kind === x).length}</small></button>)}</div>
    {vis.length ? <div className="scroll"><table className="tb cards docs"><thead><tr><th>Документ</th><th>Дата</th><th>Заказ</th><th className="n">Сумма</th></tr></thead><tbody>{vis.slice(0, n).map((r) => <tr key={r.href}><td><Link href={`/lk/doc/${r.href}`}>{r.name}</Link></td><td>{day(r.at)}</td><td><Link href={`/lk/orders/${r.o.no}`}>№ {r.o.no}</Link></td><td className="n">{r.kind === "Счета" || r.kind === "УПД" ? rub(r.o.sum) : "—"}</td></tr>)}</tbody></table></div>
      : <p className="box">{k === "Акты" ? "Актов о расхождениях нет. Если в грузе чего-то не хватает, откройте полученный заказ и нажмите «Заявить расхождение»." : "Таких документов нет."}</p>}
    {vis.length > n && <div className="line"><button type="button" className="btn ghost" onClick={() => setN(n + 30)}>Показать ещё</button></div>}</>;
}

/** Недостача, брак или пересорт в полученном заказе */
export function Claim({ o }: { o: Order }) {
  const [on, setOn] = useState(false), [i, setI] = useState(0), [q, setQ] = useState("1"), [kind, setKind] = useState("Недостача");
  if (o.claim) return <p><Link href={`/lk/doc/rash/${o.no}`}>Акт о расхождениях</Link><br /><span className="mute">{o.claim.ok ? "Менеджер принял, долг уменьшили" : "Ждёт ответа менеджера"}</span></p>;
  if (!on) return <p><button type="button" className="link" onClick={() => setOn(true)}>Заявить расхождение</button></p>;
  return <form className="ask" onSubmit={(e) => { e.preventDefault(); claim(o.no, i, Math.min(o.lines[i].q, Math.max(1, Number(q) || 1)), kind); setOn(false); say("Акт составлен и отправлен менеджеру"); }}>
    <select aria-label="Что не так" value={kind} onChange={(e) => setKind(e.target.value)}>{["Недостача", "Брак", "Пересорт"].map((x) => <option key={x}>{x}</option>)}</select>
    <select aria-label="Товар" value={i} onChange={(e) => setI(Number(e.target.value))}>{o.lines.map((l, k) => <option key={k} value={k}>{l.name}</option>)}</select>
    <label className="sw-l">Сколько, шт.<input className="q" inputMode="numeric" aria-label="Сколько штук" value={q} onChange={(e) => setQ(e.target.value.replace(/\D/g, "").slice(0, 5))} /></label>
    <button className="btn">Составить акт</button></form>;
}
