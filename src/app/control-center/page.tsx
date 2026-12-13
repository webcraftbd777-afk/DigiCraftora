import type { Metadata } from "next";
import { ControlCenter } from "@/components/control-center/ControlCenter";
export const metadata: Metadata = { title: "DigiCraftora Control Center", robots: { index: false, follow: false } };
export default function Page() { return <ControlCenter sectionId="overview" />; }
