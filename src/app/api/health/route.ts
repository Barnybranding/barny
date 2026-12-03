import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/site";

// For uptime monitors: 200 when the site is up and can reach its database,
// 503 otherwise. Reveals nothing about the data.
export async function GET() {
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/product_categories?select=id&limit=1`, {
      headers: { apikey: SUPABASE_ANON_KEY, Authorization: `Bearer ${SUPABASE_ANON_KEY}` },
      cache: "no-store",
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) throw new Error(String(res.status));
    return Response.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return Response.json({ ok: false }, { status: 503, headers: { "Cache-Control": "no-store" } });
  }
}
