"use client";
import { useSyncExternalStore } from "react";
// Настоящее время от действия до отрисованного списка. Живёт отдельно, чтобы не перерисовывать каталог.
export type Shot = { total: number; engine: number; from: "net" | "mem" };
let shots: Shot[] = [];
const subs = new Set<() => void>();
const NONE: Shot[] = [];
export function record(s: Shot) {
  shots = [...shots.slice(-23), s];
  subs.forEach((f) => f());
  dispatchEvent(new CustomEvent("b2b-shot", { detail: s })); // слушает scripts/bench.mjs
}
const sub = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

export default function Meter({ engine }: { engine: number }) {
  const list = useSyncExternalStore(sub, () => shots, () => NONE);
  const last = list.at(-1);
  return (
    <div className="meter" title="Время от вашего действия до готового списка на экране. Черта — 100 мс">
      <div className="bars" aria-hidden="true">
        {Array.from({ length: 24 }, (_, i) => {
          const s = list[i - (24 - list.length)];
          return <i key={i} className={!s ? "" : s.total > 100 ? "slow" : s.from} style={{ height: s ? `${Math.max(8, Math.min(100, s.total / 1.6))}%` : "4%" }} />;
        })}
      </div>
      <span>{last ? <>Отклик <b>{Math.round(last.total)} мс</b></> : <>Поиск <b>{engine.toLocaleString("ru-RU")} мс</b></>}</span>
    </div>
  );
}
