"use client";
import Link from "next/link";
import { useState } from "react";
import { LangSwitcher } from "./LangSwitcher";
import { useI18n } from "./LanguageProvider";
import { Logo } from "./Logo";

export function Header() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const links = [
    { href: "/#services", label: t("nav.services") },
    { href: "/#process", label: t("nav.process") },
    { href: "/#why", label: t("nav.why") },
    { href: "/#faq", label: t("nav.faq") },
    { href: "/#contact", label: t("nav.contact") },
    { href: "/manage", label: t("nav.manage") },
  ];
  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-ink/80 backdrop-blur">
      <div className="container-x flex items-center justify-between gap-4 py-3">
        <Logo />
        <nav className="hidden items-center gap-5 text-sm lg:flex" aria-label="Main">
          {links.map((l) => <Link key={l.href} href={l.href} className="text-slate-300 hover:text-cyan">{l.label}</Link>)}
        </nav>
        <div className="flex items-center gap-3">
          <LangSwitcher />
          <Link href="/book" className="btn btn-primary hidden sm:inline-flex">{t("nav.book")}</Link>
          <button
            type="button" className="btn btn-ghost lg:hidden" aria-expanded={open} aria-controls="mobile-nav"
            onClick={() => setOpen((v) => !v)} aria-label="Menu"
          >{open ? "✕" : "☰"}</button>
        </div>
      </div>
      {open && (
        <nav id="mobile-nav" className="container-x flex flex-col gap-1 pb-4 lg:hidden" aria-label="Mobile">
          {[...links, { href: "/book", label: t("nav.book") }].map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)}
              className="rounded-lg px-3 py-2 text-slate-200 hover:bg-white/5">{l.label}</Link>
          ))}
        </nav>
      )}
    </header>
  );
}
