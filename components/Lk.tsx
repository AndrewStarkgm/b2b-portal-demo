"use client";
import Link from "next/link";
import { useState, type CSSProperties, type ReactNode } from "react";
import { addLines, again, canBuy, day, DAY, dealerOf, debtOf, dueSum, flowOf, headOf, lateOf, MANAGER, num, ordersOf, owes, patch, pay, purchases, rub, say, sent, stName, toggleFav, unread, update, useDemo, word, write, type DB, type Order, type Status } from "@/lib/demo";
import { saveOrders, savePrice } from "@/lib/files";
import { Find, Foot, Top } from "./Shell";
import { shot } from "./Rows";
import Doc from "./Doc";
import { hint, Ico, Purse } from "./Home";
import { Chat, Chats, MyManager } from "./Chat";
import { Badge, Cargo, Claim, Docs, OnTheWay } from "./Cargo";
import { SaveSet, Sets } from "./Sets";
import { asHead, BossBar } from "./Boss";
import { BidRows, Bids, OneBid } from "./Bids";
import { Apply, Board, Dealers, Requests, Ships, StaffBar } from "./Staff";

const DEAL: [string, string][] = [["", "Обзор"], ["orders", "Заказы"], ["sets", "Шаблоны заказов"], ["docs", "Документы"], ["bids", "Запросы цены"], ["bought", "Ранее заказанные"], ["fav", "Избранное и сравнение"], ["money", "Взаиморасчёты"], ["price", "Прайс-лист"], ["chat", "Мой менеджер"], ["company", "Компания и доступы"], ["help", "Поддержка дилера"]];
const STAFF: [string, string][] = [["", "Обзор"], ["dealers", "Мои дилеры"], ["orders", "Заказы дилеров"], ["bids", "Запросы цены"], ["chat", "Сообщения"], ["ships", "Отправки"], ["requests", "Заявки на опт"]];

export default function Lk({ path }: { path: string[] }) {
  const d = useDemo(), [a = "", b = "", c = ""] = path;
  if (!d) return <><Top find={<Find />} /><main className="page" /><Foot /></>;
  if (a === "doc" && d.role !== "guest") return <Doc d={d} type={b} id={decodeURIComponent(c)} />;
  if (d.role === "guest") return <><Top find={<Find />} /><main className="page"><Apply d={d} /></main><Foot /></>;
  const staff = d.role === "manager", menu = staff ? STAFF : DEAL, me = dealerOf(d);
  const bids = () => (b ? <OneBid d={d} id={b} /> : <Bids d={d} />);
  const body: Record<string, () => ReactNode> = staff
    ? { "": () => <Board d={d} />, dealers: () => <Dealers d={d} />, orders: () => (b ? <One d={d} no={b} /> : <Orders d={d} list={d.orders.filter(sent)} />), bids, chat: () => <Chats d={d} id={b} />, ships: () => <Ships d={d} />, requests: () => <Requests d={d} /> }
    : { "": () => <Home d={d} />, orders: () => (b ? <One d={d} no={b} /> : <Orders d={d} list={ordersOf(d)} />), bids, sets: () => <Sets d={d} />, docs: () => <Docs d={d} />, chat: () => <Chat key={d.dealer + b} d={d} order={b} />, bought: () => <Bought d={d} />, fav: () => <Fav d={d} />, money: () => <Money d={d} />, price: () => <PriceList d={d} />, company: () => <Company d={d} />, help: () => <Help d={d} /> };
  const badge = (k: string) => (k === "chat" ? (staff ? d.dealers.reduce((s, x) => s + unread(d, x.id), 0) : d.view ? 0 : unread(d, d.dealer)) : k === "bids" ? d.bids.filter((x) => (staff ? x.state === "new" : x.state === "reply" && x.dealer === d.dealer)).length : !staff ? (d.chief && k === "orders" ? ordersOf(d).filter((o) => o.status === "boss").length : 0) : k === "orders" ? d.orders.filter((o) => o.status === "check").length : k === "requests" ? d.requests.filter((r) => r.state === "new").length : 0);
  return (
    <><Top find={<Find />} />
      <main className={"lk" + (a ? " in" : "") + (b ? " deep" : "")}>
        <nav className="menu" aria-label="Кабинет"><p><b>{staff ? MANAGER.name : me.name}</b><small>{staff ? "менеджер поставщика" : `ИНН ${me.inn}`}</small></p><Link className="back" href="/lk">Кабинет</Link>
          {menu.map(([k, t]) => <Link key={k} href={"/lk" + (k && "/" + k)} className={k === a ? "on" : ""} aria-current={k === a ? "page" : undefined}><Ico n={k || "home"} /><span>{t}<small>{hint(d, k)}</small></span>{badge(k) > 0 && <i>{badge(k)}</i>}</Link>)}
        </nav>
        <section className="lkb">{(body[a] ?? (() => <><h1>Такого раздела нет</h1><p className="box"><Link href="/lk">Вернуться в обзор</Link></p></>))()}</section>
      </main><Foot /></>
  );
}

