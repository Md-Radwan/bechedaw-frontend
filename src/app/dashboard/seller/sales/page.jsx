"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { MapPin, Phone, ShoppingBag, Truck, UserRound } from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { FilterTabs, OrderStatusBadge, PaymentStatusBadge } from "@/components/dashboard/OrderBits";
import SafeImage from "@/components/ui/SafeImage";
import { EmptyState, ErrorState, PageLoader, Pagination, Spinner } from "@/components/ui";
import { api, buildQuery } from "@/lib/api";
import { formatDate, formatTaka, orderCode } from "@/lib/format";

const STATUS_TABS = [
  { value: "all", label: "All sales" },
  { value: "confirmed", label: "Ready to ship" },
  { value: "shipped", label: "Shipped" },
  { value: "delivered", label: "Delivered" },
  { value: "refunded", label: "Refunded" },
];

function SellerSalesContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const status = searchParams.get("status") || "all";
  const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [shippingId, setShippingId] = useState(null);

  const setParams = useCallback(
    (patch) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(patch)) {
        if (!value || value === "all" || (key === "page" && Number(value) <= 1)) next.delete(key);
        else next.set(key, String(value));
      }
      const qs = next.toString();
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    },
    [pathname, router, searchParams],
  );

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const qs = buildQuery({ status, page, limit: 8 });
        const res = await api.get(`/api/seller/sales${qs}`);
        if (cancelled) return;
        setItems(res.data || []);
        setMeta(res.meta || null);
      } catch (err) {
        if (cancelled) return;
        setError(err?.message || "Could not load your sales.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [status, page, reloadKey]);

  const markShipped = async (order) => {
    setShippingId(order.id);
    try {
      await api.patch(`/api/seller/sales/${order.id}/ship`, {});
      toast.success("Order marked as shipped. The buyer has been notified.");
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast.error(err?.message || "Could not mark this order as shipped.");
      setReloadKey((key) => key + 1);
    } finally {
      setShippingId(null);
    }
  };

  const statusCounts = meta?.statusCounts || {};

  return (
    <DashboardShell
      title="Sales"
      description="Paid orders for your listings. Ship promptly once payment is confirmed, then mark the order as shipped."
    >
      <div className="mb-5">
        <FilterTabs
          options={STATUS_TABS}
          value={status}
          counts={statusCounts}
          onChange={(value) => setParams({ status: value, page: "" })}
        />
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="card space-y-3 p-5">
              <div className="skeleton h-4 w-1/4" />
              <div className="skeleton h-16 w-full" />
              <div className="skeleton h-4 w-1/2" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title={status === "all" ? "No sales yet" : "No orders in this status"}
          description={
            status === "all"
              ? "When a buyer pays for one of your approved listings, the order appears here with their delivery details."
              : "Try another filter to see more of your sales."
          }
          action={
            status === "all" ? (
              <Link href="/dashboard/seller/listings/create" className="btn-primary">
                Create a listing
              </Link>
            ) : (
              <button type="button" className="btn-secondary" onClick={() => setParams({ status: "all", page: "" })}>
                Show all sales
              </button>
            )
          }
        />
      ) : (
        <>
          <div className="space-y-4">
            {items.map((order) => {
              const canShip = order.status === "confirmed" && order.paymentStatus === "paid";
              const isRefunded = order.status === "refunded" || order.paymentStatus === "refunded";
              return (
                <article key={order.id} className="card overflow-hidden">
                  {/* Header strip */}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-slate-100 bg-slate-50/70 px-4 py-3 sm:px-5">
                    <span className="text-xs font-bold tracking-wide text-slate-600 uppercase">
                      Order #{orderCode(order.id)}
                    </span>
                    <span className="text-xs text-slate-400">{formatDate(order.createdAt)}</span>
                    <span className="ml-auto flex flex-wrap items-center gap-1.5">
                      <PaymentStatusBadge status={order.paymentStatus} />
                      <OrderStatusBadge status={order.status} />
                    </span>
                  </div>

                  <div className="grid gap-5 p-4 sm:p-5 lg:grid-cols-12">
                    {/* Item */}
                    <div className="flex items-start gap-4 lg:col-span-5">
                      <SafeImage
                        src={order.listing?.image}
                        alt={order.listing?.title || "Sold item"}
                        className="h-18 w-18 shrink-0 rounded-2xl object-cover ring-1 ring-slate-200"
                      />
                      <div className="min-w-0">
                        <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Item sold</p>
                        <h2 className="mt-0.5 line-clamp-2 text-base leading-snug font-bold text-slate-900">
                          {order.listing?.title || "Bechedaw item"}
                        </h2>
                        <p className="mt-1 text-lg font-extrabold text-brand-700">{formatTaka(order.amount)}</p>
                      </div>
                    </div>

                    {/* Buyer / shipping */}
                    <div className="space-y-2 rounded-2xl bg-slate-50 p-4 text-sm lg:col-span-5">
                      <p className="flex items-center gap-2 font-semibold text-slate-900">
                        <UserRound className="h-4 w-4 text-slate-400" /> {order.buyerName || "Bechedaw buyer"}
                      </p>
                      <p className="flex items-start gap-2 text-slate-600">
                        <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                        <span className="leading-relaxed whitespace-pre-line">{order.shippingAddress || "No address provided"}</span>
                      </p>
                      {order.phone ? (
                        <p className="flex items-center gap-2 text-slate-600">
                          <Phone className="h-4 w-4 text-slate-400" />
                          <a href={`tel:${order.phone}`} className="hover:text-brand-700 hover:underline">
                            {order.phone}
                          </a>
                        </p>
                      ) : null}
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col justify-center gap-2 lg:col-span-2">
                      {canShip ? (
                        <button
                          type="button"
                          onClick={() => markShipped(order)}
                          disabled={shippingId === order.id}
                          className="btn-primary btn-sm w-full"
                        >
                          {shippingId === order.id ? <Spinner className="h-4 w-4" /> : <Truck className="h-4 w-4" />}
                          {shippingId === order.id ? "Updating…" : "Mark as shipped"}
                        </button>
                      ) : order.status === "shipped" ? (
                        <p className="rounded-xl bg-violet-50 px-3 py-2 text-center text-xs font-semibold text-violet-800 ring-1 ring-violet-200">
                          Shipped {formatDate(order.shippedAt)} · awaiting buyer confirmation
                        </p>
                      ) : order.status === "delivered" ? (
                        <p className="rounded-xl bg-emerald-50 px-3 py-2 text-center text-xs font-semibold text-emerald-800 ring-1 ring-emerald-200">
                          Delivered {formatDate(order.deliveredAt)}
                        </p>
                      ) : isRefunded ? (
                        <p className="rounded-xl bg-rose-50 px-3 py-2 text-center text-xs font-semibold text-rose-700 ring-1 ring-rose-200">
                          Refunded {order.refundedAt ? formatDate(order.refundedAt) : ""}
                        </p>
                      ) : (
                        <p className="rounded-xl bg-slate-100 px-3 py-2 text-center text-xs font-medium text-slate-500">
                          No action needed
                        </p>
                      )}
                      <Link href={`/listings/${order.listingId}`} className="btn-secondary btn-sm w-full">
                        View listing
                      </Link>
                    </div>
                  </div>

                  {order.refundReason || order.cancelReason ? (
                    <p className="border-t border-slate-100 px-4 py-3 text-xs text-slate-500 sm:px-5">
                      {order.refundReason ? <><strong className="text-slate-700">Refund reason:</strong> {order.refundReason}</> : null}
                      {order.cancelReason ? <><strong className="text-slate-700">Note:</strong> {order.cancelReason}</> : null}
                    </p>
                  ) : null}
                </article>
              );
            })}
          </div>
          <Pagination meta={meta} onPageChange={(next) => setParams({ page: next })} />
        </>
      )}
    </DashboardShell>
  );
}

export default function SellerSalesPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading your sales…" />}>
      <SellerSalesContent />
    </Suspense>
  );
}
