"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BadgeCheck,
  Bot,
  CreditCard,
  HeartHandshake,
  PackageCheck,
  Search,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Star,
  Store,
  Tag,
  UserPlus,
} from "lucide-react";
import ListingCard, { ListingCardSkeleton } from "@/components/listings/ListingCard";
import SafeImage from "@/components/ui/SafeImage";
import { EmptyState } from "@/components/ui";
import { categoryIcon } from "@/lib/categoryIcons";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { cn, formatNumber, formatTaka } from "@/lib/format";

const QUICK_SEARCHES = ["Phone", "Bicycle", "Laptop", "Sofa", "Books", "Guitar"];

const HOW_IT_WORKS = [
  {
    icon: UserPlus,
    title: "Create your free account",
    text: "Sign up in seconds as a buyer, or choose to sell and get verified by our team.",
  },
  {
    icon: Search,
    title: "Find or list an item",
    text: "Browse thousands of community listings or post yours in minutes — it goes live after a quick review.",
  },
  {
    icon: CreditCard,
    title: "Pay securely with Stripe",
    text: "Checkout is encrypted and card payments are verified directly with Stripe. No cash surprises.",
  },
  {
    icon: PackageCheck,
    title: "Receive it & leave a review",
    text: "Track your order as the seller ships it, confirm delivery, then rate your experience.",
  },
];

const WHY_CHOOSE = [
  {
    icon: BadgeCheck,
    title: "Verified local sellers",
    text: "Every seller is reviewed and approved by our admin team before they can list a single item.",
  },
  {
    icon: ShieldCheck,
    title: "Safe, verified payments",
    text: "Prices come straight from the listing and every payment is verified server-side with Stripe.",
  },
  {
    icon: HeartHandshake,
    title: "Community first",
    text: "Real reviews from real delivered orders. We keep things neighbourly, transparent and simple.",
  },
  {
    icon: Bot,
    title: "Bechedaw Assistant",
    text: "Tell our AI helper your budget and city — it only recommends real, approved listings on Bechedaw.",
  },
];

function HeroCollage({ listings }) {
  const cards = listings.slice(0, 3);
  if (cards.length === 0) {
    return (
      <div className="relative mx-auto flex aspect-[5/4] w-full max-w-md items-center justify-center">
        <div className="absolute inset-6 rounded-[2.5rem] bg-white/10 ring-1 ring-white/20 backdrop-blur" />
        <div className="relative z-10 flex flex-col items-center gap-4 rounded-3xl bg-white/95 px-8 py-10 text-center shadow-2xl">
          <span className="flex h-16 w-16 items-center justify-center rounded-2xl bg-brand-100 text-brand-700">
            <ShoppingBag className="h-8 w-8" />
          </span>
          <div>
            <p className="text-lg font-bold text-slate-900">Fresh finds are on the way</p>
            <p className="mt-1 text-sm text-slate-500">Approved listings will appear here as sellers post them.</p>
          </div>
          <Link href="/become-seller" className="btn-primary btn-sm">
            Be the first seller <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="relative mx-auto aspect-[5/4] w-full max-w-lg">
      <div className="absolute top-6 left-2 w-[58%] -rotate-6">
        {cards[0] ? <HeroCard listing={cards[0]} /> : null}
      </div>
      {cards[1] ? (
        <div className="absolute top-0 right-0 w-[52%] rotate-6">
          <HeroCard listing={cards[1]} compact />
        </div>
      ) : null}
      {cards[2] ? (
        <div className="absolute bottom-0 left-1/2 w-[50%] -translate-x-1/2 rotate-2">
          <HeroCard listing={cards[2]} compact />
        </div>
      ) : null}
      <div className="absolute top-[44%] left-0 z-20 flex -translate-x-1 rounded-2xl bg-white px-3.5 py-2.5 shadow-xl ring-1 ring-slate-200 animate-float sm:translate-x-0">
        <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
          <CreditCard className="h-4.5 w-4.5" />
        </span>
        <span className="ml-2.5">
          <span className="block text-[11px] font-medium text-slate-500">Secure checkout</span>
          <span className="block text-sm font-bold text-slate-900">Verified by Stripe</span>
        </span>
      </div>
      <div className="absolute right-0 bottom-[8%] z-20 flex translate-x-1 items-center gap-2 rounded-2xl bg-white px-3.5 py-2.5 shadow-xl ring-1 ring-slate-200 animate-float [animation-delay:1.5s]">
        <BadgeCheck className="h-5 w-5 text-brand-600" />
        <span className="text-xs font-bold text-slate-900">Admin-approved sellers</span>
      </div>
    </div>
  );
}

function HeroCard({ listing, compact = false }) {
  return (
    <article className="overflow-hidden rounded-3xl bg-white p-2 shadow-2xl ring-1 ring-white/40">
      <div className="relative overflow-hidden rounded-2xl bg-slate-100">
        <SafeImage
          src={listing.images?.[0]}
          alt={listing.title}
          className={cn("w-full object-cover", compact ? "aspect-[5/4]" : "aspect-[4/3]")}
        />
        <span className="absolute top-2 left-2 badge bg-white/95 text-[10px] text-slate-700 shadow-sm">
          {listing.category?.name || "Listing"}
        </span>
      </div>
      <div className={cn("px-2", compact ? "pt-2 pb-1.5" : "pt-3 pb-2")}>
        <p className="line-clamp-1 text-sm font-bold text-slate-900">{listing.title}</p>
        <div className="mt-1 flex items-center justify-between gap-2">
          <span className="text-base font-extrabold text-brand-700">{formatTaka(listing.price)}</span>
          <span className="line-clamp-1 text-[11px] text-slate-500">{listing.location}</span>
        </div>
      </div>
    </article>
  );
}

function StarRow({ rating, className = "h-3.5 w-3.5" }) {
  return (
    <div className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={cn(className, star <= Math.round(rating) ? "fill-amber-400 text-amber-400" : "text-slate-200")}
        />
      ))}
    </div>
  );
}

