"use client";
// Путь на 2 минуты: пять шагов от поиска до счёта. «Дальше» нажимает ту же кнопку, что нажал бы посетитель; нажал сам — шаг тоже засчитан.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { approve, ordersOf, update, useDemo } from "@/lib/demo";

type Step = { name: string; text: string; url: string; at: string; hit: string; wait?: string };
const FIND = "/?q=" + encodeURIComponent("ключ разводной");
const STEPS: Step[] = [
  { name: "Найдите товар", text: "Мы уже набрали «ключ разводной». Цена сразу ваша, оптовая, рядом видно остатки. «Дальше» положит первый товар в корзину.", url: FIND, at: "/", hit: ".rows .add:not(:disabled)" },
  { name: "Загрузите заявку из Excel", text: "Мы взяли файл закупщика на семь строк: где-то артикул, где-то просто название. Портал нашёл товары сам и показал, чего нет.", url: "/cart#list", at: "/cart", hit: ".up .add:not(:disabled)", wait: "Читаем файл…" },
  { name: "Оформите заказ", text: "Акции посчитались сами. В итоге видно скидку и сколько останется по лимиту.", url: "/cart", at: "/cart", hit: "#order button.add" },
  { name: "Согласуйте за менеджера", text: "Заказ ушёл поставщику. Обычно решает его менеджер, здесь сыграйте за него.", url: "/cart", at: "/cart", hit: ".thanks button.btn:not(.ghost)" },
  { name: "Откройте счёт", text: "Менеджер согласовал, счёт готов. Его можно распечатать или сохранить в PDF.", url: "/cart", at: "/cart", hit: ".thanks a.btn[href*=schet]" },
];
const move = (tour: number) => update(() => ({ tour }));

/** Кнопка запуска в верхней плашке и в подвале */
export function TourStart({ className, children }: { className?: string; children: string }) {
  const go = useStart();
  return <button type="button" className={className} onClick={go}>{children}</button>;
}
function useStart() {
  const go = useRouter(), at = usePathname();
  return () => {
    update(() => ({ tour: 1, role: "dealer", dealer: "zav", view: false, chief: false }));
    if (at === "/") { history.pushState(null, "", "/demo/b2b" + FIND); dispatchEvent(new PopStateEvent("popstate")); } else go.push(FIND); // каталог уже открыт: он слушает popstate
    scrollTo({ top: 0 });
  };
}

export default function Tour() {
  const d = useDemo(), path = usePathname(), go = useRouter(), start = useStart(), [ready, setReady] = useState(false);
  const n = d?.tour ?? 0, step = STEPS[n - 1], here = !!step && path === step.at;

  // подсвечиваем нужную кнопку, как только она появилась; нажатие по ней засчитывает шаг
  useEffect(() => {
    setReady(false);
    if (!step || !here) return;
    let el: Element | null = null;
    const look = () => {
      const x = document.querySelector(step.hit);
      if (x === el) return;
      el?.removeAttribute("data-tour"); el = x; setReady(!!x);
      if (!x) return;
      x.setAttribute("data-tour", "");
      const r = x.getBoundingClientRect(), low = document.querySelector(".tour")?.getBoundingClientRect().top ?? innerHeight;
      if (r.top < 130 || r.bottom > Math.min(innerHeight, innerWidth > 820 ? innerHeight : low) - 16) x.scrollIntoView({ block: "center" });
    };
    const hit = (e: MouseEvent) => {
      if (!(e.target as Element).closest?.(step.hit)) return;
      setTimeout(() => { move(n + 1); if (n === 1) go.push(STEPS[1].url); }, n === 1 ? 500 : 0); // даём увидеть «Добавлено в корзину»
    };
    look();
    const t = setInterval(look, 200);
    document.addEventListener("click", hit);
    return () => { clearInterval(t); document.removeEventListener("click", hit); el?.removeAttribute("data-tour"); };
  }, [n, step, here, go]);

  if (!d || n < 0 || d.view) return null;
  if (n === 0) return path !== "/" ? null : <aside className="tour" aria-label="Путь на 2 минуты">
    <b>Впервые здесь?</b><p>Покажем главное за 2 минуты: от поиска товара до счёта, пять шагов.</p>
    <div className="line"><button type="button" className="btn" onClick={start}>Начать</button><button type="button" className="link" onClick={() => move(-1)}>Посмотрю сам</button></div></aside>;
  if (!step) return <aside className="tour" aria-label="Путь на 2 минуты">
    <b>Готово: от поиска до счёта</b><p>Дальше можно попросить скидку на большой заказ и ответить на запрос за менеджера.</p>
    <div className="line"><Link className="btn" href="/lk/bids" onClick={() => move(-1)}>Запросы цены</Link><Link className="btn ghost" href="/show" onClick={() => move(-1)}>Показать на ваших товарах</Link><button type="button" className="link" onClick={() => move(-1)}>Закрыть</button></div></aside>;

  const next = () => {
    const el = here && document.querySelector<HTMLElement>(step.hit);
    if (el) return el.click();
    // посетитель ушёл с нужного экрана: продолжаем с того места, где он остался
    const last = ordersOf(d)[0];
    if (n === 4) { if (last.status === "check" || last.status === "boss") approve(last.no); move(5); return; }
    if (n === 5) { move(6); go.push(`/lk/doc/schet/${last.no}`); return; }
    if (n === 1) return start();
    go.push(step.url);
  };
  const lost = !here && n < 4;
  return <aside className="tour" aria-label="Путь на 2 минуты">
    <small>Шаг {n} из {STEPS.length}</small><i aria-hidden="true">{STEPS.map((s, i) => <u key={s.name} className={i < n ? "on" : ""} />)}</i>
    <div aria-live="polite"><b>{step.name}</b><p>{step.text}</p></div>
    <div className="line"><button type="button" className="btn" disabled={here && !ready && n < 4} onClick={next}>{lost ? "Вернуться к шагу" : here && !ready && n < 4 ? step.wait ?? "Секунду…" : "Дальше"}</button><button type="button" className="link" onClick={() => move(-1)}>Закончить</button></div></aside>;
}
