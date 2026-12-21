"use client";
// Вся имитация кабинета: дилеры, заказы, документы, корзины. Живёт в браузере посетителя, через сутки собирается заново.
import { useSyncExternalStore } from "react";
import POOL from "./pool.json";
import { calc, type Line, type Price } from "./promo";
import type { Item } from "./state";

export const DAY = 864e5;
export type P = (typeof POOL)[number];
export const pool = POOL as P[];
export type Role = "dealer" | "manager" | "guest";
export type Status = "boss" | "check" | "ok" | "pack" | "ship" | "road" | "done" | "no";
export const STATUS: Record<Status, string> = { boss: "Ждёт руководителя", check: "На согласовании", ok: "Счёт выставлен", pack: "Сборка", ship: "Отправлен", road: "В пути", done: "Получен", no: "Отменён" };
export const STEPS: Status[] = ["check", "ok", "pack", "ship", "road", "done"];
/** при самовывозе груз никуда не едет: он собран и ждёт на складе */
export const stName = (o: { status: Status; way: string }, s: Status = o.status) => (s === "ship" && o.way === "Самовывоз" ? "Можно забирать" : STATUS[s]);
export const flowOf = (o: Order): Status[] => [...(o.boss ? ["boss" as const] : []), ...STEPS.filter((s) => s !== "road" || o.way !== "Самовывоз")];
export type OLine = Line & { price: number; note: string };
export type Order = {
  no: string; dealer: string; at: number; src: "сайт" | "1С" | "менеджер"; status: Status; lines: OLine[]; sum: number;
  way: string; address: string; comment: string; own: string; over?: boolean;
  by?: string; agreed?: boolean; boss?: { limit: number; ok?: string; no?: string }; // кто заказал; цена уже согласована; нужен ли был руководитель и что он решил
  shipAt?: number; carrier?: string; track?: string; upd?: string; due?: number; paidAt?: number;
  log?: Partial<Record<Status, number>>; // когда наступил каждый этап
  claim?: { at: number; i: number; q: number; kind: string; ok?: boolean }; // расхождение при приёмке
};
export type Dealer = { id: string; name: string; inn: string; kpp: string; city: string; type: Price; limit: number; days: number; mail: string; access: "активен" | "не входил" | "нет доступа"; addr: string[]; contact: string };
export type Request = { id: string; name: string; inn: string; contact: string; phone: string; at: number; state: "new" | "ok" | "no" };
/** Запрос своей цены: строки корзины с обычной ценой, ответ менеджера — цены по тем же строкам */
export type Bid = { id: string; dealer: string; at: number; off: number; note: string; lines: OLine[]; state: "new" | "reply" | "used" | "no"; prices?: number[]; text?: string; until?: number; order?: string } & Pick<Order, "way" | "address" | "comment" | "own">;
export type OrderSet = { id: string; dealer: string; name: string; lines: Line[] };
export type Msg = { from: "dealer" | "manager"; who: string; at: number; text: string; order?: string; bid?: string };
export type Person = { name: string; role: string; mail: string; on: boolean; limit?: number };
export type DB = {
  v: number; born: number; role: Role; dealer: string; view: boolean; last: number; chief: boolean; // chief — посетитель играет руководителя дилера
  dealers: Dealer[]; orders: Order[]; requests: Request[]; people: Record<string, Person[]>;
  carts: Record<string, Line[]>; fav: Line[]; sets: OrderSet[]; chats: Record<string, Msg[]>; seen: Record<string, number>; // переписка по дилерам; когда каждая сторона её читала
  bids: Bid[]; tour: number; // путь на 2 минуты: 0 предложить, 1–5 шаг, 6 пройден, −1 закрыт; второй показ: 11–14 шаг, 15 пройден
  trip?: { bid: string; boss: string; road: string }; // на чём идёт второй показ
};
export const ME = ["zav", "snab"]; // обе организации одного закупщика
export const SELLER = { name: "ООО «ИнструментОпт»", inn: "0000000017", kpp: "000001001", addr: "660000, г. Красноярск, ул. Примерная, 1" };
export const MANAGER = { name: "Ирина Соколова", post: "Ваш менеджер", phone: "+7 000 000-00-17", mail: "sokolova@example.ru", hours: "Пн–пт, 9:00–18:00 по Красноярску", deputy: "Если не отвечает: Олег Климов, +7 000 000-00-18" };

