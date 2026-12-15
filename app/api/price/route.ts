import { allItems } from "@/lib/search";
export const dynamic = "force-dynamic";
export async function GET() { return Response.json(await allItems(), { headers: { "cache-control": "public, max-age=600" } }); }
