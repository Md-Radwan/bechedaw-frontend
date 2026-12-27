import Link from "next/link";
import { BadgeCheck, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { LogoMark } from "@/components/Logo";

const POINTS = [
  { icon: BadgeCheck, title: "Verified sellers", text: "Every seller is reviewed and approved by our team." },
  { icon: ShieldCheck, title: "Secure Stripe payments", text: "Card payments verified server-side on every order." },
  { icon: Truck, title: "Track every order", text: "Follow your purchase from confirmed to delivered." },
];

export default function AuthShell({ title, subtitle, children, footer, badge = "Community marketplace" }) {
  return (
    <div className="container-page py-10 sm:py-14">
      <div className="mx-auto grid max-w-6xl overflow-hidden rounded-[2rem] border border-slate-200 bg-white shadow-[var(--shadow-soft)] lg:grid-cols-2">
        {/* Form side */}
        <div className="px-6 py-9 sm:px-10 sm:py-12">
          <Link href="/" className="mb-8 inline-flex items-center gap-2.5">
            <LogoMark className="h-9 w-9" />
            <span className="text-xl font-extrabold tracking-tight text-slate-900">
              Bechedaw<span className="text-brand-600">.com</span>
            </span>
          </Link>
          <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">{title}</h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">{subtitle}</p>
          <div className="mt-7">{children}</div>
          {footer ? <div className="mt-7 border-t border-slate-100 pt-6 text-sm text-slate-600">{footer}</div> : null}
        </div>

        {/* Brand side */}
        <div className="relative hidden overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-brand-700 p-10 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="absolute inset-0 bg-grid opacity-50" aria-hidden="true" />
          <div className="absolute -top-20 -right-20 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl" aria-hidden="true" />
          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-brand-100 ring-1 ring-white/20">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" /> {badge}
            </span>
            <h2 className="mt-6 text-3xl leading-tight font-extrabold tracking-tight">
              Great finds, good people, <span className="text-amber-300">safe trades.</span>
            </h2>
            <p className="mt-4 max-w-md text-sm leading-relaxed text-brand-100/90">
              Bechedaw.com brings neighbours together to buy and sell — from pre-loved electronics to furniture and
              fashion — with safeguards that make every trade feel easy.
            </p>
          </div>
          <ul className="relative mt-10 space-y-4">
            {POINTS.map((point) => (
              <li key={point.title} className="flex items-start gap-3.5 rounded-2xl bg-white/8 p-3.5 ring-1 ring-white/10 backdrop-blur">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/15 text-amber-300">
                  <point.icon className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-white">{point.title}</p>
                  <p className="mt-0.5 text-xs leading-relaxed text-brand-100/85">{point.text}</p>
                </div>
              </li>
            ))}
          </ul>
          <p className="relative mt-10 text-xs text-brand-200/70">© {new Date().getFullYear()} Bechedaw.com · Made for Bangladeshi communities</p>
        </div>
      </div>
    </div>
  );
}
