"use client";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { useI18n } from "../LanguageProvider";
import { errorKey } from "@/i18n";

export function AdminLogin() {
  const { t } = useI18n();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true); setError(null);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }),
      });
      const d = await res.json().catch(() => ({}));
      if (res.ok && d.ok) {
        const requested = new URLSearchParams(window.location.search).get("next");
        const destination = requested && requested.startsWith("/") && !requested.startsWith("//") ? requested : "/admin";
        router.replace(destination); router.refresh(); return;
      }
      setError(t(errorKey(String(d.error ?? "generic"))));
    } catch { setError(t("err.generic")); } finally { setBusy(false); setPassword(""); }
  }

  return (
    <div className="container-x max-w-md py-16">
      <form onSubmit={submit} className="card space-y-4">
        <h1 className="text-2xl font-extrabold text-white">{t("admin.login.title")}</h1>
        {error && <p role="alert" className="rounded-xl border border-red-400/40 bg-red-500/10 p-3 text-sm text-red-200">{error}</p>}
        <div><label className="label" htmlFor="ae">{t("admin.email")}</label>
          <input id="ae" type="email" className="field" autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} required /></div>
        <div><label className="label" htmlFor="ap">{t("admin.password")}</label>
          <input id="ap" type="password" className="field" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required /></div>
        <button className="btn btn-primary w-full" disabled={busy}>{busy ? t("admin.signingIn") : t("admin.signin")}</button>
      </form>
    </div>
  );
}
