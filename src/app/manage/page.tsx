import type { Metadata } from "next";
import { Suspense } from "react";
import { ManageView } from "@/components/ManageView";
export const metadata: Metadata = { title: "Manage Booking", robots: { index: false } };
export default function Page() { return <Suspense fallback={null}><ManageView /></Suspense>; }
