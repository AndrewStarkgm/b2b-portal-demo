// Заявка → строки «артикул или название + количество». Уроки: столбец цены или остатка не принимать за количество, читать все листы.
export type Ask = { sku?: string; name?: string; q: number; noQty?: boolean };
const SKU = /(?:tk|тк)[\s-]*(\d{6})(?!\d)/i, n = (s: string) => Number(s.replace(/[\s ]/g, "").replace(",", "."));
const isNum = (s: string) => /^\d[\d\s ]*([.,]\d+)?$/.test(s);
const QTY = /кол-?\s*во|колич|заказ|нужно|\bqty\b/i, BAD = /цен|руб|₽|сумм|стоим|остат|налич|склад|розн|опт|выгод|ррц/i, NAME = /наимен|назван|товар|номенкл/i;
/** одна ячейка: «Молоток-гвоздодёр 454 г — 10 шт», «TK-101234 5» */
function one(t: string): Ask | null {
  const s = t.replace(/^\s*\d{1,3}[.)]\s+/, "").trim(), k = s.match(SKU);
  const rest = k ? s.replace(k[0], " ") : s;
  const m = k ? rest.match(/(\d+)\s*(?:шт|уп|пар)?\.?\s*$/i) : rest.match(/^(.*?)[\s,;:—–-]+(\d+)\s*(?:шт|уп|пар[аы]?|компл?)\.?\s*$/i) ?? rest.match(/^(.*?)\s*[—–:=]\s*(\d+)\s*$/);
  const q = m ? Number(k ? m[1] : m[2]) : 0;
  if (k) return { sku: "TK-" + k[1], q: q || 1, noQty: !q };
  const name = (m ? m[1] : rest).trim();
  return /[a-zа-яё]{3}/i.test(name) ? { name, q: q || 1, noQty: !q } : null;
}
function head(rows: string[][]) {
  let qc = -1, nc = -1, from = 0;
  for (let i = 0; i < Math.min(rows.length, 15); i++) {
    const r = rows[i]; if (r.some((c) => SKU.test(c))) break;
    const q = r.findIndex((c) => c.length < 40 && QTY.test(c) && !BAD.test(c)), nm = r.findIndex((c) => c.length < 40 && NAME.test(c));
    if (q >= 0 && r.filter(Boolean).length > 1) { qc = q; nc = nm; from = i + 1; }
  }
  return { qc, nc, from };
}
/** без шапки строки берём, только если шапки нет ни на одном листе: иначе оглавление прайса станет заказом */
export function parseTable(rows: string[][], strict = false): Ask[] {
  if (!strict && rows.every((r) => r.filter(Boolean).length <= 1)) return rows.map((r) => one(r.find(Boolean) ?? "")).filter((x): x is Ask => !!x);
  const { qc, nc, from } = head(rows);
  if (qc < 0 && strict) return [];
  const out: Ask[] = [];
  for (const r of rows.slice(from)) {
    if (qc < 0 && r.filter(Boolean).length === 1) { const x = one(r.find(Boolean)!); if (x && (x.sku || !x.noQty)) out.push(x); continue; }
    const si = r.findIndex((c) => SKU.test(c)), sku = si >= 0 ? "TK-" + r[si].match(SKU)![1] : undefined;
    if (qc >= 0) {
      const q = isNum(r[qc] ?? "") ? Math.floor(n(r[qc])) : 0; if (q <= 0) continue; // в прайсе заказаны только заполненные строки
      const name = (nc >= 0 ? r[nc] : "") || r.filter((c, i) => i !== qc && /[а-яёa-z]{3}/i.test(c)).sort((a, b) => b.length - a.length)[0];
      if (sku || name) out.push({ sku, name: sku ? undefined : name, q });
    } else {
      // шапки нет: количество — единственное целое число в строке, иначе просим проверить
      const ns = r.filter((c, i) => i !== si && isNum(c) && Number.isInteger(n(c)) && n(c) > 0), q = ns.length === 1 ? n(ns[0]) : 0;
      const name = r.filter((c) => /[а-яёa-z]{3}/i.test(c)).sort((a, b) => b.length - a.length)[0];
      if (sku || (name && q)) out.push({ sku, name: sku ? undefined : name, q: q || 1, noQty: !q });
    }
  }
  return out;
}
export const parseAll = (t: string[][][]) => { const strict = t.some((x) => head(x).qc >= 0); const m = new Map<string, Ask>(); for (const a of t.flatMap((x) => parseTable(x, strict))) { const k = a.sku ?? a.name!.toLowerCase(), x = m.get(k); m.set(k, x ? { ...x, q: x.q + a.q } : a); } return [...m.values()]; };