const V = 7, KEY = "b2b-demo-v5";
const D = (id: string, name: string, n: number, city: string, type: Price, limit: number, days: number, access: Dealer["access"], contact: string): Dealer =>
  ({ id, name, inn: "00000001" + n, kpp: "000001001", city, type, limit, days, mail: `${id}@example.ru`, access, contact, addr: [`г. ${city}, ул. Складская, ${n - 10}`, `г. ${city}, пр. Примерный, ${n}, магазин`] });
const DEALERS: Dealer[] = [
  D("zav", "ООО «Мастерская на Заводской»", 21, "Красноярск", "a", 600000, 30, "активен", "Павел Андреев"),
  D("snab", "ООО «Заводская Снаб»", 22, "Ачинск", "b", 250000, 14, "активен", "Павел Андреев"),
  D("kvarc", "ООО «Кварц-Крепёж»", 23, "Новосибирск", "a", 500000, 30, "активен", "Олег Пак"),
  D("sever", "ИП Северов А. А.", 24, "Норильск", "b", 150000, 14, "активен", "Антон Северов"),
  D("baza", "ООО «Стройбаза 12»", 25, "Абакан", "b", 300000, 21, "не входил", "Мария Титова"),
  D("doma", "ООО «Всё для дома»", 26, "Иркутск", "a", 400000, 30, "активен", "Инна Ким"),
  D("les", "ООО «Леспромторг»", 27, "Канск", "b", 200000, 14, "нет доступа", "Игорь Лис"),
  D("vostok", "ООО «Восток-Инструмент»", 28, "Чита", "a", 350000, 30, "не входил", "Денис Юн"),
];
const BUYER_MAX = 200000; // сколько закупщик заказывает без руководителя
/** дней в пути до города дилера */
const ETA: Record<string, number> = { "Красноярск": 3, "Ачинск": 2, "Новосибирск": 3, "Норильск": 9, "Абакан": 3, "Иркутск": 4, "Канск": 2, "Чита": 6 };
const CARRIERS = ["ТК «Вектор»", "ТК «Сибирь-Экспресс»"];

