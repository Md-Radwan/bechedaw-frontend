"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, ShoppingBag } from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { FilterTabs, OrderStatusBadge, PaymentStatusBadge } from "@/components/dashboard/OrderBits";
import SafeImage from "@/components/ui/SafeImage";
import { EmptyState, ErrorState, PageLoader, Pagination } from "@/components/ui";
import { api, buildQuery } from "@/lib/api";
import { ORDER_STATUS_LABELS, formatDate, formatTaka, orderCode } from "@/lib/format";

const STATUS_TABS = [
  { value: "all", label: "All purchases" },
  ...["pending", "confirmed", "shipped", "delivered", "cancelled", "refunded"].map((status) => ({
    value: status,
    label: ORDER_STATUS_LABELS[status],
  })),
];

function SellerPurchasesContent() {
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
        setError(err?.message || "Could not load your purchases.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [status, page, reloadKey]);

  return (
    <DashboardShell
      title="My Purchases"
      description="Sellers can shop too! Every order you've placed as a buyer is listed here."
      actions={
        <Link href="/listings" className="btn-primary btn-sm">
          <Search className="h-4 w-4" /> Browse listings
        </Link>
      }
    >
      <div className="mb-5">
        <FilterTabs
          options={STATUS_TABS}
          value={status}
          counts={meta?.statusCounts || {}}
          onChange={(value) => setParams({ status: value, page: "" })}
        />
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="card flex items-center gap-4 p-4">
              <div className="skeleton h-16 w-16 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-2/5" />
                <div className="skeleton h-3 w-1/4" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={ShoppingBag}
          title={status === "all" ? "You haven't bought anything yet" : "No purchases in this status"}
          description={
            status === "all"
              ? "Your Bechedaw seller account can also buy from other verified sellers. Your orders will appear here."
              : "Try another filter to see more of your purchases."
          }
          action={
            status === "all" ? (
              <Link href="/listings" className="btn-primary">Browse listings</Link>
            ) : (
              <button type="button" className="btn-secondary" onClick={() => setParams({ status: "all", page: "" })}>
                Show all purchases
              </button>
            )
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {items.map((order) => (
              <article key={order.id} className="card p-4 transition hover:border-brand-200 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
                  <div className="flex min-w-0 flex-1 items-start gap-4">
                    <SafeImage
                      src={order.listing?.image}
                      alt={order.listing?.title || "Purchased item"}
                      className="h-17 w-17 shrink-0 rounded-2xl object-cover ring-1 ring-slate-200 sm:h-19 sm:w-19"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                        #{orderCode(order.id)} · {formatDate(order.createdAt)}
                      </p>
                      <h2 className="mt-1 line-clamp-2 text-base font-bold text-slate-900">
                        {order.listing?.title || "Bechedaw item"}
                      </h2>
                      <p className="mt-0.5 text-sm text-slate-500">
                        Seller: <span className="font-medium text-slate-700">{order.sellerName || "Bechedaw Seller"}</span>
                      </p>
                      <div className="mt-2 flex flex-wrap items-center gap-1.5">
                        <OrderStatusBadge status={order.status} />
                        <PaymentStatusBadge status={order.paymentStatus} />
                      </div>
                      {order.status === "shipped" && order.paymentStatus === "paid" ? (
                        <p className="mt-2 text-xs font-semibold text-brand-700">
                          Your item is on the way — open the order to mark it as delivered.
                        </p>
                      ) : order.status === "pending" && order.paymentStatus === "unpaid" ? (
                        <p className="mt-2 text-xs font-semibold text-amber-700">
                          Payment not completed — open the order to pay or cancel.
                        </p>
                      ) : null}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-4 border-t border-slate-100 pt-3 sm:flex-col sm:items-end sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5">
                    <p className="text-xl font-extrabold tracking-tight text-slate-900">{formatTaka(order.amount)}</p>
                    <Link href={`/dashboard/user/orders/${order.id}`} className="btn-secondary btn-sm">
                      View order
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

export default function SellerPurchasesPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading your purchases…" />}>
      <SellerPurchasesContent />
    </Suspense>
  );
}
