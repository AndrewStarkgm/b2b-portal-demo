import { BRANDS, COLORS, LIGHTS, SIZES_ } from "./dict.mjs";
import { EMPTY } from "./state";
import { load } from "./fetcher";
export async function specs(sku: string): Promise<[string, string][]> {
  const p = (await load({ ...EMPTY, q: sku }).p).items[0]; if (!p) return [];
  const all: [string, string | false][] = [["Марка", BRANDS[p.brand - 1]], ["Цвет, покрытие", p.color > 0 && COLORS[p.color - 1]], ["Размер", p.size > 0 && SIZES_[p.size - 1]], ["Замена лампе", p.watt > 0 && `${p.watt} Вт`], ["Свет", p.light > 0 && LIGHTS[p.light - 1]], ["Размер, длина", p.len > 0 && `${p.len} мм`], ["В упаковке", `${p.qty} шт.`], ["Кратность заказа", `${p.pack} шт.`], ["Остаток, все склады", `${p.krs + p.nsk + p.msk} шт.`]];
  return all.filter((x): x is [string, string] => !!x[1]);
}
