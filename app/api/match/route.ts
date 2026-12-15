import { EMPTY } from "@/lib/state";
import { search } from "@/lib/search";
export const dynamic = "force-dynamic";
// Строки заявки → товары. Артикул ищем точно, название — обычным поиском каталога, лучший ответ помечаем «проверьте».
export async function POST(req: Request) {
  const raw = await req.text();
  if (raw.length > 60_000) return Response.json({ error: "big" }, { status: 413 });
  let asks: unknown; try { asks = JSON.parse(raw); } catch { asks = null; }
  if (!Array.isArray(asks) || asks.length > 300) return Response.json({ error: "bad" }, { status: 400 });
  const out: unknown[] = new Array(asks.length).fill(null);
  let i = 0;
  await Promise.all(Array.from({ length: 6 }, async () => {
    while (i < asks.length) {
      const k = i++, a = asks[k] as { sku?: unknown; name?: unknown } | null;
      const sku = typeof a?.sku === "string" ? a.sku : "", words = typeof a?.name === "string" ? a.name.slice(0, 80).split(/\s+/) : [];
      if (sku) { const r = await search({ ...EMPTY, q: sku.slice(0, 20) }); out[k] = r.items.find((x) => x.sku === sku) ?? null; continue; }
      // лишние слова в конце названия отбрасываем по одному, но меньше двух слов не оставляем
      for (let n = words.length; n > 0 && n >= Math.min(2, words.length) && n > words.length - 4; n--) {
        const r = await search({ ...EMPTY, q: words.slice(0, n).join(" ") });
        if (r.items[0]) { out[k] = r.items[0]; break; }
      }
    }
  }));
  return Response.json(out);
}