function build(): DB {
  let s = 20261215;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
  const d0 = new Date(); d0.setHours(10, 20, 0, 0);
  const now = Math.min(d0.getTime(), Date.now() - 6e4), orders: Order[] = [];
  DEALERS.forEach((d, di) => {
    // постоянный набор дилера: берёт его примерно раз в месяц, поэтому «Пора дозаказать» считается, а не придумано
    const own = pool.filter((_, i) => i % DEALERS.length === di || (i * 7) % DEALERS.length === di), reg = own.slice(2, 8);
    const ages = di < 2 ? [0, 1, 2, 4, 7, 45, 61, 83, 108, 139, 166, 201, 240, 287, 330] : [di === 2 || di === 5 ? 0 : 1, 2, 5, 47, 78, 120, 170];
    ages.forEach((age, k) => {
      const at = now - age * DAY - Math.floor(rnd() * 7) * 36e5 * (age ? 1 : 0.2);
      const old = k >= 5, set = new Map<number, P>();
      if ([5, 6, 7, 9].includes(k)) reg.forEach((p) => set.set(p.id, p));
      for (let n = 4 + Math.floor(rnd() * 5); n > 0; n--) { const p = pick(old ? own : own.slice(8)); set.set(p.id, p); }
      const lines: OLine[] = [...set.values()].map((p) => ({ ...poolLine(p.id, p.pack * (1 + Math.floor(rnd() * (p.r > 2500 ? 3 : 8)))), price: p[d.type], note: "" }));
      const status: Status = k === 0 ? "check" : k === 1 ? "ok" : age < 20 ? (k === 2 ? (di % 2 ? "road" : "pack") : k === 3 ? "road" : "ship") : k === 8 ? "no" : "done";
      const o: Order = {
        no: "", dealer: d.id, at, src: k % 3 === 1 ? "1С" : "сайт", status, lines, sum: lines.reduce((a, l) => a + l.q * l.price, 0),
        way: k > 4 && k % 4 === 2 ? "Самовывоз" : "Транспортная компания", address: d.addr[k % 2], comment: "", own: k % 3 ? "" : `З-${140 - k}`,
      };
      o.log = status === "check" || status === "no" ? {} : { ok: Math.min(at + 2 * 36e5, now - 6e5) };
      if (status === "pack") o.log.pack = now - 2 * 36e5;
      if (status === "ship" || status === "road" || status === "done") {
        const eta = ETA[d.city] * DAY;
        o.shipAt = status === "ship" ? now - 3 * 36e5 : status === "road" ? now - eta * 0.6 : at + 2 * DAY;
        o.log.ok = Math.min(o.log.ok!, o.shipAt - 36e5); o.log.pack = o.shipAt - 5e6; o.log.ship = o.shipAt;
        if (o.way !== "Самовывоз" && status !== "ship") o.log.road = o.shipAt + 5 * 36e5;
        if (status === "done") o.log.done = o.shipAt + eta;
        o.due = o.shipAt + d.days * DAY;
        if (o.way !== "Самовывоз") { o.carrier = pick(CARRIERS); if (status !== "ship") o.track = String(40000000 + Math.floor(rnd() * 9e6)); }
        if (age > 40 && !(k === 5 && di % 3 === 0)) o.paidAt = Math.min(o.due - DAY * 2, now - DAY);
      }
      orders.push(o);
    });
  });
  { // заказ, который уже ждёт руководителя
    const t = DEALERS[0].type, lines = pool.filter((p) => p.r > 2500).slice(8, 12).map((p) => ({ ...poolLine(p.id, Math.ceil(40 / p.pack) * p.pack), price: p[t], note: "" })), sum = lines.reduce((a, l) => a + l.q * l.price, 0);
    orders.push({ no: "", dealer: "zav", at: now - 18e5, src: "сайт", status: "boss", lines, sum, way: "Транспортная компания", address: DEALERS[0].addr[0], comment: "Запас на январь, пока есть на складе.", own: "", by: DEALERS[0].contact, boss: { limit: BUYER_MAX } });
  }
  orders.sort((x, y) => x.at - y.at).forEach((o, i) => { o.no = String(3100 + i * 3); if (o.shipAt) o.upd = `УП-${1200 + i}`; });
  orders.reverse();
  const bid = (id: string, dealer: string, at: number, from: number, off: number, note: string, x: Partial<Bid> = {}): Bid => {
    const me = DEALERS.find((k) => k.id === dealer)!, t = me.type, lines = pool.filter((p) => p.r > 1500).slice(from, from + 4).map((p) => ({ ...poolLine(p.id, Math.ceil(20 / p.pack) * p.pack), price: p[t], note: "" }));
    return { id, dealer, at, off, note, lines, state: "new", way: "Транспортная компания", address: me.addr[0], comment: "", own: "", ...x };
  };
  const reply = bid("11", "zav", now - DAY, 4, 5, "Берём на новый участок, в следующем месяце повторим.");
  Object.assign(reply, { state: "reply", prices: reply.lines.map((l) => Math.round(l.price * 0.96)), text: "Пять процентов не получается, четыре дам. Если повторите в январе, вернёмся к разговору.", until: now + 2 * DAY });
  const way = orders.find((o) => o.dealer === "zav" && o.track);
  const talk: Record<string, Msg[]> = {
    zav: [
      { from: "dealer", who: "Павел Андреев", at: now - DAY - 18e5, text: "Ирина, добрый день! Заказ уже уехал?", order: way?.no },
      { from: "manager", who: MANAGER.name, at: now - DAY - 9e5, text: way ? `Здравствуйте, Павел! Да, отправили ${day(way.shipAt!)}. ${way.carrier}, накладная ${way.track}.` : "Здравствуйте, Павел! Да, уже в пути.", order: way?.no },
      { from: "manager", who: MANAGER.name, at: now - 36e5, text: "По вашему запросу дала четыре процента. Посмотрите, цена действует до послезавтра.", bid: "11" },
    ],
    kvarc: [{ from: "dealer", who: "Олег Пак", at: now - 12e5, text: "Ирина, запрос на скидку отправил. Нужен ответ сегодня, завтра сдаём заявку на стройку.", bid: "12" }],
  };
  return {
    v: V, born: Date.now(), role: "dealer", dealer: "zav", view: false, chief: false, last: Date.now(), dealers: DEALERS, orders,
    requests: [{ id: "r1", name: "ООО «Мастер-Двор»", inn: "0000000131", contact: "Алексей Рябов", phone: "+7 000 000-00-31", at: now - DAY, state: "new" }],
    people: Object.fromEntries(DEALERS.map((d) => [d.id, [{ name: d.contact, role: "Закупщик", mail: d.mail, on: true, limit: BUYER_MAX }, { name: "Марина Белова", role: "Руководитель, подтверждает заказы", mail: `dir-${d.id}@example.ru`, on: true }, { name: "Елена Орлова", role: "Бухгалтер, только документы", mail: `buh-${d.id}@example.ru`, on: true }]])),
    carts: {}, fav: [], tour: 0, seen: { "dealer:zav": now - DAY / 2, "manager:zav": now },
    sets: [["На неделю", 3, 5, 10], ["Расходники на участок", 9, 4, 24]].map(([name, from, n, q], i) => ({ id: "s" + i, dealer: "zav", name: String(name), lines: pool.filter((p) => p.r < 1500).slice(Number(from), Number(from) + Number(n)).map((p) => poolLine(p.id, fit(Number(q), p.pack))) })),
    chats: talk,
    bids: [bid("12", "kvarc", now - 2 * 36e5, 0, 7, "Выиграли поставку на стройку. Если дадите семь процентов, заберём всё сразу."), reply],
  };
}

