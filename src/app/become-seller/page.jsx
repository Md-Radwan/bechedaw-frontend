"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  ArrowRight,
  BadgeCheck,
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  Hourglass,
  IdCard,
  ListChecks,
  LogIn,
  PackagePlus,
  RefreshCw,
  ShieldCheck,
  Store,
  Wallet,
  XCircle,
} from "lucide-react";
import { PageLoader, Spinner } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";

const BENEFITS = [
  {
    icon: PackagePlus,
    title: "List unlimited items",
    text: "Post phones, furniture, fashion, books and more with up to 6 photos per listing.",
  },
  {
    icon: BarChart3,
    title: "Powerful seller dashboard",
    text: "Track views, revenue, pending shipments and your best-performing listings at a glance.",
  },
  {
    icon: Wallet,
    title: "Secure, verified payments",
    text: "Buyers pay by card through Stripe. You see paid orders instantly and ship with confidence.",
  },
  {
    icon: BadgeCheck,
    title: "Verified seller badge",
    text: "Approved sellers get a verified badge on their listings and profile, building buyer trust.",
  },
];

const STEPS = [
  { icon: FileText, title: "Submit your application", text: "Tell us about your business and share an NID number or document link." },
  { icon: ClipboardCheck, title: "Admin review", text: "Our team checks every application to keep the community safe." },
  { icon: Store, title: "Get approved & list", text: "Once approved, list your first item — it goes live after a quick review." },
];

