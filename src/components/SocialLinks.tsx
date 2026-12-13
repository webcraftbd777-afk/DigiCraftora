import { site } from "@/config/site";

const ICONS = {
  instagram: <><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" /></>,
  facebook: <path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v6h4v-6h3l1-4h-4V8z" />,
  youtube: <><rect x="2" y="5" width="20" height="14" rx="4" /><path d="M10 9l5 3-5 3z" fill="currentColor" /></>,
  maps: <><path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z" /><circle cx="12" cy="10" r="2.5" /></>,
};
const ITEMS = [
  { key: "instagram", label: "Instagram", href: site.socials.instagram },
  { key: "facebook", label: "Facebook", href: site.socials.facebook },
  { key: "youtube", label: "YouTube", href: site.socials.youtube },
  { key: "maps", label: "Google Maps", href: site.socials.maps },
] as const;

/** Social + map links. `compact` shows icons only (footer); otherwise icon + label. */
export function SocialLinks({ compact = false, className = "" }: { compact?: boolean; className?: string }) {
  return (
    <ul className={`flex flex-wrap gap-2 ${className}`} aria-label="Social media and location">
      {ITEMS.map((i) => (
        <li key={i.key}>
          <a href={i.href} target="_blank" rel="noopener noreferrer" aria-label={i.label} title={i.label}
            className={`inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 text-sm font-semibold text-slate-100 transition hover:border-cyan/50 hover:text-cyan hover:shadow-glow ${compact ? "p-2.5" : "px-4 py-2"}`}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              {ICONS[i.key]}
            </svg>
            {!compact && <span>{i.label}</span>}
          </a>
        </li>
      ))}
    </ul>
  );
}
