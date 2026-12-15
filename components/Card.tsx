"use client";
import { useEffect, useState } from "react";
import { Buy, gain, priceOf, rub, shot, Stock } from "./Rows";
import { BRANDS, CATS, COLORS, LIGHTS, SIZES_, SUBS } from "@/lib/dict.mjs";
import { EMPTY, type Item, type Multi, type State } from "@/lib/state";
import { PROMOS } from "@/lib/promo";
import { addLines, poolLine, toggleFav, toLine, useDemo } from "@/lib/demo";
import { load } from "@/lib/fetcher";

const num = (n: number) => n.toLocaleString("ru-RU");
type Props = { p: Item; s: State; inCart: number; buy: boolean; onAdd: (p: Item, q: number) => void; onSame: (s: State) => void; onClose: () => void };

// Карточка товара: отмеченные свойства превращаются в фильтр каталога.
export default function Card({ p, s, inCart, buy, onAdd, onSame, onClose }: Props) {
  const [on, setOn] = useState<Multi[]>([]);
  const [found, setFound] = useState<number | null>(null);
  const [from] = useState(() => document.activeElement as HTMLElement | null); // запоминаем до автофокуса, чтобы вернуться к строке
  const pics = [p.img, ...p.more.split(",").filter(Boolean)];
  const [pic, setPic] = useState(p.img);
  const sub = SUBS.find((x) => x.id === p.sub)!, cat = CATS.find((c) => c.id === p.cat)!;
  const fav = !!useDemo()?.fav.some((x) => x.id === p.id);
  const sets = s.org === "r" ? [] : PROMOS.filter((x) => (x.kind === "volume" ? x.sub === p.sub : x.add.some(([id]) => id === p.id)));
  const same = (keys: Multi[]): State => {
    const n: State = { ...EMPTY, org: s.org, wh: s.wh, cat: p.cat, sub: p.sub };
    for (const k of keys) n[k] = [p[k]];
    return n;
  };
  // число на кнопке — настоящий ответ каталога, он же откроется без ожидания
  useEffect(() => {
    let live = true;
    setFound(null);
    if (on.length) load(same(on)).p.then((r) => { if (live) setFound(r.total); }, () => {});
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [on, p.id, s.org, s.wh]);
  useEffect(() => () => from?.focus?.({ preventScroll: true }), [from]);

  const specs: [string, string, Multi?][] = [["Марка", BRANDS[p.brand - 1], "brand"]];
  if (p.color) specs.push(["Цвет, покрытие", COLORS[p.color - 1], "color"]);
  if (p.size) specs.push(["Размер", SIZES_[p.size - 1], "size"]);
  if (p.watt) specs.push(["Замена лампе", `${p.watt} Вт`, "watt"]);
  if (p.light) specs.push(["Свет", LIGHTS[p.light - 1], "light"]);
  if (p.len) specs.push(["Размер, длина", `${num(p.len)} мм`, "len"]);
  specs.push(["В упаковке", `${num(p.qty)} шт.`, "qty"]);
  if (p.model) specs.push(["Модель", p.model]);

  return (
    <div className="draw card" role="dialog" aria-modal="true" aria-label={p.name}>
      <div className="a-head"><span className="way">{cat.name} / {sub.name}</span><button type="button" autoFocus aria-label="Закрыть" onClick={onClose}>×</button></div>
      <div className="c-body">
        <div className="c-top">
          <div>
            <img className="shot" src={shot(pic, "l")} alt={p.name} />
            {pics.length > 1 && <div className="thumbs">{pics.map((x, i) => <button type="button" key={x} aria-pressed={x === pic} aria-label={`Фото ${i + 1}`} onClick={() => setPic(x)}><img src={shot(x, "l")} alt="" loading="lazy" /></button>)}</div>}
          </div>
          <div>
            <h2>{p.name}</h2>
            <p className="c-sku">Артикул {p.sku}{p.promo ? <> · <span className="promo">акция</span></> : null}</p>
            {s.org === "r" ? <p className="c-pr"><b>{rub(p.retail)}</b></p> : <p className="c-pr"><b>{rub(priceOf(p, s.org))}</b><s>{rub(p.retail)}</s><em className="gain">−{gain(p, s.org)}%</em></p>}
            <p className="c-note">{s.org === "r" ? "розничная цена" : "ваша цена, рядом розничная и выгода"}</p>
            <Buy key={p.id} p={p} inCart={inCart} onAdd={onAdd} buy={buy} guest={s.org === "r"} />
            <button type="button" className={"link fav" + (fav ? " on" : "")} onClick={() => toggleFav([toLine(p, p.pack)])}>{fav ? "В избранном, убрать" : "В избранное"}</button>
            {sets.map((x) => <p className="set" key={x.id}><b>{x.title}</b>{x.text}{buy && <button type="button" className="link" onClick={() => addLines(x.add.map(([id, q]) => poolLine(id, q)))}>Добавить весь набор</button>}</p>)}
            <Stock p={p} wh={s.wh} full />
          </div>
        </div>
        <h3>Характеристики</h3>
        <p className="c-note">Отметьте важные, и каталог покажет товары с такими же.</p>
        <div className="c-sp">{specs.map(([t, v, k]) => k
          ? <label key={t}><span>{t}</span><b>{v}</b><input type="checkbox" checked={on.includes(k)} onChange={() => setOn(on.includes(k) ? on.filter((x) => x !== k) : [...on, k])} /></label>
          : <div key={t}><span>{t}</span><b>{v}</b></div>)}</div>
      </div>
      <footer><button type="button" className="same" disabled={!on.length} onClick={() => onSame(same(on))}>{!on.length ? "Показать такие же" : found === null ? "Считаем…" : `Показать такие же: ${num(found)}`}</button></footer>
    </div>
  );
}