function Shell({ children }) {
  return (
    <div>
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 text-white">
        <div className="absolute inset-0 bg-grid opacity-50" aria-hidden="true" />
        <div className="absolute -top-24 right-0 h-80 w-80 rounded-full bg-amber-400/15 blur-3xl" aria-hidden="true" />
        <div className="container-page relative py-12 sm:py-16">
          <nav className="text-xs font-medium text-brand-200/80" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-white">Home</Link> <span className="mx-1.5">/</span> Become a Seller
          </nav>
          <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-brand-100 ring-1 ring-white/20">
            <Store className="h-3.5 w-3.5" /> Sell on Bechedaw
          </span>
          <h1 className="mt-4 max-w-3xl text-3xl leading-tight font-extrabold tracking-tight sm:text-5xl">
            Turn the things you don&apos;t need into <span className="text-amber-300">extra income</span>
          </h1>
          <p className="mt-4 max-w-2xl text-brand-100/90">
            Join a trusted community of verified sellers. Apply in minutes, get reviewed by our team, and start
            reaching buyers across Bangladesh.
          </p>
        </div>
      </section>
      <section className="container-page py-12">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7 xl:col-span-8">{children}</div>
          <aside className="space-y-6 lg:col-span-5 xl:col-span-4">
            <div className="card p-6">
              <h2 className="text-lg font-bold text-slate-900">Why sell on Bechedaw?</h2>
              <ul className="mt-4 space-y-4">
                {BENEFITS.map((benefit) => (
                  <li key={benefit.title} className="flex gap-3.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
                      <benefit.icon className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{benefit.title}</p>
                      <p className="mt-0.5 text-sm leading-relaxed text-slate-600">{benefit.text}</p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
            <div className="card p-6">
              <h2 className="text-lg font-bold text-slate-900">How approval works</h2>
              <ol className="mt-4 space-y-4">
                {STEPS.map((step, index) => (
                  <li key={step.title} className="flex gap-3.5">
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                      {index + 1}
                    </span>
                    <div>
                      <p className="text-sm font-bold text-slate-900">{step.title}</p>
                      <p className="mt-0.5 text-sm leading-relaxed text-slate-600">{step.text}</p>
                    </div>
                  </li>
                ))}
              </ol>
              <p className="mt-5 flex items-start gap-2 rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-600">
                <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
                New and edited listings are always reviewed by an admin before they go live. Pending sellers can&apos;t
                publish listings or access seller tools.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </div>
  );
}

export default function BecomeSellerPage() {
  const { isAuthenticated, loading, role, sellerStatus, seller, refresh, profileLoading } = useAuth();
  const [form, setForm] = useState({ businessName: "", businessDescription: "", nidOrDocument: "" });
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  const onRefresh = async () => {
    setRefreshing(true);
    await refresh();
    setRefreshing(false);
    toast.success("Status refreshed.");
  };

  if (loading) {
    return (
      <div className="container-page py-20">
        <PageLoader label="Loading your seller status…" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Shell>
        <div className="card p-7 sm:p-9">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
            <Store className="h-7 w-7" />
          </span>
          <h2 className="mt-5 text-2xl font-bold text-slate-900">Sign in to apply as a seller</h2>
          <p className="mt-2 leading-relaxed text-slate-600">
            To keep our marketplace safe, seller applications are linked to a verified Bechedaw account. Log in to your
            buyer account to apply — or create a free account in under a minute.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/login?next=%2Fbecome-seller" className="btn-primary btn-lg">
              <LogIn className="h-4 w-4" /> Log in to apply
            </Link>
            <Link href="/register?role=seller" className="btn-secondary btn-lg">
              Create a seller account <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <div className="mt-8 grid gap-3 rounded-2xl bg-slate-50 p-5 text-sm text-slate-600 sm:grid-cols-3">
            {["Free to apply", "Admin-reviewed in 1–2 days", "No listing fees to join"].map((item) => (
              <p key={item} className="flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-600" /> {item}
              </p>
            ))}
          </div>
          <p className="mt-4 text-xs text-slate-500">
            Already registered as a seller?{" "}
            <Link href="/register?role=seller" className="link">Create an account with the Sell option</Link>{" "}
            and you&apos;ll be pending approval right away.
          </p>
        </div>
      </Shell>
    );
  }

  if (role === "admin") {
    return (
      <Shell>
        <div className="card p-7">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-700">
            <ShieldCheck className="h-7 w-7" />
          </span>
          <h2 className="mt-4 text-2xl font-bold text-slate-900">You&apos;re signed in as an admin</h2>
          <p className="mt-2 text-slate-600">
            Admin accounts manage the marketplace and cannot apply to become sellers. Head to the admin dashboard to
            review seller applications and listings.
          </p>
          <Link href="/dashboard/admin" className="btn-primary mt-5">
            Open admin dashboard <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </Shell>
    );
  }

  if (seller?.canAccessSellerDashboard || (role === "seller" && sellerStatus === "approved")) {
    return (
      <Shell>
        <div className="card p-7">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
            <BadgeCheck className="h-7 w-7" />
          </span>
          <h2 className="mt-4 text-2xl font-bold text-slate-900">You&apos;re an approved seller! 🎉</h2>
          <p className="mt-2 text-slate-600">
            Your seller account is active. Create your first listing — once an admin approves it, buyers across
            Bangladesh can find and buy it.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link href="/dashboard/seller/listings/create" className="btn-primary btn-lg">
              <PackagePlus className="h-4 w-4" /> Create a listing
            </Link>
            <Link href="/dashboard/seller" className="btn-secondary btn-lg">
              Seller dashboard
            </Link>
          </div>
        </div>
      </Shell>
    );
  }

  if (role === "seller" && sellerStatus === "pending") {
    return (
      <Shell>
        <div className="card p-7 sm:p-8">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 ring-1 ring-amber-200">
            <Hourglass className="h-7 w-7" />
          </span>
          <h2 className="mt-4 text-2xl font-bold text-slate-900">Your seller account is pending approval</h2>
          <p className="mt-2 leading-relaxed text-slate-600">
            Thanks for signing up to sell on Bechedaw! Our admin team is reviewing your seller account. You&apos;ll
            get a notification as soon as it&apos;s approved — usually within 1–2 business days.
          </p>
          <div className="mt-6 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <p className="font-semibold">What you can do while you wait</p>
            <ul className="mt-2 space-y-1.5">
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 shrink-0" /> Browse listings and save favourites to your wishlist</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 shrink-0" /> Complete your profile details (phone, address, photo)</li>
              <li className="flex items-center gap-2"><CheckCircle2 className="h-4 w-4 shrink-0" /> Gather clear photos and details for your first listings</li>
            </ul>
          </div>
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" className="btn-primary" onClick={onRefresh} disabled={refreshing || profileLoading}>
              {refreshing || profileLoading ? <Spinner className="h-4 w-4" /> : <RefreshCw className="h-4 w-4" />}
              Refresh status
            </button>
            <Link href="/dashboard/user" className="btn-secondary">Go to my buyer dashboard</Link>
            <Link href="/dashboard/profile" className="btn-ghost">Update profile</Link>
          </div>
        </div>
      </Shell>
    );
  }

  const pendingApplication = seller?.application?.status === "pending" || seller?.hasPendingApplication;
  if (pendingApplication) {
    const application = seller?.application;
    return (
      <Shell>
        <div className="card p-7 sm:p-8">
          <span className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 ring-1 ring-amber-200">
            <Hourglass className="h-7 w-7" />
          </span>
          <h2 className="mt-4 text-2xl font-bold text-slate-900">Your seller application is under review</h2>
          <p className="mt-2 leading-relaxed text-slate-600">
            We&apos;ve received your application and our team is checking it. You&apos;ll receive a notification once
            it&apos;s approved or if we need anything else.
          </p>
          {application ? (
            <dl className="mt-6 grid gap-4 rounded-2xl bg-slate-50 p-5 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Business name</dt>
                <dd className="mt-1 font-semibold text-slate-900">{application.businessName}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Submitted</dt>
                <dd className="mt-1 font-semibold text-slate-900">{formatDate(application.createdAt)}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Business description</dt>
                <dd className="mt-1 text-sm leading-relaxed text-slate-700">{application.businessDescription}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold tracking-wide text-slate-500 uppercase">NID / Document</dt>
                <dd className="mt-1 text-sm break-words text-slate-700">{application.nidOrDocument}</dd>
              </div>
            </dl>
          ) : null}
          <div className="mt-6 flex flex-wrap gap-3">
            <button type="button" className="btn-primary" onClick={onRefresh} disabled={refreshing || profileLoading}>
              {refreshing || profileLoading ? <Spinner className="h-4 w-4" /> : <RefreshCw className="h-4 w-4" />}
              Refresh status
            </button>
            <Link href="/listings" className="btn-secondary">Browse listings meanwhile</Link>
          </div>
        </div>
      </Shell>
    );
  }

  // Eligible to apply (new buyer, previously rejected buyer application, or rejected signup seller)
  const rejectedNote =
    sellerStatus === "rejected"
      ? seller?.sellerRejectionNote || seller?.application?.reviewNote || null
      : null;

  const onSubmit = async (event) => {
    event.preventDefault();
    setFormError(null);
    if (form.businessName.trim().length < 2) return setFormError("Please enter your business name (at least 2 characters).");
    if (form.businessDescription.trim().length < 10) return setFormError("Please describe your business in at least 10 characters.");
    if (form.nidOrDocument.trim().length < 4) return setFormError("Please provide your NID number or a link to your document.");
    setSubmitting(true);
    try {
      await api.post("/api/seller-applications", {
        businessName: form.businessName.trim(),
        businessDescription: form.businessDescription.trim(),
        nidOrDocument: form.nidOrDocument.trim(),
      });
      toast.success("Application submitted! Our team will review it shortly.");
      setForm({ businessName: "", businessDescription: "", nidOrDocument: "" });
      await refresh();
    } catch (error) {
      setFormError(error?.message || "Could not submit your application. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Shell>
      {rejectedNote || sellerStatus === "rejected" ? (
        <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <XCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Your previous application wasn&apos;t approved</p>
            <p className="mt-0.5">
              {rejectedNote ? `Reviewer note: ${rejectedNote}. ` : ""}
              You&apos;re welcome to update your details and apply again below.
            </p>
          </div>
        </div>
      ) : null}

      <div className="card p-6 sm:p-8">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-600 text-white shadow-md shadow-brand-600/25">
            <ListChecks className="h-6 w-6" />
          </span>
          <div>
            <h2 className="text-2xl font-bold text-slate-900">Apply to become a seller</h2>
            <p className="text-sm text-slate-600">Takes about 2 minutes. All fields are required.</p>
          </div>
        </div>

        <form onSubmit={onSubmit} className="mt-7 space-y-5">
          <div>
            <label className="label" htmlFor="business-name">Business / shop name</label>
            <div className="relative">
              <Store className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="business-name"
                className="input pl-10"
                required
                minLength={2}
                maxLength={100}
                value={form.businessName}
                onChange={(event) => setForm((prev) => ({ ...prev, businessName: event.target.value }))}
                placeholder="e.g. Radwan's Gadget Hub"
              />
            </div>
            <p className="mt-1.5 text-xs text-slate-500">This name is shown to buyers on your listings.</p>
          </div>

          <div>
            <label className="label" htmlFor="business-description">What will you sell?</label>
            <textarea
              id="business-description"
              className="textarea"
              rows={4}
              required
              minLength={10}
              maxLength={1500}
              value={form.businessDescription}
              onChange={(event) => setForm((prev) => ({ ...prev, businessDescription: event.target.value }))}
              placeholder="Describe your products, where you source them and how you ship…"
            />
            <p className="mt-1.5 text-xs text-slate-500">{form.businessDescription.length}/1500 characters</p>
          </div>

          <div>
            <label className="label" htmlFor="nid-document">NID number or document link</label>
            <div className="relative">
              <IdCard className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="nid-document"
                className="input pl-10"
                required
                minLength={4}
                maxLength={600}
                value={form.nidOrDocument}
                onChange={(event) => setForm((prev) => ({ ...prev, nidOrDocument: event.target.value }))}
                placeholder="e.g. 1990 1234 567890 or a link to your trade licence"
              />
            </div>
            <p className="mt-1.5 flex items-start gap-1.5 text-xs text-slate-500">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
              Only our admin team can see this. It&apos;s used solely to verify you and is never shown publicly.
            </p>
          </div>

          {formError ? (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700" role="alert">
              {formError}
            </p>
          ) : null}

          <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
            <button type="submit" className="btn-primary btn-lg" disabled={submitting}>
              {submitting ? <Spinner className="h-4 w-4" /> : <ClipboardCheck className="h-4 w-4" />}
              {submitting ? "Submitting application…" : "Submit application"}
            </button>
            <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
              <Clock className="h-3.5 w-3.5" /> Reviewed within 1–2 business days
            </span>
          </div>
        </form>
      </div>
    </Shell>
  );
}
