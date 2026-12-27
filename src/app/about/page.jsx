import Link from "next/link";
import {
  ArrowRight,
  BadgeCheck,
  Bot,
  HeartHandshake,
  Leaf,
  ShieldCheck,
  Sparkles,
  Store,
  Users,
} from "lucide-react";

export const metadata = {
  title: "About Us",
  description:
    "Learn about Bechedaw.com — Bangladesh's community marketplace connecting neighbours to buy and sell safely with verified sellers and secure card payments.",
};

const VALUES = [
  {
    icon: HeartHandshake,
    title: "Community over everything",
    text: "Bechedaw started with a simple idea: the best deals are made between people who live near each other. We build tools that keep trades human, friendly and local.",
  },
  {
    icon: ShieldCheck,
    title: "Safety without friction",
    text: "Every seller is reviewed by our team before going live, and every payment is verified directly with Stripe on our server. No screenshots, no guesswork.",
  },
  {
    icon: Sparkles,
    title: "Honest, transparent listings",
    text: "Listings include real photos, condition grades and clear prices. When something changes, it goes back through moderation so buyers always see accurate info.",
  },
  {
    icon: Leaf,
    title: "Giving things a second life",
    text: "Every pre-loved phone, sofa or bicycle sold on Bechedaw is one less item in landfill. Small choices, real impact for our cities.",
  },
];

const MILESTONES = [
  { step: "01", title: "A buyer signs up", text: "Create a free buyer account with just your name, email and password." },
  { step: "02", title: "Sellers get verified", text: "Want to sell? Submit your business details and NID/document. Our admins review every application." },
  { step: "03", title: "Listings are moderated", text: "Approved sellers post items; every new or edited listing is checked before it appears publicly." },
  { step: "04", title: "Payments & reviews are real", text: "Card payments are verified with Stripe, and only buyers of delivered orders can leave reviews." },
];

export default function AboutPage() {
  return (
    <div>
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 text-white">
        <div className="absolute inset-0 bg-grid opacity-50" aria-hidden="true" />
        <div className="absolute -top-24 right-0 h-80 w-80 rounded-full bg-amber-400/15 blur-3xl" aria-hidden="true" />
        <div className="container-page relative grid gap-10 py-14 sm:py-20 lg:grid-cols-12 lg:items-center">
          <div className="lg:col-span-7">
            <nav className="text-xs font-medium text-brand-200/80" aria-label="Breadcrumb">
              <Link href="/" className="hover:text-white">Home</Link> <span className="mx-1.5">/</span> About Us
            </nav>
            <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-brand-100 ring-1 ring-white/20">
              <Users className="h-3.5 w-3.5" /> Our story
            </span>
            <h1 className="mt-4 text-3xl leading-tight font-extrabold tracking-tight sm:text-5xl">
              A marketplace built around <span className="text-amber-300">people, not listings</span>
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-brand-100/90 sm:text-lg">
              Bechedaw.com is a community buy-and-sell platform made for Bangladesh. We connect neighbours who have
              something to pass on with people looking for a great deal — and we wrap every trade in safeguards that
              protect both sides.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link href="/listings" className="btn btn-lg bg-amber-400 text-slate-950 hover:bg-amber-300">
                Explore listings <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/become-seller" className="btn btn-lg border border-white/25 bg-white/10 text-white hover:bg-white/20">
                Sell on Bechedaw
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5">
            <div className="rounded-3xl bg-white/10 p-6 ring-1 ring-white/20 backdrop-blur">
              <p className="text-sm font-semibold tracking-wide text-brand-100 uppercase">What we stand for</p>
              <ul className="mt-4 space-y-4">
                {[
                  { icon: BadgeCheck, text: "Admin-verified sellers only" },
                  { icon: ShieldCheck, text: "Server-verified Stripe payments" },
                  { icon: Store, text: "Moderated listings, updated transparently" },
                  { icon: Bot, text: "AI assistant that only shows real listings" },
                ].map((item) => (
                  <li key={item.text} className="flex items-center gap-3 text-sm font-medium text-white">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 text-amber-300">
                      <item.icon className="h-4.5 w-4.5" />
                    </span>
                    {item.text}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="container-page py-16 sm:py-20">
        <div className="mx-auto max-w-3xl text-center">
          <span className="section-eyebrow"><HeartHandshake className="h-3.5 w-3.5" /> Why we exist</span>
          <h2 className="section-title mt-3">Making local buying and selling safe and simple</h2>
          <p className="mt-4 leading-relaxed text-slate-600">
            Classifieds are messy: fake listings, risky cash handovers, no recourse when something goes wrong. Bechedaw
            takes the good parts of community trading — bargains, sustainability, neighbourly trust — and adds a
            reviewed seller network, moderated listings, secure Stripe card payments and a review system tied to real
            delivered orders.
          </p>
        </div>

        <div className="mt-12 grid gap-5 sm:grid-cols-2">
          {VALUES.map((value) => (
            <div key={value.title} className="card flex gap-4 p-6">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
                <value.icon className="h-6 w-6" />
              </span>
              <div>
                <h3 className="text-lg font-bold text-slate-900">{value.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{value.text}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="bg-white py-16 sm:py-20">
        <div className="container-page">
          <div className="mx-auto max-w-2xl text-center">
            <span className="section-eyebrow"><ShieldCheck className="h-3.5 w-3.5" /> Trust by design</span>
            <h2 className="section-title mt-3">How trust works on Bechedaw</h2>
            <p className="mt-3 text-slate-600">Four layers of checks protect buyers and sellers on every order.</p>
          </div>
          <ol className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {MILESTONES.map((item) => (
              <li key={item.step} className="relative rounded-2xl border border-slate-200 bg-slate-50/70 p-6">
                <span className="text-3xl font-black text-brand-200">{item.step}</span>
                <h3 className="mt-2 font-bold text-slate-900">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="container-page py-16 sm:py-20">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-900 via-brand-800 to-brand-700 px-6 py-12 text-white sm:px-12">
          <div className="absolute inset-0 bg-grid opacity-50" aria-hidden="true" />
          <div className="relative flex flex-col items-start gap-6 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">Join the Bechedaw community</h2>
              <p className="mt-3 text-brand-100/90">
                Whether you&apos;re hunting for a bargain or clearing space at home, you&apos;re one account away from
                your next great find.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <Link href="/register" className="btn btn-lg bg-amber-400 text-slate-950 hover:bg-amber-300">
                Create free account <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/contact" className="btn btn-lg border border-white/25 bg-white/10 text-white hover:bg-white/20">
                Talk to us
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
