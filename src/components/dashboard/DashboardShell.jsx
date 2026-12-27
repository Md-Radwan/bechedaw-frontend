"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  BarChart3,
  ClipboardList,
  CreditCard,
  ExternalLink,
  FileCheck2,
  FolderTree,
  Heart,
  Hourglass,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  MessageSquareText,
  Package,
  PackagePlus,
  PackageSearch,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  UserCheck,
  UserRound,
  Users,
  Wallet,
  X,
  XCircle,
} from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import { PageLoader, Spinner } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { cn, roleLabel } from "@/lib/format";

const NAV = {
  buyer: [
    { href: "/dashboard/user", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/user/orders", label: "My Orders", icon: Package },
    { href: "/dashboard/user/wishlist", label: "Wishlist", icon: Heart },
    { href: "/dashboard/user/reviews", label: "My Reviews", icon: Star },
    { href: "/dashboard/profile", label: "Profile", icon: UserRound },
  ],
  seller: [
    { href: "/dashboard/seller", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/seller/listings", label: "My Listings", icon: PackageSearch },
    { href: "/dashboard/seller/listings/create", label: "Create Listing", icon: PackagePlus },
    { href: "/dashboard/seller/sales", label: "Sales", icon: Wallet },
    { href: "/dashboard/seller/purchases", label: "My Purchases", icon: ShoppingBag },
    { href: "/dashboard/profile", label: "Profile", icon: UserRound },
  ],
  admin: [
    { href: "/dashboard/admin", label: "Overview", icon: LayoutDashboard },
    { href: "/dashboard/admin/users", label: "Users", icon: Users },
    { href: "/dashboard/admin/sellers", label: "Sellers", icon: Store },
    { href: "/dashboard/admin/seller-applications", label: "Applications", icon: FileCheck2 },
    { href: "/dashboard/admin/listings", label: "Listings", icon: ClipboardList },
    { href: "/dashboard/admin/categories", label: "Categories", icon: FolderTree },
    { href: "/dashboard/admin/orders", label: "Orders", icon: ReceiptText },
    { href: "/dashboard/admin/transactions", label: "Transactions", icon: CreditCard },
    { href: "/dashboard/admin/reviews", label: "Reviews", icon: MessageSquareText },
  ],
};

const KIND_LABELS = { buyer: "My account", seller: "Seller center", admin: "Admin console" };

function isActive(pathname, href) {
  const isOverview =
    href === "/dashboard/user" || href === "/dashboard/seller" || href === "/dashboard/admin";
  if (isOverview) return pathname === href;
  if (href === "/dashboard/seller/listings") {
    return pathname === href || (pathname.startsWith(`${href}/`) && pathname !== "/dashboard/seller/listings/create");
  }
  return pathname === href || pathname.startsWith(`${href}/`);
}

function SidebarContent({ kind, items, pathname, user, onNavigate, onLogout, loggingOut }) {
  return (
    <div className="flex h-full flex-col">
      <div className="border-b border-slate-100 px-5 py-5">
        <p className="text-[11px] font-bold tracking-[0.18em] text-brand-600 uppercase">{KIND_LABELS[kind]}</p>
        <div className="mt-3 flex items-center gap-3">
          <SafeImage
            src={user?.profileImage}
            fallback="/avatar.svg"
            alt={user?.name || "Member"}
            className="h-11 w-11 rounded-2xl object-cover ring-1 ring-slate-200"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-slate-900">{user?.name || "Bechedaw member"}</p>
            <p className="truncate text-xs text-slate-500">{roleLabel(user?.role, user?.sellerStatus)}</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4" aria-label={`${KIND_LABELS[kind]} navigation`}>
        {items.map((item) => {
          const active = isActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold transition",
                active
                  ? "bg-brand-600 text-white shadow-sm shadow-brand-600/25"
                  : "text-slate-600 hover:bg-slate-100 hover:text-slate-900",
              )}
            >
              <item.icon className="h-4.5 w-4.5 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="space-y-1 border-t border-slate-100 px-3 py-4">
        <Link
          href="/listings"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
        >
          <ShoppingBag className="h-4.5 w-4.5" /> Browse marketplace
        </Link>
        <Link
          href="/"
          onClick={onNavigate}
          className="flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
        >
          <ExternalLink className="h-4.5 w-4.5" /> Back to site
        </Link>
        <button
          type="button"
          onClick={onLogout}
          disabled={loggingOut}
          className="flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 disabled:opacity-60"
        >
          {loggingOut ? <Spinner className="h-4.5 w-4.5" /> : <LogOut className="h-4.5 w-4.5" />}
          Sign out
        </button>
      </div>
    </div>
  );
}

export function DashboardHeader({ title, description, actions }) {
  return (
    <div className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h1 className="text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
        {description ? <p className="mt-1.5 max-w-2xl text-sm text-slate-600">{description}</p> : null}
      </div>
      {actions ? <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

function SellerGate() {
  const router = useRouter();
  const { user, seller, sellerStatus, refresh, profileLoading } = useAuth();
  const [refreshing, setRefreshing] = useState(false);
  const pending = sellerStatus === "pending";
  const rejectionNote = seller?.sellerRejectionNote || seller?.application?.reviewNote || null;

  const onRefresh = async () => {
    setRefreshing(true);
    const profile = await refresh();
    setRefreshing(false);
    const freshRole = profile?.user?.role;
    const freshStatus = profile?.user?.sellerStatus;
    if (freshRole === "seller" && freshStatus === "approved") {
      toast.success("You're approved! Welcome to your seller dashboard.");
      router.refresh();
    } else {
      toast(pending ? "Still pending — our team hasn't reviewed your account yet." : "Status refreshed.");
    }
  };

  return (
    <div className="container-page py-12 sm:py-16">
      <div className="card mx-auto max-w-2xl p-7 text-center sm:p-10">
        <span
          className={cn(
            "mx-auto flex h-18 w-18 items-center justify-center rounded-full ring-1",
            pending ? "bg-amber-50 text-amber-700 ring-amber-200" : "bg-rose-50 text-rose-700 ring-rose-200",
          )}
        >
          {pending ? <Hourglass className="h-9 w-9" /> : <XCircle className="h-9 w-9" />}
        </span>
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          {pending ? "Your seller account is pending approval" : "Your seller account wasn't approved"}
        </h1>
        <p className="mt-3 leading-relaxed text-slate-600">
          {pending
            ? "Thanks for signing up to sell on Bechedaw! Our admin team is reviewing your seller account. Seller tools unlock as soon as you're approved — usually within 1–2 business days. You'll get a notification when it happens."
            : `${rejectionNote ? `Reviewer note: ${rejectionNote}. ` : ""}You can update your details and submit a new application from the Become a Seller page, or keep shopping with your buyer account.`}
        </p>

        {pending ? (
          <div className="mx-auto mt-6 max-w-md rounded-2xl border border-amber-200 bg-amber-50 p-4 text-left text-sm text-amber-900">
            <p className="font-semibold">While you wait, you can still:</p>
            <ul className="mt-2 space-y-1.5">
              <li>• Browse listings and save favourites to your wishlist</li>
              <li>• Complete your profile details (phone, address, photo)</li>
              <li>• Prepare photos and descriptions for your first listings</li>
            </ul>
          </div>
        ) : null}

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <button
            type="button"
            className="btn-primary"
            onClick={onRefresh}
            disabled={refreshing || profileLoading}
          >
            {refreshing || profileLoading ? <Spinner className="h-4 w-4" /> : <RefreshCw className="h-4 w-4" />}
            Refresh status
          </button>
          {pending ? (
            <Link href="/dashboard/user" className="btn-secondary">
              <ArrowLeft className="h-4 w-4" /> Go to my buyer dashboard
            </Link>
          ) : (
            <Link href="/become-seller" className="btn-secondary">
              <Store className="h-4 w-4" /> Apply again
            </Link>
          )}
          {pending ? (
            <Link href="/dashboard/profile" className="btn-ghost">
              <UserRound className="h-4 w-4" /> Update profile
            </Link>
          ) : null}
        </div>

        <p className="mt-6 inline-flex items-center gap-1.5 text-xs text-slate-500">
          <ShieldCheck className="h-3.5 w-3.5 text-brand-600" /> Seller tools stay locked until an admin approves your account.
        </p>
        {!pending && user?.email ? <p className="mt-1 text-xs text-slate-400">Signed in as {user.email}</p> : null}
      </div>
    </div>
  );
}

/**
 * Shared dashboard frame.
 * kind: "buyer" (any signed-in member) | "seller" (approved sellers only) | "admin"
 */
export default function DashboardShell({ kind = "buyer", title, description, actions, children, hideHeader = false }) {
  const pathname = usePathname();
  const router = useRouter();
  const { isAuthenticated, loading, role, sellerStatus, user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [loggingOut, setLoggingOut] = useState(false);

  const items = useMemo(() => {
    if (kind === "admin") return NAV.admin;
    if (kind === "seller") return NAV.seller;
    return NAV.buyer;
  }, [kind]);

  const needsRedirect =
    !loading &&
    isAuthenticated &&
    ((kind === "admin" && role !== "admin") || (kind === "seller" && role !== "seller"));

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (loading) return;
    if (!isAuthenticated) {
      router.replace(`/login?next=${encodeURIComponent(pathname || "/dashboard")}`);
      return;
    }
    if (kind === "admin" && role !== "admin") router.replace("/unauthorized");
    if (kind === "seller" && role !== "seller") router.replace("/unauthorized");
  }, [loading, isAuthenticated, role, kind, pathname, router]);

  const onLogout = async () => {
    setLoggingOut(true);
    await logout();
    toast.success("You've been signed out.");
    router.replace("/");
  };

  if (loading || !isAuthenticated || needsRedirect) {
    return <PageLoader label={isAuthenticated ? "Checking your access…" : "Redirecting to login…"} />;
  }

  if (kind === "seller" && (sellerStatus !== "approved" || role !== "seller")) {
    return <SellerGate />;
  }

  return (
    <div className="min-h-[75vh] bg-slate-50/70">
      {/* Desktop sidebar */}
      <aside className="fixed top-16 bottom-0 left-0 z-30 hidden w-64 border-r border-slate-200 bg-white lg:block">
        <SidebarContent
          kind={kind}
          items={items}
          pathname={pathname}
          user={user}
          onNavigate={() => setMobileOpen(false)}
          onLogout={onLogout}
          loggingOut={loggingOut}
        />
      </aside>

      {/* Mobile drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-[60] lg:hidden">
          <button
            type="button"
            aria-label="Close navigation"
            className="absolute inset-0 bg-slate-950/50 backdrop-blur-sm"
            onClick={() => setMobileOpen(false)}
          />
          <aside className="absolute top-0 bottom-0 left-0 flex w-72 max-w-[85vw] flex-col bg-white shadow-2xl animate-fade-in">
            <button
              type="button"
              className="btn-icon absolute top-3 right-3 z-10"
              onClick={() => setMobileOpen(false)}
              aria-label="Close menu"
            >
              <X className="h-5 w-5" />
            </button>
            <SidebarContent
              kind={kind}
              items={items}
              pathname={pathname}
              user={user}
              onNavigate={() => setMobileOpen(false)}
              onLogout={onLogout}
              loggingOut={loggingOut}
            />
          </aside>
        </div>
      ) : null}

      <div className="lg:pl-64">
        <div className="sticky top-16 z-20 flex items-center gap-3 border-b border-slate-200 bg-white/90 px-4 py-3 backdrop-blur sm:px-6 lg:px-8">
          <button
            type="button"
            className="btn-icon lg:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open dashboard navigation"
            aria-expanded={mobileOpen}
          >
            <Menu className="h-5 w-5" />
          </button>
          <p className="flex min-w-0 items-center gap-2 text-sm font-semibold text-slate-700">
            <span className="hidden text-slate-400 sm:inline">{KIND_LABELS[kind]}</span>
            <span className="hidden text-slate-300 sm:inline">/</span>
            <span className="truncate">{title || "Dashboard"}</span>
          </p>
          <span className="ml-auto hidden items-center gap-2 rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-800 ring-1 ring-brand-200 sm:inline-flex">
            {kind === "admin" ? (
              <ShieldCheck className="h-3.5 w-3.5" />
            ) : kind === "seller" ? (
              <BarChart3 className="h-3.5 w-3.5" />
            ) : (
              <UserCheck className="h-3.5 w-3.5" />
            )}
            {roleLabel(role, sellerStatus)}
          </span>
        </div>

        <div className="px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {!hideHeader && (title || description) ? (
            <DashboardHeader title={title} description={description} actions={actions} />
          ) : actions ? (
            <div className="mb-6 flex flex-wrap justify-end gap-2">{actions}</div>
          ) : null}
          {children}
        </div>
      </div>
    </div>
  );
}
