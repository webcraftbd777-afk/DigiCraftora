import Image from "next/image";
import Link from "next/link";

/** Brand logo mark (supplied by the owner, /public/logo-mark.png) + wordmark. */
export function Logo({ className = "" }: { className?: string }) {
  return (
    <Link href="/" className={`inline-flex items-center gap-2.5 leading-none ${className}`} aria-label="DigiCraftora home">
      <Image src="/logo-mark.png" alt="" width={44} height={35} priority className="h-9 w-auto" />
      <span className="flex flex-col">
        <span className="text-xl font-extrabold tracking-tight text-white">
          Digi<span className="grad-text">Craftora</span>
        </span>
        <span className="mt-1 text-[10px] uppercase tracking-[.2em] text-slate-400">Design • Develop • Grow</span>
      </span>
    </Link>
  );
}