let db: DB | null = null;
const subs = new Set<() => void>();
function get(): DB {
  if (db) return db;
  try { const x = JSON.parse(localStorage.getItem(KEY) ?? "null") as DB | null; if (x?.v === V && Date.now() - x.born < DAY) return (db = x); } catch { /* без хранилища */ }
  return (db = build());
}
export function update(f: (d: DB) => Partial<DB>) {
  const d = get(); db = { ...d, ...f(d) };
  try { localStorage.setItem(KEY, JSON.stringify(db)); } catch { /* без хранилища */ }
  subs.forEach((x) => x());
}
const sub = (f: () => void) => {
  subs.add(f);
  const other = (e: StorageEvent) => { if (e.key === KEY) { db = null; f(); } }; // соседняя вкладка
  addEventListener("storage", other);
  return () => { subs.delete(f); removeEventListener("storage", other); };
};
/** null — пока страница не ожила в браузере: даты считаются от сегодняшнего дня посетителя */
export const useDemo = (): DB | null => useSyncExternalStore(sub, get, () => null);
export const reset = () => { db = build(); update(() => ({})); };

/* короткое сообщение внизу экрана */
let msg = ""; let timer = 0; const tsubs = new Set<() => void>();
export function say(t: string) { msg = t; tsubs.forEach((f) => f()); clearTimeout(timer); timer = window.setTimeout(() => { msg = ""; tsubs.forEach((f) => f()); }, 3500); }
export const useSay = () => useSyncExternalStore((f) => { tsubs.add(f); return () => { tsubs.delete(f); }; }, () => msg, () => "");

/* расчёты */
export const dealerOf = (d: DB, id = d.dealer) => d.dealers.find((x) => x.id === id) ?? d.dealers[0];
export const typeOf = (d: DB | null): "a" | "b" | "r" => (!d ? "a" : d.role === "guest" ? "r" : dealerOf(d).type);
/** сотрудник, который смотрит кабинет дилера, заказать не может */
export const canBuy = (d: DB | null) => !!d && d.role !== "guest" && !d.view;
export const owes = (o: Order) => !!o.upd && !o.paidAt;
export const debtOf = (d: DB, id = d.dealer) => d.orders.reduce((s, o) => s + (o.dealer !== id ? 0 : owes(o) ? dueSum(o) : o.paidAt && o.claim?.ok && o.paidAt <= o.claim.at ? dueSum(o) - o.sum : 0), 0); // акт принят после оплаты — переплата уменьшает общий долг
export const lateOf = (d: DB, id = d.dealer) => d.orders.reduce((s, o) => s + (o.dealer === id && owes(o) && o.due! < Date.now() ? dueSum(o) : 0), 0);
/** поставщик не видит заказ, пока его не подтвердил руководитель дилера */
export const sent = (o: Order) => !o.boss || !!o.boss.ok;
export const ordersOf = (d: DB, id = d.dealer) => d.orders.filter((o) => o.dealer === id && (d.role === "dealer" && !d.view || sent(o)));
export const headOf = (d: DB, id = d.dealer) => (d.people[id] ?? []).find((p) => p.on && p.role.startsWith("Руководитель"));
const buyerOf = (d: DB, id = d.dealer) => (d.people[id] ?? [])[0];
/** лимит закупщика на один заказ; null — подтверждать некому или не нужно */
export const buyerMax = (d: DB, id = d.dealer) => (d.role !== "dealer" || d.chief || !headOf(d, id) ? null : buyerOf(d, id)?.limit ?? null);
const who = (d: DB, id = d.dealer) => (d.role === "manager" ? MANAGER.name : d.chief ? headOf(d, id)?.name : buyerOf(d, id)?.name);
const cartKey = (d: DB) => (d.role === "manager" ? "m:" + d.dealer : "me"); // у закупщика одна корзина на обе организации
const NONE: Line[] = [];
export const cartOf = (d: DB | null) => (d && d.carts[cartKey(d)]) || NONE;