const Pay = ({ o }: { o: Order }) => { const [t, c] = pay(o); return t ? <span className={"pay " + c}>{t}</span> : null; };
export const Tot = ({ items }: { items: [string, ReactNode, string?][] }) => <dl className="tots">{items.map(([t, v, c]) => <div key={t} className={c}><dt>{t}</dt><dd>{v}</dd></div>)}</dl>;
const It = ({ l, note }: { l: { img: string; sku: string; name: string }; note?: string }) => <div className="it"><img src={shot(l.img, "s")} alt="" loading="lazy" width={44} height={44} /><div><Link href={`/?q=${l.sku}`}>{l.name}</Link><small>{l.sku}{note && <b className="warn"> {note}</b>}</small></div></div>;

function Home({ d }: { d: DB }) {
  const list = ordersOf(d), due = purchases(d).due, boss = d.chief ? list.filter((o) => o.status === "boss") : [], bids = d.bids.filter((x) => x.dealer === d.dealer && x.state === "reply");
  return <>
    <h1>Обзор</h1>
    <Purse d={d} />
    {boss.length > 0 && <div className="bidnew"><h2>Ждут вашего подтверждения</h2><OrderRows list={boss} d={d} /></div>}
    {bids.length > 0 && <div className="bidnew"><h2>Менеджер ответил ценой</h2><BidRows list={bids} d={d} /></div>}
    <OnTheWay d={d} />
    <div className="cols">
      <div>
        <h2>Последние заказы</h2>
        <OrderRows list={list.slice(0, 5)} d={d} /><p><Link className="link" href="/lk/orders">Все заказы: {list.length}</Link></p>
      </div>
      <MyManager d={d} />
    </div>
    {due.length > 0 && <><h2>Пора дозаказать</h2><Due d={d} /></>}
  </>;
}
function Ask({ what, text, dealer }: { what: string; text: string; dealer: string }) {
  const [on, setOn] = useState(false), [t, setT] = useState("");
  if (!on) return <button type="button" className="btn ghost" onClick={() => setOn(true)}>{text}</button>;
  return <form className="ask" onSubmit={(e) => { e.preventDefault(); if (!t.trim()) return; write(dealer, `${what}. ${t.trim()}`); say("Отправлено менеджеру, ответ придёт в чат"); setOn(false); setT(""); }}><textarea rows={3} autoFocus maxLength={500} aria-label={what} value={t} onChange={(e) => setT(e.target.value)} /><button className="btn">Отправить</button></form>;
}

