"use client";
// Путь на 2 минуты: пять шагов от поиска до счёта. Курсор сам подъезжает к кнопкам, печатает и нажимает, посетитель смотрит.
// Второй показ (шаги 11–14): своя цена, согласование у директора, путь груза, чат. Идёт по готовым заказам демо.
// «Пауза» останавливает показ, «Дальше» доводит шаг до конца сразу; нажал нужную кнопку сам — шаг тоже засчитан.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { approve, ordersOf, reset, say as toast, update, useDemo, type DB } from "@/lib/demo";

/** действие показа: куда подвести курсор, что сказать, что напечатать; без type, fire и tap курсор только показывает */
type Act = { to: string; say: string; type?: string; fire?: string; tap?: boolean };
/** последнее действие шага — нажатие на hit */
type Step = { name: string; text: string; url: string | ((t: Trip) => string); hit: string; acts: Act[]; after?: { ms: number; say: string } };
type Trip = NonNullable<DB["trip"]>;
const WORD = "ключ разводной";
const STEPS: Step[] = [
  { name: "Найдите товар", url: "/", hit: ".rows .add:not(:disabled)", text: "Кладём первый товар в корзину.", acts: [
    { to: ".find input", say: "Ищем разводной ключ. Можно набрать название или артикул, опечатки портал поймёт.", type: WORD },
    { to: ".rows .pr", say: "Цена сразу ваша, оптовая. Рядом розничная и сколько вы выигрываете." },
    { to: ".rows .st, .rows .st-s", say: "Здесь видно, на каком складе товар есть и когда его отгрузят." }] },
  { name: "Загрузите заявку из Excel", url: "/cart#list", hit: ".up .add:not(:disabled)", text: "Добавляем всё найденное в корзину одним нажатием.", acts: [
    { to: ".up .drop .btn.ghost", say: "Большой заказ искать по одному товару не нужно. Загружаем файл закупщика на семь строк.", fire: "tour-file" },
    { to: ".up .pickt tbody tr:nth-child(2) .it", say: "Где-то в файле артикул, где-то просто название. Портал сам подобрал товары." },
    { to: ".up .sumline", say: "Чего нет в каталоге, видно сразу. Об этом можно спросить менеджера." }] },
  { name: "Оформите заказ", url: "/cart", hit: "#order button.add", text: "Всё верно, отправляем заказ поставщику.", acts: [
    { to: ".clist .cs:has(s)", say: "Акции посчитались сами: старая и новая сумма стоят рядом." },
    { to: "#order dl", say: "В итоге видно скидку и сколько останется по лимиту после заказа." }] },
  { name: "Согласуйте за менеджера", url: "/cart", hit: ".thanks button.btn:not(.ghost)", text: "Заказ ушёл поставщику. Обычно решает его менеджер, здесь нажмём за него.", acts: [] },
  { name: "Откройте счёт", url: "/cart", hit: ".thanks a.btn[href*=schet]", text: "Менеджер согласовал, счёт готов. Его можно распечатать или сохранить в PDF.", acts: [] },
];
const QUESTION = "Когда приедет груз?";
const MORE: Step[] = [
  { name: "Просим скидку", url: (t) => `/lk/bids/${t.bid}`, hit: ".bidgo button.add", text: "Цена подходит. Оформляем заказ одним нажатием.", after: { ms: 4200, say: "Заказ оформлен по новой цене, счёт уже открыт." }, acts: [
    { to: ".head .tot", say: "Дилер собрал большую корзину и попросил скидку. Звонить для этого не пришлось." },
    { to: ".bidgo .quote", say: "Менеджер ответил своей ценой и коротко объяснил почему." },
    { to: ".bidgo p>b", say: "Сразу видно, сколько станет и на сколько дешевле." }] },
  { name: "Согласуем с директором", url: (t) => `/lk/orders/${t.boss}`, hit: "body:has(.spy) .box.staff .add", text: "Директор видит, кто просит, товары и сумму. Подтверждаем.", after: { ms: 4200, say: "Только теперь заказ ушёл поставщику." }, acts: [
    { to: ".head .tot", say: "Закупщик собрал заказ больше своего лимита. Поставщик его пока не видит." },
    { to: "body:not(:has(.spy)) .box.staff .add", say: "Решает директор дилера. В демо ответим за него.", tap: true }] },
  { name: "Смотрим, где груз", url: (t) => `/lk/orders/${t.road}`, hit: '.lkb a[href*="/lk/chat/"]', text: "Остался вопрос? Пишем менеджеру прямо из заказа.", acts: [
    { to: ".steps .now", say: "Этот заказ уже в пути. У каждого пройденного этапа стоит дата." },
    { to: ".cargo .trk", say: "Трек-номер виден в заказе, его можно скопировать." },
    { to: ".cargo .route li:last-child", say: "Путь груза по датам: где он сейчас и когда его ждать." }] },
  { name: "Пишем менеджеру", url: (t) => `/lk/chat/${t.road}`, hit: ".talk form button.btn:not(:disabled)", text: "Отправляем вопрос.", after: { ms: 6500, say: "Ответ приходит сюда же и остаётся в портале. В демо за менеджера отвечает заготовка." }, acts: [
    { to: ".talk select", say: "Номер заказа подставился сам: менеджер сразу видит, о чём речь." },
    { to: ".talk textarea", say: "Пишем обычными словами.", type: QUESTION }] },
];
const LATE = 10; // с этого номера начинается второй показ
const urlOf = (s: Step, t?: Trip) => (typeof s.url === "string" ? s.url : t ? s.url(t) : "/");
const move = (tour: number) => update(() => ({ tour, chief: false }));

