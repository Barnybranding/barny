import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What personal information Barny Branding Co. collects, why, who handles it, how long we keep it, and your rights under Nigerian data protection law.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy Policy"
      path="/privacy"
      updated="17 December 2026"
      intro={<p>{SITE.name} (&ldquo;we&rdquo;, &ldquo;us&rdquo;) takes your privacy seriously. This page explains what personal information we collect when you use this website, why we collect it, who helps us handle it, and the choices you have. We handle personal data in line with the Nigeria Data Protection Act 2023.</p>}
      sections={[
        {
          heading: "Who is responsible for your data",
          body: <p>{SITE.name} is the controller of the personal data described here. You can reach us at <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or on <a href={SITE.phoneHref}>{SITE.phone}</a> about anything in this policy.</p>,
        },
        {
          heading: "What we collect",
          body: (
            <ul>
              <li><strong>Account details:</strong> your name, email address, phone number (if you give it), organisation and delivery address, and your password (stored in a protected, scrambled form that we cannot read).</li>
              <li><strong>Orders and conversations:</strong> the products, quantities and specifications you request, prices and charges, messages you exchange with our team, and any files you attach such as logos, artwork or photos.</li>
              <li><strong>Corporate quote enquiries:</strong> if you use the quote request form, your organisation, name, email, phone, project details and any file you attach. No account is created.</li>
              <li><strong>Payment notices:</strong> when you tell us you have paid by bank transfer, the amount, any note you add and any screenshot of the transfer you attach. We do not collect card numbers or banking passwords.</li>
              <li><strong>Technical information:</strong> your IP address, browser and device type, and the pages and actions needed to keep the site working and secure.</li>
              <li><strong>Browser storage:</strong> we keep your sign-in session and your enquiry list in your browser&apos;s storage so you stay signed in and do not lose your list. Our security check (see below) may also set a cookie to confirm that you are not a bot.</li>
            </ul>
          ),
        },
        {
          heading: "Why we use it",
          body: (
            <ul>
              <li>To prepare quotes, produce and deliver your order, and take and confirm payment (we need this to perform our contract with you).</li>
              <li>To keep in touch about your order: replies from our team, price and status updates, and payment confirmations, in your account and by email.</li>
              <li>To keep the site and your account secure, prevent fraud and abuse, and fix problems (our legitimate interest).</li>
              <li>To keep the business and tax records we are required to keep by law.</li>
            </ul>
          ),
        },
        {
          heading: "Emails and marketing",
          body: <p>We send emails about your account and orders. We do not currently send marketing emails, and we will not add you to a marketing list without asking you first.</p>,
        },
        {
          heading: "Who else handles your data",
          body: (
            <>
              <p>We use trusted service providers to run the site. They process data only to provide their service to us:</p>
              <ul>
                <li><strong>Supabase</strong> &ndash; our database and sign-in system (servers in Ireland, European Union).</li>
                <li><strong>Cloudinary</strong> &ndash; storage and delivery of images and files you upload and our product photos.</li>
                <li><strong>Resend</strong> &ndash; sending our emails to you.</li>
                <li><strong>Vercel</strong> &ndash; hosting this website.</li>
                <li><strong>Cloudflare</strong> &ndash; the Turnstile security check that tells people from bots on sign-in and sign-up.</li>
              </ul>
              <p>Some of these providers handle data outside Nigeria. We choose providers with recognised security practices and contractual data-protection commitments. We do not sell your personal data.</p>
            </>
          ),
        },
        {
          heading: "Who inside Barny can see it",
          body: <p>Only staff who need it. An agent can see the customer details and conversation for the orders they handle, and staff accounts are protected by two-step verification. Administrators can see all orders so they can manage the business.</p>,
        },
        {
          heading: "How long we keep it",
          body: <p>We keep your account for as long as you have one. We keep order, payment and conversation records for as long as needed to support your order, answer questions or disputes, and meet our legal and accounting obligations. When we no longer need information we delete it or make it anonymous.</p>,
        },
        {
          heading: "Keeping it safe",
          body: <p>Data is sent over encrypted connections, access is limited by role and enforced in the database, staff sign-in uses two-step verification, and uploads are checked for type and size. No system is perfectly secure, but we work to protect your information and will tell you and the authorities if a breach affects you, as the law requires.</p>,
        },
        {
          heading: "Your rights",
          body: (
            <>
              <p>You can ask us to give you a copy of your personal data, correct it, delete it, limit or object to how we use it, or move it to another provider. You can update most details yourself under <Link href="/account/profile">My account</Link>. For anything else, contact us using the details above; we will respond within a reasonable time and may need to confirm who you are first. Some records we must keep by law, so we may not be able to delete everything straight away.</p>
              <p>If you are unhappy with how we handle your data you can complain to the Nigeria Data Protection Commission.</p>
            </>
          ),
        },
        {
          heading: "Changes",
          body: <p>If we change this policy in a meaningful way we will update the date at the top and, where it affects you directly, tell you.</p>,
        },
      ]}
    />
  );
}
