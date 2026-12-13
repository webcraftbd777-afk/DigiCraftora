import { describe, expect, it } from "vitest";
import { dictionaries, errorKey, isLang, LANGS, translate } from "@/i18n";

describe("i18n (English, Hindi, Bengali)", () => {
  const keys = Object.keys(dictionaries.en);
  it("offers exactly the three required languages", () => {
    expect(LANGS.map((l) => l.code)).toEqual(["en", "hi", "bn"]);
    expect(LANGS.map((l) => l.label)).toEqual(["English", "हिन्दी", "বাংলা"]);
  });
  for (const lang of ["hi", "bn"] as const) {
    it(`${lang} has every key, none empty`, () => {
      expect(Object.keys(dictionaries[lang]).sort()).toEqual([...keys].sort());
      for (const k of keys) expect(dictionaries[lang][k as keyof typeof dictionaries.en].trim().length).toBeGreaterThan(0);
    });
    it(`${lang} preserves {placeholders}`, () => {
      for (const k of keys) {
        const en = (dictionaries.en[k as keyof typeof dictionaries.en].match(/\{\w+\}/g) ?? []).sort();
        const tr = (dictionaries[lang][k as keyof typeof dictionaries.en].match(/\{\w+\}/g) ?? []).sort();
        expect(tr, k).toEqual(en);
      }
    });
    it(`${lang} actually differs from English for UI labels`, () => {
      expect(dictionaries[lang]["nav.book"]).not.toBe(dictionaries.en["nav.book"]);
      expect(dictionaries[lang]["status.pending"]).not.toBe(dictionaries.en["status.pending"]);
      expect(dictionaries[lang]["f.submit"]).not.toBe(dictionaries.en["f.submit"]);
    });
  }
  it("selects language and interpolates variables", () => {
    expect(translate("en", "conf.wa", { ref: "DC-1" })).toContain("DC-1");
    expect(translate("hi", "conf.wa", { ref: "DC-1" })).toContain("DC-1");
    expect(translate("bn", "status.pending")).toBe(dictionaries.bn["status.pending"]);
  });
  it("validates language codes and maps error codes", () => {
    expect(isLang("hi")).toBe(true);
    expect(isLang("fr")).toBe(false);
    expect(errorKey("slot_taken")).toBe("err.slot_taken");
    expect(errorKey("something_unknown")).toBe("err.generic");
  });
});
