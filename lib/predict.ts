import { WORDS } from "./dict.mjs";
import type { Item } from "./state";
// Угадываем следующую букву: что чаще всего идёт дальше в названиях показанных товаров и в словах каталога.
// Ответ приходит, пока человек печатает, поэтому следующая буква обходится без ожидания сети.
const low = (s: string) => s.toLowerCase().replace(/ё/g, "е").replace(/×/g, "х");
const BASE: [string, number][] = WORDS.map(([w, n]) => [low(w), n]);
const LAYOUT_SAFE = /[а-яa-z0-9,.\-]/;

export function nextQueries(q: string, items: Item[], limit = 6): string[] {
  const s = low(q.replace(/^\s+/, "")), cut = s.lastIndexOf(" ") + 1, tail = s.slice(cut), before = new Set(s.slice(0, cut).split(" "));
  const score = new Map<string, number>();
  const vote = (word: string, n: number) => {
    if (word.length > tail.length && word.startsWith(tail) && !before.has(word)) {
      const c = word[tail.length];
      if (LAYOUT_SAFE.test(c)) score.set(c, (score.get(c) ?? 0) + n);
    }
  };
  for (const it of items.slice(0, 50)) {
    // единицы «мм» и «вт» отдельно не печатают; число после слова вероятнее следующего слова
    for (const w of new Set(low(it.name).split(/\s+|,(?=\s|$)/))) if (w.length > 2 || /\d/.test(w)) vote(w, /^\d/.test(w) ? 3 : 1);
    if (!cut) { vote(low(it.sku), 3); vote(low(it.model), 0.5); }
  }
  // в списке пусто — остаются слова каталога
  if (!cut || !items.length) for (const [w, n] of BASE) vote(w, n / 60);
  return [...score].sort((a, b) => b[1] - a[1]).slice(0, limit).map(([c]) => q + c);
}
export const firstLetters = () => nextQueries("", [], 10);
