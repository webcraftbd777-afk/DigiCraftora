"use client";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { site, whatsappLink } from "@/config/site";
import { errorKey } from "@/i18n";
import { BookingSummary, type PublicBooking } from "./BookingSummary";
import { useI18n } from "./LanguageProvider";

export function ConfirmationView() {
  const { t } = useI18n();
  const ref = useSearchParams().get("ref") ?? "";
  const [token, setToken] = useState("");
  const [booking, setBooking] = useState<PublicBooking | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "error" | "missing">("loading");
  const [err, setErr] = useState("generic");

  useEffect(() => {
    // The token lives in the URL fragment, which browsers never send to servers or logs.
    const tok = new URLSearchParams(window.location.hash.replace(/^#/, "")).get("t") ?? "";
    setToken(tok);
    if (!ref || !tok) { setState("missing"); return; }
    fetch(`/api/bookings/lookup?ref=${encodeURIComponent(ref)}`, { headers: { "x-booking-token": tok }, cache: "no-store" })
      .then(async (r) => ({ r, d: await r.json() }))
      .then(({ r, d }) => {
        if (r.ok && d.ok) { setBooking(d.booking); setState("ready"); }
        else { setErr(String(d.error ?? "generic")); setState("error"); }
      })
      .catch(() => { setErr("generic"); setState("error"); });
  }, [ref]);

  return (
    <div className="container-x max-w-2xl py-12">
      {state === "loading" && <p role="status" className="text-slate-300">{t("common.loading")}</p>}
      {state === "missing" && (
        <div className="card"><p>{t("conf.missing")}</p>
          <Link href="/manage" className="btn btn-primary mt-4">{t("nav.manage")}</Link></div>
      )}
      {state === "error" && (
        <div className="card" role="alert"><p className="text-red-200">{t(errorKey(err))}</p>
          <Link href="/manage" className="btn btn-ghost mt-4">{t("nav.manage")}</Link></div>
      )}
      {state === "ready" && booking && (
        <div className="card shadow-glow">
          <h1 className="text-2xl font-extrabold text-white">{t("conf.title")}</h1>
          <p className="mt-1 text-slate-300">{t("conf.sub")}</p>
          <div className="mt-4"><BookingSummary b={booking} /></div>
          <p className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/10 p-3 text-sm text-amber-100">{t("conf.saveNote")}</p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link className="btn btn-primary" href={`/manage?ref=${encodeURIComponent(booking.reference)}#t=${encodeURIComponent(token)}`}>{t("conf.manageLink")}</Link>
            <a className="btn btn-ghost" target="_blank" rel="noopener noreferrer"
              href={whatsappLink(t("conf.wa", { ref: booking.reference }))}>{t("conf.whatsappBtn")}</a>
          </div>
          <p className="mt-3 text-xs text-slate-500">{t("conf.contactNote")}</p>
          <p className="mt-4 text-sm text-slate-300">
            <a className="text-cyan" href={`mailto:${site.email}`}>{site.email}</a> · <a className="text-cyan" href={`tel:+${site.whatsappNumber}`}>{site.phoneDisplay}</a>
          </p>
        </div>
      )}
    </div>
  );
}
