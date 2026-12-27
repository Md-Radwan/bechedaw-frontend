"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  CreditCard,
  FileCheck2,
  PackageSearch,
  ReceiptText,
  ShieldCheck,
  Star,
  Store,
  TrendingUp,
  UserPlus,
  Users,
  Wallet,
} from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { OrderStatusBadge, PaymentStatusBadge, ReviewStars } from "@/components/dashboard/OrderBits";
import { BarChart, ErrorState, StatCard } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDate, formatNumber, formatTaka, orderCode } from "@/lib/format";

const ATTENTION_LINKS = [
  {
    key: "pendingListings",
    href: "/dashboard/admin/listings?status=pending",
    icon: ClipboardList,
    tone: "border-sky-200 bg-sky-50 text-sky-900 hover:bg-sky-100/70",
    iconTone: "text-sky-700 ring-sky-200",
    label: (n) => `${n} listing${n === 1 ? "" : "s"} awaiting moderation`,
    hint: "Review new and edited listings before they go live.",
  },
  {
    key: "pendingApplications",
    href: "/dashboard/admin/seller-applications?status=pending",
    icon: FileCheck2,
    tone: "border-violet-200 bg-violet-50 text-violet-900 hover:bg-violet-100/70",
    iconTone: "text-violet-700 ring-violet-200",
    label: (n) => `${n} seller application${n === 1 ? "" : "s"} to review`,
    hint: "Buyers are waiting to become verified sellers.",
  },
  {
    key: "pendingSellerAccounts",
    href: "/dashboard/admin/sellers?status=pending",
    icon: Store,
    tone: "border-amber-200 bg-amber-50 text-amber-900 hover:bg-amber-100/70",
    iconTone: "text-amber-700 ring-amber-200",
    label: (n) => `${n} signup seller${n === 1 ? "" : "s"} pending approval`,
    hint: "Seller signups need approval before they can list items.",
  },
  {
    key: "pendingPayments",
    href: "/dashboard/admin/orders?status=pending&paymentStatus=unpaid",
    icon: CreditCard,
    tone: "border-rose-200 bg-rose-50 text-rose-900 hover:bg-rose-100/70",
    iconTone: "text-rose-700 ring-rose-200",
    label: (n) => `${n} unpaid order${n === 1 ? "" : "s"} still pending`,
    hint: "Buyers haven't completed checkout yet.",
  },
];

