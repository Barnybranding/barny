import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Refunds & Cancellations",
  description: "When you can cancel an order, what happens once production starts, and how we put right a faulty or wrong order.",
  alternates: { canonical: "/refunds" },
};

export default function RefundsPage() {
  return (
    <LegalPage
      title="Refunds & Cancellations"
      path="/refunds"
      updated="3 December 2026"
      intro={<p>Almost everything we make is custom-printed for you, so it cannot be resold. This page explains fairly what you can expect if you change your mind or if something goes wrong.</p>}
      sections={[
        {
          heading: "Before you pay",
          body: <p>You can cancel or change a quote request at any time before you pay, at no cost. Just tell us in your order chat. Until you pay, you can also reduce quantities or remove items from your order page.</p>,
        },
        {
          heading: "After you pay, before production starts",
          body: <p>If you cancel before we start production (before artwork is approved and printing or making begins), we refund your payment in full.</p>,
        },
        {
          heading: "Once production has started",
          body: <p>After production starts, materials are committed and your order cannot be cancelled or refunded, except where something is wrong as described below. If you need to change an order that is in progress, tell us straight away and we will do what we can; extra costs may apply.</p>,
        },
        {
          heading: "If something is wrong",
          body: (
            <>
              <p>Tell us within <strong>3 days of receiving your order</strong>, with clear photos, if your order:</p>
              <ul>
                <li>arrives damaged or faulty,</li>
                <li>is the wrong quantity, size or item compared with your approved quote, or</li>
                <li>has a printing fault, such as marks or missing parts, that is clearly our error.</li>
              </ul>
              <p>We will reprint or replace the affected items at no charge or, if we cannot, refund the affected part of your order. We may ask to collect the faulty items.</p>
            </>
          ),
        },
        {
          heading: "What is not covered",
          body: (
            <ul>
              <li>Mistakes in artwork or wording that you approved on a proof (see <Link href="/artwork-policy">Artwork &amp; Proofs</Link>).</li>
              <li>Small colour differences between a screen and the printed result, or slight variations between batches, within normal printing tolerance.</li>
              <li>A change of mind after production has started.</li>
              <li>Damage caused after delivery, or delays caused by an incorrect delivery address.</li>
            </ul>
          ),
        },
        {
          heading: "How refunds are paid",
          body: <p>Refunds go back to the bank account you paid from, normally within 7 working days of us agreeing the refund. We may ask you to confirm your account details first. We will always tell you in your order chat what has been agreed.</p>,
        },
        {
          heading: "Contact",
          body: <p>Start in your order chat so everything stays in one place, or reach us at <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or <a href={SITE.phoneHref}>{SITE.phone}</a>.</p>,
        },
      ]}
    />
  );
}
