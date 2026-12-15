import { apiKey, type Result, type State } from "./state";
// Память ответов: то, что уже смотрели или на что навели курсор, открывается без сети.
const API = "/demo/b2b/api/search?";
const TTL = 5 * 60_000, MAX = 300;
type Entry = { p: Promise<Result>; done: boolean; at: number };
const mem = new Map<string, Entry>();

export function load(s: State, page = 0): Entry {
  const key = apiKey(s) + (page ? `&page=${page}` : "");
  const hit = mem.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit;
  const e: Entry = {
    done: false, at: Date.now(),
    p: fetch(API + key).then((r) => { if (!r.ok) throw new Error(String(r.status)); return r.json(); }),
  };
  e.p.then(() => { e.done = true; }, () => mem.delete(key));
  mem.delete(key);
  mem.set(key, e);
  if (mem.size > MAX) mem.delete(mem.keys().next().value!);
  return e;
}
export function remember(s: State, r: Result) { mem.set(apiKey(s), { p: Promise.resolve(r), done: true, at: Date.now() }); }
// подгрузка заранее; ошибка здесь не важна — настоящий клик повторит запрос
export const warm = (s: State) => { load(s).p.catch(() => {}); };