const Thumbs = ({ o }: { o: Order }) => { const l = o.lines.filter((x, i, a) => a.findIndex((y) => y.id === x.id) === i); return <span className="ths">{l.slice(0, 4).map((x) => <img key={x.id} src={shot(x.img, "s")} alt="" width={44} height={44} loading="lazy" />)}{l.length > 4 && <i>+{l.length - 4}</i>}</span>; };
export function OrderRows({ list, d }: { list: Order[]; d: DB }) {
  const staff = d.role === "manager";
  return <div className="scroll"><table className="tb orders cards"><thead><tr><th>Заказ</th>{staff && <th>Дилер</th>}<th className="wide">Товары</th><th>Статус</th><th>Оплата</th><th className="n">Сумма</th></tr></thead><tbody>
    {list.map((o) => <tr key={o.no}>
      <td><Link href={`/lk/orders/${o.no}`}><b>№ {o.no}</b></Link><small>{day(o.at)}, {o.src}{o.own && `, ваш ${o.own}`}</small></td>
      {staff && <td>{dealerOf(d, o.dealer).name}</td>}
      <td className="wide"><Thumbs o={o} /></td>
      <td><Badge o={o} />{o.over && o.status === "check" && <small className="warn">сверх лимита</small>}{o.track && o.status === "road" && <small>трек-номер {o.track}</small>}</td>
      <td><Pay o={o} /></td><td className="n"><b>{rub(o.sum)}</b><small>{o.lines.length} поз.</small></td></tr>)}
  </tbody></table></div>;
}
type Tab = Status | "" | "debt";
const TABS: [Tab, string][] = [["", "Все"], ["boss", "Ждут руководителя"], ["check", "На согласовании"], ["ok", "Счёт выставлен"], ["pack", "Сборка"], ["ship", "Отправлены"], ["road", "В пути"], ["done", "Получены"], ["debt", "К оплате"], ["no", "Отменены"]];
function Orders({ d, list }: { d: DB; list: Order[] }) {
  const [st, setSt] = useState<Tab>(""), [days, setDays] = useState(0), [q, setQ] = useState(""), [n, setN] = useState(15), low = q.trim().toLowerCase(), staff = d.role === "manager";
  const has = (o: Order) => [o.no, o.own, o.track ?? "", o.upd ?? "", dealerOf(d, o.dealer).name, ...o.lines.map((l) => l.sku + " " + l.name)].some((x) => x.toLowerCase().includes(low));
  const base = list.filter((o) => (!days || o.at > Date.now() - days * DAY) && (!low || has(o)));
  const is = (o: Order, s: Tab) => !s || (s === "debt" ? owes(o) : o.status === s), vis = base.filter((o) => is(o, st));
  return <>
    <h1>{staff ? "Заказы дилеров" : "Заказы"}</h1>
    <p className="lead">Заказы с сайта, от менеджера и из 1С одним списком. Обмен с 1С в демо показан имитацией.</p>
    <div className="filt"><input type="search" aria-label="Поиск по заказам" placeholder={staff ? "Номер, дилер, артикул, товар" : "Номер, артикул или товар"} value={q} onChange={(e) => setQ(e.target.value)} />
      <select aria-label="Период" value={days} onChange={(e) => setDays(Number(e.target.value))}><option value={0}>За всё время</option><option value={30}>30 дней</option><option value={90}>90 дней</option><option value={365}>Год</option></select>
      <button type="button" className="btn ghost" disabled={!vis.length} onClick={() => saveOrders(vis, d)}>Выгрузить в Excel</button></div>
    <div className="tabs">{TABS.filter(([k]) => k !== "boss" || !staff).map(([k, t]) => <button type="button" key={k} aria-pressed={st === k} onClick={() => setSt(k)}>{t} <small>{base.filter((o) => is(o, k)).length}</small></button>)}</div>
    {vis.length ? <OrderRows list={vis.slice(0, n)} d={d} /> : <p className="box">Таких заказов нет. Измените период или статус.</p>}
    {vis.length > n && <div className="line"><button type="button" className="btn ghost" onClick={() => setN(n + 30)}>Показать ещё</button></div>}
  </>;
}
function One({ d, no }: { d: DB; no: string }) {
  const o = d.orders.find((x) => x.no === no), staff = d.role === "manager";
  if (!o || (!staff && o.dealer !== d.dealer) || ((staff || d.view) && !sent(o))) return <><h1>Заказ не найден</h1><p className="box">Он мог быть оформлен на другую организацию. <Link href="/lk/orders">Все заказы</Link></p></>;
  const flow = flowOf(o), at = flow.indexOf(o.status), open = o.status !== "boss" && o.status !== "check" && o.status !== "no";
  return <>
    <p className="way"><Link href="/lk/orders">Заказы</Link></p>
    <div className="head"><h1>Заказ № {o.no}</h1><p className="tot">от {day(o.at)}, {rub(o.sum)}</p>{canBuy(d) && !staff && o.status !== "boss" && <div className="tools"><button type="button" className="add" onClick={() => again(o.lines)}>Повторить заказ</button><SaveSet lines={o.lines} className="btn ghost" /></div>}</div>
    {staff && <StaffBar o={o} d={d} />}
    {!staff && (o.status === "boss" || o.boss?.no !== undefined) && <div className="box staff"><BossBar o={o} d={d} /></div>}
    {o.status === "no" ? <p className="box">Заказ отменён.</p> : <ol className="steps" style={{ "--n": flow.length } as CSSProperties}>{flow.map((s, i) => <li key={s} className={i < at ? "past" : i === at ? "now" : ""}>{stName(o, s)}<small>{i === 0 ? day(o.at) : i <= at && o.log?.[s] ? day(o.log[s]!) : " "}</small></li>)}</ol>}
    <div className="cols three">
      <div className="box"><h2>Документы</h2>
        {open ? <p><Link href={`/lk/doc/schet/${o.no}`}>Счёт на оплату № {o.no}</Link></p> : <p className="mute">{o.status === "no" ? "По отменённому заказу документов нет." : o.status === "boss" ? "Счёт откроется, когда заказ подтвердит руководитель и согласует менеджер." : "Счёт откроется, когда менеджер согласует заказ."}</p>}
        {o.upd && <p><Link href={`/lk/doc/upd/${o.no}`}>УПД № {o.upd}</Link></p>}{o.track && <p><Link href={`/lk/doc/tn/${o.no}`}>Транспортная накладная</Link></p>}{o.claim && (staff || d.view) && <p><Link href={`/lk/doc/rash/${o.no}`}>Акт о расхождениях</Link></p>}{!staff && !d.view && o.status === "done" && <Claim o={o} />}<p><Pay o={o} /></p></div>
      <Cargo o={o} d={d} />
      <div className="box"><h2>Сведения</h2><p>{dealerOf(d, o.dealer).name}</p><p className="mute">Оформлен: {o.src}{o.by && `, ${o.by}`}<br />{o.boss?.ok && <>Подтвердил руководитель: {o.boss.ok}<br /></>}Номер в 1С (имитация): ЦБ-{o.no.padStart(6, "0")}{o.own && <><br />Ваш номер: {o.own}</>}</p>{o.comment && <p>{o.comment}</p>}{sent(o) && !d.view && <p><Link href={`/lk/chat/${staff ? o.dealer : o.no}`}>{staff ? "Написать дилеру" : "Спросить менеджера об этом заказе"}</Link></p>}</div>
    </div>
    <div className="scroll"><table className="tb cards goods"><thead><tr><th>Товар</th><th className="n">Цена</th><th className="n">Кол-во</th><th className="n">Сумма</th></tr></thead><tbody>
      {o.lines.map((l, i) => <tr key={i}><td><It l={l} note={l.note} /></td><td className="n">{rub(l.price)}</td><td className="n">{num(l.q)}</td><td className="n">{rub(l.q * l.price)}</td></tr>)}
    </tbody></table></div>
  </>;
}

