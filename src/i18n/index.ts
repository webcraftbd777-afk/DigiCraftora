import { bn } from "./bn";
import { en, type Dict } from "./en";
import { hi } from "./hi";

export const LANGS = [
  { code: "en", label: "English" },
  { code: "hi", label: "हिन्दी" },
  { code: "bn", label: "বাংলা" },
] as const;
export type Lang = (typeof LANGS)[number]["code"];
export type Key = keyof Dict;
export const dictionaries: Record<Lang, Dict> = { en, hi, bn };
export const LANG_COOKIE = "dc_lang";

export function isLang(v: unknown): v is Lang {
  return v === "en" || v === "hi" || v === "bn";
}

export function translate(lang: Lang, key: Key, vars?: Record<string, string | number>): string {
  let s = dictionaries[lang][key] ?? dictionaries.en[key] ?? key;
  if (vars) for (const [k, v] of Object.entries(vars)) s = s.replaceAll(`{${k}}`, String(v));
  return s;
}

export const LOCALES: Record<Lang, string> = { en: "en-IN", hi: "hi-IN", bn: "bn-IN" };

/** Maps a server error code to a translation key, falling back to a generic message. */
export function errorKey(code: string): Key {
  const k = `err.${code}`;
  return (k in en ? k : "err.generic") as Key;
}