// идёт ли показ: живёт до перезагрузки страницы, после неё показ стоит на паузе
let on = false;
const subs = new Set<() => void>();
const play = (x: boolean) => { on = x; subs.forEach((f) => f()); };
const usePlay = () => useSyncExternalStore((f) => { subs.add(f); return () => { subs.delete(f); }; }, () => on, () => false);
const calm = () => matchMedia("(prefers-reduced-motion:reduce)").matches;

/** Кнопка запуска в верхней плашке и в подвале */
export function TourStart({ className, children, more }: { className?: string; children: string; more?: boolean }) {
  const one = useStart(), two = useMore();
  return <button type="button" className={className} onClick={more ? two : one}>{children}</button>;
}
const pick = (x: DB): Trip | null => {
  const mine = ordersOf(x, "zav"), bid = x.bids.find((b) => b.dealer === "zav" && b.state === "reply"), boss = mine.find((o) => o.status === "boss"), road = mine.find((o) => o.status === "road");
  return bid && boss && road ? { bid: bid.id, boss: boss.no, road: road.no } : null;
};
/** Второй показ: нужны запрос с ответом, заказ на согласовании и заказ в пути. Посетитель их уже потратил — собираем демо заново */
function useMore() {
  const go = useRouter(), d = useDemo();
  return () => {
    if (!d) return;
    let trip = pick(d);
    if (!trip) { reset(); toast("Собрали демо заново, чтобы показать всё с начала"); update((x) => { trip = pick(x); return {}; }); }
    if (!trip) return;
    update(() => ({ tour: LATE + 1, trip: trip!, role: "dealer", dealer: "zav", view: false, chief: false }));
    go.push(urlOf(MORE[0], trip)); scrollTo({ top: 0 });
    play(!calm());
  };
}
function useStart() {
  const go = useRouter(), at = usePathname();
  return () => {
    update(() => ({ tour: 1, role: "dealer", dealer: "zav", view: false, chief: false }));
    if (at === "/") { history.pushState(null, "", "/demo/b2b"); dispatchEvent(new PopStateEvent("popstate")); } else go.push("/"); // каталог уже открыт: он слушает popstate
    scrollTo({ top: 0 });
    play(!calm());
  };
}

const seen = (sel: string) => [...document.querySelectorAll<HTMLElement>(sel)].find((x) => x.offsetWidth > 0 && x.offsetHeight > 0);
const setValue = (el: HTMLInputElement | HTMLTextAreaElement, v: string) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value")!.set!.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
class Stop extends Error {}

