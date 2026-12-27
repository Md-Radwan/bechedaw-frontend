"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
  Clock,
  CreditCard,
  Heart,
  Package,
  ReceiptText,
  Star,
  UserRound,
  Wallet,
} from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { OrderStatusBadge, PaymentStatusBadge } from "@/components/dashboard/OrderBits";
import SafeImage from "@/components/ui/SafeImage";
import { EmptyState, ErrorState, StatCard } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { formatDate, formatNumber, formatTaka, orderCode } from "@/lib/format";

export default function BuyerOverviewPage() {
  const { user } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/api/dashboard/buyer/overview");
      setData(res.data);
    } catch (err) {
      setError(err?.message || "Could not load your dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  const stats = data?.stats || {};
  const recentOrders = data?.recentOrders || [];
  const displayUser = data?.user || user || {};
  const firstName = (displayUser.name || "there").split(" ")[0];

  return (
    <DashboardShell
      title="Overview"
      description={`Welcome back, ${firstName}! Here's what's happening with your orders and saved items.`}
      actions={
        <Link href="/listings" className="btn-primary btn-sm">
          Browse listings <ArrowRight className="h-4 w-4" />
        </Link>
      }
    >
      {error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : (
        <div className="space-y-7">
          {/* Things needing attention */}
          {!loading && (stats.awaitingReview > 0 || stats.waitingPayment > 0) ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {stats.waitingPayment > 0 ? (
                <Link
                  href="/dashboard/user/orders?status=pending"
                  className="flex items-center gap-3.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 transition hover:bg-amber-100/70"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-amber-700 ring-1 ring-amber-200">
                    <CreditCard className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-amber-900">
                      {stats.waitingPayment} order{stats.waitingPayment === 1 ? "" : "s"} awaiting payment
                    </span>
                    <span className="block truncate text-xs text-amber-800">Complete payment to confirm your order.</span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-amber-700" />
                </Link>
              ) : null}
              {stats.awaitingReview > 0 ? (
                <Link
                  href="/dashboard/user/orders?status=delivered"
                  className="flex items-center gap-3.5 rounded-2xl border border-brand-200 bg-brand-50 p-4 transition hover:bg-brand-100/70"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-brand-700 ring-1 ring-brand-200">
                    <Star className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-brand-900">
                      {stats.awaitingReview} delivered order{stats.awaitingReview === 1 ? "" : "s"} to review
                    </span>
                    <span className="block truncate text-xs text-brand-800">
                      Share your experience to help other buyers.
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-brand-700" />
                </Link>
              ) : null}
            </div>
          ) : null}

          {/* Primary stats */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard label="Total orders" value={formatNumber(stats.totalOrders)} icon={Package} loading={loading} hint="All orders you've placed" />
            <StatCard
              label="Total spent"
              value={formatTaka(stats.totalSpent || 0)}
              icon={Wallet}
              tone="sky"
              loading={loading}
              hint={`${formatNumber(stats.paidOrders)} paid order${stats.paidOrders === 1 ? "" : "s"}`}
            />
            <StatCard
              label="Items received"
              value={formatNumber(stats.delivered)}
              icon={CheckCircle2}
              tone="violet"
              loading={loading}
              hint={`${formatNumber(stats.shipped)} currently shipped`}
            />
            <StatCard label="Wishlist" value={formatNumber(stats.wishlistCount)} icon={Heart} tone="rose" loading={loading} hint="Items you've saved" />
          </div>

          <div className="grid gap-6 xl:grid-cols-3">
            {/* Recent orders */}
            <section className="card p-5 sm:p-6 xl:col-span-2">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                    <ReceiptText className="h-5 w-5 text-brand-600" /> Recent orders
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-500">Your latest purchases on Bechedaw.</p>
                </div>
                <Link href="/dashboard/user/orders" className="btn-secondary btn-sm shrink-0">
                  View all
                </Link>
              </div>

              {loading ? (
                <div className="mt-5 space-y-3">
                  {Array.from({ length: 3 }).map((_, index) => (
                    <div key={index} className="flex items-center gap-3 rounded-xl border border-slate-100 p-3">
                      <div className="skeleton h-14 w-14" />
                      <div className="flex-1 space-y-2">
                        <div className="skeleton h-4 w-2/5" />
                        <div className="skeleton h-3 w-1/4" />
                      </div>
                      <div className="skeleton h-6 w-20" />
                    </div>
                  ))}
                </div>
              ) : recentOrders.length === 0 ? (
                <EmptyState
                  className="mt-5"
                  icon={Package}
                  title="No orders yet"
                  description="When you buy something, it will show up here with live payment and delivery updates."
                  action={
                    <Link href="/listings" className="btn-primary btn-sm">
                      Start browsing
                    </Link>
                  }
                />
              ) : (
                <ul className="mt-5 space-y-3">
                  {recentOrders.map((order) => (
                    <li key={order.id}>
                      <Link
                        href={`/dashboard/user/orders/${order.id}`}
                        className="group flex flex-wrap items-center gap-3.5 rounded-2xl border border-slate-100 p-3 transition hover:border-brand-200 hover:bg-brand-50/40 sm:flex-nowrap"
                      >
                        <SafeImage
                          src={order.listingImage}
                          alt={order.listingTitle || "Order item"}
                          className="h-15 w-15 shrink-0 rounded-xl object-cover ring-1 ring-slate-200"
                        />
                        <div className="min-w-0 flex-1 basis-40">
                          <p className="line-clamp-1 text-sm font-bold text-slate-900 group-hover:text-brand-700">
                            {order.listingTitle || "Bechedaw item"}
                          </p>
                          <p className="mt-0.5 truncate text-xs text-slate-500">
                            #{orderCode(order.id)} · {order.sellerName || "Bechedaw Seller"}
                            {order.createdAt ? ` · ${formatDate(order.createdAt)}` : ""}
                          </p>
                          <div className="mt-1.5 flex flex-wrap gap-1.5">
                            <OrderStatusBadge status={order.status} />
                            <PaymentStatusBadge status={order.paymentStatus} />
                          </div>
                        </div>
                        <div className="ml-auto flex items-center gap-2 text-right sm:flex-col sm:items-end sm:gap-0.5">
                          <p className="text-base font-extrabold text-slate-900">{formatTaka(order.amount)}</p>
                          <span className="inline-flex items-center gap-0.5 text-xs font-semibold text-brand-700">
                            Details <ArrowUpRight className="h-3.5 w-3.5" />
                          </span>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            {/* Side column */}
            <div className="space-y-6">
              <section className="card p-5 sm:p-6">
                <h2 className="text-base font-bold text-slate-900">Quick actions</h2>
                <div className="mt-4 grid gap-2.5">
                  <Link href="/listings" className="btn-secondary justify-start btn-sm py-2.5">
                    <Package className="h-4 w-4 text-brand-600" /> Browse listings
                  </Link>
                  <Link href="/dashboard/user/wishlist" className="btn-secondary justify-start btn-sm py-2.5">
                    <Heart className="h-4 w-4 text-rose-500" /> View wishlist
                    {stats.wishlistCount > 0 ? (
                      <span className="ml-auto rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-600">
                        {stats.wishlistCount}
                      </span>
                    ) : null}
                  </Link>
                  <Link href="/dashboard/user/reviews" className="btn-secondary justify-start btn-sm py-2.5">
                    <Star className="h-4 w-4 text-amber-500" /> My reviews
                    <span className="ml-auto text-[11px] font-semibold text-slate-500">
                      {formatNumber(stats.reviewsWritten)}
                    </span>
                  </Link>
                  <Link href="/dashboard/profile" className="btn-secondary justify-start btn-sm py-2.5">
                    <UserRound className="h-4 w-4 text-slate-500" /> Edit profile
                  </Link>
                </div>
              </section>

              <section className="card p-5 sm:p-6">
                <h2 className="text-base font-bold text-slate-900">Account snapshot</h2>
                <dl className="mt-4 space-y-3 text-sm">
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Paid orders</dt>
                    <dd className="font-bold text-slate-900">{formatNumber(stats.paidOrders)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Shipped to you</dt>
                    <dd className="font-bold text-slate-900">{formatNumber(stats.shipped)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Delivered</dt>
                    <dd className="font-bold text-slate-900">{formatNumber(stats.delivered)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3">
                    <dt className="text-slate-500">Reviews written</dt>
                    <dd className="font-bold text-slate-900">{formatNumber(stats.reviewsWritten)}</dd>
                  </div>
                  <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-3">
                    <dt className="flex items-center gap-1.5 text-slate-500">
                      <Clock className="h-3.5 w-3.5" /> Member since
                    </dt>
                    <dd className="font-bold text-slate-900">{formatDate(displayUser.createdAt)}</dd>
                  </div>
                </dl>
                {displayUser.role !== "admin" && displayUser.role !== "seller" ? (
                  <div className="mt-5 rounded-2xl bg-brand-50 p-4 text-sm ring-1 ring-brand-100">
                    <p className="font-bold text-brand-900">Got things to sell?</p>
                    <p className="mt-1 text-xs leading-relaxed text-brand-800">
                      Apply to become a verified seller and turn unused items into cash.
                    </p>
                    <Link href="/become-seller" className="btn-primary btn-sm mt-3">
                      Become a seller <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                ) : null}
              </section>
            </div>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
