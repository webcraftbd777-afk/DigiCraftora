"use client";
import Link from "next/link";
import { site } from "@/config/site";
import { useI18n } from "./LanguageProvider";
import { Logo } from "./Logo";
import { SocialLinks } from "./SocialLinks";

export function Footer() {
  const { t } = useI18n();
  return (
    <footer className="mt-20 border-t border-white/10 bg-deep/60 py-10">
      <div className="container-x flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
        <div className="space-y-2">
          <Logo />
          <p className="text-xs text-slate-400">© {new Date().getFullYear()} {site.name}. {t("footer.rights")}</p>
          <SocialLinks compact className="pt-2" />
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-300" aria-label="Footer">
          <Link href="/book" className="hover:text-cyan">{t("nav.book")}</Link>
          <Link href="/manage" className="hover:text-cyan">{t("nav.manage")}</Link>
          <Link href="/privacy" className="hover:text-cyan">{t("footer.privacy")}</Link>
          <Link href="/terms" className="hover:text-cyan">{t("footer.terms")}</Link>
          <a href={`mailto:${site.email}`} className="hover:text-cyan">{site.email}</a>
        </nav>
      </div>
    </footer>
  );
}