function Due({ d }: { d: DB }) {
  const { due } = purchases(d), ok = canBuy(d);
  return <div className="due"><ul>{due.slice(0, 6).map((x) => <li key={x.l.id} className="box"><img src={shot(x.l.img, "s")} alt="" width={64} height={64} /><div>{x.l.name}<small>Обычно раз в {x.gap} дн., прошло {x.since}</small></div><button type="button" className="btn ghost" disabled={!ok} onClick={() => addLines([{ ...x.l, q: x.lastQ }])}>Взять {x.lastQ} шт.</button></li>)}</ul>
    <button type="button" className="add" disabled={!ok} onClick={() => addLines(due.map((x) => ({ ...x.l, q: x.lastQ })))}>Взять всё: {due.length}</button></div>;
}
function Bought({ d }: { d: DB }) {
  const { all, due } = purchases(d), [q, setQ] = useState(""), [sel, setSel] = useState<number[]>([]), low = q.trim().toLowerCase();
  const vis = all.filter((x) => (x.l.sku + " " + x.l.name).toLowerCase().includes(low)), now = new Date();
  const same = (t: number | undefined, m: Date) => { const x = t ? new Date(t) : null; return !!x && x.getMonth() === m.getMonth() && x.getFullYear() === m.getFullYear(); };
  const months = Array.from({ length: 12 }, (_, i) => new Date(now.getFullYear(), now.getMonth() - 11 + i, 1)).map((m) => ({ m, sum: ordersOf(d).reduce((s, o) => s + (same(o.shipAt, m) ? o.sum : 0), 0) }));
  const max = Math.max(1, ...months.map((x) => x.sum)), allOn = vis.length > 0 && vis.every((x) => sel.includes(x.l.id));
  return <>
    <h1>Ранее заказанные товары</h1>
    <p className="lead">Считаем по отгрузкам, а не по заявкам: {num(all.length)} {word(all.length, "товар", "товара", "товаров")}, за 12 месяцев на {rub(months.reduce((s, x) => s + x.sum, 0))}.</p>
    <figure className="chart"><figcaption>Отгрузки по месяцам, тыс. ₽</figcaption><div>{months.map(({ m, sum }) => <div key={m.getTime()} title={`${m.toLocaleDateString("ru-RU", { month: "long", year: "numeric" })}: ${rub(sum)}`}><span>{sum ? Math.round(sum / 1000) : ""}</span><i style={{ height: `${(sum / max) * 130}px` }} /><small>{m.toLocaleDateString("ru-RU", { month: "short" }).replace(".", "")}</small></div>)}</div></figure>
    {due.length > 0 && <><h2>Пора дозаказать</h2><p className="mute gap">Берёте регулярно, но с прошлой отгрузки прошло больше обычного.</p><Due d={d} /></>}
    <h2>Все товары</h2>
    <div className="filt"><input type="search" aria-label="Поиск по купленным" placeholder="Артикул или название" value={q} onChange={(e) => setQ(e.target.value)} /><button type="button" className="add" disabled={!sel.length || !canBuy(d)} onClick={() => { if (addLines(all.filter((x) => sel.includes(x.l.id)).map((x) => ({ ...x.l, q: x.lastQ })))) setSel([]); }}>В корзину выбранные: {sel.length}</button></div>
    <div className="scroll"><table className="tb cards pickt"><thead><tr><th><input type="checkbox" aria-label="Выбрать все" checked={allOn} onChange={() => setSel(allOn ? [] : vis.map((x) => x.l.id))} /></th><th>Товар</th><th>Последний раз</th><th className="n">Всего, шт.</th><th className="n">На сумму</th></tr></thead><tbody>
      {vis.map((x) => <tr key={x.l.id}><td><input type="checkbox" aria-label={`Выбрать ${x.l.sku}`} checked={sel.includes(x.l.id)} onChange={() => setSel(sel.includes(x.l.id) ? sel.filter((i) => i !== x.l.id) : [...sel, x.l.id])} /></td><td><It l={x.l} /></td><td>{day(x.last)}<small>{x.lastQ} шт.</small></td><td className="n">{num(x.q)}</td><td className="n">{rub(x.sum)}</td></tr>)}
    </tbody></table></div>
  </>;
}