/* действия */
export const toLine = (p: Item, q: number): Line => ({ id: p.id, sku: p.sku, name: p.name, img: p.img, sub: p.sub, pack: p.pack, q, a: p.price_a, b: p.price_b, r: p.retail });
export const poolLine = (id: number, q: number): Line => { const p = pool.find((x) => x.id === id)!; return { id, sku: p.sku, name: p.name, img: p.img, sub: p.sub, pack: p.pack, q, a: p.a, b: p.b, r: p.r }; };
export const fit = (q: number, pack: number) => Math.min(99990, Math.max(pack, Math.ceil((q || 0) / pack) * pack));
const setCart = (f: (c: Line[]) => Line[]) => update((d) => ({ carts: { ...d.carts, [cartKey(d)]: f(cartOf(d)) } }));
export function addLines(ls: Line[], quiet = false) {
  if (!canBuy(get())) { say(get().role === "guest" ? "Заказ доступен после регистрации" : "В режиме просмотра заказать нельзя"); return false; }
  setCart((c) => {
    const n = [...c];
    for (const l of ls) { const i = n.findIndex((x) => x.id === l.id), q = fit(l.q, l.pack); if (i < 0) n.push({ ...l, q }); else n[i] = { ...n[i], q: fit(n[i].q + q, l.pack) }; }
    return n;
  });
  if (!quiet) say(ls.length === 1 ? "Добавлено в корзину" : `Добавлено позиций: ${ls.length}`);
  return true;
}
export const setQty = (id: number, q: number) => setCart((c) => c.map((l) => (l.id === id ? { ...l, q: fit(q, l.pack) } : l)));
export const dropLines = (ids: number[]) => setCart((c) => c.filter((l) => !ids.includes(l.id)));
export const toggleFav = (ls: Line[], on?: boolean) => update((d) => {
  const has = (l: Line) => d.fav.some((x) => x.id === l.id), add = on ?? !ls.every(has);
  return { fav: add ? [...d.fav, ...ls.filter((l) => !has(l))] : d.fav.filter((x) => !ls.some((l) => l.id === x.id)) };
});
const nextNo = (d: DB) => String(Math.max(...d.orders.map((x) => Number(x.no))) + 3);
export function place(o: Pick<Order, "way" | "address" | "comment" | "own">, set?: Line[]): string { // set — заказ по шаблону, корзину не трогаем
  const d = get(), me = dealerOf(d), { rows, sum } = calc(set ?? cartOf(d), me.type), no = nextNo(d), mgr = d.role === "manager", max = buyerMax(d), boss = max !== null && sum > max ? { limit: max } : undefined;
  const order: Order = {
    ...o, no, dealer: me.id, at: Date.now(), src: mgr ? "менеджер" : "сайт", status: mgr ? "ok" : boss ? "boss" : "check", log: mgr ? { ok: Date.now() } : {}, by: who(d), boss, sum, over: debtOf(d) + sum > me.limit,
    lines: rows.map(({ l, q, price, note }) => ({ ...l, q, price, note })),
  };
  update((x) => ({ orders: [order, ...x.orders], ...(set ? {} : { carts: { ...x.carts, [cartKey(x)]: [] } }) }));
  return no;
}
/* шаблоны заказов */
/** то же название — обновляем старый шаблон; возвращает true, если он был */
export function saveSet(name: string, ls: Line[]): boolean {
  const d = get(), m = new Map<number, Line>(); // акция могла разбить товар на две строки
  for (const { id, sku, name: t, img, sub: k, pack, q, a, b, r } of ls) m.set(id, { id, sku, name: t, img, sub: k, pack, a, b, r, q: q + (m.get(id)?.q ?? 0) });
  const old = d.sets.find((x) => x.dealer === d.dealer && x.name.toLowerCase() === name.toLowerCase()), lines = [...m.values()];
  update((x) => ({ sets: old ? x.sets.map((y) => (y.id === old.id ? { ...y, name, lines } : y)) : [{ id: "s" + Date.now(), dealer: x.dealer, name, lines }, ...x.sets] }));
  return !!old;
}
export const setLines = (id: string, lines: Line[]) => update((d) => ({ sets: d.sets.map((x) => (x.id === id ? { ...x, lines } : x)) }));
export const dropSet = (id: string) => update((d) => ({ sets: d.sets.filter((x) => x.id !== id) }));
/* чат с менеджером */
const NOMSG: Msg[] = [];
export const chatOf = (d: DB, id: string) => d.chats[id] ?? NOMSG;
const side = (d: DB): Msg["from"] => (d.role === "manager" ? "manager" : "dealer");
export const unread = (d: DB, id: string) => { const me = side(d), at = d.seen[`${me}:${id}`] ?? 0; return chatOf(d, id).filter((m) => m.from !== me && m.at > at).length; };
export const read = (id: string) => update((d) => ({ seen: { ...d.seen, [`${side(d)}:${id}`]: Date.now() } }));
/** заготовка вместо менеджера: о заказе отвечает по его настоящему состоянию в демо */
function autoReply(d: DB, text: string, no?: string): string {
  const t = text.toLowerCase(), o = no ? d.orders.find((x) => x.no === no) : undefined;
  if (/перезвон|позвон/.test(t)) return "Хорошо, перезвоню в рабочее время на номер из вашей карточки.";
  if (/скидк|дешевле|цен[аыу]/.test(t)) return "Соберите корзину от 30 000 ₽ и нажмите «Запросить свою цену». Увижу все позиции и отвечу ценой по каждой.";
  if (/расхожден|недостач|брак|пересорт/.test(t)) return "Акт получила. Проверю со складом и отвечу здесь.";
  if (/замен|аналог|подбер|не наш[её]л/.test(t)) return "Посмотрю, что есть у нас и у поставщиков, и пришлю варианты сюда.";
  if (/документ|сч[её]т|акт|упд/.test(t)) return "Счёт и УПД лежат в самом заказе, акт сверки в разделе «Взаиморасчёты». Если нужны бумажные оригиналы, напишите адрес.";
  if (o) {
    if (o.status === "check") return `Заказ № ${o.no} у меня, проверяю наличие. Как согласую, в нём откроется счёт.`;
    if (o.status === "ok") return `По заказу № ${o.no} счёт выставлен. Отгрузим завтра, накладную пришлю.`;
    if (o.status === "pack") return `Заказ № ${o.no} собирают на складе. Как передадим перевозчику, в заказе появится трек-номер.`;
    if (o.status === "ship" || o.status === "road") return o.track ? `Заказ № ${o.no} отправили ${day(o.shipAt!)}. ${o.carrier}, накладная ${o.track}. Ждите ${day(cargoOf(o, d).eta)}.` : o.carrier ? `Заказ № ${o.no} отгрузили ${day(o.shipAt!)}, жду накладную от перевозчика.` : `Заказ № ${o.no} собран, можно забирать со склада.`;
    if (o.status === "done") return `Заказ № ${o.no} отмечен как полученный. Что-то не так? Напишите, какой товар.`;
    return `Заказ № ${o.no} отменён. Его можно повторить, цены пересчитаются на сегодня.`;
  }
  if (/отгруз|когда|достав|где заказ/.test(t)) return "Выберите заказ под сообщением, и я отвечу точно по нему. Обычно отгружаем на следующий день после согласования.";
  return "Вижу ваше сообщение. Уточню и отвечу здесь же.";
}
export function write(id: string, text: string, order?: string) {
  const push = (m: Omit<Msg, "at">) => update((d) => ({ chats: { ...d.chats, [id]: [...chatOf(d, id), { ...m, at: Date.now() }] } }));
  const d = get(), from = side(d);
  push({ from, who: who(d, id) ?? dealerOf(d, id).contact, text, order });
  if (from === "dealer") setTimeout(() => { if (get().role === "dealer") push({ from: "manager", who: MANAGER.name, text: autoReply(get(), text, order), order }); }, 1400);
}

