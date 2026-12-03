"use client";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./site";

let client: SupabaseClient | null = null;

// If the server says the access token has expired (a long-idle tab, a laptop
// that slept), refresh it once and retry. If it cannot be refreshed the
// session is really over: sign out locally so every screen agrees and the
// person is sent to sign in, instead of showing "JWT expired".
async function fetchWithRefresh(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const res = await fetch(input, init);
  if (res.status !== 401 || !client) return res;
  const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
  if (url.includes("/auth/v1/")) return res;

  const { data, error } = await client.auth.refreshSession();
  if (error || !data.session) {
    await client.auth.signOut({ scope: "local" });
    return res;
  }
  const headers = new Headers(init?.headers);
  headers.set("Authorization", `Bearer ${data.session.access_token}`);
  return fetch(input, { ...init, headers });
}

// Same storage key as the account and staff pages, so one sign-in is shared
// across the storefront and the portal.
export function getSupabase() {
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: "barny-auth-session" },
      global: { fetch: fetchWithRefresh },
    });
  }
  return client;
}
