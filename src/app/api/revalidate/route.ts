import { revalidateTag } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "@/lib/site";

// Refreshes the storefront catalogue after a super admin edits it. The caller
// proves who they are with their own Supabase session token.
export async function POST(request: Request) {
  const authorization = request.headers.get("authorization") ?? "";
  if (!authorization.startsWith("Bearer ")) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: authorization } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: userData, error: userError } = await supabase.auth.getUser();
  if (userError || !userData.user) return Response.json({ error: "Unauthorized" }, { status: 401 });

  const { data: isSuperAdmin } = await supabase.rpc("is_super_admin");
  if (isSuperAdmin !== true) return Response.json({ error: "Forbidden" }, { status: 403 });

  revalidateTag("catalogue", "max");
  return Response.json({ ok: true });
}
