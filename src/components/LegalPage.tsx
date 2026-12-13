"use client";
import { useI18n } from "./LanguageProvider";

export function LegalPage({ title, sections }: { title: string; sections: { h: string; p: string[] }[] }) {
  const { t } = useI18n();
  return (
    <article className="container-x max-w-3xl py-12">
      <h1 className="text-3xl font-extrabold text-white">{title}</h1>
      <p className="mt-2 text-xs text-slate-400">{t("legal.updated")}</p>
      <div className="mt-8 space-y-8">
        {sections.map((s) => (
          <section key={s.h}>
            <h2 className="text-lg font-bold text-white">{s.h}</h2>
            {s.p.map((p, i) => <p key={i} className="mt-2 text-sm leading-relaxed text-slate-300">{p}</p>)}
          </section>
        ))}
      </div>
    </article>
  );
}
