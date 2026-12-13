"use client";
import Link from "next/link";
import { useI18n } from "@/components/LanguageProvider";

export default function NotFound() {
  const { t } = useI18n();
  return (
    <div className="container-x max-w-xl py-24 text-center">
      <p className="grad-text text-7xl font-extrabold">404</p>
      <h1 className="mt-4 text-2xl font-bold text-white">{t("notfound.title")}</h1>
      <p className="mt-2 text-slate-300">{t("notfound.body")}</p>
      <Link href="/" className="btn btn-primary mt-6">{t("notfound.home")}</Link>
    </div>
  );
}