export default function HomePage() {
  const router = useRouter();
  const { isSeller, isAdmin, isAuthenticated } = useAuth();
  const [query, setQuery] = useState("");

  const [featured, setFeatured] = useState([]);
  const [featuredLoading, setFeaturedLoading] = useState(true);
  const [featuredError, setFeaturedError] = useState(false);
  const [categories, setCategories] = useState([]);
  const [stats, setStats] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await api.get("/api/listings/featured?limit=8", { auth: false });
        if (!cancelled) setFeatured(res.data || []);
      } catch {
        if (!cancelled) setFeaturedError(true);
      } finally {
        if (!cancelled) setFeaturedLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    api
      .get("/api/categories", { auth: false })
      .then((res) => !cancelled && setCategories(res.data || []))
      .catch(() => {});
    api
      .get("/api/stats/summary", { auth: false })
      .then((res) => !cancelled && setStats(res.data || null))
      .catch(() => {});
    api
      .get("/api/reviews/recent?limit=6", { auth: false })
      .then((res) => !cancelled && setReviews(res.data || []))
      .catch(() => {})
      .finally(() => !cancelled && setReviewsLoading(false));
    return () => {
      cancelled = true;
    };
  }, []);

  const onSearch = (event) => {
    event.preventDefault();
    const q = query.trim();
    router.push(q ? `/listings?search=${encodeURIComponent(q)}` : "/listings");
  };

  const popularCategories = categories.slice(0, 8);
  const statItems = [
    { label: "Live listings", value: stats ? formatNumber(stats.liveListings) : "—" },
    { label: "Verified sellers", value: stats ? formatNumber(stats.approvedSellers) : "—" },
    { label: "Categories", value: stats ? formatNumber(stats.categories) : "—" },
    { label: "Completed sales", value: stats ? formatNumber(stats.completedSales) : "—" },
  ];

  return (
    <div className="overflow-hidden">
      {/* ───────────────────────────── Hero ───────────────────────────── */}
      <section className="relative bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 text-white">
        <div className="absolute inset-0 bg-grid opacity-60" aria-hidden="true" />
        <div
          className="absolute -top-24 -right-24 h-96 w-96 rounded-full bg-brand-500/25 blur-3xl"
          aria-hidden="true"
        />
        <div
          className="absolute -bottom-32 -left-24 h-96 w-96 rounded-full bg-amber-400/10 blur-3xl"
          aria-hidden="true"
        />
        <div className="container-page relative grid gap-12 py-14 lg:grid-cols-2 lg:items-center lg:py-24">
          <div className="animate-fade-up">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-brand-100 ring-1 ring-white/20 backdrop-blur">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              Bangladesh&apos;s community buy &amp; sell marketplace
            </span>
            <h1 className="mt-5 text-balance text-4xl leading-[1.08] font-extrabold tracking-tight sm:text-5xl lg:text-[3.4rem]">
              Buy and sell with people in your{" "}
              <span className="relative inline-block text-amber-300">
                community
                <svg
                  className="absolute -bottom-2 left-0 w-full text-amber-400/70"
                  viewBox="0 0 200 12"
                  fill="none"
                  aria-hidden="true"
                >
                  <path d="M3 9c40-7 92-9 194-4" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
                </svg>
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-base leading-relaxed text-brand-100/90 sm:text-lg">
              Give pre-loved treasures a second life or find something new — from phones and laptops to sofas and
              cycles. Every seller is verified and every card payment is secured through Stripe.
            </p>

            <form onSubmit={onSearch} className="mt-7 flex max-w-xl flex-col gap-2.5 sm:flex-row">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute top-1/2 left-4 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="What are you looking for today?"
                  aria-label="Search Bechedaw listings"
                  className="h-14 w-full rounded-2xl border-0 bg-white pr-4 pl-12 text-sm text-slate-900 shadow-xl ring-1 ring-white/30 placeholder:text-slate-400 focus:ring-4 focus:ring-amber-300/50 focus:outline-none sm:text-base"
                />
              </div>
              <button type="submit" className="btn btn-lg h-14 bg-amber-400 text-slate-950 shadow-xl hover:bg-amber-300">
                Search <ArrowRight className="h-4 w-4" />
              </button>
            </form>

            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
              <span className="text-brand-200/80">Popular:</span>
              {QUICK_SEARCHES.map((term) => (
                <Link
                  key={term}
                  href={`/listings?search=${encodeURIComponent(term)}`}
                  className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-brand-50 ring-1 ring-white/15 transition hover:bg-white/20"
                >
                  {term}
                </Link>
              ))}
            </div>

            <dl className="mt-9 grid max-w-xl grid-cols-2 gap-4 sm:grid-cols-4">
              {statItems.map((item) => (
                <div key={item.label} className="rounded-2xl bg-white/8 px-4 py-3 ring-1 ring-white/10 backdrop-blur">
                  <dt className="text-[11px] font-medium tracking-wide text-brand-200/80 uppercase">{item.label}</dt>
                  <dd className="mt-0.5 text-2xl font-extrabold text-white">{item.value}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div className="animate-fade-in lg:pl-6">
            <HeroCollage listings={featured} />
          </div>
        </div>
      </section>

      {/* ─────────────────────────── Trust strip ─────────────────────────── */}
      <section className="border-b border-slate-200 bg-white">
        <div className="container-page flex flex-wrap items-center justify-center gap-x-10 gap-y-3 py-5 text-sm font-medium text-slate-600 sm:justify-between">
          <span className="inline-flex items-center gap-2"><BadgeCheck className="h-4.5 w-4.5 text-brand-600" /> Admin-approved sellers</span>
          <span className="inline-flex items-center gap-2"><ShieldCheck className="h-4.5 w-4.5 text-brand-600" /> Stripe-verified card payments</span>
          <span className="inline-flex items-center gap-2"><Tag className="h-4.5 w-4.5 text-brand-600" /> Transparent, no-haggle prices</span>
          <span className="inline-flex items-center gap-2"><HeartHandshake className="h-4.5 w-4.5 text-brand-600" /> Real reviews from delivered orders</span>
        </div>
      </section>

      {/* ──────────────────────── Featured listings ──────────────────────── */}
      <section className="container-page py-16 sm:py-20">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <span className="section-eyebrow"><Sparkles className="h-3.5 w-3.5" /> Hand-picked for you</span>
            <h2 className="section-title mt-3">Featured listings</h2>
            <p className="mt-2 max-w-xl text-slate-600">
              Standout items from verified sellers, approved by our moderation team and ready to find a new home.
            </p>
          </div>
          <Link href="/listings" className="btn-secondary shrink-0">
            Browse all listings <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="mt-9">
          {featuredLoading ? (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {Array.from({ length: 4 }).map((_, index) => (
                <ListingCardSkeleton key={index} />
              ))}
            </div>
          ) : featuredError ? (
            <EmptyState
              icon={ShoppingBag}
              title="Featured listings are taking a short break"
              description="We couldn't load featured items right now. You can still browse every live listing."
              action={<Link href="/listings" className="btn-primary">Browse Listings</Link>}
            />
          ) : featured.length === 0 ? (
            <EmptyState
              icon={Store}
              title="No featured listings yet"
              description="Our team features standout approved listings here. Be the first seller to get noticed!"
              action={
                <div className="flex flex-wrap justify-center gap-2">
                  <Link href="/listings" className="btn-secondary">Browse Listings</Link>
                  <Link href="/become-seller" className="btn-primary">Become a Seller</Link>
                </div>
              }
            />
          ) : (
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {featured.map((listing) => (
                <ListingCard key={listing.id} listing={listing} />
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ──────────────────────── Popular categories ──────────────────────── */}
      <section className="bg-white py-16 sm:py-20">
        <div className="container-page">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="section-eyebrow"><Tag className="h-3.5 w-3.5" /> Explore by category</span>
              <h2 className="section-title mt-3">Popular categories</h2>
              <p className="mt-2 max-w-xl text-slate-600">
                From everyday electronics to pre-loved furniture — find exactly what your home needs.
              </p>
            </div>
            <Link href="/categories" className="btn-secondary shrink-0">
              All categories <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          {popularCategories.length === 0 ? (
            <EmptyState
              className="mt-9"
              icon={Tag}
              title="Categories are being set up"
              description="Check back soon — our team is adding categories for the community."
            />
          ) : (
            <div className="mt-9 grid grid-cols-2 gap-4 md:grid-cols-4">
              {popularCategories.map((category) => {
                const Icon = categoryIcon(category.name);
                return (
                  <Link
                    key={category.id}
                    href={`/listings?category=${category.id}`}
                    className="group card flex items-center gap-4 p-4 transition hover:-translate-y-1 hover:border-brand-300 hover:shadow-[var(--shadow-soft)] sm:p-5"
                  >
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100 transition group-hover:bg-brand-600 group-hover:text-white">
                      <Icon className="h-6 w-6" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-semibold text-slate-900 group-hover:text-brand-700">
                        {category.name}
                      </span>
                      <span className="mt-0.5 block text-xs text-slate-500">
                        {category.listingCount} live listing{category.listingCount === 1 ? "" : "s"}
                      </span>
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* ─────────────────────────── How it works ─────────────────────────── */}
      <section className="container-page py-16 sm:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <span className="section-eyebrow"><Sparkles className="h-3.5 w-3.5" /> Simple &amp; safe</span>
          <h2 className="section-title mt-3">How Bechedaw works in 4 steps</h2>
          <p className="mt-3 text-slate-600">
            Whether you&apos;re clearing out a cupboard or hunting for a bargain, it takes just a few minutes.
          </p>
        </div>
        <ol className="mt-11 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          {HOW_IT_WORKS.map((step, index) => (
            <li key={step.title} className="card relative p-6">
              <span className="absolute top-5 right-5 text-4xl font-black text-brand-100 select-none">
                0{index + 1}
              </span>
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-md shadow-brand-600/25">
                <step.icon className="h-6 w-6" />
              </span>
              <h3 className="mt-5 text-lg font-bold text-slate-900">{step.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{step.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ──────────────────────── Why choose Bechedaw ──────────────────────── */}
      <section className="bg-white py-16 sm:py-20">
        <div className="container-page">
          <div className="grid gap-12 lg:grid-cols-12 lg:items-center">
            <div className="lg:col-span-5">
              <span className="section-eyebrow"><ShieldCheck className="h-3.5 w-3.5" /> Built for trust</span>
              <h2 className="section-title mt-3">Why choose Bechedaw?</h2>
              <p className="mt-4 text-slate-600">
                We combine the warmth of a local community with the safeguards of a modern marketplace, so both
                buyers and sellers can trade with total confidence.
              </p>
              <div className="mt-6 rounded-2xl border border-brand-100 bg-brand-50/70 p-5">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-brand-700 shadow-sm">
                    <Star className="h-5 w-5 fill-amber-400 text-amber-400" />
                  </span>
                  <div>
                    <p className="text-sm font-bold text-slate-900">
                      {stats?.reviews?.count
                        ? `${stats.reviews.average} / 5 from ${stats.reviews.count} real review${stats.reviews.count === 1 ? "" : "s"}`
                        : "Reviews come from real delivered orders"}
                    </p>
                    <p className="text-xs text-slate-600">No fake testimonials — only buyers who received their item can review.</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="grid gap-5 sm:grid-cols-2 lg:col-span-7">
              {WHY_CHOOSE.map((item) => (
                <div key={item.title} className="rounded-2xl border border-slate-200 bg-slate-50/60 p-6 transition hover:border-brand-200 hover:bg-brand-50/40">
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-brand-700 shadow-sm ring-1 ring-slate-200">
                    <item.icon className="h-5.5 w-5.5" />
                  </span>
                  <h3 className="mt-4 font-bold text-slate-900">{item.title}</h3>
                  <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ─────────────────────── Real reviews (conditional) ─────────────────────── */}
      {!reviewsLoading && reviews.length > 0 ? (
        <section className="container-page py-16 sm:py-20">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <span className="section-eyebrow"><Star className="h-3.5 w-3.5" /> Community voices</span>
              <h2 className="section-title mt-3">What our members say</h2>
              <p className="mt-2 max-w-xl text-slate-600">
                Unedited reviews from buyers who completed a purchase on Bechedaw.com.
              </p>
            </div>
          </div>
          <div className="mt-9 grid gap-5 md:grid-cols-2 lg:grid-cols-3">
            {reviews.map((review) => (
              <figure key={review.id} className="card flex h-full flex-col p-6">
                <StarRow rating={review.rating} />
                <blockquote className="mt-4 flex-1 text-sm leading-relaxed text-slate-700">
                  “{review.comment}”
                </blockquote>
                <figcaption className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-4">
                  <SafeImage
                    src={review.reviewerImage}
                    fallback="/avatar.svg"
                    alt={review.reviewerName}
                    className="h-10 w-10 rounded-full object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-900">{review.reviewerName}</p>
                    <p className="truncate text-xs text-slate-500">
                      Bought {review.listingTitle ? `“${review.listingTitle}”` : "on Bechedaw"}
                      {review.sellerName ? ` from ${review.sellerName}` : ""}
                    </p>
                  </div>
                </figcaption>
              </figure>
            ))}
          </div>
        </section>
      ) : null}

      {/* ─────────────────────────── Selling CTA ─────────────────────────── */}
      <section className="container-page pb-20">
        <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-brand-900 via-brand-800 to-brand-700 px-6 py-12 text-white sm:px-12 sm:py-16">
          <div className="absolute inset-0 bg-grid opacity-50" aria-hidden="true" />
          <div className="absolute -top-20 -right-16 h-72 w-72 rounded-full bg-amber-400/20 blur-3xl" aria-hidden="true" />
          <div className="relative flex flex-col items-start gap-8 lg:flex-row lg:items-center lg:justify-between">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-brand-100 ring-1 ring-white/20">
                <Store className="h-3.5 w-3.5" /> Turn clutter into cash
              </span>
              <h2 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Have something to sell? Start earning today.
              </h2>
              <p className="mt-3 text-brand-100/90">
                Apply for a seller account in a couple of minutes. Once approved by our team, list unlimited items,
                manage orders and get paid securely through Stripe.
              </p>
            </div>
            <div className="flex w-full flex-col gap-3 sm:w-auto sm:flex-row lg:flex-col xl:flex-row">
              {isSeller ? (
                <Link href="/dashboard/seller/listings/create" className="btn btn-lg bg-amber-400 text-slate-950 shadow-xl hover:bg-amber-300">
                  List an item <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <Link href="/become-seller" className="btn btn-lg bg-amber-400 text-slate-950 shadow-xl hover:bg-amber-300">
                  Become a Seller <ArrowRight className="h-4 w-4" />
                </Link>
              )}
              <Link
                href={isAdmin ? "/dashboard/admin" : isAuthenticated ? "/dashboard/user" : "/register"}
                className="btn btn-lg border border-white/25 bg-white/10 text-white hover:bg-white/20"
              >
                {isAdmin ? "Open dashboard" : isAuthenticated ? "Go to my dashboard" : "Create free account"}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
