import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/breadcrumbs";

export const metadata: Metadata = {
  title: "How ordering works",
  description: "Choose your products, agree specifications and price with our team in chat, then we produce and deliver. Here is each step.",
  alternates: { canonical: "/how-it-works" },
};

const steps = [
  {
    title: "Choose your products",
    text: "Browse by category or search. On each product, set the quantity and add details such as size, colours or wording, then add it to your enquiry list. Combine as many products as you need.",
  },
  {
    title: "Send one quote request",
    text: "Open your enquiry list, review the items, sign in, and add your delivery address and the date you need them by. There is no payment at this stage.",
  },
  {
    title: "Agree the details with an agent",
    text: "A member of our team picks up your request and chats with you in your account: specifications, artwork, quantities and price. You can share files and photos in the chat.",
  },
  {
    title: "Approve, pay and track",
    text: "Once you agree the price, we confirm payment and start production. Your order page shows every stage — artwork, production, quality check, dispatch and delivery.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="container-page max-w-3xl py-8">
      <Breadcrumbs items={[{ name: "How ordering works", href: "/how-it-works" }]} />
      <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">How ordering works</h1>
      <p className="mt-4 text-lg leading-relaxed text-muted">
        Prices depend on size, material, quantity and finishing, so every order starts as a quote that you agree with our team.
      </p>
      <ol className="mt-10 space-y-6">
        {steps.map((s, i) => (
          <li key={s.title} className="card flex gap-5 p-6">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-brand text-lg font-bold text-white">{i + 1}</span>
            <div>
              <h2 className="text-lg font-bold">{s.title}</h2>
              <p className="mt-1 leading-relaxed text-muted">{s.text}</p>
            </div>
          </li>
        ))}
      </ol>
      <Link href="/categories" className="btn-primary mt-10">Start an order</Link>
    </div>
  );
}
