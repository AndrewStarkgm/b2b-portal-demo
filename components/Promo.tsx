"use client";
import Link from "next/link";
import { addLines, canBuy, pool, poolLine, rub, typeOf, useDemo } from "@/lib/demo";
import { calc, PROMOS } from "@/lib/promo";
import { Find, Foot, Top } from "./Shell";
import { shot } from "./Rows";
export default function Promo() {
  const d = useDemo(), t = typeOf(d);
  return <><Top find={<Find />} /><main className="page">
    <h1>Акции</h1>
    {!d ? null : t === "r" ? <p className="box">Акции видят только дилеры. <Link href="/lk">Подать заявку на опт</Link></p> : <>
      <p className="lead">Скидки считаются в корзине сами, промокоды не нужны. Товары со сниженной ценой собраны <Link href="/?promo=1">в каталоге</Link>.</p>
      <div className="promos">{PROMOS.map((p) => {
        const ls = p.add.map(([id, q]) => poolLine(id, q)), c = calc(ls, t);
        return <article key={p.id} className="box"><div className="pp">{ls.map((l) => <img key={l.id} src={shot(l.img, "l")} alt="" width={320} height={320} />)}</div><h2>{p.title}</h2><p>{p.text}</p>
          <ul>{ls.map((l) => <li key={l.id}><img src={shot(l.img, "s")} alt="" width={64} height={64} /><div>{pool.find((x) => x.id === l.id)!.name}<small>{l.sku}, {l.q} шт.</small></div></li>)}</ul>
          <div className="line"><p className="pr"><s>{rub(c.full)}</s><b>{rub(c.sum)}</b></p><button type="button" className="add" disabled={!canBuy(d)} onClick={() => addLines(ls)}>В корзину</button></div>
        </article>;
      })}</div></>}
  </main><Foot /></>;
}
