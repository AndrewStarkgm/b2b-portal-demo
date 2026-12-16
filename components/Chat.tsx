"use client";
// Персональный менеджер и чат с ним. Переписка живёт в браузере посетителя; за менеджера отвечает заготовка по данным заказа или сам посетитель.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { chatOf, dealerOf, debtOf, lateOf, MANAGER, ME, num, ordersOf, read, rub, sent, STATUS, unread, update, word, write, type DB, type Msg } from "@/lib/demo";

const TOPICS = ["Когда отгрузка?", "Подберите замену", "Нужна скидка", "Нужны документы", "Перезвоните мне"];
const QUICK = ["Проверю и отвечу в течение часа.", "Отгрузим завтра, накладную пришлю сюда.", "Соберите корзину и нажмите «Запросить свою цену», отвечу сразу."];
const when = (t: number) => { const x = new Date(t), same = x.toDateString() === new Date().toDateString(); return x.toLocaleString("ru-RU", same ? { hour: "2-digit", minute: "2-digit" } : { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" }); };
const Face = () => <span className="face" aria-hidden="true">{MANAGER.name.split(" ").map((x) => x[0]).join("")}</span>;

/** Карточка менеджера: в обзоре кабинета и рядом с чатом */
export function MyManager({ d, chat }: { d: DB; chat?: boolean }) {
  const n = unread(d, d.dealer);
  return <div className="box mgr"><div className="who"><Face /><div><h2>{MANAGER.name}</h2><p className="mute">{MANAGER.post}</p></div></div>
    <p><b>{MANAGER.phone}</b><br />{MANAGER.mail}</p><p className="mute">{MANAGER.hours}<br />{MANAGER.deputy}</p>
    {chat ? <p className="mute">Ведёт ваши заказы, цены и лимит, подбирает замену, следит за отгрузкой.</p> : <Link className="btn" href="/lk/chat">{n ? `Новых сообщений: ${n}` : "Написать менеджеру"}</Link>}</div>;
}

export function Chat({ d, order }: { d: DB; order: string }) {
  const o = ordersOf(d).find((x) => x.no === order);
  return <><h1>Мой менеджер</h1>
    <div className="chatgrid"><Talk d={d} id={d.dealer} order={o?.no} /><MyManager d={d} chat /></div></>;
}

export function Chats({ d, id }: { d: DB; id: string }) {
  const x = d.dealers.find((y) => y.id === id), list = d.dealers.filter((y) => chatOf(d, y.id).length).sort((a, b) => chatOf(d, b.id).at(-1)!.at - chatOf(d, a.id).at(-1)!.at);
  if (x) { const late = lateOf(d, x.id), last = ordersOf(d, x.id)[0]; return <><p className="way"><Link href="/lk/chat">Сообщения</Link></p><h1>{x.name}</h1>
    <div className="chatgrid"><Talk d={d} id={x.id} /><div className="box mgr"><h2>{x.contact}</h2><p className="mute">{x.city}, ИНН {x.inn}</p><dl className="kv"><div><dt>Долг</dt><dd>{rub(debtOf(d, x.id))}</dd></div>{late > 0 && <div><dt>Просрочено</dt><dd className="warn">{rub(late)}</dd></div>}<div><dt>Лимит</dt><dd>{rub(x.limit)}</dd></div></dl>{last && <p><Link href={`/lk/orders/${last.no}`}>Заказ № {last.no}</Link><br /><span className="mute">{STATUS[last.status]}, {rub(last.sum)}</span></p>}</div></div></>; }
  return <><h1>Сообщения</h1><p className="lead">Переписка с дилерами хранится в портале, а не в личном телефоне менеджера. Видно, о каком заказе речь.</p>
    <ul className="talks">{list.map((y) => { const m = chatOf(d, y.id).at(-1)!, n = unread(d, y.id); return <li key={y.id}><Link href={`/lk/chat/${y.id}`}><b>{y.name}</b><small>{when(m.at)}</small><span>{m.from === "manager" ? "Вы: " : ""}{m.text}</span>{n > 0 && <i aria-label={`Новых: ${n}`}>{n}</i>}</Link></li>; })}</ul></>;
}

function Talk({ d, id, order }: { d: DB; id: string; order?: string }) {
  const staff = d.role === "manager", me: Msg["from"] = staff ? "manager" : "dealer", list = chatOf(d, id), n = unread(d, id), box = useRef<HTMLDivElement>(null);
  const [t, setT] = useState(""), [no, setNo] = useState(order ?? ""), last = list.at(-1), orders = ordersOf(d, id).filter(sent).slice(0, 12);
  useEffect(() => { if (n && !d.view) read(id); }, [n, id, d.view]);
  useEffect(() => { box.current?.scrollTo({ top: box.current.scrollHeight }); }, [list.length, id]);
  const go = (text: string) => { if (!text.trim()) return; write(id, text.trim(), no || undefined); setT(""); setNo(""); };
  const typing = !staff && last?.from === "dealer" && Date.now() - last.at < 2000;
  return <section className="box talk" aria-label="Переписка">
    <div className="msgs" ref={box} tabIndex={0} role="log" aria-live="polite">
      {!list.length && <p className="mute">Переписки пока нет. Задайте первый вопрос.</p>}
      {list.map((m, i) => <div key={i} className={"msg" + (m.from === me ? " mine" : "")}><small>{m.who}, {when(m.at)}</small><p>{m.text}</p>{m.order && <Link href={`/lk/orders/${m.order}`}>Заказ № {m.order}</Link>}{m.bid && <Link href={`/lk/bids/${m.bid}`}>Запрос цены № {m.bid}</Link>}</div>)}
      {typing && <p className="mute">{MANAGER.name} печатает…</p>}
    </div>
    {d.view ? <p className="mute">В режиме просмотра писать нельзя.</p> : <form onSubmit={(e) => { e.preventDefault(); go(t); }}>
      <div className="tabs flat">{(staff ? QUICK : TOPICS).map((x) => <button type="button" key={x} onClick={() => go(x)}>{x}</button>)}</div>
      <textarea rows={2} maxLength={500} aria-label="Сообщение" placeholder={staff ? "Ответ дилеру" : "Ваш вопрос"} value={t} onChange={(e) => setT(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && innerWidth > 820) { e.preventDefault(); go(t); } }} />
      <div className="line">{orders.length > 0 && <select aria-label="О каком заказе" value={no} onChange={(e) => setNo(e.target.value)}><option value="">Без заказа</option>{orders.map((o) => <option key={o.no} value={o.no}>Заказ № {o.no}, {STATUS[o.status].toLowerCase()}</option>)}</select>}<button className="btn" disabled={!t.trim()}>Отправить</button></div>
      <p className="mute">{staff ? (ME.includes(id) && <button type="button" className="link" onClick={() => update(() => ({ role: "dealer", dealer: id, view: false, chief: false }))}>Посмотреть глазами дилера</button>) : <>В демо отвечает заготовка, сообщения никуда не уходят. Можно <button type="button" className="link" onClick={() => update(() => ({ role: "manager", dealer: id, view: false, chief: false }))}>ответить самому за менеджера</button>.</>}</p>
    </form>}
  </section>;
}
export const lostText = (rows: { name: string; q: number }[]) => `Не нашёл в каталоге ${num(rows.length)} ${word(rows.length, "позицию", "позиции", "позиций")}, подберите, пожалуйста:\n${rows.map((r) => `${r.name}, ${r.q} шт.`).join("\n")}`;
