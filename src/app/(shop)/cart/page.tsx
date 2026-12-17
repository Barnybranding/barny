import type { Metadata } from "next";
import { CartView } from "./cart-view";

export const metadata: Metadata = { title: "Enquiry list", robots: { index: false } };

export default function CartPage() {
  return (
    <div className="container-page py-8">
      <CartView />
    </div>
  );
}
