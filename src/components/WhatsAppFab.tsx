"use client";
import { whatsappLink } from "@/config/site";
import { useI18n } from "./LanguageProvider";

export function WhatsAppFab() {
  const { t } = useI18n();
  return (
    <a
      href={whatsappLink("Hello DigiCraftora, I would like to enquire about your digital services.")}
      target="_blank" rel="noopener noreferrer"
      className="fixed bottom-5 right-5 z-40 rounded-full bg-emerald-500 px-4 py-3 text-sm font-bold text-white shadow-lg hover:bg-emerald-400"
      aria-label={t("hero.whatsapp")}
    >WhatsApp</a>
  );
}
