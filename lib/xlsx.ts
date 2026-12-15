// Запись и чтение таблиц прямо в браузере, файл никуда не уходит.
import { strFromU8, strToU8, unzipSync, zipSync } from "fflate";
export type Cell = string | number | null | { v?: string | number; f?: string; s?: number; to?: string };
export type Sheet = { name: string; cols: number[]; rows: Cell[][]; freeze?: number };
const esc = (s: string) => s.replace(/[<>&"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", '"': "&quot;" })[c]!).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, "");
export const col = (i: number): string => (i > 25 ? col(Math.floor(i / 26) - 1) : "") + String.fromCharCode(65 + (i % 26));
const X = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', M = "http://schemas.openxmlformats.org/spreadsheetml/2006/main", R = "http://schemas.openxmlformats.org/officeDocument/2006/relationships", PK = "http://schemas.openxmlformats.org/package/2006";
/** стили: 0 обычный, 1 жирный, 2 шапка, 3 деньги, 4 процент, 5 поле для заказа, 6 ссылка, 7 крупный, 8 деньги жирным */
const STYLES = `${X}<styleSheet xmlns="${M}"><numFmts count="1"><numFmt numFmtId="164" formatCode="#,##0.00"/></numFmts><fonts count="5"><font><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><name val="Arial"/></font><font><b/><sz val="10"/><color rgb="FFFFFFFF"/><name val="Arial"/></font><font><u/><sz val="10"/><name val="Arial"/></font><font><b/><sz val="14"/><name val="Arial"/></font></fonts><fills count="4"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF2B3034"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF2B3"/></patternFill></fill></fills><borders count="2"><border/><border><left style="thin"/><right style="thin"/><top style="thin"/><bottom style="thin"/></border></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="9"><xf/><xf fontId="1" applyFont="1"/><xf fontId="2" fillId="2" applyFont="1" applyFill="1"/><xf numFmtId="164" applyNumberFormat="1"/><xf numFmtId="9" applyNumberFormat="1"/><xf fillId="3" borderId="1" applyFill="1" applyBorder="1"/><xf fontId="3" applyFont="1"/><xf fontId="4" applyFont="1"/><xf numFmtId="164" fontId="1" applyNumberFormat="1" applyFont="1"/></cellXfs></styleSheet>`;

