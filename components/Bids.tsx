"use client";
// Запрос своей цены: дилер просит скидку на корзину, менеджер отвечает ценой, дилер одним нажатием делает заказ.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { answer, askBid, bidSum, canBuy, day, dealerOf, MANAGER, ME, num, rub, say, takeBid, update, type Bid, type DB, type Order } from "@/lib/demo";
import { shot } from "./Rows";

export const BID_FROM = 30000;
const OFFS = [3, 5, 7, 10];
const STATE: Record<Bid["state"], [string, string]> = { new: ["Ждёт ответа", "check"], reply: ["Есть цена", "ok"], used: ["Оформлен заказ", "done"], no: ["Отказ", "no"] };
const total = (b: Bid) => bidSum(b.lines, b.prices);
const was = (b: Bid) => bidSum(b.lines);
const cut = (a: number, b: number) => (a ? Math.round((1 - b / a) * 1000) / 10 : 0);

/** Форма в корзине. Условия доставки берём оттуда же, чтобы потом не спрашивать второй раз */
export function AskPrice({ sum, terms }: { sum: number; terms: Pick<Order, "way" | "address" | "comment" | "own"> }) {
  const go = useRouter(), [on, setOn] = useState(false), [off, setOff] = useState(5), [note, setNote] = useState("");
  if (sum < BID_FROM) return <p className="mute">Свою цену можно запросить для заказа от {rub(BID_FROM)}.</p>;
  if (!on) return <button type="button" className="btn ghost" onClick={() => setOn(true)}>Запросить свою цену</button>;
  return <div className="bidask">
    <b>Какую скидку просите?</b>
    <div className="tabs" role="group" aria-label="Скидка">{OFFS.map((x) => <button type="button" key={x} aria-pressed={off === x} onClick={() => setOff(x)}>{x}%</button>)}</div>
    <textarea rows={2} maxLength={300} aria-label="Почему просите скидку" placeholder="Например: берём на объект, дальше каждый месяц" value={note} onChange={(e) => setNote(e.target.value)} />
    <p className="mute">К уже действующим акциям скидка не прибавится.</p>
    <div className="line"><button type="button" className="btn" onClick={() => { const id = askBid(off, note.trim(), terms); say("Запрос у менеджера, корзина сохранена в нём"); scrollTo({ top: 0 }); go.push(`/lk/bids/${id}`); }}>Отправить запрос</button><button type="button" className="link" onClick={() => setOn(false)}>Не нужно</button></div>
  </div>;
}

export function BidRows({ list, d }: { list: Bid[]; d: DB }) {
  return <div className="scroll"><table className="tb cards"><thead><tr><th>Запрос</th>{d.role === "manager" && <th>Дилер</th>}<th>Ответ</th><th className="n">Было</th><th className="n">Стало</th></tr></thead><tbody>
    {list.map((b) => <tr key={b.id}><td><Link href={`/lk/bids/${b.id}`}><b>Запрос № {b.id}</b></Link><small>{day(b.at)}, просят −{b.off}%, {b.lines.length} поз.</small></td>
      {d.role === "manager" && <td>{dealerOf(d, b.dealer).name}</td>}
      <td><span className={"badge " + STATE[b.state][1]}>{STATE[b.state][0]}</span></td><td className="n">{rub(was(b))}</td><td className="n">{b.prices ? <b>{rub(total(b))}</b> : "—"}</td></tr>)}
  </tbody></table></div>;
}

export function Bids({ d }: { d: DB }) {
  const staff = d.role === "manager", list = d.bids.filter((b) => staff || b.dealer === d.dealer);
  return <><h1>Запросы цены</h1>
    <p className="lead">{staff ? "Дилеры просят скидку на большой заказ. Ответьте ценой, и дилер сам превратит её в заказ." : "Просите скидку на большой заказ прямо из корзины. Менеджер ответит ценой, останется нажать «Заказать по этой цене»."}</p>
    {list.length ? <BidRows list={list} d={d} /> : <p className="box">Запросов пока нет. Соберите <Link href="/cart">корзину</Link> от {rub(BID_FROM)} и нажмите «Запросить свою цену».</p>}</>;
}

export function OneBid({ d, id }: { d: DB; id: string }) {
  const b = d.bids.find((x) => x.id === id), staff = d.role === "manager";
  if (!b || (!staff && b.dealer !== d.dealer)) return <><h1>Запрос не найден</h1><p className="box">Он мог быть отправлен от другой организации. <Link href="/lk/bids">Все запросы</Link></p></>;
  return <>
    <p className="way"><Link href="/lk/bids">Запросы цены</Link></p>
    <div className="head"><h1>Запрос цены № {b.id}</h1><p className="tot">от {day(b.at)}, просят −{b.off}%</p></div>
    {b.note && <p className="box quote"><span className="mute">{dealerOf(d, b.dealer).contact}, {dealerOf(d, b.dealer).name}</span>{b.note}</p>}
    {staff && b.state === "new" ? <Reply key={b.id} b={b} /> : <Read d={d} b={b} />}
  </>;
}

