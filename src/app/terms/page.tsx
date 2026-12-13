import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { site } from "@/config/site";
export const metadata: Metadata = { title: "Terms & Conditions" };

// NOTE: starter text. Have it reviewed by a qualified professional before launch.
export default function Page() {
  return (
    <LegalPage title="Terms & Conditions" sections={[
      { h: "Appointment requests", p: [
        "Submitting the booking form creates a request that is saved as Pending. An appointment is confirmed only when its status changes to Approved. Pending and approved requests hold the selected time slot.",
        "We may approve, reject or reschedule requests, for example if a time becomes unavailable." ] },
      { h: "Changes and cancellations", p: [
        "You may request a cancellation or a new time through the Manage booking page. Requests are reviewed by our team; until a request is approved your original booking remains in place." ] },
      { h: "Accuracy of information", p: ["Please provide correct contact details. We cannot reach you or confirm your appointment if they are wrong."] },
      { h: "Consultations and pricing", p: ["A consultation is an opportunity to discuss your project. Any prices on this website are indicative; final pricing is agreed in writing before work starts."] },
      { h: "Acceptable use", p: ["Do not misuse the booking system, submit false or automated requests, or attempt to access data that is not yours."] },
      { h: "Liability", p: ["The website is provided as is. To the extent permitted by law, we are not liable for indirect losses arising from use of the website."] },
      { h: "Contact", p: [`Questions about these terms: ${site.email}.`] },
    ]} />
  );
}
