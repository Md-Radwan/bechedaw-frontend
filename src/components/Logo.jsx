import Link from "next/link";
import { cn } from "@/lib/format";

/** Bechedaw brand mark: two swapping arrows inside a rounded price-tag shape. */
export function LogoMark({ className = "h-9 w-9" }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <rect width="40" height="40" rx="12" fill="#15694b" />
      <path d="M40 28V28c0 6.6-5.4 12-12 12H12C5.4 40 0 34.6 0 28v-2h40z" fill="#0f5138" opacity="0.55" />
      <path
        d="M12 17.5h15.5m0 0-4-4m4 4-4 4"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M28 24.5H12.5m0 0 4-4m-4 4 4 4"
        fill="none"
        stroke="#fbbf24"
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export default function Logo({ className = "", textClass = "", href = "/", markClass = "h-9 w-9" }) {
  return (
    <Link href={href} className={cn("inline-flex items-center gap-2.5", className)} aria-label="Bechedaw.com home">
      <LogoMark className={markClass} />
      <span className={cn("text-[1.35rem] leading-none font-extrabold tracking-tight text-slate-900", textClass)}>
        Bechedaw<span className="text-brand-600">.com</span>
      </span>
    </Link>
  );
}
