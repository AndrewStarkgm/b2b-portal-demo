import Catalog from "@/components/Catalog";
import { fromParams } from "@/lib/state";
import { search } from "@/lib/search";
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(await searchParams)) if (typeof v === "string") p.set(k, v);
  const state = fromParams(p);
  return <Catalog initial={state} first={await search(state)} />;
}