/* своя цена */
export const bidSum = (ls: OLine[], prices?: number[]) => ls.reduce((s, l, i) => s + l.q * (prices?.[i] ?? l.price), 0);
export function askBid(off: number, note: string, o: Pick<Order, "way" | "address" | "comment" | "own">): string {
  const d = get(), me = dealerOf(d), id = String(Math.max(...d.bids.map((x) => Number(x.id))) + 1);
  const b: Bid = { ...o, id, dealer: me.id, at: Date.now(), off, note, state: "new", lines: calc(cartOf(d), me.type).rows.map(({ l, q, price, note: n }) => ({ ...l, q, price, note: n })) };
  update((x) => ({ bids: [b, ...x.bids], carts: { ...x.carts, [cartKey(x)]: [] } }));
  return id;
}
export const answer = (id: string, prices: number[] | null, text: string) => update((d) => ({ bids: d.bids.map((b) => (b.id !== id ? b : prices ? { ...b, state: "reply" as const, prices, text, until: Date.now() + 3 * DAY } : { ...b, state: "no" as const, text })) }));
/** Цена уже согласована, поэтому счёт сразу; сверх лимита решает менеджер */
export function takeBid(id: string): Order | null {
  const d = get(), b = d.bids.find((x) => x.id === id);
  if (!b?.prices || b.state !== "reply" || !canBuy(d)) return null;
  const me = dealerOf(d, b.dealer), sum = bidSum(b.lines, b.prices), over = debtOf(d, me.id) + sum > me.limit, no = nextNo(d), max = buyerMax(d, me.id), boss = max !== null && sum > max ? { limit: max } : undefined;
  const order: Order = { no, dealer: me.id, at: Date.now(), src: "сайт", status: boss ? "boss" : over ? "check" : "ok", log: boss || over ? {} : { ok: Date.now() }, by: who(d, me.id), boss, agreed: true, sum, over, way: b.way, address: b.address, comment: b.comment, own: b.own, lines: b.lines.map((l, i) => ({ ...l, price: b.prices![i], note: l.note || (b.prices![i] < l.price ? `Цена по запросу № ${id}` : "") })) };
  update((x) => ({ orders: [order, ...x.orders], bids: x.bids.map((y) => (y.id === id ? { ...y, state: "used" as const, order: no } : y)) }));
  return order;
}
export const patch = (no: string, f: (o: Order, d: DB) => Partial<Order>) => update((d) => ({ orders: d.orders.map((o) => { if (o.no !== no) return o; const x = f(o, d); return { ...o, ...x, ...(x.status && x.status !== o.status ? { log: { ...o.log, [x.status]: Date.now() } } : {}) }; }) }));
/** путь груза по накладной: считается от даты отгрузки и города, перевозчик вымышленный */
export function cargoOf(o: Order, d: DB) {
  const to = dealerOf(d, o.dealer).city, from = to === "Красноярск" ? "Новосибирск" : "Красноярск", at = o.shipAt ?? Date.now(), span = (ETA[to] ?? 4) * DAY, eta = at + span;
  const end = o.status === "done" ? o.log?.done ?? eta : Date.now();
  const events = [
    { at, text: `Принят на складе, ${from}` }, { at: at + 5 * 36e5, text: `Выехал из города ${from}` },
    { at: at + span * 0.5, text: "Прошёл сортировочный центр" }, { at: eta - 6 * 36e5, text: `Прибыл на терминал, ${to}` },
  ].filter((e, i) => !i || e.at <= end);
  return { from, to, eta, events: o.status === "done" ? [...events, { at: end, text: "Получен" }] : events };
}
export function claim(no: string, i: number, q: number, kind: string) {
  const o = get().orders.find((x) => x.no === no)!, l = o.lines[i];
  patch(no, () => ({ claim: { at: Date.now(), i, q, kind } }));
  write(o.dealer, `${kind} в заказе: ${l.name}, ${q} шт. Составили акт о расхождениях.`, no);
}
/** менеджер принял претензию: долг по УПД уменьшается на эту сумму */
export function claimOk(no: string) {
  const o = get().orders.find((x) => x.no === no)!, l = o.lines[o.claim!.i];
  patch(no, () => ({ claim: { ...o.claim!, ok: true } }));
  write(o.dealer, `Акт приняли: ${l.name}, ${o.claim!.q} шт. Уменьшили ваш долг на ${rub(o.claim!.q * l.price)}.`, no);
}
/** сколько платить по УПД с учётом принятого акта о расхождениях */
export const dueSum = (o: Order) => o.sum - (o.claim?.ok ? o.claim.q * o.lines[o.claim.i].price : 0);
export const approve = (no: string) => patch(no, (o) => ({ status: "ok", ...(o.boss ? { boss: { ...o.boss, ok: o.boss.ok ?? "Руководитель" } } : {}) }));
export const bossOk = (no: string) => patch(no, (o, d) => ({ status: o.agreed && !o.over ? "ok" : "check", boss: { ...o.boss!, ok: headOf(d, o.dealer)?.name ?? "Руководитель" } }));
export const bossNo = (no: string, why: string) => patch(no, (o) => ({ status: "no", boss: { ...o.boss!, no: why } }));
export const ship = (no: string) => patch(no, (o, d) => ({ status: "ship", shipAt: Date.now(), upd: `УП-${1200 + d.orders.filter((x) => x.upd).length * 2}`, due: Date.now() + dealerOf(d, o.dealer).days * DAY, carrier: o.way === "Самовывоз" ? undefined : CARRIERS[0] }));
/** повтор заказа: в корзину идут сегодняшние цены, акции пересчитает корзина */
export const again = (ls: OLine[]) => { const m = new Map<number, Line>(); for (const { price: _p, note: _n, ...l } of ls) m.set(l.id, { ...l, q: l.q + (m.get(l.id)?.q ?? 0) }); return addLines([...m.values()]); };

