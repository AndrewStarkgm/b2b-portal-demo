"use client";
// Шаблоны заказов: набор товаров с названием, который дилер берёт снова и снова. Цены и акции всегда сегодняшние.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { addLines, buyerMax, canBuy, dealerOf, dropSet, fit, num, place, rub, saveSet, say, setLines, STATUS, word, type DB, type OrderSet } from "@/lib/demo";
import { calc, type Line } from "@/lib/promo";
import { shot } from "./Rows";

/** Кнопка с названием: в корзине и в прошлом заказе */
export function SaveSet({ lines, className = "link" }: { lines: Line[]; className?: string }) {
  const [on, setOn] = useState(false), [name, setName] = useState("");
  if (!on) return <button type="button" className={className} onClick={() => setOn(true)}>Сохранить как шаблон</button>;
  const save = () => { const t = name.trim(); if (!t) return; say(saveSet(t, lines) ? `Шаблон «${t}» обновлён` : `Шаблон «${t}» сохранён`); setOn(false); setName(""); };
  return <span className="saveset"><input autoFocus maxLength={40} aria-label="Название шаблона" placeholder="Например: на неделю" value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); save(); } if (e.key === "Escape") setOn(false); }} /><button type="button" className="btn" disabled={!name.trim()} onClick={save}>Сохранить</button></span>;
}

export function Sets({ d }: { d: DB }) {
  const list = d.sets.filter((x) => x.dealer === d.dealer);
  return <><h1>Шаблоны заказов</h1><p className="lead">Наборы, которые вы берёте регулярно. Заказать можно одним нажатием, цены и акции посчитаем на сегодня.</p>
    {list.length ? <div className="sets">{list.map((x) => <One key={x.id} x={x} d={d} />)}</div> : <p className="box">Шаблонов пока нет. Соберите <Link href="/cart">корзину</Link> или откройте <Link href="/lk/orders">прошлый заказ</Link> и нажмите «Сохранить как шаблон».</p>}</>;
}

function One({ x, d }: { x: OrderSet; d: DB }) {
  const go = useRouter(), [edit, setEdit] = useState(false), me = dealerOf(d), c = calc(x.lines, me.type), buy = canBuy(d), max = buyerMax(d), n = x.lines.length;
  const order = () => { const no = place({ way: "Транспортная компания", address: me.addr[0], comment: "", own: x.name }, x.lines); const boss = max !== null && c.sum > max; say(boss ? "Заказ отправлен руководителю" : `Заказ оформлен: ${STATUS.check.toLowerCase()}`); scrollTo({ top: 0 }); go.push(`/lk/orders/${no}`); };
  return <section className="box set-c" aria-label={`Шаблон ${x.name}`}>
    <div className="set-h"><h2>{x.name}</h2><p className="mute">{n} {word(n, "позиция", "позиции", "позиций")}</p><p className="set-s">{c.sum < c.full && <s className="mute">{rub(c.full)}</s>} <b>{rub(c.sum)}</b></p></div>
    <ul>{x.lines.map((l) => <li key={l.id}><img src={shot(l.img, "s")} alt="" loading="lazy" width={44} height={44} /><div><Link href={`/?q=${l.sku}`}>{l.name}</Link><small>{l.sku}</small></div>
      {edit ? <><Qty l={l} save={(q) => setLines(x.id, x.lines.map((y) => (y.id === l.id ? { ...y, q } : y)))} /><button type="button" className="x" aria-label={`Убрать ${l.sku}`} onClick={() => (n > 1 ? setLines(x.id, x.lines.filter((y) => y.id !== l.id)) : say("Это последний товар, проще удалить весь шаблон"))}>×</button></> : <span>{num(l.q)} шт.</span>}</li>)}</ul>
    {edit ? <div className="line"><button type="button" className="btn" onClick={() => setEdit(false)}>Готово</button><button type="button" className="link" onClick={() => { dropSet(x.id); say(`Шаблон «${x.name}» удалён`); }}>Удалить шаблон</button></div>
      : <><div className="line"><button type="button" className="add" disabled={!buy} onClick={order}>{max !== null && c.sum > max ? "Отправить руководителю" : "Заказать сейчас"}</button><button type="button" className="btn ghost" disabled={!buy} onClick={() => addLines(x.lines)}>В корзину</button>{buy && <button type="button" className="link" onClick={() => setEdit(true)}>Изменить</button>}</div>
        <p className="mute">Доставка транспортной компанией: {me.addr[0]}. Другой адрес или самовывоз выберите в корзине.</p></>}
  </section>;
}
function Qty({ l, save }: { l: Line; save: (q: number) => void }) {
  const [t, setT] = useState(String(l.q)), ok = () => { const q = fit(Number(t), l.pack); setT(String(q)); if (q !== l.q) save(q); };
  return <input className="q" inputMode="numeric" aria-label={`Количество, ${l.sku}`} value={t} onChange={(e) => setT(e.target.value.replace(/\D/g, "").slice(0, 5))} onBlur={ok} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); }} />;
}
