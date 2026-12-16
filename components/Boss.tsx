"use client";
// Согласование внутри компании дилера: закупщик превысил свой лимит на заказ, руководитель подтверждает или возвращает.
import { useState } from "react";
import { bossNo, bossOk, dealerOf, headOf, rub, say, update, type DB, type Order } from "@/lib/demo";

export const asHead = (on: boolean) => { update(() => ({ role: "dealer", view: false, chief: on })); say(on ? "Теперь вы руководитель компании дилера" : "Теперь вы закупщик"); };

export function BossBar({ o, d }: { o: Order; d: DB }) {
  const head = headOf(d, o.dealer), [why, setWhy] = useState(""), [no, setNo] = useState(false);
  if (o.status === "no" && o.boss?.no !== undefined) return <p><b>{head?.name ?? "Руководитель"} не подтверждает заказ.</b> {o.boss.no || "Причина не указана."} Соберите его заново кнопкой «Повторить заказ» и измените корзину.</p>;
  if (o.status !== "boss") return null;
  if (!d.chief) return <>
    <p>Заказ на {rub(o.sum)}, а закупщик может заказать сам до {rub(o.boss!.limit)}. Решает {head?.name ?? "руководитель"}. Поставщик увидит заказ только после подтверждения.</p>
    {!d.view && <><p className="mute">В демо руководителя можно сыграть самому.</p><div className="line"><button type="button" className="add" onClick={() => asHead(true)}>Ответить за руководителя</button></div></>}
  </>;
  return <>
    <p><b>{o.by} просит подтвердить заказ на {rub(o.sum)}.</b> Без вас закупщик может заказать до {rub(o.boss!.limit)}.{o.comment && ` Комментарий: ${o.comment}`}</p>
    {no && <textarea rows={2} maxLength={300} autoFocus aria-label="Почему возвращаете" placeholder="Что изменить: например, убрать перчатки" value={why} onChange={(e) => setWhy(e.target.value)} />}
    <div className="line">{!no && <button type="button" className="add" onClick={() => { bossOk(o.no); say(o.agreed && !o.over ? "Подтверждено, счёт открыт" : "Подтверждено, заказ ушёл поставщику"); }}>Подтвердить заказ</button>}
      <button type="button" className="btn ghost" onClick={() => { if (!no) return setNo(true); bossNo(o.no, why.trim()); say("Заказ вернулся закупщику"); }}>Вернуть закупщику</button>
      {no && <button type="button" className="link" onClick={() => setNo(false)}>Отменить</button>}</div>
  </>;
}

/** Полоса сверху, пока посетитель играет руководителя */
export const HeadStrip = ({ d }: { d: DB }) => <div className="spy"><div>Вы руководитель: {headOf(d)?.name}, {dealerOf(d).name}. <button type="button" onClick={() => asHead(false)}>Вернуться к закупщику</button></div></div>;
