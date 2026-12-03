import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Terms of Service",
  description: "The terms for ordering printing, signage and branded merchandise from Barny Branding Co.: quotes, payment, production, delivery and responsibilities.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of Service"
      path="/terms"
      updated="3 December 2026"
      intro={<p>These terms apply when you use this website and order from {SITE.name}. By creating an account or sending a quote request you agree to them. Please read them together with our <Link href="/privacy">Privacy Policy</Link>, <Link href="/refunds">Refunds &amp; Cancellations</Link> and <Link href="/artwork-policy">Artwork &amp; Proofs</Link> policies.</p>}
      sections={[
        {
          heading: "How ordering works",
          body: <p>Most of our work is made to order, so every order starts as a quote request. You choose products and quantities, our team agrees the details and price with you in the order chat, and production starts after payment is confirmed. Sending a quote request is not an order and does not oblige either of us. A price shown as &ldquo;from&rdquo; or &ldquo;on quote&rdquo; is only a guide until our team confirms it.</p>,
        },
        {
          heading: "Your account",
          body: <p>You must give accurate details and keep your password private. You are responsible for activity on your account. Staff accounts are separate from customer accounts; a staff member who wants to order for themselves uses an ordinary customer account with a different email address.</p>,
        },
        {
          heading: "Quotes and prices",
          body: <p>Your final price is the total on your order page: the priced items, plus any delivery fee or other listed charges, less any discount. Every charge is shown there, and we do not add hidden fees. A quote stays valid for the period our team states on it. Prices are in Nigerian naira. If you change quantities before payment, the total is recalculated.</p>,
        },
        {
          heading: "Payment",
          body: <p>We take full payment before production starts. You pay by bank transfer to the account shown on your order page. Tell us once you have paid; our team confirms the payment against our account before your order moves on. Please only pay to the account shown inside your signed-in order page, and never to an account sent to you by anyone else.</p>,
        },
        {
          heading: "Your artwork and content",
          body: <p>You confirm that you own, or have permission to use, every logo, image, text and design you give us, and that it does not infringe anyone&apos;s rights or break the law. We may refuse work we believe is unlawful, offensive or infringing. See <Link href="/artwork-policy">Artwork &amp; Proofs</Link> for file requirements and how proof approval works.</p>,
        },
        {
          heading: "Production and delivery",
          body: <p>Lead times we give are estimates, not guarantees, and run from the day payment is confirmed and your artwork is approved. Delivery fees and areas are agreed in your quote. We will tell you promptly if something will delay your order. You are responsible for giving a correct delivery address and for being reachable for delivery or collection.</p>,
        },
        {
          heading: "Problems with an order",
          body: <p>If something is wrong with what you received, tell us as set out in our <Link href="/refunds">Refunds &amp; Cancellations</Link> policy and we will put it right.</p>,
        },
        {
          heading: "Our responsibility",
          body: <p>We take care over every job, but we are not liable for indirect or consequential losses, or for delays caused by events outside our control. Our total liability for any order is limited to the amount you paid for that order. Nothing in these terms limits any right you have under Nigerian law that cannot be limited.</p>,
        },
        {
          heading: "Using the site",
          body: <p>Please do not misuse the site: no attempts to break into it, overload it, scrape it, or use it to send spam or unlawful content. We may suspend accounts that do.</p>,
        },
        {
          heading: "Changes and governing law",
          body: <p>We may update these terms; the version on this page when you order is the one that applies to that order. These terms are governed by the laws of the Federal Republic of Nigeria. Questions? Contact us at <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or <a href={SITE.phoneHref}>{SITE.phone}</a>.</p>,
        },
      ]}
    />
  );
}