/** Покупки дилера по отгрузкам и товары, которые пора взять снова: обычный промежуток 7–90 дней, прошло в 1,2–3 раза больше */
export function purchases(d: DB, id = d.dealer) {
  const m = new Map<number, { l: OLine; q: number; sum: number; times: number[]; lastQ: number }>();
  for (const o of ordersOf(d, id)) if (o.shipAt) for (const l of o.lines.filter((x, i, a) => a.findIndex((y) => y.id === x.id) === i)) {
    const same = o.lines.filter((x) => x.id === l.id), q = same.reduce((s, x) => s + x.q, 0); // акция могла разбить товар на две строки
    const x = m.get(l.id) ?? { l, q: 0, sum: 0, times: [], lastQ: q };
    x.q += q; x.sum += same.reduce((s, y) => s + y.q * y.price, 0); x.times.push(o.shipAt); m.set(l.id, x);
  }
  const all = [...m.values()].map((x) => {
    const t = x.times.sort((a, b) => a - b), gap = t.length > 1 ? (t.at(-1)! - t[0]) / (t.length - 1) / DAY : 0, since = (Date.now() - t.at(-1)!) / DAY;
    return { ...x, last: t.at(-1)!, gap: Math.round(gap), since: Math.round(since), due: t.length > 2 && gap >= 7 && gap <= 90 && since > gap * 1.2 && since < gap * 3 };
  });
  return { all: all.sort((a, b) => b.last - a.last || b.sum - a.sum), due: all.filter((x) => x.due) };
}

/* вид */
export const rub = (n: number) => n.toLocaleString("ru-RU", { maximumFractionDigits: 2 }) + " ₽";
export const day = (t: number) => new Date(t).toLocaleDateString("ru-RU", { day: "2-digit", month: "2-digit", year: "numeric" });
export const num = (n: number) => n.toLocaleString("ru-RU");
export const word = (n: number, a: string, b: string, c: string) => { const x = n % 10, y = n % 100; return x === 1 && y !== 11 ? a : x >= 2 && x <= 4 && (y < 10 || y > 20) ? b : c; };
export function pay(o: Order): [string, string] {
  if (o.status === "no") return ["", ""];
  if (o.paidAt) return [`Оплачен ${day(o.paidAt)}`, "good"];
  if (!o.due) return ["Оплата после отгрузки", ""];
  const n = Math.ceil((Date.now() - o.due) / DAY);
  return n > 0 ? [`Просрочен на ${n} ${word(n, "день", "дня", "дней")}`, "bad"] : [`Оплатить до ${day(o.due)}`, ""];
}
