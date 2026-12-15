import { fromParams } from "@/lib/state";
import { search, PAGE, MAX_DEPTH } from "@/lib/search";
export const dynamic = "force-dynamic";
export async function GET(req: Request) {
  const p = new URL(req.url).searchParams;
  const page = Math.min(Math.max(Math.floor(Number(p.get("page"))) || 0, 0), MAX_DEPTH / PAGE - 1);
  try {
    return Response.json(await search(fromParams(p), page * PAGE), { headers: { "cache-control": "no-store" } });
  } catch (e) {
    console.error("search:", e);
    return Response.json({ error: "search" }, { status: 503 });
  }
}
