export const site = {
  name: "DigiCraftora",
  tagline: "Design • Develop • Grow",
  domain: "DigiCraftora.com",
  email: "webcraftbd777@gmail.com",
  phoneDisplay: "+91 7427979100",
  whatsappNumber: "917427979100",
  founder: "Mustafizur Rahaman",
  socials: {
    instagram: "https://www.instagram.com/digicraftora",
    facebook: "https://www.facebook.com/share/1CSWzyyHp7/",
    youtube: "https://www.youtube.com/@USAMemeHub6",
    maps: "https://maps.app.goo.gl/Ru9A2eN3WLRL6eTd7",
  },
};

export function whatsappLink(message?: string): string {
  const base = `https://wa.me/${site.whatsappNumber}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export const SERVICES = [
  "web_design", "ecommerce", "salon_booking", "logo_design",
  "digital_marketing", "seo", "domain_hosting", "other",
] as const;
export type Service = (typeof SERVICES)[number];

export const METHODS = ["whatsapp", "phone", "google_meet"] as const;
export type Method = (typeof METHODS)[number];

export const STATUSES = [
  "pending", "approved", "rejected", "cancelled", "reschedule_requested", "completed",
] as const;
export type Status = (typeof STATUSES)[number];

/** Statuses that hold a slot. Must match the exclusion constraint in the migration. */
export const OCCUPYING_STATUSES: Status[] = ["pending", "approved", "reschedule_requested"];

/** Default business timezone, used for the date-picker minimum. The server uses the DB setting. */
export const DEFAULT_TZ = "Asia/Kolkata";
