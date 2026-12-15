"use client";
import Link from "next/link";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Find, Foot, Top } from "./Shell";

// Приём заявок сайта goodmg.ru. Задаётся при сборке для публикации; без него форма честно говорит, что ничего не отправила.
const LEAD = process.env.NEXT_PUBLIC_LEAD_URL ?? "";
const mask = (raw: string) => {
  const d = raw.replace(/\D/g, "").replace(/^[78]/, "").slice(0, 10);
  return !d ? "" : `+7 (${d.slice(0, 3)}` + (d.length > 3 ? `) ${d.slice(3, 6)}` : "") + (d.length > 6 ? `-${d.slice(6, 8)}` : "") + (d.length > 8 ? `-${d.slice(8)}` : "");
};
type Errs = Partial<Record<"name" | "phone" | "goods" | "file", string>>;

export default function Show() {
  const [phone, setPhone] = useState(""), [errs, setErrs] = useState<Errs>({}), [state, setState] = useState<"" | "send" | "done" | "local">(""), [fail, setFail] = useState("");
  const born = useRef(0), ix = useRef(0), end = useRef<HTMLHeadingElement>(null);
  useEffect(() => { born.current = Date.now(); }, []);
  useEffect(() => { if (state === "done" || state === "local") { scrollTo(0, 0); end.current?.focus(); } }, [state]);
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form), v = (k: string) => String(f.get(k) ?? "").trim(), file = f.get("file") as File | null, bad: Errs = {};
    if (!/^\p{L}[\p{L} .'’-]+$/u.test(v("name"))) bad.name = "Напишите имя буквами";
    if (!/^[2-9]\d{9}$/.test(phone.replace(/\D/g, "").slice(1))) bad.phone = "Нужен российский номер, 10 цифр после +7";
    if (!v("goods") && !file?.size) bad.goods = "Напишите сайт или чем торгуете, либо приложите прайс";
    if (file?.size && (!/\.(xlsx?|docx?|pdf)$/i.test(file.name) || file.size > 5 * 1024 * 1024)) bad.file = "Подойдёт Excel, Word или PDF до 5 МБ";
    setErrs(bad); setFail("");
    const first = Object.keys(bad)[0];
    if (first) return (form.elements.namedItem(first) as HTMLElement).focus();
    if (!LEAD) return setState("local");
    f.delete("goods"); if (!file?.size) f.delete("file");
    const add = { task: v("goods") || "Прайс во вложении", source: "demo-b2b", service: "B2B-портал: показать на наших товарах", guard: "1", js: "1", t: String(Date.now() - born.current), ix: String(ix.current) };
    for (const [k, x] of Object.entries(add)) f.set(k, x);
    setState("send");
    try {
      const r = await fetch(LEAD, { method: "POST", body: f, headers: { Accept: "application/json" } }), j = await r.json().catch(() => ({})) as { ok?: boolean; error?: string };
      if (r.ok && j.ok) return setState("done");
      setFail(j.error || "Заявка не отправилась. Попробуйте ещё раз или позвоните: +7 995 080-70-24.");
    } catch { setFail("Заявка не отправилась. Проверьте интернет или позвоните: +7 995 080-70-24."); }
    setState("");
  };
  const err = (k: keyof Errs) => errs[k] && <em id={`e-${k}`}>{errs[k]}</em>;
  const inv = (k: keyof Errs) => (errs[k] ? { "aria-invalid": true, "aria-describedby": `e-${k}` } : {});
  return <><Top find={<Find />} /><main className="page show">
    {state === "done" || state === "local" ? <div className="box thanks">
      <h1 ref={end} tabIndex={-1}>{state === "done" ? "Заявка у нас" : "Форма заполнена верно"}</h1>
      <p>{state === "done" ? "Позвоним, уточним товары и договоримся, когда показать портал." : "Отправка пока выключена: демо работает на рабочем компьютере. Данные никуда не ушли."}</p>
      <Link className="link" href="/">Вернуться в каталог</Link>
    </div> : <>
      <div className="sh-t">
        <h1>Покажем портал на ваших товарах</h1>
        <p className="lead">Соберём такой же каталог из 20–30 ваших позиций и пройдём по нему на созвоне: цены дилеров, заказ, счёт.</p>
        <ol><li><b>Вы присылаете сайт или прайс</b>Хватит ссылки или файла в Excel.</li><li><b>Мы собираем показ</b>Прайс никому не передаём и не публикуем.</li><li><b>Смотрим вместе</b>Разбираем, что нужно вашим дилерам и вашей 1С.</li></ol>
        <p className="mute">Портал делаем на 1С-Битрикс или Next.js, это демо собрано на Next.js. <a href="https://goodmg.ru/services/b2b-platform">Цены и сроки</a></p>
      </div>
      <form className="box sh-f" noValidate onSubmit={submit} onKeyDown={() => { ix.current++; }} onPointerDown={() => { ix.current++; }}>
        <label>Имя<input name="name" autoComplete="name" maxLength={60} {...inv("name")} />{err("name")}</label>
        <label>Телефон<input name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+7 (___) ___-__-__" value={phone} onChange={(e) => setPhone(mask(e.target.value))} {...inv("phone")} />{err("phone")}</label>
        <label>Сайт или чем торгуете<input name="goods" maxLength={500} placeholder="shop.ru или «крепёж и метизы»" {...inv("goods")} />{err("goods")}</label>
        <label>Прайс, если есть под рукой<input name="file" type="file" accept=".xls,.xlsx,.doc,.docx,.pdf" {...inv("file")} />{err("file")}</label>
        <input className="trap" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />
        {fail && <p className="warn" role="alert">{fail}</p>}
        <button className="btn" disabled={state === "send"}>{state === "send" ? "Отправляем…" : "Показать на моих товарах"}</button>
        <p className="mute">Нажимая кнопку, вы передаёте контакты, чтобы мы ответили на заявку. Как обрабатываем данные, написано в <a href="https://goodmg.ru/privacy">политике</a>.</p>
      </form>
    </>}
  </main><Foot show={false} /></>;
}
