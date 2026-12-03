import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Artwork & Proofs",
  description: "File requirements for logos and artwork, how proofs are approved, and who is responsible for what before we print.",
  alternates: { canonical: "/artwork-policy" },
};

export default function ArtworkPolicyPage() {
  return (
    <LegalPage
      title="Artwork & Proofs"
      path="/artwork-policy"
      updated="3 December 2026"
      intro={<p>Good print starts with good files. This page explains what to send us, what we check, and why approving your proof matters.</p>}
      sections={[
        {
          heading: "What to send",
          body: (
            <ul>
              <li><strong>Best:</strong> vector files (PDF, AI, EPS or SVG) for logos and layouts, with fonts converted to outlines.</li>
              <li><strong>Images:</strong> high-resolution JPG, PNG or PDF, ideally 300 dpi at the finished size. Screenshots and images saved from social media are usually too small to print sharply.</li>
              <li>Send files in your order chat. You can attach images and PDFs up to 10 MB each.</li>
              <li>If you have no artwork, tell us. We can create or tidy a design for you; the cost is agreed in your quote.</li>
            </ul>
          ),
        },
        {
          heading: "What we check",
          body: <p>We check that your files are suitable to print and tell you if anything looks low quality or likely to print badly. We may adjust size, margins or bleed so the job prints correctly. We do not proofread your wording, so please check names, numbers, phone numbers and spelling carefully.</p>,
        },
        {
          heading: "Proofs and approval",
          body: <p>Where the job needs it, we send a proof for you to check before printing. Please check every detail. Once you approve a proof, or confirm in the chat that we can go ahead, we print exactly what was approved, and mistakes in approved content are not covered by our <Link href="/refunds">refund policy</Link>.</p>,
        },
        {
          heading: "Colours",
          body: <p>Screens glow and paper does not, so colours always look a little different in print. Brand colours can be matched more closely if you give us the exact colour codes (CMYK or Pantone) and tell us before production.</p>,
        },
        {
          heading: "Your rights in the artwork",
          body: <p>You keep ownership of your logos and designs. You confirm you have the right to use everything you send us. Any design we create for you is yours to use for the job it was made for once it is paid for. We may keep your files so we can reprint your order, and we may show finished work as examples only if you agree.</p>,
        },
        {
          heading: "Questions",
          body: <p>Not sure whether your files are right? Send them in your order chat, or contact us at <a href={`mailto:${SITE.email}`}>{SITE.email}</a> or <a href={SITE.phoneHref}>{SITE.phone}</a> before you order.</p>,
        },
      ]}
    />
  );
}