function Fav({ d }: { d: DB }) {
  const [cmp, setCmp] = useState(false), [spec, setSpec] = useState<Record<number, [string, string][]>>({}), t = dealerOf(d).type, four = d.fav.slice(0, 4);
  async function compare() {
    setCmp(true);
    try { const { specs } = await import("@/lib/specs"); setSpec(Object.fromEntries(await Promise.all(four.map(async (l) => [l.id, await specs(l.sku)])))); } catch { say("Характеристики не загрузились, попробуйте ещё раз"); }
  }
  const keys = [...new Set(four.flatMap((l) => (spec[l.id] ?? []).map(([k]) => k)))];
  return <>
    <h1>Избранное и сравнение</h1>
    {!d.fav.length ? <p className="box">Пока пусто. Отметьте товары галочками в <Link href="/">каталоге</Link> и нажмите «В избранное».</p> : <>
      <div className="line"><button type="button" className="add" disabled={!canBuy(d)} onClick={() => addLines(d.fav)}>Всё в корзину</button>{d.fav.length > 1 && <button type="button" className="btn ghost" onClick={() => (cmp ? setCmp(false) : compare())}>{cmp ? "Показать списком" : `Сравнить${d.fav.length > 4 ? " первые 4" : ""}`}</button>}</div>
      {cmp
        ? <div className="scroll"><table className="tb cmp"><thead><tr><th />{four.map((l) => <th key={l.id}><img src={shot(l.img, "s")} alt="" width={96} height={96} />{l.name}</th>)}</tr></thead><tbody><tr><td>Ваша цена</td>{four.map((l) => <td key={l.id}><b>{rub(l[t])}</b></td>)}</tr>{keys.map((k) => { const v = four.map((l) => spec[l.id]?.find(([x]) => x === k)?.[1] ?? "—"); return <tr key={k} className={new Set(v).size > 1 ? "diff" : ""}><td>{k}</td>{v.map((x, i) => <td key={i}>{x}</td>)}</tr>; })}</tbody></table></div>
        : <div className="scroll"><table className="tb cards"><tbody>{d.fav.map((l) => <tr key={l.id}><td><It l={l} /></td><td className="n"><b>{rub(l[t])}</b></td><td className="n"><button type="button" className="btn ghost" disabled={!canBuy(d)} onClick={() => addLines([l])}>В корзину</button></td><td><button type="button" className="link" onClick={() => toggleFav([l])}>Убрать</button></td></tr>)}</tbody></table></div>}
    </>}
  </>;
}
function Money({ d }: { d: DB }) {
  const me = dealerOf(d), debt = debtOf(d), late = lateOf(d), list = ordersOf(d).filter((o) => o.upd), open = list.filter(owes).sort((a, b) => a.due! - b.due!);
  return <>
    <h1>Взаиморасчёты</h1>
    <Tot items={[["Лимит", rub(me.limit)], ["Долг", rub(debt)], ["Просрочено", rub(late), late ? "bad" : ""], ["Свободно", rub(Math.max(0, me.limit - debt))]]} />
    <p className="lead">Отсрочка {me.days} дней от отгрузки. Долг равен сумме неоплаченных УПД.</p>
    <div className="line"><Link className="btn" href="/lk/doc/akt/90">Акт сверки за 90 дней</Link><Link className="btn ghost" href="/lk/doc/akt/365">За год</Link></div>
    <h2>Ждут оплаты: {open.length}</h2><Upds list={open} />
    <h2>Оплаченные</h2><Upds list={list.filter((o) => !owes(o))} />
  </>;
}
const Upds = ({ list }: { list: Order[] }) => !list.length ? <p className="box">Таких документов нет.</p> : <div className="scroll"><table className="tb cards"><thead><tr><th>УПД</th><th>Заказ</th><th>Оплата</th><th className="n">Сумма</th></tr></thead><tbody>{list.map((o) => <tr key={o.no}><td><Link href={`/lk/doc/upd/${o.no}`}>{o.upd}</Link><small>{day(o.shipAt!)}</small></td><td><Link href={`/lk/orders/${o.no}`}>№ {o.no}</Link></td><td><Pay o={o} /></td><td className="n"><b>{rub(dueSum(o))}</b></td></tr>)}</tbody></table></div>;

