"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ArrowUpRight, CreditCard } from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { SearchBox, TableWrap } from "@/components/dashboard/AdminBits";
import { FilterTabs, PaymentStatusBadge } from "@/components/dashboard/OrderBits";
import { useListParams } from "@/components/dashboard/useListParams";
import { EmptyState, ErrorState, PageLoader, Pagination } from "@/components/ui";
import { api, buildQuery } from "@/lib/api";
import { formatDate, formatDateTime, formatTaka, orderCode } from "@/lib/format";

const STATUS_TABS = [
  { value: "all", label: "All transactions" },
  { value: "pending", label: "Pending" },
  { value: "paid", label: "Paid" },
  { value: "failed", label: "Failed" },
  { value: "refunded", label: "Refunded" },
];

function AdminTransactionsContent() {
  const { searchParams, setParams } = useListParams();
  const status = searchParams.get("status") || "all";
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
      const qs = buildQuery({ status, search, page, limit: 10 });
      const res = await api.get(`/api/admin/transactions${qs}`);
      setItems(res.data || []);
      setMeta(res.meta || null);
    } catch (err) {
      setError(err?.message || "Could not load transactions.");
    } finally {
      setLoading(false);
    }
  }, [status, search, page]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  const onSearch = useCallback((term) => setParams({ search: term, page: "" }), [setParams]);

  return (
    <DashboardShell
      title="Transactions"
      description="Every Stripe payment attempt recorded by Bechedaw — paid, pending, failed and refunded — with its linked order."
      actions={
        <Link href="/dashboard/admin/orders" className="btn-secondary btn-sm">
          <CreditCard className="h-4 w-4" /> Manage orders
        </Link>
      }
    >
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <FilterTabs
          options={STATUS_TABS}
          value={status}
          counts={meta?.statusCounts}
          onChange={(value) => setParams({ status: value, page: "" })}
        />
        <div className="relative w-full lg:max-w-xs">
          <SearchBox
            value={search}
            onSearch={onSearch}
            placeholder="Search transaction, buyer, email, item or order ID…"
          />
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="card flex items-center gap-4 p-4">
              <div className="skeleton h-10 w-10 shrink-0 rounded-xl" />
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
          icon={CreditCard}
          title="No transactions found"
          description={
            search || status !== "all"
              ? "Try a different status filter or search term."
              : "Payment attempts will appear here as soon as buyers start Stripe checkout."
          }
          action={
            search || status !== "all" ? (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setParams({ status: "all", search: "", page: "" })}
              >
                Clear filters
              </button>
            ) : null
          }
        />
      ) : (
        <>
          <TableWrap>
            <table className="table-base min-w-[1000px]">
              <thead>
                <tr>
                  <th>Transaction</th>
                  <th>Order</th>
                  <th>Buyer</th>
                  <th>Seller</th>
                  <th>Item</th>
                  <th>Status</th>
                  <th className="text-right">Amount</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {items.map((txn) => (
                  <tr key={txn.id}>
                    <td>
                      <span className="font-mono text-xs font-semibold text-slate-800">
                        {txn.transactionId || "Awaiting Stripe"}
                      </span>
                      <span className="block text-xs text-slate-500">{formatDateTime(txn.createdAt)}</span>
                    </td>
                    <td>
                      {txn.orderId ? (
                        <Link
                          href={`/dashboard/admin/orders/${txn.orderId}`}
                          className="font-semibold text-brand-700 hover:underline"
                        >
                          #{orderCode(txn.orderId)}
                        </Link>
                      ) : (
                        <span className="text-slate-400">—</span>
                      )}
                      {txn.paidAt ? (
                        <span className="block text-xs text-slate-500">Paid {formatDate(txn.paidAt)}</span>
                      ) : null}
                    </td>
                    <td>
                      <span className="block max-w-[150px] truncate text-slate-800">{txn.buyerName || "—"}</span>
                      <span className="block max-w-[150px] truncate text-xs text-slate-500">{txn.buyerEmail || ""}</span>
                    </td>
                    <td>
                      <span className="block max-w-[130px] truncate text-slate-700">{txn.sellerName || "—"}</span>
                    </td>
                    <td>
                      <span className="block max-w-[200px] truncate text-slate-700">{txn.listingTitle || "—"}</span>
                      {txn.refundId ? (
                        <span className="block max-w-[200px] truncate font-mono text-[11px] text-violet-700">
                          Refund {txn.refundId}
                        </span>
                      ) : txn.failureReason ? (
                        <span className="block max-w-[200px] truncate text-[11px] text-rose-600">{txn.failureReason}</span>
                      ) : null}
                    </td>
                    <td>
                      <PaymentStatusBadge status={txn.status} />
                      <span className="mt-1 block text-[11px] tracking-wide text-slate-400 uppercase">
                        {txn.method || "stripe"} · {String(txn.currency || "bdt").toUpperCase()}
                      </span>
                    </td>
                    <td className="text-right font-bold whitespace-nowrap text-slate-900">{formatTaka(txn.amount)}</td>
                    <td className="text-right">
                      {txn.orderId ? (
                        <Link href={`/dashboard/admin/orders/${txn.orderId}`} className="btn-secondary btn-sm">
                          Order <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                      ) : null}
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

export default function AdminTransactionsPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading transactions…" />}>
      <AdminTransactionsContent />
    </Suspense>
  );
}
