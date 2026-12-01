"use client";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { SUPABASE_ANON_KEY, SUPABASE_URL } from "./site";

let client: SupabaseClient | null = null;

// Same storage key as the account and staff pages, so one sign-in is shared
// across the storefront and the portal.
export function getSupabase() {
  if (!client) {
    client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: false, storageKey: "barny-auth-session" },
    });
  }
  return client;
}