export default function AdminOverviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/api/dashboard/admin/overview");
      setData(res.data);
    } catch (err) {
      setError(err?.message || "Could not load the admin dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  const users = data?.users || {};
  const sellers = data?.sellers || {};
  const listings = data?.listings || {};
  const orders = data?.orders || {};
  const revenue = data?.revenue || {};
  const reviews = data?.reviews || {};
  const attention = data?.needsAttention || {};
  const charts = data?.charts || {};
  const topCategories = data?.topCategories || [];
  const topSellers = data?.topSellers || [];
  const recentOrders = data?.recentOrders || [];

  const attentionItems = ATTENTION_LINKS.filter((item) => (attention[item.key] || 0) > 0);

  return (
    <DashboardShell
      title="Admin Overview"
      description="A live pulse of Bechedaw.com — moderation queues, revenue and community growth."
      actions={
        <>
          <Link href="/dashboard/admin/listings?status=pending" className="btn-primary btn-sm">
            <ShieldCheck className="h-4 w-4" /> Moderation queue
            {attention.pendingListings > 0 ? (
              <span className="rounded-full bg-white/20 px-1.5 py-0.5 text-[11px] font-bold">{attention.pendingListings}</span>
            ) : null}
          </Link>
          <Link href="/dashboard/admin/orders" className="btn-secondary btn-sm">
            <ReceiptText className="h-4 w-4" /> Orders
          </Link>
        </>
      }
    >
      {error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : (
        <div className="space-y-7">
          {/* Needs attention */}
          {!loading && attentionItems.length > 0 ? (
            <section>
              <h2 className="mb-3 text-sm font-bold tracking-wide text-slate-500 uppercase">Needs your attention</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {attentionItems.map((item) => (
                  <Link
                    key={item.key}
                    href={item.href}
                    className={`flex items-center gap-3.5 rounded-2xl border p-4 transition ${item.tone}`}
                  >
                    <span
                      className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white ring-1 ${item.iconTone}`}
                    >
                      <item.icon className="h-5 w-5" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block text-sm font-bold">{item.label(attention[item.key])}</span>
                      <span className="block truncate text-xs opacity-80">{item.hint}</span>
                    </span>
                    <ArrowRight className="h-4 w-4 shrink-0" />
                  </Link>
                ))}
              </div>
            </section>
          ) : null}

          {/* Primary stats */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Gross revenue"
              value={formatTaka(revenue.gross || 0)}
              icon={Wallet}
              loading={loading}
              hint={`Net after refunds: ${formatTaka(revenue.net || 0)}`}
            />
            <StatCard
              label="Paid orders"
              value={formatNumber(orders.paid)}
              icon={ReceiptText}
              tone="sky"
              loading={loading}
              hint={`${formatNumber(orders.total)} orders placed all-time`}
            />
            <StatCard
              label="Community"
              value={formatNumber(users.total)}
              icon={Users}
              tone="violet"
              loading={loading}
              hint={`${formatNumber(users.sellers)} sellers · ${formatNumber(users.buyers)} buyers`}
            />
            <StatCard
              label="Live listings"
              value={formatNumber(listings.approved)}
              icon={PackageSearch}
              tone="amber"
              loading={loading}
              hint={`${formatNumber(listings.total)} total · ${formatNumber(listings.pending)} pending review`}
            />
          </div>

          {/* Secondary metrics */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            {[
              { label: "This month", value: formatTaka(revenue.thisMonth || 0), icon: TrendingUp },
              { label: "Avg. order value", value: formatTaka(revenue.averageOrderValue || 0), icon: BarChart3 },
              { label: "Refunded", value: formatTaka(revenue.refunded || 0), icon: CreditCard },
              { label: "Sold listings", value: formatNumber(listings.sold), icon: CheckCircle2 },
              { label: "New users (month)", value: formatNumber(users.newThisMonth), icon: UserPlus },
              { label: "Banned accounts", value: formatNumber(users.banned), icon: ShieldCheck },
            ].map((item) => (
              <div key={item.label} className="card flex items-center gap-3 p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                  <item.icon className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                    {item.label}
                  </p>
                  {loading ? (
                    <div className="skeleton mt-1 h-5 w-16" />
                  ) : (
                    <p className="truncate text-base font-extrabold text-slate-900">{item.value}</p>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid gap-6 xl:grid-cols-3">
            <section className="card p-5 sm:p-6">
              <h2 className="text-base font-bold text-slate-900">Revenue — last 6 months</h2>
              <p className="mt-0.5 text-xs text-slate-500">Paid order value grouped by payment month.</p>
              <div className="mt-6">
                {loading ? (
                  <div className="skeleton h-44 w-full" />
                ) : (
                  <BarChart
                    data={charts.revenueByMonth || []}
                    formatValue={(value) => formatTaka(value)}
                    color="bg-brand-500"
                    emptyLabel="No paid orders in the last 6 months yet"
                  />
                )}
              </div>
            </section>

            <section className="card p-5 sm:p-6">
              <h2 className="text-base font-bold text-slate-900">Orders — last 6 months</h2>
              <p className="mt-0.5 text-xs text-slate-500">Every order placed, including unpaid checkouts.</p>
              <div className="mt-6">
                {loading ? (
                  <div className="skeleton h-44 w-full" />
                ) : (
                  <BarChart
                    data={charts.ordersByMonth || []}
                    formatValue={(value) => `${value} order${value === 1 ? "" : "s"}`}
                    color="bg-sky-500"
                    emptyLabel="No orders placed in the last 6 months yet"
                  />
                )}
              </div>
            </section>

            <section className="card p-5 sm:p-6">
              <h2 className="text-base font-bold text-slate-900">New members — last 6 months</h2>
              <p className="mt-0.5 text-xs text-slate-500">Buyers and sellers who joined Bechedaw.</p>
              <div className="mt-6">
                {loading ? (
                  <div className="skeleton h-44 w-full" />
                ) : (
                  <BarChart
                    data={charts.signupsByMonth || []}
                    formatValue={(value) => `${value} member${value === 1 ? "" : "s"}`}
                    color="bg-violet-500"
                    emptyLabel="No new members in the last 6 months yet"
                  />
                )}
              </div>
            </section>
          </div>

          {/* Top categories + Top sellers */}
          <div className="grid gap-6 xl:grid-cols-2">
            <section className="card p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Top categories</h2>
                  <p className="mt-0.5 text-sm text-slate-500">Categories with the most live and sold listings.</p>
                </div>
                <Link href="/dashboard/admin/categories" className="btn-secondary btn-sm shrink-0">
                  Manage
                </Link>
              </div>

              {loading ? (
                <div className="mt-5 space-y-3">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <div key={index} className="skeleton h-10 w-full" />
                  ))}
                </div>
              ) : topCategories.length === 0 ? (
                <p className="mt-5 rounded-xl bg-slate-50 px-4 py-5 text-sm text-slate-500">
                  No live listings yet. Categories will appear here as sellers list items.
                </p>
              ) : (
                <ul className="mt-5 space-y-3.5">
                  {topCategories.map((category, index) => {
                    const max = Math.max(...topCategories.map((row) => row.count || 0), 1);
                    return (
                      <li key={category.id || category.name}>
                        <div className="flex items-center justify-between gap-3 text-sm">
                          <span className="flex min-w-0 items-center gap-2 font-semibold text-slate-800">
                            <span className="flex h-5.5 w-5.5 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[11px] font-bold text-slate-500">
                              {index + 1}
                            </span>
                            <span className="truncate">{category.name}</span>
                          </span>
                          <span className="shrink-0 text-xs text-slate-500">
                            {formatNumber(category.count)} listing{category.count === 1 ? "" : "s"} ·{" "}
                            {formatNumber(category.views)} views
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className="h-full rounded-full bg-brand-500"
                            style={{ width: `${Math.max(6, Math.round(((category.count || 0) / max) * 100))}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="card p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Top sellers</h2>
                  <p className="mt-0.5 text-sm text-slate-500">Ranked by paid sales revenue.</p>
                </div>
                <Link href="/dashboard/admin/sellers" className="btn-secondary btn-sm shrink-0">
                  All sellers
                </Link>
              </div>

              {loading ? (
                <div className="mt-5 space-y-3">
                  {Array.from({ length: 4 }).map((_, index) => (
                    <div key={index} className="skeleton h-10 w-full" />
                  ))}
                </div>
              ) : topSellers.length === 0 ? (
                <p className="mt-5 rounded-xl bg-slate-50 px-4 py-5 text-sm text-slate-500">
                  No paid sales yet. Your top performers will show up here.
                </p>
              ) : (
                <ul className="mt-5 divide-y divide-slate-100">
                  {topSellers.map((seller, index) => (
                    <li key={seller.id} className="flex items-center gap-3.5 py-3 first:pt-0 last:pb-0">
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-sm font-extrabold text-brand-700 ring-1 ring-brand-100">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-bold text-slate-900">{seller.businessName || seller.name}</p>
                        <p className="truncate text-xs text-slate-500">
                          {seller.businessName ? `${seller.name} · ` : ""}
                          {formatNumber(seller.sales)} paid sale{seller.sales === 1 ? "" : "s"}
                        </p>
                      </div>
                      <p className="shrink-0 text-sm font-extrabold text-slate-900">{formatTaka(seller.revenue)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>

          {/* Recent orders */}
          <section className="card p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Recent orders</h2>
                <p className="mt-0.5 text-sm text-slate-500">The latest purchases across the marketplace.</p>
              </div>
              <Link href="/dashboard/admin/orders" className="btn-secondary btn-sm shrink-0">
                View all orders
              </Link>
            </div>

            {loading ? (
              <div className="mt-5 space-y-3">
                {Array.from({ length: 4 }).map((_, index) => (
                  <div key={index} className="skeleton h-12 w-full" />
                ))}
              </div>
            ) : recentOrders.length === 0 ? (
              <p className="mt-5 rounded-xl bg-slate-50 px-4 py-5 text-sm text-slate-500">No orders have been placed yet.</p>
            ) : (
              <div className="mt-4 overflow-x-auto">
                <table className="table-base min-w-[760px]">
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Item</th>
                      <th>Buyer</th>
                      <th>Seller</th>
                      <th>Status</th>
                      <th className="text-right">Amount</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {recentOrders.map((order) => (
                      <tr key={order.id}>
                        <td>
                          <span className="font-semibold text-slate-800">#{orderCode(order.id)}</span>
                          <span className="block text-xs text-slate-500">{formatDate(order.createdAt)}</span>
                        </td>
                        <td className="max-w-[200px] truncate font-medium text-slate-800">{order.listingTitle || "—"}</td>
                        <td className="max-w-[150px] truncate">{order.buyerName || "—"}</td>
                        <td className="max-w-[150px] truncate">{order.sellerName || "—"}</td>
                        <td>
                          <div className="flex flex-wrap gap-1.5">
                            <OrderStatusBadge status={order.status} />
                            <PaymentStatusBadge status={order.paymentStatus} />
                          </div>
                        </td>
                        <td className="text-right font-bold text-slate-900">{formatTaka(order.amount)}</td>
                        <td className="text-right">
                          <Link
                            href={`/dashboard/admin/orders/${order.id}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline"
                          >
                            Manage <ArrowUpRight className="h-3.5 w-3.5" />
                          </Link>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Community snapshot */}
          <section className="card p-5 sm:p-6">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="flex items-center gap-2 text-xs font-bold tracking-wide text-slate-500 uppercase">
                  <Star className="h-4 w-4 text-amber-500" /> Reviews
                </p>
                {loading ? (
                  <div className="skeleton mt-2 h-6 w-24" />
                ) : (
                  <p className="mt-1.5 flex items-center gap-2 text-lg font-extrabold text-slate-900">
                    {reviews.count ? `${reviews.average} / 5` : "No reviews yet"}
                    {reviews.count ? <ReviewStars rating={reviews.average} /> : null}
                  </p>
                )}
                <p className="mt-0.5 text-xs text-slate-500">
                  {formatNumber(reviews.count)} verified buyer review{reviews.count === 1 ? "" : "s"}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">Seller accounts</p>
                {loading ? (
                  <div className="skeleton mt-2 h-6 w-24" />
                ) : (
                  <p className="mt-1.5 text-lg font-extrabold text-slate-900">{formatNumber(sellers.total)}</p>
                )}
                <p className="mt-0.5 text-xs text-slate-500">
                  {formatNumber(sellers.approved)} approved · {formatNumber(sellers.pending)} pending ·{" "}
                  {formatNumber(sellers.rejected)} rejected
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">Listings by status</p>
                {loading ? (
                  <div className="skeleton mt-2 h-6 w-24" />
                ) : (
                  <p className="mt-1.5 text-lg font-extrabold text-slate-900">
                    {formatNumber(listings.approved)} live
                  </p>
                )}
                <p className="mt-0.5 text-xs text-slate-500">
                  {formatNumber(listings.pending)} pending · {formatNumber(listings.rejected)} rejected ·{" "}
                  {formatNumber(listings.sold)} sold
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">Orders by stage</p>
                {loading ? (
                  <div className="skeleton mt-2 h-6 w-24" />
                ) : (
                  <p className="mt-1.5 text-lg font-extrabold text-slate-900">
                    {formatNumber(orders.delivered)} delivered
                  </p>
                )}
                <p className="mt-0.5 text-xs text-slate-500">
                  {formatNumber(orders.shipped)} shipped · {formatNumber(orders.pendingPayment)} awaiting payment ·{" "}
                  {formatNumber(orders.refunded)} refunded
                </p>
              </div>
            </div>
          </section>
        </div>
      )}
    </DashboardShell>
  );
}
