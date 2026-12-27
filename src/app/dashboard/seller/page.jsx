"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Eye,
  PackagePlus,
  PackageSearch,
  Plus,
  ShoppingBag,
  Star,
  TrendingUp,
  Truck,
  Wallet,
} from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { ListingStatusBadge, OrderStatusBadge, PaymentStatusBadge } from "@/components/dashboard/OrderBits";
import SafeImage from "@/components/ui/SafeImage";
import { BarChart, EmptyState, ErrorState, StatCard } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDate, formatNumber, formatTaka, orderCode } from "@/lib/format";

export default function SellerOverviewPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/api/dashboard/seller/overview");
      setData(res.data);
    } catch (err) {
      setError(err?.message || "Could not load your seller dashboard.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  const listings = data?.listings || {};
  const sales = data?.sales || {};
  const reviews = data?.reviews || {};
  const charts = data?.charts || {};
  const recentSales = data?.recentSales || [];
  const topListings = data?.topListings || [];

  return (
    <DashboardShell
      title="Seller Overview"
      description="Track your listings, sales and earnings at a glance."
      actions={
        <>
          <Link href="/dashboard/seller/listings/create" className="btn-primary btn-sm">
            <Plus className="h-4 w-4" /> Create listing
          </Link>
          <Link href="/dashboard/seller/sales" className="btn-secondary btn-sm">
            <Truck className="h-4 w-4" /> View sales
          </Link>
        </>
      }
    >
      {error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : (
        <div className="space-y-7">
          {/* Attention banners */}
          {!loading && (sales.pendingShipment > 0 || listings.pending > 0) ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {sales.pendingShipment > 0 ? (
                <Link
                  href="/dashboard/seller/sales?status=confirmed"
                  className="flex items-center gap-3.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 transition hover:bg-amber-100/70"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-amber-700 ring-1 ring-amber-200">
                    <Truck className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-amber-900">
                      {sales.pendingShipment} paid order{sales.pendingShipment === 1 ? "" : "s"} ready to ship
                    </span>
                    <span className="block truncate text-xs text-amber-800">
                      Pack and ship promptly, then mark as shipped.
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-amber-700" />
                </Link>
              ) : null}
              {listings.pending > 0 ? (
                <Link
                  href="/dashboard/seller/listings?status=pending"
                  className="flex items-center gap-3.5 rounded-2xl border border-sky-200 bg-sky-50 p-4 transition hover:bg-sky-100/70"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-sky-700 ring-1 ring-sky-200">
                    <Eye className="h-5 w-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm font-bold text-sky-900">
                      {listings.pending} listing{listings.pending === 1 ? "" : "s"} awaiting review
                    </span>
                    <span className="block truncate text-xs text-sky-800">
                      Our moderation team usually reviews within 1–2 days.
                    </span>
                  </span>
                  <ArrowRight className="h-4 w-4 shrink-0 text-sky-700" />
                </Link>
              ) : null}
            </div>
          ) : null}

          {/* Primary stats */}
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              label="Total revenue"
              value={formatTaka(sales.revenue || 0)}
              icon={Wallet}
              loading={loading}
              hint={`${formatNumber(sales.paidSales)} paid sale${sales.paidSales === 1 ? "" : "s"}`}
            />
            <StatCard
              label="Live listings"
              value={formatNumber(listings.approved)}
              icon={PackageSearch}
              tone="sky"
              loading={loading}
              hint={`${formatNumber(listings.total)} total · ${formatNumber(listings.pending)} pending`}
            />
            <StatCard
              label="Ready to ship"
              value={formatNumber(sales.pendingShipment)}
              icon={Truck}
              tone="amber"
              loading={loading}
              hint={`${formatNumber(sales.delivered)} delivered so far`}
            />
            <StatCard
              label="Seller rating"
              value={reviews.count ? `${reviews.average} / 5` : "No ratings yet"}
              icon={Star}
              tone="violet"
              loading={loading}
              hint={reviews.count ? `${formatNumber(reviews.count)} buyer review${reviews.count === 1 ? "" : "s"}` : "Reviews appear after delivered orders"}
            />
          </div>

          {/* Mini metrics */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Total views", value: formatNumber(listings.views), icon: Eye },
              { label: "Sold listings", value: formatNumber(listings.sold), icon: CheckCircle2 },
              { label: "Shipped", value: formatNumber(sales.shipped), icon: Truck },
              { label: "Refunded orders", value: formatNumber(sales.refunded), icon: TrendingUp },
            ].map((item) => (
              <div key={item.label} className="card flex items-center gap-3 p-4">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
                  <item.icon className="h-4.5 w-4.5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate text-[11px] font-semibold tracking-wide text-slate-500 uppercase">{item.label}</p>
                  {loading ? <div className="skeleton mt-1 h-5 w-12" /> : <p className="text-lg font-extrabold text-slate-900">{item.value}</p>}
                </div>
              </div>
            ))}
          </div>

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <section className="card p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <BarChart3 className="h-4.5 w-4.5 text-brand-600" /> Revenue — last 6 months
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">Paid sales based on when payment was confirmed.</p>
                </div>
              </div>
              <div className="mt-6">
                {loading ? (
                  <div className="skeleton h-44 w-full" />
                ) : (
                  <BarChart
                    data={charts.revenueByMonth || []}
                    formatValue={(value) => formatTaka(value)}
                    color="bg-brand-500"
                    emptyLabel="No paid sales in the last 6 months yet"
                  />
                )}
              </div>
            </section>

            <section className="card p-5 sm:p-6">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <PackagePlus className="h-4.5 w-4.5 text-sky-600" /> Listings created — last 6 months
                  </h2>
                  <p className="mt-0.5 text-xs text-slate-500">How many items you&apos;ve listed each month.</p>
                </div>
              </div>
              <div className="mt-6">
                {loading ? (
                  <div className="skeleton h-44 w-full" />
                ) : (
                  <BarChart
                    data={charts.listingsByMonth || []}
                    formatValue={(value) => `${value} listing${value === 1 ? "" : "s"}`}
                    color="bg-sky-500"
                    emptyLabel="No listings created in the last 6 months yet"
                  />
                )}
              </div>
            </section>
          </div>

          {/* Recent sales + top listings */}
          <div className="grid gap-6 xl:grid-cols-12">
            <section className="card p-5 sm:p-6 xl:col-span-7">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Recent sales</h2>
                  <p className="mt-0.5 text-sm text-slate-500">Paid and refunded orders for your listings.</p>
                </div>
                <Link href="/dashboard/seller/sales" className="btn-secondary btn-sm shrink-0">
                  All sales
                </Link>
              </div>

              {loading ? (
                <div className="mt-5 space-y-3">
                  {Array.from({ length: 3 }).map((_, index) => (
                    <div key={index} className="skeleton h-16 w-full" />
                  ))}
                </div>
              ) : recentSales.length === 0 ? (
                <EmptyState
                  className="mt-5"
                  icon={ShoppingBag}
                  title="No sales yet"
                  description="Once a buyer pays for one of your approved listings, the order will show up here."
                  action={
                    <Link href="/dashboard/seller/listings/create" className="btn-primary btn-sm">
                      List an item
                    </Link>
                  }
                />
              ) : (
                <ul className="mt-5 divide-y divide-slate-100">
                  {recentSales.map((sale) => (
                    <li key={sale.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3.5 first:pt-0 last:pb-0">
                      <div className="min-w-0 flex-1 basis-44">
                        <p className="truncate text-sm font-bold text-slate-900">{sale.listingTitle || "Bechedaw item"}</p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          #{orderCode(sale.id)} · {sale.buyerName || "Buyer"} · {formatDate(sale.createdAt)}
                        </p>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <PaymentStatusBadge status={sale.paymentStatus} />
                        <OrderStatusBadge status={sale.status} />
                      </div>
                      <p className="w-24 shrink-0 text-right text-sm font-extrabold text-slate-900">{formatTaka(sale.amount)}</p>
                    </li>
                  ))}
                </ul>
              )}
            </section>

            <section className="card p-5 sm:p-6 xl:col-span-5">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-bold text-slate-900">Top listings</h2>
                  <p className="mt-0.5 text-sm text-slate-500">Your most viewed listings.</p>
                </div>
                <Link href="/dashboard/seller/listings" className="btn-secondary btn-sm shrink-0">
                  Manage
                </Link>
              </div>

              {loading ? (
                <div className="mt-5 space-y-3">
                  {Array.from({ length: 3 }).map((_, index) => (
                    <div key={index} className="skeleton h-16 w-full" />
                  ))}
                </div>
              ) : topListings.length === 0 ? (
                <EmptyState
                  className="mt-5"
                  icon={PackagePlus}
                  title="No listings yet"
                  description="Create your first listing — it goes live after a quick admin review."
                  action={
                    <Link href="/dashboard/seller/listings/create" className="btn-primary btn-sm">
                      Create listing
                    </Link>
                  }
                />
              ) : (
                <ul className="mt-5 space-y-3">
                  {topListings.map((listing) => (
                    <li key={listing.id}>
                      <Link
                        href={listing.status === "sold" ? `/listings/${listing.id}` : `/dashboard/seller/listings/${listing.id}/edit`}
                        className="group flex items-center gap-3 rounded-xl border border-slate-100 p-2.5 transition hover:border-brand-200 hover:bg-brand-50/40"
                      >
                        <SafeImage
                          src={listing.images?.[0]}
                          alt={listing.title}
                          className="h-13 w-13 shrink-0 rounded-lg object-cover ring-1 ring-slate-200"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-900 group-hover:text-brand-700">{listing.title}</p>
                          <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
                            <span className="font-bold text-slate-800">{formatTaka(listing.price)}</span>
                            <span className="inline-flex items-center gap-1">
                              <Eye className="h-3 w-3" /> {formatNumber(listing.views)}
                            </span>
                            <ListingStatusBadge status={listing.status} />
                          </p>
                        </div>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
