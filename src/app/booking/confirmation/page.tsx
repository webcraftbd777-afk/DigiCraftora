import type { Metadata } from "next";
import { Suspense } from "react";
import { ConfirmationView } from "@/components/ConfirmationView";
export const metadata: Metadata = { title: "Booking Confirmation", robots: { index: false } };
export default function Page() {
  return <Suspense fallback={null}><ConfirmationView /></Suspense>;
}
