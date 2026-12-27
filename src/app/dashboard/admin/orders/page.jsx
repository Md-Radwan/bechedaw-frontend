"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ReceiptText, Search } from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { SearchBox, TableWrap } from "@/components/dashboard/AdminBits";
import { FilterTabs, OrderStatusBadge, PaymentStatusBadge } from "@/components/dashboard/OrderBits";
import { useListParams } from "@/components/dashboard/useListParams";
import { EmptyState, ErrorState, PageLoader, Pagination } from "@/components/ui";
import { api, buildQuery } from "@/lib/api";
import { ORDER_STATUS_LABELS, PAYMENT_STATUS_LABELS, formatDate, formatTaka, orderCode } from "@/lib/format";

const STATUS_TABS = [
  { value: "all", label: "All orders" },
  ...["pending", "confirmed", "shipped", "delivered", "cancelled", "refunded"].map((status) => ({
    value: status,
    label: ORDER_STATUS_LABELS[status],
  })),
];

const PAYMENT_OPTIONS = ["unpaid", "paid", "failed", "refunded"];

function AdminOrdersContent() {
  const { searchParams, setParams } = useListParams();
  const status = searchParams.get("status") || "all";
  const paymentStatus = searchParams.get("paymentStatus") || "";
  const search = searchParams.get("search") || "";
  const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = buildQuery({ status, paymentStatus, search, page, limit: 10 });
      const res = await api.get(`/api/admin/orders${qs}`);
      setItems(res.data || []);
      setMeta(res.meta || null);
    } catch (err) {
      setError(err?.message || "Could not load orders.");
    } finally {
      setLoading(false);
    }
  }, [status, paymentStatus, search, page]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  const onSearch = useCallback((term) => setParams({ search: term, page: "" }), [setParams]);
  const hasFilters = Boolean(search || paymentStatus);

  return (
    <DashboardShell
      title="Orders"
      description="Every order placed on Bechedaw. Open an order to inspect payment details and issue refunds."
      actions={
        <Link href="/dashboard/admin/transactions" className="btn-secondary btn-sm">
          <ReceiptText className="h-4 w-4" /> Transactions
        </Link>
      }
    >
      <div className="mb-5 space-y-3">
        <FilterTabs
          options={STATUS_TABS}
          value={status}
          counts={meta?.statusCounts}
          onChange={(value) => setParams({ status: value, page: "" })}
        />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <div className="w-full sm:max-w-xs">
            <SearchBox value={search} onSearch={onSearch} placeholder="Search buyer, seller, item or order ID…" />
          </div>
          <select
            className="select w-full sm:w-44"
            value={paymentStatus}
            onChange={(event) => setParams({ paymentStatus: event.target.value, page: "" })}
            aria-label="Filter by payment status"
          >
            <option value="">Any payment</option>
            {PAYMENT_OPTIONS.map((item) => (
              <option key={item} value={item}>
                {PAYMENT_STATUS_LABELS[item] || item}
              </option>
            ))}
          </select>
          {hasFilters || status !== "all" ? (
            <button
              type="button"
              className="btn-ghost btn-sm shrink-0 text-slate-500"
              onClick={() => setParams({ status: "all", paymentStatus: "", search: "", page: "" })}
            >
              Clear filters
            </button>
          ) : null}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="card flex items-center gap-4 p-4">
              <div className="skeleton h-12 w-12 shrink-0 rounded-xl" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-1/3" />
                <div className="skeleton h-3 w-1/2" />
              </div>
              <div className="skeleton hidden h-8 w-24 sm:block" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="No orders match these filters"
          description={
            hasFilters || status !== "all"
              ? "Try another status, payment filter or search term."
              : "Orders will appear here as soon as buyers start checking out."
          }
          action={
            hasFilters || status !== "all" ? (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setParams({ status: "all", paymentStatus: "", search: "", page: "" })}
              >
                Clear filters
              </button>
            ) : (
              <Link href="/listings" className="btn-primary">
                <Search className="h-4 w-4" /> Browse marketplace
              </Link>
            )
          }
        />
      ) : (
        <>
          <TableWrap>
            <table className="table-base min-w-[940px]">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Item</th>
                  <th>Buyer</th>
                  <th>Seller</th>
                  <th>Status</th>
                  <th>Payment</th>
                  <th className="text-right">Amount</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.map((order) => (
                  <tr key={order.id}>
                    <td>
                      <span className="font-bold text-slate-900">#{orderCode(order.id)}</span>
                      <span className="block text-xs text-slate-500">{formatDate(order.createdAt)}</span>
                    </td>
                    <td>
                      <span className="line-clamp-2 max-w-[220px] text-sm font-semibold text-slate-800">
                        {order.listing?.title || "Bechedaw item"}
                      </span>
                      <span className="block text-xs text-slate-500">
                        {order.listing?.location || ""}
                      </span>
                    </td>
                    <td>
                      <span className="block max-w-[150px] truncate text-slate-800">{order.buyerName || "—"}</span>
                      <span className="block max-w-[150px] truncate text-xs text-slate-500">
                        {order.buyerEmail || order.buyer?.email || ""}
                      </span>
                    </td>
                    <td>
                      <span className="block max-w-[150px] truncate text-slate-800">{order.sellerName || "—"}</span>
                      <span className="block max-w-[150px] truncate text-xs text-slate-500">
                        {order.seller?.email || ""}
                      </span>
                    </td>
                    <td>
                      <OrderStatusBadge status={order.status} />
                    </td>
                    <td>
                      <PaymentStatusBadge status={order.paymentStatus} />
                    </td>
                    <td className="text-right font-bold whitespace-nowrap text-slate-900">{formatTaka(order.amount)}</td>
                    <td className="text-right">
                      <Link href={`/dashboard/admin/orders/${order.id}`} className="btn-secondary btn-sm">
                        Manage <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
          <Pagination meta={meta} onPageChange={(next) => setParams({ page: next })} />
        </>
      )}
    </DashboardShell>
  );
}

export default function AdminOrdersPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading orders…" />}>
      <AdminOrdersContent />
    </Suspense>
  );
}
