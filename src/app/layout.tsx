import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import type { ReactNode } from "react";
import "./globals.css";
import { Footer } from "@/components/Footer";
import { Header } from "@/components/Header";
import { LanguageProvider } from "@/components/LanguageProvider";
import { WhatsAppFab } from "@/components/WhatsAppFab";
import { isLang, LANG_COOKIE } from "@/i18n";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL
  || (process.env.VERCEL_URL ? `https://${process.env.VERCEL_URL}` : "https://digicraftora.com");

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "DigiCraftora — Design • Develop • Grow", template: "%s | DigiCraftora" },
  openGraph: { images: ["/logo-circle.png"], title: "DigiCraftora — Design • Develop • Grow" },
  description: "Book a consultation with DigiCraftora: website design, e-commerce, branding, SEO and digital marketing.",
};
export const viewport: Viewport = { themeColor: "#05070f", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: ReactNode }) {
  const saved = cookies().get(LANG_COOKIE)?.value;
  const lang = isLang(saved) ? saved : "en";
  return (
    <html lang={lang}>
      <body>
        <LanguageProvider initial={lang}>
          <SkipLink />
          <Header />
          <main id="main" className="min-h-[70vh]">{children}</main>
          <Footer />
          <WhatsAppFab />
        </LanguageProvider>
      </body>
    </html>
  );
}

function SkipLink() {
  return (
    <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-white focus:px-3 focus:py-2 focus:text-black">
      Skip to content
    </a>
  );
}
