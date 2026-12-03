export const SITE = {
  name: "Barny Branding Co.",
  url: "https://www.barny.online",
  tagline: "Printing, signage, apparel and promotional branding for organisations across Nigeria.",
  phone: "0815 700 8833",
  phoneHref: "tel:+2348157008833",
  email: "barnybranding@gmail.com",
  foundedYear: 2018,
} as const;

export const SUPABASE_URL = "https://yrazvsrgiawfdhsailyj.supabase.co";
// Public anon key: safe in the browser; access is enforced by row-level security.
export const SUPABASE_ANON_KEY =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InlyYXp2c3JnaWF3ZmRoc2FpbHlqIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODgwOTg5NDIsImV4cCI6MjEwMzY3NDk0Mn0.U-Jevx-6E5QARX0s4I89YDJCnDSJoVdH3Ft7NTCmbRY";

// Cloudflare Turnstile (bot check) public site key. The secret lives in Supabase.
export const TURNSTILE_SITE_KEY = "0x4AAAAAAGeaQhL80FwClHKv";

// The staff area lives on its own address.
export const ADMIN_URL = "https://admin.barny.online";
