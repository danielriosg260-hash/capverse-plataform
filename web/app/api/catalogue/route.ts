import { loadCatalogue } from "@/data/remote-catalogue";
export const dynamic = "force-dynamic";
export async function GET() {
  return Response.json(await loadCatalogue(), { headers: { "Cache-Control": "no-store" } });
}