export default function Tour() {
  const d = useDemo(), path = usePathname(), go = useRouter(), start = useStart(), more = useMore(), playing = usePlay();
  const [once, setOnce] = useState(0), [say, setSay] = useState(""), [left, setLeft] = useState(false), [gone, setGone] = useState(0);
  const fast = useRef(false), hand = useRef<HTMLDivElement>(null), pos = useRef({ x: -1, y: -1 });
  const n = d?.tour ?? 0, second = n > LATE, show = second ? MORE : STEPS, i = second ? n - LATE : n, step = show[i - 1], url = step ? urlOf(step, d?.trip) : "";
  const here = !!step && path === url.split(/[?#]/)[0], run = here && gone !== n && (playing || once === n); // gone — шаг сделан, даём посмотреть результат
  const now = useRef(n);
  now.current = n;
  useEffect(() => { fast.current = false; setOnce(0); setSay(""); setGone(0); }, [n]);

  // нажатие по нужной кнопке засчитывает шаг, кто бы её ни нажал
  useEffect(() => {
    if (!step || !here) return;
    const hit = (e: MouseEvent) => {
      if (!(e.target as Element).closest?.(step.hit)) return;
      if (gone === n) return;
      const next = show[i], slow = on && !fast.current, ms = step.after ? (slow ? step.after.ms : 900) : n === 1 ? (slow ? 1800 : 500) : 0;
      if (ms) setGone(n);
      if (step.after) setSay(step.after.say);
      setTimeout(() => { if (now.current !== n) return; move(n + 1); if (next && (n === 1 || step.after)) { go.push(urlOf(next, d?.trip)); if (n !== 1) scrollTo({ top: 0 }); } }, ms);
    };
    // посетитель взялся за мышь сам: не мешаем
    const mine = (e: Event) => { const t = e.target as Element; if (e.isTrusted && on && !t.closest?.(".tour,.to-tour") && !t.closest?.(step.hit)) play(false); };
    document.addEventListener("click", hit);
    for (const t of ["pointerdown", "wheel", "touchmove"]) addEventListener(t, mine, { passive: true });
    return () => { document.removeEventListener("click", hit); for (const t of ["pointerdown", "wheel", "touchmove"]) removeEventListener(t, mine); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [n, step, here, go, gone]);

  // показ шага
  useEffect(() => {
    if (!run || !step) return;
    let stop = false, lit: Element | undefined;
    const nap = async (ms: number) => { for (let t = 0; t < ms && !fast.current; t += 50) { await new Promise((r) => setTimeout(r, 50)); if (stop) throw new Stop(); } if (stop) throw new Stop(); };
    const find = async (sel: string, ms: number) => { for (let t = 0; t < ms; t += 100) { const el = seen(sel); if (el) return el; await new Promise((r) => setTimeout(r, 100)); if (stop) throw new Stop(); } };
    const read = (t: string) => Math.max(3400, t.length * 80);
    /** прокрутить, если цель не видна или под подсказкой */
    const show = async (el: HTMLElement) => {
      const hid = () => { const r = el.getBoundingClientRect(), p = document.querySelector(".tour")!.getBoundingClientRect(), wide = innerWidth > 820; return { far: r.top < 150 || Math.min(r.bottom, r.top + 90) > (wide ? innerHeight : p.top) - 20, under: wide && r.right > p.left - 16 && r.left < p.right + 16 && r.bottom > p.top - 16 && r.top < p.bottom + 16 }; };
      setLeft(false); await nap(60);
      if (hid().far) { const r = el.getBoundingClientRect(), room = innerWidth > 820 ? innerHeight : document.querySelector(".tour")!.getBoundingClientRect().top; scrollBy({ top: r.top + Math.min(r.height, 90) / 2 - (room + 110) / 2, behavior: fast.current ? "instant" : "smooth" }); await nap(800); }
      if (hid().under) { setLeft(true); await nap(60); }
    };
    /** плавно подвести курсор; цель перемеряем на ходу, страница может ехать */
    const drive = async (el: HTMLElement) => {
      const h = hand.current!, touch = matchMedia("(pointer:coarse)").matches;
      const aim = () => { const r = el.getBoundingClientRect(); return { x: r.left + Math.min(r.width / 2, 170), y: r.top + r.height / 2 }; };
      if (pos.current.x < 0) pos.current = { x: innerWidth / 2, y: innerHeight * 0.7 };
      const a = { ...pos.current }, b = aim(), far = Math.hypot(b.x - a.x, b.y - a.y), ms = Math.min(2600, Math.max(1300, far * 3)), t0 = performance.now();
      h.style.opacity = "1";
      for (;;) {
        const k = fast.current ? 1 : Math.min(1, (performance.now() - t0) / ms), e = k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2, c = aim(), bow = touch ? 0 : Math.sin(Math.PI * e) * Math.min(60, far * 0.08);
        pos.current = { x: a.x + (c.x - a.x) * e, y: a.y + (c.y - a.y) * e - bow };
        h.style.transform = `translate(${pos.current.x}px,${pos.current.y}px)`;
        if (k === 1) break;
        await new Promise((r) => requestAnimationFrame(r));
        if (stop) throw new Stop();
      }
    };
    const press = async () => { const h = hand.current!; h.classList.remove("press"); void h.offsetWidth; h.classList.add("press"); await nap(420); };
    (async () => {
      const sent = n === 4 || n === 5;
      if (!seen(step.hit) || n !== 1) await nap(500);
      for (const a of step.acts) {
        const box = a.type ? (seen(a.to) as HTMLInputElement | undefined) : undefined;
        if (a.type && box?.value === a.type && seen(step.hit)) continue; // после паузы набранное не печатаем заново
        if (a.fire && seen(step.hit)) continue; // файл уже разобран
        if (a.tap && seen(step.hit)) continue; // уже нажали
        const el = await find(a.to, fast.current ? 4000 : 12000);
        if (!el) continue;
        setSay(a.say);
        if (!fast.current) { await show(el); await nap(500); await drive(el); }
        if (a.type) {
          if (!fast.current) await press();
          for (let i = fast.current ? a.type.length : 1; i <= a.type.length; i++) { setValue(el as HTMLInputElement, a.type.slice(0, i)); await nap(200); }
          await nap(1800);
          if (fast.current) { setValue(el as HTMLInputElement, a.type); await new Promise((r) => setTimeout(r, 700)); } // ждём выдачу по полному запросу
        } else if (a.fire) { if (!fast.current) { await nap(900); await press(); } dispatchEvent(new Event(a.fire)); await nap(1200); }
        else if (a.tap) { await nap(read(a.say) - 1200); if (!fast.current) await press(); (seen(a.to) ?? el).click(); await nap(1200); }
        else await nap(read(a.say) - 600);
      }
      setSay(step.text);
      const el = await find(step.hit, sent ? 2500 : 15000);
      if (!el) { if (sent) skip(); return; }
      lit = el; el.setAttribute("data-tour", "");
      await show(el); await nap(read(step.text) * 0.45); await drive(el); await nap(900); await press();
      (seen(step.hit) ?? el).click();
    })().catch((e) => { if (!(e instanceof Stop)) throw e; });
    return () => { stop = true; lit?.removeAttribute("data-tour"); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [run, n]);
  useEffect(() => { if (!run && hand.current) hand.current.style.opacity = "0"; }, [run]);

  if (!d || n < 0 || d.view) return null;
  // посетитель ушёл с экрана заказа: продолжаем с последнего заказа
  const skip = () => {
    const last = ordersOf(d)[0];
    if (n === 4) { if (last.status === "check" || last.status === "boss") approve(last.no); move(5); }
    if (n === 5) { move(6); go.push(`/lk/doc/schet/${last.no}`); }
  };
  if (n === 0) return path !== "/" ? null : <aside className="tour" aria-label="Путь на 2 минуты">
    <b>Показать, как это работает?</b><p>Курсор сам пройдёт от поиска товара до счёта, это около 2 минут. Остановить можно в любой момент.</p>
    <div className="line"><button type="button" className="btn" onClick={start}>Начать</button><button type="button" className="link" onClick={() => move(-1)}>Посмотрю сам</button></div></aside>;
  if (!step) return <aside className="tour" aria-label="Путь на 2 минуты">
    {second ? <><b>Готово: теперь попробуйте сами</b><p>Данные вымышленные, испортить ничего нельзя. Или пришлите свой прайс, и покажем портал на ваших товарах.</p></>
      : <><b>Готово: от поиска до счёта</b><p>Есть второй показ, чуть больше минуты: скидка на большой заказ, согласование у директора, путь груза и чат с менеджером.</p></>}
    <div className="line">{!second && <button type="button" className="btn" onClick={more}>Смотреть дальше</button>}<Link className={second ? "btn" : "btn ghost"} href="/show" onClick={() => move(-1)}>Показать на ваших товарах</Link><button type="button" className="link" onClick={() => move(-1)}>Закрыть</button></div></aside>;

  const lost = !here && gone !== n && (second || n < 4), busy = once === n;
  const next = () => { if (lost) return n === 1 ? start() : go.push(url); if (!here) return skip(); fast.current = true; setOnce(n); };
  return <>
    <aside className={"tour" + (left && here ? " left" : "")} aria-label="Путь на 2 минуты">
      <small>Шаг {i} из {show.length}</small><i aria-hidden="true" style={{ gridTemplateColumns: `repeat(${show.length},1fr)` }}>{show.map((s, k) => <u key={s.name} className={k < i ? "on" : ""} />)}</i>
      <div className="say-t" aria-live="polite"><b>{step.name}</b><p>{say || step.acts[0]?.say || step.text}</p></div>
      <div className="line">{lost ? <button type="button" className="btn back-t" onClick={next}>Вернуться к шагу</button> : <>
        {here && <button type="button" className="btn ghost" onClick={() => { fast.current = false; setOnce(0); play(!playing); }}>{playing ? "Пауза" : "Продолжить"}</button>}
        <button type="button" className="btn" disabled={busy || gone === n} onClick={next}>Дальше</button></>}<button type="button" className="link" onClick={() => { play(false); move(-1); }}>Закончить</button></div></aside>
    <div ref={hand} className="hand" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M4 2l15.500 9.200-6.700 1.500-3.600 6z" /></svg></div>
  </>;
}