export function writeXlsx(sheets: Sheet[]): Uint8Array {
  const f: Record<string, Uint8Array> = {}, put = (n: string, s: string) => { f[n] = strToU8(s); };
  put("[Content_Types].xml", `${X}<Types xmlns="${PK}/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`);
  put("_rels/.rels", `${X}<Relationships xmlns="${PK}/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  put("xl/workbook.xml", `${X}<workbook xmlns="${M}" xmlns:r="${R}"><sheets>${sheets.map((s, i) => `<sheet name="${esc(s.name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets><calcPr calcId="191029" fullCalcOnLoad="1"/></workbook>`);
  put("xl/_rels/workbook.xml.rels", `${X}<Relationships xmlns="${PK}/relationships">${sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId${sheets.length + 1}" Type="${R}/styles" Target="styles.xml"/></Relationships>`);
  put("xl/styles.xml", STYLES);
  sheets.forEach((s, i) => {
    const links: string[] = [];
    const rows = s.rows.map((r, y) => `<row r="${y + 1}">${r.map((c, x) => {
      if (c === null) return "";
      const o = typeof c === "object" ? c : { v: c }, ref = col(x) + (y + 1), st = o.s ? ` s="${o.s}"` : "";
      if (o.to) links.push(`<hyperlink ref="${ref}" location="${esc(o.to)}"/>`);
      if (o.f) return `<c r="${ref}"${st}><f>${esc(o.f)}</f></c>`;
      if (typeof o.v === "number") return `<c r="${ref}"${st}><v>${o.v}</v></c>`;
      return o.v ? `<c r="${ref}"${st} t="inlineStr"><is><t xml:space="preserve">${esc(o.v)}</t></is></c>` : `<c r="${ref}"${st}/>`;
    }).join("")}</row>`).join("");
    const fz = s.freeze ? `<pane ySplit="${s.freeze}" topLeftCell="A${s.freeze + 1}" activePane="bottomLeft" state="frozen"/>` : "";
    // порядок частей листа задан схемой: нарушишь — Excel сочтёт файл повреждённым
    put(`xl/worksheets/sheet${i + 1}.xml`, `${X}<worksheet xmlns="${M}"><sheetViews><sheetView workbookViewId="0"${i ? "" : ' tabSelected="1"'}>${fz}</sheetView></sheetViews><cols>${s.cols.map((w, x) => `<col min="${x + 1}" max="${x + 1}" width="${w}" customWidth="1"/>`).join("")}</cols><sheetData>${rows}</sheetData>${links.length ? `<hyperlinks>${links.join("")}</hyperlinks>` : ""}</worksheet>`);
  });
  return zipSync(f, { level: 6 });
}

const un = (s: string) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#x([\da-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n))).replace(/&amp;/g, "&");
const texts = (x: string, tag: string) => [...x.replace(/<(?:\w+:)?rPh[\s\S]*?<\/(?:\w+:)?rPh>/g, "").matchAll(new RegExp(`<(?:\\w+:)?${tag}(?:\\s[^>]*)?>([\\s\\S]*?)</(?:\\w+:)?${tag}>`, "g"))].map((m) => un(m[1])).join("");
/** Таблицы файла: у xlsx все листы, у docx все таблицы, остальное читаем как текст с разделителями. Пустые ячейки сохраняем, иначе столбцы съедут. */
export function readTables(buf: Uint8Array, name: string): string[][][] {
  if (buf[0] !== 0x50 || buf[1] !== 0x4b) {
    if (/\.(xls|doc)$/i.test(name)) throw new Error("old");
    let t = new TextDecoder("utf-8").decode(buf);
    if (t.includes("�")) t = new TextDecoder("windows-1251").decode(buf);
    return [textRows(t)];
  }
  let total = 0;
  const z = unzipSync(buf, { filter: (f) => { const ok = /^(xl\/(sharedStrings|worksheets\/[^/]+)|word\/document)\.xml$/.test(f.name); if (ok && (total += f.originalSize) > 60e6) throw new Error("big"); return ok; } });
  if (z["word/document.xml"]) {
    const d = strFromU8(z["word/document.xml"]);
    const t = [...d.matchAll(/<w:tbl>[\s\S]*?<\/w:tbl>/g)].map((m) => [...m[0].matchAll(/<w:tr[ >][\s\S]*?<\/w:tr>/g)].map((r) => [...r[0].matchAll(/<w:tc[ >][\s\S]*?<\/w:tc>/g)].map((c) => texts(c[0], "t").trim())));
    return t.length ? t : [textRows([...d.matchAll(/<w:p[ >][\s\S]*?<\/w:p>/g)].map((p) => texts(p[0], "t")).join("\n"))];
  }
  const ss = z["xl/sharedStrings.xml"] ? [...strFromU8(z["xl/sharedStrings.xml"]).matchAll(/<(?:\w+:)?si>([\s\S]*?)<\/(?:\w+:)?si>/g)].map((m) => texts(m[1], "t")) : [];
  return Object.keys(z).filter((k) => k.includes("worksheets/")).sort((a, b) => Number(a.match(/\d+/)?.[0]) - Number(b.match(/\d+/)?.[0])).map((k) =>
    [...strFromU8(z[k]).matchAll(/<(?:\w+:)?row[ >][\s\S]*?<\/(?:\w+:)?row>/g)].map((r) => {
      const out: string[] = [];
      for (const m of r[0].matchAll(/<(?:\w+:)?c(\s[^>]*?)?(?:\/>|>([\s\S]*?)<\/(?:\w+:)?c>)/g)) {
        const a = m[1] ?? "", ref = a.match(/\sr="([A-Z]+)\d+"/)?.[1], i = ref ? [...ref].reduce((n, c) => n * 26 + c.charCodeAt(0) - 64, 0) - 1 : out.length;
        const t = a.match(/\st="(\w+)"/)?.[1], v = t === "inlineStr" ? texts(m[2] ?? "", "t") : texts(m[2] ?? "", "v");
        if (i > 200) continue;
        while (out.length < i) out.push("");
        out[i] = (t === "s" ? ss[Number(v)] ?? "" : v).trim();
      }
      return out;
    }));
}
export const textRows = (t: string) => t.split(/\r?\n/).map((l) => (/[\t;]/.test(l) ? l.split(/[\t;]/) : [l]).map((x) => x.trim().replace(/^"|"$/g, ""))).filter((r) => r.some(Boolean));
