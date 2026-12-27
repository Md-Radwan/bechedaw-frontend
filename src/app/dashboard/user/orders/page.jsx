"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Package, Search } from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { FilterTabs, OrderStatusBadge, PaymentStatusBadge } from "@/components/dashboard/OrderBits";
import SafeImage from "@/components/ui/SafeImage";
import { EmptyState, ErrorState, PageLoader, Pagination } from "@/components/ui";
import { api, buildQuery } from "@/lib/api";
import { ORDER_STATUS_LABELS, formatDate, formatTaka, orderCode } from "@/lib/format";

const STATUS_TABS = [
  { value: "all", label: "All" },
  ...["pending", "confirmed", "shipped", "delivered", "cancelled", "refunded"].map((status) => ({
    value: status,
    label: ORDER_STATUS_LABELS[status],
  })),
];

function BuyerOrdersContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const status = searchParams.get("status") || "all";
  const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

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
        const res = await api.get(`/api/orders${qs}`);
        if (cancelled) return;
        setItems(res.data || []);
        setMeta(res.meta || null);
      } catch (err) {
        if (cancelled) return;
        setError(err?.message || "Could not load your orders.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [status, page]);

  const statusCounts = meta?.statusCounts || {};

  return (
    <DashboardShell
      title="My Orders"
      description="Track payments, shipping and delivery for everything you've bought on Bechedaw."
      actions={
        <Link href="/listings" className="btn-primary btn-sm">
          <Search className="h-4 w-4" /> Find something to buy
        </Link>
      }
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
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="card flex items-center gap-4 p-4">
              <div className="skeleton h-16 w-16 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-2/5" />
                <div className="skeleton h-3 w-1/4" />
              </div>
              <div className="skeleton hidden h-8 w-24 sm:block" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => setParams({ page: page })} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Package}
          title={status === "all" ? "You haven't placed any orders yet" : `No ${ORDER_STATUS_LABELS[status]?.toLowerCase() || status} orders`}
          description={
            status === "all"
              ? "When you buy an item, your order and payment status will appear here."
              : "Try another status filter to see more of your orders."
          }
          action={
            status === "all" ? (
              <Link href="/listings" className="btn-primary">Browse listings</Link>
            ) : (
              <button type="button" className="btn-secondary" onClick={() => setParams({ status: "all", page: "" })}>
                Show all orders
              </button>
            )
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {items.map((order) => (
              <article key={order.id} className="card p-4 transition hover:border-brand-200 sm:p-5">
                <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                  <div className="flex min-w-0 flex-1 items-start gap-4">
                    <SafeImage
                      src={order.listing?.image}
                      alt={order.listing?.title || "Order item"}
                      className="h-18 w-18 shrink-0 rounded-2xl object-cover ring-1 ring-slate-200 sm:h-20 sm:w-20"
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                          Order #{orderCode(order.id)}
                        </span>
                        <span className="text-xs text-slate-400">· {formatDate(order.createdAt)}</span>
                      </div>
                      <h2 className="mt-1 line-clamp-2 text-base font-bold text-slate-900">{order.listing?.title || "Bechedaw item"}</h2>
                      <p className="mt-1 text-sm text-slate-500">
                        Seller: <span className="font-medium text-slate-700">{order.sellerName || "Bechedaw Seller"}</span>
                        {order.listing?.location ? ` · ${order.listing.location}` : ""}
                      </p>
                      <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                        <OrderStatusBadge status={order.status} />
                        <PaymentStatusBadge status={order.paymentStatus} />
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3 lg:flex-col lg:items-end lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
                    <div className="lg:text-right">
                      <p className="text-xs text-slate-500">Total</p>
                      <p className="text-xl font-extrabold tracking-tight text-slate-900">{formatTaka(order.amount)}</p>
                    </div>
                    <Link
                      href={`/dashboard/user/orders/${order.id}`}
                      className={
                        order.status === "pending" && order.paymentStatus === "unpaid"
                          ? "btn-primary btn-sm"
                          : "btn-secondary btn-sm"
                      }
                    >
                      {order.status === "pending" && order.paymentStatus === "unpaid" ? "Complete payment" : "View details"}
                    </Link>
                  </div>
                </div>
              </article>
            ))}
          </div>
          <Pagination meta={meta} onPageChange={(next) => setParams({ page: next })} />
        </>
      )}
    </DashboardShell>
  );
}

export default function BuyerOrdersPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading orders…" />}>
      <BuyerOrdersContent />
    </Suspense>
  );
}
