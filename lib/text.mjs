// Одна нормализация для товара и для запроса: «125мм», «125 мм» и «125×1,2 мм» должны встречаться.
const UNITS = "мм|см|м|вт|квт|в|ач|ah|v|w|нм|дж|кг|л|шт|т";
const base = (s) =>
  s.toLowerCase().replace(/ё/g, "е").replace(/а·ч/g, "ач").replace(/н·м/g, "нм")
    .replace(/(\d)[.,](\d)/g, "$1_$2");
const U = `(${UNITS})(?![a-zа-я0-9])`;

export function docText(s) {
  const t = base(s);
  const extra = [];
  // 125×1,2 мм → 125мм и 1_2мм
  for (const m of t.matchAll(new RegExp(`([\\d_]+)\\s*[×xх*]\\s*([\\d_]+)\\s*${U}`, "g"))) extra.push(m[1] + m[3], m[2] + m[3]);
  for (const m of t.matchAll(new RegExp(`([\\d_]+)\\s*${U}`, "g"))) extra.push(m[1] + m[2]);
  return (t.replace(/(\d)\s*[×xх*]\s*(?=\d)/g, "$1 ") + " " + extra.join(" ")).replace(/[^a-zа-я0-9_]+/g, " ").trim();
}

/** @param {string} s @returns {string[]} */
export function queryTokens(s) {
  return base(s)
    .replace(/(\d)\s*[×xх*]\s*(?=\d|$)/g, "$1 ")
    .replace(new RegExp(`([\\d_]+)\\s+${U}`, "g"), "$1$2")
    .replace(/[^a-zа-я0-9_-]+/g, " ")
    .split(/\s+/).map((w) => w.replace(/^[-_]+|[-_]+$/g, "")).filter(Boolean).slice(0, 8);
}