function PriceList({ d }: { d: DB }) {
  const [busy, setBusy] = useState(false);
  return <><h1>Прайс-лист</h1>
    <div className="box price-box"><p>Excel с вашими ценами: лист на каждый раздел, розничная цена и выгода, наличие, листы «Вы покупали» и «Акции».</p>
      <p>Впишите количество в жёлтый столбец на любых листах и <Link href="/cart#list">загрузите файл в корзину</Link>. Сумма посчитается прямо в Excel.</p>
      <button type="button" className="add" disabled={busy} onClick={async () => { setBusy(true); try { await savePrice(d); } catch { say("Не удалось собрать прайс, попробуйте ещё раз"); } setBusy(false); }}>{busy ? "Собираем…" : "Скачать прайс-лист"}</button></div></>;
}
function Company({ d }: { d: DB }) {
  const me = dealerOf(d), ro = d.view, head = headOf(d), own = !ro && (d.chief || !head), list = d.people[me.id] ?? [], setP = (p: typeof list) => update((x) => ({ people: { ...x.people, [me.id]: p } }));
  return <><h1>Компания и доступы</h1>
    <div className="cols half">
      <div className="box"><h2>Реквизиты</h2><dl className="kv">{[["Название", me.name], ["ИНН", me.inn], ["КПП", me.kpp], ["Город", me.city], ["Отсрочка", `${me.days} дней`]].map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl><p className="mute">Реквизиты приходят из 1С, в демо это имитация.</p>{!ro && <Ask what="Изменить реквизиты" text="Попросить изменить" dealer={me.id} />}</div>
      <div className="box"><h2>Адреса доставки</h2><ul className="plain">{me.addr.map((a) => <li key={a}>{a}</li>)}</ul>
        {!ro && <form className="inl" onSubmit={(e) => { e.preventDefault(); const f = e.currentTarget, v = String(new FormData(f).get("a")).trim(); if (!v || me.addr.includes(v)) return; update((x) => ({ dealers: x.dealers.map((y) => (y.id === me.id ? { ...y, addr: [...y.addr, v] } : y)) })); f.reset(); say("Адрес добавлен, он уже в оформлении"); }}><input name="a" maxLength={120} aria-label="Новый адрес" placeholder="Город, улица, дом" /><button className="btn">Добавить</button></form>}</div>
    </div>
    <h2>Сотрудники</h2>
    <p className="mute gap">Заказ больше лимита закупщика сначала подтверждает руководитель. Только после этого его видит поставщик.</p>
    {!own && !ro && <div className="line"><span>Лимиты и доступы меняет {head!.name}.</span><button type="button" className="btn ghost" onClick={() => asHead(true)}>Войти как руководитель</button></div>}
    <div className="scroll"><table className="tb cards"><thead><tr><th>Сотрудник</th><th>Что может</th><th>Заказ без подтверждения, ₽</th><th>Доступ</th></tr></thead><tbody>{list.map((p, i) => <tr key={p.mail}><td>{p.name}<small>{p.mail}</small></td><td>{p.role}</td><td>{!p.role.startsWith("Закупщик") ? "—" : own ? <Max key={p.limit} v={p.limit ?? 0} name={p.name} save={(v) => { setP(list.map((x, k) => (k === i ? { ...x, limit: v } : x))); say(`${p.name} заказывает сам до ${rub(v)}`); }} /> : p.limit === undefined ? "без ограничения" : `до ${num(p.limit)}`}{p.role.startsWith("Закупщик") && <small className="m-only">₽ за заказ без подтверждения</small>}</td><td><label className="sw-l"><input type="checkbox" disabled={!own || i === 0 || p === head} checked={p.on} onChange={() => setP(list.map((x, k) => (k === i ? { ...x, on: !x.on } : x)))} />{p.on ? "открыт" : "закрыт"}</label></td></tr>)}</tbody></table></div>
    {own && <form className="inl" onSubmit={(e) => { e.preventDefault(); const f = e.currentTarget, v = new FormData(f), name = String(v.get("n")).trim(); if (!name) return; setP([...list, { name, role: String(v.get("r")), mail: `user${list.length + 1}-${me.id}@example.ru`, on: true, ...(v.get("r") === "Закупщик" ? { limit: 50000 } : {}) }]); f.reset(); say("Сотрудник добавлен. Писем демо не отправляет"); }}><input name="n" maxLength={60} aria-label="Имя сотрудника" placeholder="Имя сотрудника" /><select name="r" aria-label="Роль"><option>Закупщик</option><option>Бухгалтер, только документы</option><option>Руководитель, подтверждает заказы</option></select><button className="btn">Добавить</button></form>}
  </>;
}
function Max({ v, name, save }: { v: number; name: string; save: (v: number) => void }) {
  const [t, setT] = useState(String(v)), ok = () => { const n = Number(t); if (t && n !== v) save(n); else setT(String(v)); };
  return <input className="q max" inputMode="numeric" aria-label={`Лимит на заказ, ${name}`} value={t} onChange={(e) => setT(e.target.value.replace(/\D/g, "").slice(0, 8))} onBlur={ok} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />;
}
const MAT: [string, string][] = [["Фото и описания для вашего сайта", "Выгрузка по выбранным маркам: фото, характеристики, штрихкоды"], ["Ценники и вывеска", "Макеты для печати и оформление витрины"], ["Каталоги и стенды в магазин", "Бумажные каталоги, стойки, образцы"], ["Обучение продавцов", "Занятие по новинкам, онлайн или у вас"], ["Гарантия и возврат", "Примем обращение по браку и подскажем сервис"]];
const Help = ({ d }: { d: DB }) => <><h1>Поддержка дилера</h1><p className="lead">Материалы и помощь от поставщика. Заявка попадёт в чат с вашим менеджером. В демо она остаётся в вашем браузере.</p><div className="mats">{MAT.map(([t, x]) => <div className="box" key={t}><h2>{t}</h2><p>{x}</p>{!d.view && <Ask what={t} text="Запросить" dealer={d.dealer} />}</div>)}</div></>;
