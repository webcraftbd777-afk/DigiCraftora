import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { site } from "@/config/site";
export const metadata: Metadata = { title: "Privacy Policy" };

// NOTE: starter text describing what this application actually does. Have it reviewed by a
// qualified professional before launch (e.g. for India's DPDP Act obligations).
export default function Page() {
  return (
    <LegalPage title="Privacy Policy" sections={[
      { h: "Who we are", p: [`${site.name} (${site.domain}) provides digital services. Contact: ${site.email}, ${site.phoneDisplay}.`] },
      { h: "What we collect", p: [
        "When you book an appointment we collect your name, email address, phone or WhatsApp number, the service you want, your preferred date, time and meeting method, and an optional project description.",
        "We do not ask for payment details, government IDs or other sensitive information. Please do not include them in your project description." ] },
      { h: "How we use it", p: [
        "We use this information only to review, schedule and manage your appointment and to contact you about it. We do not sell your data and we do not use it for advertising.",
        "We do not currently send automatic email or WhatsApp notifications. We may contact you manually using the details you provided." ] },
      { h: "Booking reference and access", p: [
        "Each booking has a unique reference. To protect your privacy, booking details are shown only to someone who has your secure link or both the reference and the email used for the booking." ] },
      { h: "Cookies and storage", p: [
        "We use a cookie to remember your chosen language. Administrators receive a secure session cookie when signing in. We do not use advertising or analytics cookies." ] },
      { h: "Service providers and storage", p: [
        "Booking data is stored in a Supabase (PostgreSQL) database. Access is restricted to authorised administrators and the application server." ] },
      { h: "Retention", p: ["We keep appointment records only as long as needed to provide the service and meet legal or accounting obligations, then delete or anonymise them."] },
      { h: "Your choices", p: [`You can ask us to access, correct or delete your booking data by emailing ${site.email} with your booking reference.`] },
    ]} />
  );
}
