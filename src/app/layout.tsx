import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { SITE } from "@/lib/site";
import "./globals.css";

const jakarta = Plus_Jakarta_Sans({ variable: "--font-jakarta", subsets: ["latin"], display: "swap" });

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name} | Custom printing, signage & branded merchandise in Nigeria`,
    template: `%s | ${SITE.name}`,
  },
  description:
    "Order business cards, banners, ID cards, branded apparel, signage and promotional gifts. Request a quote online and agree the price with our team.",
  openGraph: { type: "website", siteName: SITE.name, locale: "en_NG", images: ["/images/hero-branding.jpg"] },
  twitter: { card: "summary_large_image" },
};

export const viewport: Viewport = { themeColor: "#4c1d95" };

const organizationJsonLd = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  name: SITE.name,
  url: SITE.url,
  logo: `${SITE.url}/images/logo.jpg`,
  image: `${SITE.url}/images/hero-branding.jpg`,
  telephone: "+2348157008833",
  email: SITE.email,
  foundingDate: String(SITE.foundedYear),
  areaServed: "NG",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-NG" className={`${jakarta.variable} antialiased`}>
      <body className="flex min-h-dvh flex-col">
        {children}
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationJsonLd) }} />
      </body>
    </html>
  );
}
