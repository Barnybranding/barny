"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { useCart } from "@/lib/cart";
import { getSupabase } from "@/lib/supabase-browser";
import { CartIcon, GridIcon, HomeIcon, SearchIcon, UserIcon } from "./icons";

function useSignedIn() {
  const [signedIn, setSignedIn] = useState<boolean | null>(null);
  useEffect(() => {
    const supabase = getSupabase();
    supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
    const { data } = supabase.auth.onAuthStateChange((_e, session) => setSignedIn(Boolean(session)));
    return () => data.subscription.unsubscribe();
  }, []);
  return signedIn;
}

function useCartCount() {
  return useCart().length;
}

export function AccountLink() {
  const signedIn = useSignedIn();
  const href = signedIn ? "/account/dashboard.html" : "/account/login.html";
  return (
    <a href={href} className="flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold hover:bg-page">
      <UserIcon />
      <span className="hidden lg:inline">{signedIn ? "My account" : "Sign in"}</span>
    </a>
  );
}

export function CartLink() {
  const count = useCartCount();
  return (
    <Link href="/cart" className="relative flex items-center gap-2 rounded-full px-3 py-2 text-sm font-semibold hover:bg-page">
      <CartIcon />
      <span className="hidden lg:inline">Quote cart</span>
      {count > 0 && (
        <span className="absolute -top-0.5 left-6 grid min-w-5 place-items-center rounded-full bg-brand px-1 text-[11px] font-bold text-white">
          {count}
        </span>
      )}
    </Link>
  );
}

export function MobileNav() {
  const pathname = usePathname();
  const count = useCartCount();
  const signedIn = useSignedIn();
  const items = [
    { href: "/", label: "Home", icon: HomeIcon, active: pathname === "/" },
    { href: "/categories", label: "Categories", icon: GridIcon, active: pathname.startsWith("/categor") },
    { href: "/search", label: "Search", icon: SearchIcon, active: pathname.startsWith("/search") },
    { href: "/cart", label: "Cart", icon: CartIcon, active: pathname === "/cart", badge: count },
  ];
  return (
    <nav aria-label="Main" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
      <ul className="grid grid-cols-5">
        {items.map(({ href, label, icon: Icon, active, badge }) => (
          <li key={href}>
            <Link href={href} className={`relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold ${active ? "text-brand" : "text-muted"}`}>
              <Icon />
              {label}
              {badge ? <span className="absolute right-[22%] top-1 grid min-w-4 place-items-center rounded-full bg-brand px-1 text-[10px] text-white">{badge}</span> : null}
            </Link>
          </li>
        ))}
        <li>
          <a href={signedIn ? "/account/dashboard.html" : "/account/login.html"} className="flex flex-col items-center gap-0.5 py-2 text-[11px] font-semibold text-muted">
            <UserIcon />
            Account
          </a>
        </li>
      </ul>
    </nav>
  );
}