/** Менеджер: общая скидка или своя цена на каждую строку */
function Reply({ b }: { b: Bid }) {
  const at = (off: number) => b.lines.map((l) => (l.note ? l.price : Math.max(1, Math.round(l.price * (1 - off / 100)))));
  const [v, setV] = useState(() => at(b.off).map(String)), [text, setText] = useState("");
  const prices = v.map((x, i) => Math.min(b.lines[i].price, Number(x) || b.lines[i].price)), sum = bidSum(b.lines, prices), full = was(b);
  return <>
    <div className="line"><span>Скидка на всё:</span><div className="tabs flat">{OFFS.map((x) => <button type="button" key={x} aria-pressed={at(x).join() === prices.join()} onClick={() => setV(at(x).map(String))}>{x}%</button>)}</div><span className="mute">Любую цену ниже можно поправить.</span></div>
    <div className="scroll"><table className="tb cards goods"><thead><tr><th>Товар</th><th className="n">Кол-во</th><th className="n">Цена дилера</th><th className="n">Ваша цена, ₽</th><th className="n">Сумма</th></tr></thead><tbody>
      {b.lines.map((l, i) => <tr key={i}><td><Good l={l} /></td><td className="n">{num(l.q)} шт.</td><td className="n">{rub(l.price)}</td>
        <td className="n">{l.note ? <small>по акции</small> : <input className="q" inputMode="numeric" aria-label={`Цена, ${l.sku}`} value={v[i]} onChange={(e) => setV(v.map((x, k) => (k === i ? e.target.value.replace(/\D/g, "").slice(0, 7) : x)))} onBlur={() => setV(prices.map(String))} />}</td>
        <td className="n">{rub(l.q * prices[i])}</td></tr>)}
    </tbody></table></div>
    <div className="box bidgo"><p>Было {rub(full)}, станет<b>{rub(sum)}</b><span className="mute">скидка {rub(full - sum)}, это {num(cut(full, sum))}%</span></p>
      <textarea rows={2} maxLength={300} aria-label="Ответ дилеру" placeholder="Ответ дилеру, необязательно" value={text} onChange={(e) => setText(e.target.value)} />
      <div className="line"><button type="button" className="add" onClick={() => { answer(b.id, prices, text.trim()); say("Цена отправлена дилеру, действует 3 дня"); scrollTo({ top: 0 }); }}>Отправить цену</button><button type="button" className="btn ghost" onClick={() => { answer(b.id, null, text.trim()); say("Дилер увидит отказ"); scrollTo({ top: 0 }); }}>Отказать</button></div></div>
  </>;
}

function Read({ d, b }: { d: DB; b: Bid }) {
  const go = useRouter(), staff = d.role === "manager", mine = ME.includes(b.dealer), full = was(b), sum = total(b);
  // одного посетителя хватает на обе роли: переключаем, не теряя запрос
  const as = (role: "dealer" | "manager") => { update(() => ({ role, dealer: b.dealer, chief: false, view: role === "dealer" && !mine })); scrollTo({ top: 0 }); say(role === "manager" ? "Теперь вы менеджер поставщика" : "Теперь вы дилер"); };
  return <>
    <div className="box bidgo">
      {b.state === "new" && <><p><b>Запрос у менеджера</b>{MANAGER.name} увидит корзину, вашу просьбу и предложит цену.</p>{!d.view && <><p className="mute">В демо менеджера можно сыграть самому.</p><div className="line"><button type="button" className="btn" onClick={() => as("manager")}>Ответить за менеджера</button></div></>}</>}
      {b.state === "no" && <p><b>По этому заказу скидку не дали</b>{b.text || "Обычная цена дилера остаётся."}</p>}
      {b.prices && <><p>{b.state === "used" ? "Заказ оформлен на" : "Менеджер предлагает"}<b>{rub(sum)}</b><span className="mute">вместо {rub(full)}, дешевле на {rub(full - sum)}{b.state === "reply" ? `. Цена действует до ${day(b.until!)}` : ""}</span></p>{b.text && <p className="quote"><span className="mute">{MANAGER.name}</span>{b.text}</p>}</>}
      {b.state === "reply" && (staff ? <div className="line"><button type="button" className="btn" onClick={() => as("dealer")}>Посмотреть глазами дилера</button></div>
        : canBuy(d) && <div className="line"><button type="button" className="add" onClick={() => { const o = takeBid(b.id); if (!o) return; say(o.status === "boss" ? "Цена принята, заказ подтвердит руководитель" : o.over ? "Заказ отправлен: он выше лимита, решит менеджер" : "Заказ оформлен, счёт открыт"); scrollTo({ top: 0 }); go.push(`/lk/orders/${o.no}`); }}>Заказать по этой цене</button></div>)}
      {b.order && <p><Link href={`/lk/orders/${b.order}`}>Заказ № {b.order}</Link></p>}
    </div>
    <div className="scroll"><table className="tb cards goods"><thead><tr><th>Товар</th><th className="n">Кол-во</th><th className="n">Цена</th><th className="n">Сумма</th></tr></thead><tbody>
      {b.lines.map((l, i) => { const p = b.prices?.[i] ?? l.price; return <tr key={i}><td><Good l={l} /></td><td className="n">{num(l.q)} шт.</td><td className="n">{p < l.price && <s className="mute">{rub(l.price)}</s>} {rub(p)}</td><td className="n">{rub(l.q * p)}</td></tr>; })}
    </tbody></table></div>
  </>;
}
const Good = ({ l }: { l: Bid["lines"][number] }) => <div className="it"><img src={shot(l.img, "s")} alt="" loading="lazy" width={44} height={44} /><div><Link href={`/?q=${l.sku}`}>{l.name}</Link><small>{l.sku}{l.note && <b className="warn"> {l.note}</b>}</small></div></div>;
