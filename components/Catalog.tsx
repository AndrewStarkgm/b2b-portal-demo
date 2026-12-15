"use client";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { BRANDS, CATS, COLORS, LIGHTS, SIZES_, SUBS, WH } from "@/lib/dict.mjs";
import { EMPTY, fromParams, toParams, type Item, type Multi, type Result, type Sort, type State } from "@/lib/state";
import { load, remember, warm } from "@/lib/fetcher";
import { firstLetters, nextQueries } from "@/lib/predict";
import Meter, { record } from "./Meter";
import Rows, { priceOf, rub, cover } from "./Rows";
import Card from "./Card";
import { Again, Banners, CatSheet, Purse } from "./Home";
import { Foot, Glass, Offer, Top } from "./Shell";
import { addLines, canBuy, cartOf, dealerOf, debtOf, fit, ME, say, toggleFav, toLine, typeOf, update, useDemo } from "@/lib/demo";

const num = (n: number) => n.toLocaleString("ru-RU");
const word = (n: number, a: string, b: string, c: string) => {
  const x = n % 10, y = n % 100;
  return x === 1 && y !== 11 ? a : x >= 2 && x <= 4 && (y < 10 || y > 20) ? b : c;
};
const label: Record<Multi, (v: number) => string> = {
  brand: (v) => BRANDS[v - 1], color: (v) => COLORS[v - 1], size: (v) => SIZES_[v - 1], light: (v) => LIGHTS[v - 1],
  watt: (v) => `${v} Вт`, len: (v) => `${num(v)} мм`, qty: (v) => `${num(v)} шт.`,
};
const TITLE: Record<Multi, string> = { color: "Цвет, покрытие", size: "Размер", watt: "Замена лампе", light: "Свет", len: "Размер, длина", qty: "В упаковке", brand: "Марка" };
const ORDER: Multi[] = ["size", "watt", "light", "len", "color", "qty", "brand"];
const SIZES = { color: [], size: [], watt: [], light: [], len: [], qty: [] }; // размеры у каждого раздела свои, при смене раздела сбрасываем
type Patch = Partial<State>;
const SWATCH: Record<string, string> = { "сатиновый никель": "#b8b5ad", "чёрный": "#1b1b1b", "тёмная бронза": "#3d2c22", "чёрный матовый": "#333", "хром": "#d5dade", "синий": "#2d5aa0", "латунь": "#c9a24a", "белый": "#fff", "серый": "#8d9194", "античная латунь": "#8a6d3b", "нержавеющая сталь": "#c3c7c9", "жёлтый": "#f4cf2b", "серебристый": "#cdd1d4", "оранжевый": "#ee7a22", "античное серебро": "#86847e", "прозрачный": "linear-gradient(135deg,#fff 45%,#c9ced1 50%,#fff 55%)", "шампань": "#d9c08f", "коричневый": "#74503a", "красно-чёрный": "linear-gradient(90deg,#b8261b 50%,#1b1b1b 50%)", "орех": "#6b4429", "чёрно-жёлтый": "linear-gradient(90deg,#1b1b1b 50%,#f4cf2b 50%)", "графит": "#4a4e52", "бежевый": "#dccfb4", "состаренное дерево": "#9c8a74", "зелёный": "#3c8a4d", "чёрно-белый": "linear-gradient(90deg,#1b1b1b 50%,#fff 50%)", "венге": "#3a2620", "голубой": "#8fc3e6", "бордовый": "#6e1f2c", "красный": "#c62f23" };
export default function Catalog({ initial, first }: { initial: State; first: Result }) {
  const [s, setS] = useState(initial);          // выбор пользователя, меняется сразу
  const [r, setR] = useState(first);            // показанный ответ
  const [shown, setShown] = useState(initial);  // какому выбору соответствует ответ
  const [pages, setPages] = useState(1);
  const [err, setErr] = useState(false);
  const [view, setView] = useState("table"), [small, setSmall] = useState("grid"); // вид на компьютере и на телефоне свой
  const [drawer, setDrawer] = useState<"" | "filters" | "cats">("");
  const [sel, setSel] = useState<Map<number, Item>>(new Map()); // отмеченные галочками, живут при смене фильтров
  const db = useDemo(), type = typeOf(db), buy = canBuy(db), lines = cartOf(db), cart = useMemo(() => Object.fromEntries(lines.map((l) => [l.id, l.q])), [lines]);
  const want = useRef(new Map<number, number>()), mark = useRef(-1), list = useRef(first.items);
  const [card, setCard] = useState<Item | null>(null);
  const cur = useRef(initial), seq = useRef(0), busy = useRef(false);
  const pending = useRef<{ t: number; engine: number; from: "net" | "mem" } | null>(null);
  const more = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null);

  const go = useCallback((next: State, mode: "push" | "replace" | "none" = "replace") => {
    const t = performance.now(), url = toParams(next), my = ++seq.current;
    cur.current = next;
    setS(next);
    if (mode !== "none") history[mode === "push" ? "pushState" : "replaceState"](null, "", location.pathname + (url ? "?" + url : ""));
    const e = load(next), mem = e.done;
    e.p.then((x) => {
      if (my !== seq.current) return;
      pending.current = { t, engine: x.ms, from: mem ? "mem" : "net" };
      setErr(false); setR({ ...x }); setShown(next); setPages(1);
      if (scrollY > 200) scrollTo({ top: 0 });
    }, () => { if (my === seq.current) setErr(true); });
  }, []);
  const set = useCallback((patch: Patch) => go({ ...cur.current, ...patch }, "cat" in patch || "sub" in patch ? "push" : "replace"), [go]);

  // время считаем после того, как браузер действительно нарисовал новый список
  useLayoutEffect(() => {
    const p = pending.current;
    if (!p) return;
    pending.current = null;
    requestAnimationFrame(() => {
      const c = new MessageChannel();
      c.port1.onmessage = () => { record({ total: performance.now() - p.t, engine: p.engine, from: p.from }); c.port1.close(); };
      c.port2.postMessage(0);
    });
  }, [r]);

  useEffect(() => {
    remember(initial, first);
    if (location.hash === "#cats") { setDrawer("cats"); history.replaceState(null, "", location.pathname + location.search); }
    const back = () => go(fromParams(new URLSearchParams(location.search)), "none");
    const key = (e: KeyboardEvent) => {
      if (e.key === "/" && !(e.target as HTMLElement).closest?.("input,textarea,select")) { e.preventDefault(); input.current?.focus(); }
      if (e.key === "Escape") { setDrawer(""); setCard(null); }
    };
    addEventListener("popstate", back); addEventListener("keydown", key);
    return () => { removeEventListener("popstate", back); removeEventListener("keydown", key); };
  }, [go, initial, first]);

  // разделы и виды — самый вероятный следующий клик: берём заранее, пока пользователь смотрит список
  useEffect(() => {
    if (shown.q && document.activeElement === input.current) {
      nextQueries(shown.q, r.items).forEach((q) => warm({ ...shown, q }));
      return;
    }
    const t = setTimeout(() => {
      const near: Patch[] = shown.cat
        ? SUBS.filter((x) => x.cat === shown.cat && x.id !== shown.sub).map((x) => ({ sub: x.id, ...SIZES }))
        : CATS.map((c) => ({ cat: c.id, sub: 0, ...SIZES }));
      near.forEach((p) => warm({ ...shown, ...p }));
    }, 250);
    return () => clearTimeout(t);
    // r меняется вместе с shown; дозагрузка строк предсказание не меняет
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shown]);

  // следующие 50 строк — до того, как список кончится
  const last = r.items.length >= Math.min(r.total, 1000);
  useEffect(() => {
    const el = more.current;
    if (!el || last) return;
    const io = new IntersectionObserver(async ([x]) => {
      if (!x.isIntersecting || busy.current) return;
      busy.current = true;
      const my = seq.current;
      try {
        const n = await load(shown, pages).p;
        if (my === seq.current) { setR((o) => ({ ...o, items: [...o.items, ...n.items] })); setPages((p) => p + 1); }
      } catch { /* повторит при следующей прокрутке */ } finally { busy.current = false; }
    }, { rootMargin: "1200px" });
    io.observe(el);
    return () => io.disconnect();
  }, [shown, pages, last]);

  // цены всегда того, кем вошли: сменили роль или организацию — каталог пересчитан
  useEffect(() => { if (db && cur.current.org !== type) go({ ...cur.current, org: type, pmin: 0, pmax: 0, ...(type === "r" ? { promo: false } : {}) }); }, [db, type, go]);
  list.current = r.items;
  const add = useCallback((p: Item, q: number) => { addLines([toLine(p, q)]); }, []);
  const onQty = useCallback((id: number, q: number) => { want.current.set(id, q); setSel((m) => (m.has(id) ? new Map(m) : m)); }, []);
  const pick = useCallback((p: Item, range: boolean) => {
    const i = list.current.findIndex((x) => x.id === p.id), from = range && mark.current >= 0 ? mark.current : i;
    mark.current = i;
    setSel((m) => { const n = new Map(m), on = !m.has(p.id); for (const x of list.current.slice(Math.min(i, from), Math.max(i, from) + 1)) if (on) n.set(x.id, x); else n.delete(x.id); return n; });
  }, []);
  const chosen = [...sel.values()].map((p) => ({ p, q: fit(want.current.get(p.id) ?? p.pack, p.pack) }));
  const picked = () => chosen.map(({ p, q }) => toLine(p, q)), allOn = r.items.length > 0 && r.items.every((x) => sel.has(x.id));
  const wh = WH.find((w) => w.id === s.wh)!.name;
  const toggle = (k: Multi, v: number): Patch => ({ [k]: s[k].includes(v) ? s[k].filter((x) => x !== v) : [...s[k], v] });
  const hover = (patch: Patch) => { const f = () => warm({ ...cur.current, ...patch }); return { onPointerEnter: f, onFocus: f }; };
  const sorts = () => (["", "cheap", "dear"] as Sort[]).forEach((sort) => warm({ ...cur.current, sort }));
  const count = Object.fromEntries(r.facets.cat), subCount = Object.fromEntries(r.facets.sub);
  const chips: [string, Patch][] = ORDER.flatMap((k) => s[k].map((v): [string, Patch] => [k === "size" ? "Размер " + label[k](v) : k === "qty" ? "В упаковке " + label[k](v) : label[k](v), toggle(k, v)]));
  if (s.stock) chips.push([`Есть на складе ${wh}`, { stock: false }]);
  if (s.promo) chips.push(["Акция", { promo: false }]);
  if (s.pmin || s.pmax) chips.push([["Цена", s.pmin && `от ${num(s.pmin)}`, s.pmax && `до ${num(s.pmax)}`, "₽"].filter(Boolean).join(" "), { pmin: 0, pmax: 0 }]);
  const base: State = { ...EMPTY, org: s.org, wh: s.wh, sort: s.sort };
  const title = s.sub ? SUBS.find((x) => x.id === s.sub)?.name : s.cat ? CATS.find((c) => c.id === s.cat)?.name : s.q ? "Поиск по каталогу" : "Весь каталог";
  // плитки — вход в раздел, пока ничего не ищут и не отбирают
  const tiles = s.q || chips.length || s.sub ? [] : s.cat
    ? SUBS.filter((x) => x.cat === s.cat).map((x) => ({ id: x.id, name: x.name, pic: x.img, n: subCount[x.id] ?? 0, go: { sub: x.id, ...SIZES } as Patch }))
    : CATS.map((c) => ({ id: c.id, name: c.name, pic: c.img, n: count[c.id] ?? 0, go: { cat: c.id, sub: 0, ...SIZES } as Patch }));
  const home = !s.q && !chips.length && !s.cat && !s.sub;
  const price = (v: string) => Number(v.replace(/\D/g, "").slice(0, 7));

  return (
    <>
      <Top onLogo={() => go(base, "push")} find={
          <div className="find">
            <Glass />
            <input ref={input} type="search" enterKeyHint="search" autoComplete="off" spellCheck={false} maxLength={80} aria-label="Поиск по названию, артикулу и марке" placeholder="Артикул или название: ключ комбинированный" value={s.q} onFocus={() => { if (!cur.current.q) firstLetters().forEach((q) => warm({ ...cur.current, q })); }} onChange={(e) => set({ q: e.target.value })} />
            {s.q ? <button type="button" aria-label="Очистить поиск" onClick={() => { set({ q: "" }); input.current?.focus(); }}>×</button> : null}
          </div>} />

      <div className="ctx"><div>
        {db?.role === "guest" ? <p>Показаны розничные цены. <Link href="/lk">Получить оптовые</Link></p> : <label>{db?.role === "manager" ? "Заказ за дилера" : "Организация"}
          <select value={db?.dealer ?? "zav"} disabled={db?.view} {...hover({ org: s.org === "a" ? "b" : "a", pmin: 0, pmax: 0 })} onChange={(e) => { const id = e.target.value; update(() => ({ dealer: id })); }}>{(db?.dealers ?? []).filter((x) => db!.role === "manager" || (db!.view ? x.id === db!.dealer : ME.includes(x.id))).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}{!db && <option value="zav">ООО «Мастерская на Заводской»</option>}</select>
        </label>}
        <label>Склад отгрузки
          <select value={s.wh} onChange={(e) => set({ wh: e.target.value as State["wh"] })}>{WH.map((w) => <option key={w.id} value={w.id}>{w.name}</option>)}</select>
        </label>
        {db && db.role !== "guest" && <p>Доступно по лимиту <b>{rub(Math.max(0, dealerOf(db).limit - debtOf(db)))}</b></p>}
        {db && db.role !== "guest" && <p className="quick"><Link href="/cart#list">Заказ из Excel</Link><Link href="/promo">Акции</Link><Link href="/lk/price">Прайс-лист</Link></p>}
        <Meter engine={first.ms} />
      </div></div>

      <main>
        <aside className={drawer === "filters" ? "open" : ""} aria-label="Разделы и фильтры">
          <div className="a-head"><b>Разделы и фильтры</b><button type="button" aria-label="Закрыть" onClick={() => setDrawer("")}>×</button></div>
          <nav className="tree">
            <button type="button" className={!s.cat && !s.sub ? "on" : ""} {...hover({ cat: 0, sub: 0, ...SIZES })} onClick={() => set({ cat: 0, sub: 0, ...SIZES })}>Весь каталог</button>
            {CATS.map((c) => {
              const open = s.cat === c.id;
              return (
                <div key={c.id}>
                  <button type="button" aria-expanded={open} disabled={!count[c.id] && !open} className={open ? (s.sub ? "par" : "on") : ""} {...hover({ cat: c.id, sub: 0, ...SIZES })} onClick={() => set({ cat: c.id, sub: 0, ...SIZES })}>{c.name}<span>{num(count[c.id] ?? 0)}</span></button>
                  {open && <div className="subs">{SUBS.filter((x) => x.cat === c.id).map((x) => (
                    <button type="button" key={x.id} disabled={!subCount[x.id] && s.sub !== x.id} className={s.sub === x.id ? "on" : ""} {...hover({ sub: s.sub === x.id ? 0 : x.id, ...SIZES })} onClick={() => set({ sub: s.sub === x.id ? 0 : x.id, ...SIZES })}>{x.name}<span>{num(subCount[x.id] ?? 0)}</span></button>
                  ))}</div>}
                </div>
              );
            })}
          </nav>
          <fieldset className="opts">
            <label {...hover({ stock: !s.stock })}><input type="checkbox" checked={s.stock} onChange={() => set({ stock: !s.stock })} />Есть на складе {wh}</label>
            {type !== "r" && <label {...hover({ promo: !s.promo })}><input type="checkbox" checked={s.promo} onChange={() => set({ promo: !s.promo })} />Только акция<span>{num(r.facets.promo[0]?.[1] ?? 0)}</span></label>}
          </fieldset>
          <fieldset className="price"><legend>{type === "r" ? "Цена" : "Ваша цена"}, ₽</legend>
            <input inputMode="numeric" aria-label="Цена от" placeholder="от" value={s.pmin || ""} onChange={(e) => set({ pmin: price(e.target.value) })} />
            <input inputMode="numeric" aria-label="Цена до" placeholder="до" value={s.pmax || ""} onChange={(e) => set({ pmax: price(e.target.value) })} />
          </fieldset>
          {ORDER.map((k) => {
            const size = k !== "brand" && k !== "color", list = [...r.facets[k]];
            for (const v of s[k]) if (!list.some(([x]) => x === v)) list.unshift([v, 0]);
            if (!s[k].length && (list.length < 2 || (k !== "brand" && !s.cat && !s.sub))) return null;
            return <Facet key={k} title={TITLE[k]} grid={size} list={list} on={s[k]} name={label[k]} dot={k === "color" ? (v) => SWATCH[COLORS[v - 1]] : undefined} bind={(v) => hover(toggle(k, v))} pick={(v) => set(toggle(k, v))} />;
          })}
          <button type="button" className="done" onClick={() => setDrawer("")}>Показать {num(r.total)}</button>
        </aside>

        <section aria-label="Товары" className={home ? "home" : ""}>
          {home && <Banners guest={type === "r"} />}
          {home && db?.role === "dealer" && <><Purse d={db} /><Again d={db} /></>}
          <div className="head">
            <h1>{title}</h1>
            <p className="tot" role="status">{num(r.total)} {word(r.total, "позиция", "позиции", "позиций")}</p>
            <div className="tools">
              <button type="button" className="f-open" onClick={() => setDrawer("filters")}>Фильтры{chips.length ? ` (${chips.length})` : ""}</button>
              <select aria-label="Порядок" value={s.sort} onPointerEnter={sorts} onFocus={sorts} onChange={(e) => set({ sort: e.target.value as Sort })}>
                <option value="">{s.q ? "Сначала подходящие" : "Сначала популярные"}</option><option value="cheap">Сначала дешёвые</option><option value="dear">Сначала дорогие</option>
              </select>
              <button type="button" className="qk" aria-pressed={s.stock} onClick={() => set({ stock: !s.stock })}>Есть на складе</button>
              {type !== "r" && <button type="button" className="qk" aria-pressed={s.promo} onClick={() => set({ promo: !s.promo })}>Акция</button>}
              <button type="button" className="vw" aria-label={small === "grid" ? "Показать списком" : "Показать карточками"} onClick={() => setSmall(small === "grid" ? "list" : "grid")}><svg viewBox="0 0 24 24" aria-hidden="true"><path d={small === "grid" ? "M4 6h16M4 12h16M4 18h16" : "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z"} /></svg></button>
              <div className="seg" role="group" aria-label="Вид">
                <button type="button" aria-pressed={view === "table"} onClick={() => setView("table")}>Таблица</button>
                <button type="button" aria-pressed={view === "grid"} onClick={() => setView("grid")}>Витрина</button>
              </div>
            </div>
          </div>
          {chips.length > 0 && <div className="chips">
            {chips.map(([t, p]) => <button type="button" key={t} aria-label={`Убрать фильтр: ${t}`} {...hover(p)} onClick={() => set(p)}>{t}<i>×</i></button>)}
            <button type="button" className="all" onClick={() => go({ ...base, q: s.q, cat: s.cat, sub: s.sub })}>Сбросить фильтры</button>
          </div>}
          {tiles.length > 0 && <div className={s.cat ? "tiles low" : "tiles"}>{tiles.map((t) =>
            <button type="button" key={t.id} {...hover(t.go)} onClick={() => set(t.go)}><img src={cover(t.pic)} alt="" width={480} height={480} /><span>{t.name}<small>{num(t.n)}</small></span></button>)}</div>}
          {home && <Offer />}
          {r.fixed && <p className="fix">По запросу «{shown.q}» ничего нет. Показываем «{r.fixed}».</p>}
          {err && <p className="fix bad" role="alert">Каталог не ответил. <button type="button" onClick={() => go(cur.current)}>Повторить</button></p>}
          {r.items.length
            ? <>
                <label className="pick-all"><input type="checkbox" checked={allOn} ref={(e) => { if (e) e.indeterminate = !allOn && r.items.some((x) => sel.has(x.id)); }} onChange={() => setSel((m) => { const n = new Map(m); for (const x of r.items) if (allOn) n.delete(x.id); else n.set(x.id, x); return n; })} />{allOn ? "Снять все" : `Выбрать все на экране: ${r.items.length}`}<small>С клавишей Shift отмечается весь промежуток</small></label>
                <Rows items={r.items} wh={shown.wh} cart={cart} sel={sel} onPick={pick} onQty={onQty} onAdd={add} buy={buy} guest={shown.org === "r"} view={view} small={small} onOpen={setCard} />
              </>
            : <div className="none"><b>Ничего не нашли</b><p>Проверьте артикул или уберите часть фильтров.</p>{s.q && toParams(s) !== toParams({ ...base, q: s.q })
              ? <button type="button" onClick={() => go({ ...base, q: s.q }, "push")}>Искать во всём каталоге</button>
              : <button type="button" onClick={() => go(base, "push")}>Показать весь каталог</button>}</div>}
          <div ref={more} />
          {last && r.total > 1000 && <p className="end">Показана первая тысяча. Уточните запрос или добавьте фильтр.</p>}
        </section>
      </main>
      <Foot onHome={() => { setDrawer(""); go(base, "push"); scrollTo({ top: 0 }); }} onCats={() => setDrawer(drawer === "cats" ? "" : "cats")} cats={drawer === "cats"} inner={!home} />
      {drawer === "cats" && <CatSheet count={count} onPick={(cat) => { setDrawer(""); go({ ...base, cat }, "push"); scrollTo({ top: 0 }); }} onClose={() => setDrawer("")} />}
      {sel.size > 0 && <div className="bulk" role="region" aria-label="Выбранные товары"><div>
        <p>Выбрано <b>{num(sel.size)}</b> на <b>{rub(chosen.reduce((a, { p, q }) => a + q * priceOf(p, type), 0))}</b></p>
        <button type="button" className="add" disabled={!buy} onClick={() => { if (addLines(picked())) setSel(new Map()); }}>В корзину</button>
        <button type="button" onClick={() => { toggleFav(picked(), true); say("Добавлено в избранное"); setSel(new Map()); }}>В избранное</button>
        <button type="button" onClick={() => setSel(new Map())}>Снять выбор</button>
      </div></div>}

      {card && <div className="veil" onClick={() => setCard(null)} />}
      {card && <Card key={card.id} p={r.items.find((x) => x.id === card.id) ?? card} s={s} inCart={cart[card.id] ?? 0} buy={buy} onAdd={add} onSame={(n) => { setCard(null); go(n, "push"); }} onClose={() => setCard(null)} />}
      {drawer === "filters" && <div className="veil" onClick={() => setDrawer("")} />}
    </>
  );
}

type FacetProps = { title: string; grid: boolean; dot?: (v: number) => string | undefined; list: [number, number][]; on: number[]; name: (v: number) => string; pick: (v: number) => void; bind: (v: number) => object };
function Facet({ title, list, on, name, pick, bind, grid, dot }: FacetProps) {
  const [all, setAll] = useState(false);
  const cut = grid ? 12 : 8, vis = all ? list : list.filter(([v], i) => i < cut || on.includes(v));
  return (
    <fieldset className={grid ? "vals" : "opts"}><legend>{title}</legend>
      {vis.map(([v, n]) => grid
        ? <button type="button" key={v} aria-pressed={on.includes(v)} title={`Позиций: ${num(n)}`} {...bind(v)} onClick={() => pick(v)}>{name(v)}</button>
        : <label key={v} {...bind(v)}><input type="checkbox" checked={on.includes(v)} onChange={() => pick(v)} />{dot && <i className="sw" style={{ background: dot(v) }} />}{name(v)}<span>{num(n)}</span></label>)}
      {list.length > cut && <button type="button" className="more" onClick={() => setAll(!all)}>{all ? "Свернуть" : `Ещё ${list.length - cut}`}</button>}
    </fieldset>
  );
}
