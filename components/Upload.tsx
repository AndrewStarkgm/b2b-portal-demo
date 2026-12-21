"use client";
// Заказ списком: вставить текст или загрузить файл → сверка с каталогом → в корзину.
import { useEffect, useRef, useState } from "react";
import { addLines, fit, num, rub, say, toLine, typeOf, useDemo, word, write } from "@/lib/demo";
import { parseAll, type Ask } from "@/lib/parse";
import { readTables, textRows, writeXlsx } from "@/lib/xlsx";
import type { Item } from "@/lib/state";
import { lostText } from "./Chat";
import { priceOf, shot } from "./Rows";

type Hit = { ask: Ask; p: Item | null; on: boolean; q: number };
const SAMPLE = "TK-101430\t12\nTK-100463\t20\nперчатки нитриловые размер XL — 30 шт\nключ разводной 305 мм - 4 шт\nмешки для мусора 75 шт — 10 шт\nбатарейка AAA 20 шт — 6 шт\nдомкрат гидравлический 3 т — 1 шт";
/** та же заявка настоящим файлом Excel: собираем и читаем его тем же кодом, что и файл посетителя */
const sampleFile = () => new File([writeXlsx([{ name: "Заявка", cols: [50, 14], rows: [["Наименование", "Количество"], ...SAMPLE.split("\n").map((l) => { const m = l.match(/^(.*?)(?:\t|\s[—-]\s)(\d+)/)!; return [m[1], Number(m[2])]; })] }]) as BlobPart], "zayavka.xlsx");
export default function Upload({ open }: { open: boolean }) {
  const d = useDemo(), t = typeOf(d), [text, setText] = useState(""), [hits, setHits] = useState<Hit[] | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState(""), [over, setOver] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  async function run(tables: string[][][]) {
    setErr(""); setHits(null);
    const all = parseAll(tables);
    if (!all.length) return setErr("Не нашли ни артикулов, ни количества. Нужны столбцы «Артикул» или «Наименование» и «Количество».");
    const asks = all.slice(0, 300);
    if (all.length > 300) setErr(`В файле ${num(all.length)} строк, в демо берём первые 300.`);
    setBusy(true);
    try {
      const r = await fetch("/demo/b2b/api/match", { method: "POST", body: JSON.stringify(asks.map(({ sku, name }) => ({ sku, name: name?.slice(0, 80) }))) });
      if (!r.ok) throw new Error();
      const ps = (await r.json()) as (Item | null)[];
      setHits(asks.map((ask, i) => ({ ask, p: ps[i], on: !!ps[i], q: ps[i] ? fit(ask.q, ps[i]!.pack) : ask.q })));
    } catch { setErr("Каталог не ответил, попробуйте ещё раз."); } finally { setBusy(false); }
  }
  async function take(f?: File | null) {
    if (!f) return;
    if (f.size > 5e6) return setErr("Файл больше 5 МБ.");
    try { await run(readTables(new Uint8Array(await f.arrayBuffer()), f.name)); } catch (e) { setErr((e as Error).message === "old" ? "Старый формат .xls или .doc. Сохраните файл как .xlsx или .docx." : "Не удалось прочитать файл. Подойдут .xlsx, .docx и .csv."); }
  }
  // путь на 2 минуты, шаг 2: курсор «нажал» на загрузку, берём файл-образец вместо окна выбора
  const pick = useRef(take);
  pick.current = take;
  useEffect(() => { const f = () => pick.current(sampleFile()); addEventListener("tour-file", f); return () => removeEventListener("tour-file", f); }, []);
  const good = hits?.filter((h) => h.p && h.on) ?? [], miss = hits?.filter((h) => !h.p) ?? [];
  const set = (i: number, x: Partial<Hit>) => setHits((h) => h!.map((y, k) => (k === i ? { ...y, ...x } : y)));
  return (
    <details className="box up" id="list" open={open || !!hits}>
      <summary>Заказ списком или из файла</summary>
      <div className={"drop" + (over ? " over" : "")} onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); take(e.dataTransfer.files[0]); }}>
        <textarea rows={5} aria-label="Список товаров" placeholder={"Артикул или название и количество, каждая позиция с новой строки\nTK-101430  12\nперчатки нитриловые XL — 30 шт"} value={text} onChange={(e) => setText(e.target.value)} />
        <div className="line">
          <button type="button" className="btn" disabled={busy || !text.trim()} onClick={() => run([textRows(text)])}>{busy ? "Сверяем…" : "Найти в каталоге"}</button>
          <button type="button" className="btn ghost" disabled={busy} onClick={() => file.current?.click()}>Загрузить Excel, Word или CSV</button>
          <button type="button" className="link" onClick={() => { setText(SAMPLE); run([textRows(SAMPLE)]); }}>Показать на примере</button>
          <input ref={file} type="file" hidden accept=".xlsx,.docx,.csv,.txt" onChange={(e) => { take(e.target.files?.[0]); e.target.value = ""; }} />
        </div>
        <p className="mute">Файл читается у вас в браузере. На сервер уходят только артикулы и названия для поиска. Заполненный прайс-лист тоже подойдёт.</p>
      </div>
      {err && <p className="fix bad" role="alert">{err}</p>}
      {hits && <>
        <p className="sumline">Нашли {good.length + hits.filter((h) => h.p && !h.on).length} из {hits.length}{miss.length ? `, ${word(miss.length, "не найдена", "не найдены", "не найдены")} ${miss.length}` : ""}. Строки с пометкой «проверьте» подобраны по названию.</p>
        <div className="scroll"><table className="tb cards pickt"><thead><tr><th></th><th>В заявке</th><th>В каталоге</th><th className="n">Кол-во</th><th className="n">Цена</th><th className="n">Сумма</th></tr></thead><tbody>
          {hits.map((h, i) => <tr key={i} className={h.p ? "" : "lost"}>
            <td>{h.p && <input type="checkbox" aria-label="Взять в заказ" checked={h.on} onChange={() => set(i, { on: !h.on })} />}</td>
            <td>{h.ask.sku ?? h.ask.name}<small>{h.ask.noQty ? "количество не указано" : `${num(h.ask.q)} шт.`}</small></td>
            <td>{h.p ? <div className="it"><img src={shot(h.p.img, "s")} alt="" width={44} height={44} /><div>{h.p.name}<small>{h.p.sku}{h.ask.sku ? "" : <b className="warn"> проверьте</b>}{h.q !== h.ask.q ? `, округлили до упаковки ${h.p.pack} шт.` : ""}</small></div></div> : <span className="warn">Нет в каталоге, спросим менеджера</span>}</td>
            <td className="n">{h.p && <input className="q" inputMode="numeric" aria-label="Количество" value={h.q} onChange={(e) => set(i, { q: Number(e.target.value.replace(/\D/g, "").slice(0, 5)) })} onBlur={() => set(i, { q: fit(h.q, h.p!.pack) })} />}</td>
            <td className="n">{h.p && rub(priceOf(h.p, t))}</td><td className="n">{h.p && rub(priceOf(h.p, t) * h.q)}</td>
          </tr>)}
        </tbody></table></div>
        <div className="line">
          <button type="button" className="add" disabled={!good.length} onClick={() => { if (addLines(good.map((h) => toLine(h.p!, h.q)))) { setHits(null); setText(""); } }}>Добавить в корзину: {good.length}</button>
          <button type="button" className="link" onClick={() => setHits(null)}>Отменить</button>
          {miss.length > 0 && d?.role === "dealer" && <button type="button" className="link" onClick={() => { write(d.dealer, lostText(miss.map((h) => ({ name: h.ask.sku ?? h.ask.name ?? "", q: h.ask.q })))); say("Отправлено менеджеру, ответ придёт в чат"); }}>Спросить менеджера о ненайденном</button>}
        </div>
      </>}
    </details>
  );
}
