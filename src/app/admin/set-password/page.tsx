import type { Metadata } from "next";
import { Suspense } from "react";
import { ResetForm } from "@/app/(shop)/account/(auth)/reset-password/reset-form";

export const metadata: Metadata = { title: "Set your password" };

// Where invited staff land from their invitation email.
export default function StaffSetPasswordPage() {
  return (
    <main className="min-h-dvh bg-plum">
      <Suspense>
        <ResetForm />
      </Suspense>
    </main>
  );
}
