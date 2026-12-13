"use client";
import Image from "next/image";
import Link from "next/link";
import { SERVICES, site, whatsappLink } from "@/config/site";
import { useI18n } from "./LanguageProvider";
import { SocialLinks } from "./SocialLinks";

export function HomeContent() {
  const { t } = useI18n();
  const faqs = [1, 2, 3, 4] as const;
  return (
    <>
      <section className="container-x grid items-center gap-10 py-16 md:grid-cols-[1.2fr_.8fr] md:py-24">
        <div>
          <p className="text-xs font-bold uppercase tracking-[.3em] text-cyan">{t("hero.badge")}</p>
          <h1 className="mt-4 text-4xl font-extrabold leading-tight tracking-tight text-white md:text-6xl">
            <span className="grad-text">{t("hero.title")}</span>
          </h1>
          <p className="mt-5 max-w-xl text-lg text-slate-300">{t("hero.sub")}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href="/book" className="btn btn-primary">{t("hero.cta")}</Link>
            <a className="btn btn-ghost" target="_blank" rel="noopener noreferrer"
              href={whatsappLink("Hello DigiCraftora, I would like to enquire about your digital services.")}>
              {t("hero.whatsapp")}
            </a>
          </div>
        </div>
        <div className="card shadow-glowv">
          <Image src="/logo.png" alt="DigiCraftora logo" width={500} height={420} priority className="mx-auto mb-5 h-auto w-full max-w-xs" />
          <h2 className="text-lg font-bold text-white">{t("intro.title")}</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-300">{t("intro.body")}</p>
        </div>
      </section>

      <section id="services" className="container-x scroll-mt-24 py-14">
        <SectionHead title={t("services.title")} sub={t("services.sub")} />
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SERVICES.map((s) => (
            <div key={s} className="card transition hover:border-cyan/40 hover:shadow-glow">
              <h3 className="font-bold text-white">{t(`svc.${s}` as const)}</h3>
              <p className="mt-2 text-sm text-slate-400">{t(`svcd.${s}` as const)}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="about" className="container-x scroll-mt-24 py-14">
        <div className="card grid items-center gap-8 md:grid-cols-[.8fr_1.2fr]">
          <Image src="/founder.jpg" alt={`${site.founder}, Founder & CEO of ${site.name}`} width={600} height={600}
            className="h-auto w-full rounded-2xl" />
          <div>
            <p className="text-xs font-bold uppercase tracking-[.3em] text-cyan">{t("founder.eyebrow")}</p>
            <h2 className="mt-2 text-3xl font-extrabold text-white">{site.founder}</h2>
            <p className="text-sm text-slate-400">{t("founder.role")}</p>
            <p className="mt-4 text-slate-300">{t("founder.body")}</p>
            <p className="mt-3 font-semibold grad-text">{site.name} — {site.tagline}</p>
          </div>
        </div>
      </section>

      <section id="process" className="container-x scroll-mt-24 py-14">
        <SectionHead title={t("process.title")} />
        <ol className="mt-8 grid gap-4 md:grid-cols-4">
          {([1, 2, 3, 4] as const).map((n) => (
            <li key={n} className="card">
              <span className="grad-text text-3xl font-extrabold">0{n}</span>
              <h3 className="mt-2 font-bold text-white">{t(`process.${n}.t` as const)}</h3>
              <p className="mt-1 text-sm text-slate-400">{t(`process.${n}.d` as const)}</p>
            </li>
          ))}
        </ol>
      </section>

      <section id="why" className="container-x scroll-mt-24 py-14">
        <SectionHead title={t("why.title")} />
        <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {([1, 2, 3, 4, 5, 6] as const).map((n) => (
            <li key={n} className="card flex items-center gap-3 py-4 text-sm font-medium text-slate-100">
              <span aria-hidden className="text-cyan">✓</span>{t(`why.${n}` as const)}
            </li>
          ))}
        </ul>
      </section>

      <section id="faq" className="container-x scroll-mt-24 py-14">
        <SectionHead title={t("faq.title")} />
        <div className="mx-auto mt-8 max-w-3xl space-y-3">
          {faqs.map((n) => (
            <details key={n} className="card group py-4">
              <summary className="cursor-pointer font-semibold text-white">{t(`faq.q${n}` as const)}</summary>
              <p className="mt-3 text-sm text-slate-300">{t(`faq.a${n}` as const)}</p>
            </details>
          ))}
        </div>
      </section>

      <section id="contact" className="container-x scroll-mt-24 py-14">
        <div className="card text-center shadow-glowv">
          <h2 className="text-2xl font-bold text-white">{t("contact.title")}</h2>
          <p className="mt-2 text-slate-300">{t("contact.sub")}</p>
          <dl className="mt-6 grid gap-4 text-sm sm:grid-cols-2">
            <div><dt className="text-slate-400">{t("contact.email")}</dt>
              <dd><a className="font-semibold text-cyan" href={`mailto:${site.email}`}>{site.email}</a></dd></div>
            <div><dt className="text-slate-400">{t("contact.phone")}</dt>
              <dd><a className="font-semibold text-cyan" href={`tel:+${site.whatsappNumber}`}>{site.phoneDisplay}</a></dd></div>
          </dl>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/book" className="btn btn-primary">{t("hero.cta")}</Link>
            <a className="btn btn-ghost" target="_blank" rel="noopener noreferrer" href={whatsappLink()}>{t("hero.whatsapp")}</a>
          </div>
          <SocialLinks className="mt-6 justify-center" />
        </div>
      </section>
    </>
  );
}

function SectionHead({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="text-center">
      <h2 className="text-3xl font-extrabold tracking-tight text-white">{title}</h2>
      {sub && <p className="mt-2 text-slate-400">{sub}</p>}
    </div>
  );
}
