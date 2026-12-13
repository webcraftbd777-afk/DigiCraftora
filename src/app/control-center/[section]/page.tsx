import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ControlCenter } from "@/components/control-center/ControlCenter";
const valid = ["website", "social", "google-business", "email", "crm", "projects", "finance", "ai"];
export const metadata: Metadata = { title: "DigiCraftora Workspace", robots: { index: false, follow: false } };
export default async function Page({ params }: { params: { section: string } }) {
  if (!valid.includes(params.section)) notFound();
  return <ControlCenter sectionId={params.section} />;
}
