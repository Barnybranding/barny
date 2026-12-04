import { preconnect, preload } from "react-dom";

// Sign-in, sign-up and reset pages use Cloudflare's bot check. Opening the
// connection (and fetching its script) while the page is still loading means
// the check starts working sooner.
export default function AuthLayout({ children }: LayoutProps<"/account">) {
  preconnect("https://challenges.cloudflare.com");
  preload("https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit", { as: "script" });
  return <>{children}</>;
}
