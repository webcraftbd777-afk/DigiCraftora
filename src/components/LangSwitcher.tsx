"use client";
import { LANGS, isLang } from "@/i18n";
import { useI18n } from "./LanguageProvider";

export function LangSwitcher() {
  const { lang, setLang, t } = useI18n();
  return (
    <label className="flex items-center gap-2 text-xs text-slate-300">
      <span className="sr-only">{t("lang.label")}</span>
      <select
        value={lang}
        onChange={(e) => { if (isLang(e.target.value)) setLang(e.target.value); }}
        className="rounded-lg border border-white/15 bg-deep px-2 py-1.5 text-sm text-slate-100"
        aria-label={t("lang.label")}
      >
        {LANGS.map((l) => <option key={l.code} value={l.code}>{l.label}</option>)}
      </select>
    </label>
  );
}
