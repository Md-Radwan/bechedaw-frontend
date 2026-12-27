"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  BadgeCheck,
  Building2,
  CheckCircle2,
  Eye,
  FileText,
  Percent,
  Store,
  Truck,
  Wallet,
  XCircle,
} from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { SearchBox, TableWrap } from "@/components/dashboard/AdminBits";
import { FilterTabs, ListingStatusBadge, OrderStatusBadge, PaymentStatusBadge, SellerStatusBadge } from "@/components/dashboard/OrderBits";
import { useListParams } from "@/components/dashboard/useListParams";
import SafeImage from "@/components/ui/SafeImage";
import { ConfirmDialog, EmptyState, ErrorState, Modal, PageLoader, Pagination, Spinner } from "@/components/ui";
import { api, buildQuery } from "@/lib/api";
import { formatDate, formatNumber, formatTaka, orderCode } from "@/lib/format";

const STATUS_TABS = [
  { value: "all", label: "All sellers" },
  { value: "pending", label: "Pending approval" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

function SellerDetailModal({ sellerId, open, onClose, onDecide }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    if (!sellerId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/api/admin/sellers/${sellerId}`);
      setDetail(res.data || null);
    } catch (err) {
      setError(err?.message || "Could not load this seller.");
    } finally {
      setLoading(false);
    }
  }, [sellerId]);

  useEffect(() => {
    if (!open || !sellerId) {
      setDetail(null);
      return;
    }
    load();
  }, [open, sellerId, load]);

  const seller = detail?.seller;
  const stats = detail?.stats || {};
  const application = detail?.application;
  const listings = detail?.listings || [];
  const recentOrders = detail?.recentOrders || [];
  const isPending = seller?.role === "seller" && seller.sellerStatus === "pending";

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={seller ? seller.businessName || seller.name || "Seller account" : "Seller details"}
      description={seller?.email}
      size="xl"
      footer={
        seller ? (
          <>
            <button type="button" className="btn-secondary" onClick={onClose}>
              Close
            </button>
            {isPending ? (
              <>
                <button
                  type="button"
                  className="btn-danger"
                  onClick={() => onDecide({ seller, action: "reject" })}
                >
                  <XCircle className="h-4 w-4" /> Reject
                </button>
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => onDecide({ seller, action: "approve" })}
                >
                  <CheckCircle2 className="h-4 w-4" /> Approve seller
                </button>
              </>
            ) : null}
          </>
        ) : (
          <button type="button" className="btn-secondary" onClick={onClose}>
            Close
          </button>
        )
      }
    >
      {loading ? (
        <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
          <Spinner className="h-5 w-5 text-brand-600" /> Loading seller…
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={load} />
      ) : seller ? (
        <div className="space-y-6">
          {/* Profile */}
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <SafeImage
              src={seller.profileImage}
              fallback="/avatar.svg"
              alt={seller.name}
              className="h-16 w-16 shrink-0 rounded-2xl object-cover ring-1 ring-slate-200"
            />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-lg font-bold text-slate-900">{seller.name || "Unnamed seller"}</h3>
                <SellerStatusBadge status={seller.sellerStatus} />
                {seller.isBanned ? <span className="badge bg-rose-50 text-rose-700 ring-rose-200">Banned</span> : null}
              </div>
              <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500">
                {seller.businessName ? (
                  <span className="inline-flex items-center gap-1">
                    <Building2 className="h-4 w-4" /> {seller.businessName}
                  </span>
                ) : null}
                {seller.phone ? <span>{seller.phone}</span> : null}
                <span>
                  {seller.sellerStatus === "approved" && seller.approvedAt
                    ? `Approved ${formatDate(seller.approvedAt)}`
                    : `Registered ${formatDate(seller.createdAt)}`}
                </span>
              </p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                {seller.businessDescription || "No business description provided yet."}
              </p>
              {seller.sellerRejectionNote ? (
                <p className="mt-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                  Rejection note: {seller.sellerRejectionNote}
                </p>
              ) : null}
              <p className="mt-2 text-xs text-slate-500">
                {formatNumber(seller.wishlistCount || 0)} wishlist item{seller.wishlistCount === 1 ? "" : "s"}
              </p>
            </div>
          </div>

          {isPending ? (
            <p className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-relaxed text-amber-900">
              This account signed up as a seller and is waiting for approval. Approving unlocks listing tools right away;
              rejecting switches the account to a regular buyer account (they can re-apply later).
            </p>
          ) : null}

          {/* Stats */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              { label: "Total listings", value: formatNumber(stats.totalListings), icon: Store },
              { label: "Paid sales", value: formatNumber(stats.paidSales), icon: Truck },
              { label: "Revenue", value: formatTaka(stats.revenue || 0), icon: Wallet },
              {
                label: "Approval rate",
                value: stats.totalListings
                  ? `${Math.round(((stats.listingsByStatus?.approved || 0) / stats.totalListings) * 100)}%`
                  : "—",
                icon: Percent,
              },
            ].map((item) => (
              <div key={item.label} className="rounded-2xl bg-slate-50 p-3.5">
                <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wide text-slate-500 uppercase">
                  <item.icon className="h-3.5 w-3.5" /> {item.label}
                </p>
                <p className="mt-1 text-base font-extrabold text-slate-900">{item.value}</p>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-2 text-xs">
            {["pending", "approved", "rejected", "sold"].map((status) => (
              <span key={status} className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 ring-1 ring-slate-200">
                <ListingStatusBadge status={status} />
                <span className="font-bold text-slate-800">{formatNumber(stats.listingsByStatus?.[status] || 0)}</span>
              </span>
            ))}
          </div>

          {/* Application */}
          <section>
            <h4 className="flex items-center gap-2 text-sm font-bold text-slate-900">
              <FileText className="h-4 w-4 text-brand-600" /> Latest seller application
            </h4>
            {application ? (
              <div className="mt-2 rounded-2xl border border-slate-200 p-4 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="font-bold text-slate-900">{application.businessName}</p>
                  <SellerStatusBadge status={application.status} />
                </div>
                <p className="mt-1.5 leading-relaxed text-slate-600">{application.businessDescription}</p>
                <p className="mt-2 text-xs text-slate-500">
                  NID / document: <span className="font-medium text-slate-700">{application.nidOrDocument}</span> ·
                  Submitted {formatDate(application.createdAt)}
                  {application.reviewedAt ? ` · Reviewed ${formatDate(application.reviewedAt)}` : ""}
                </p>
                {application.reviewNote ? (
                  <p className="mt-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    Reviewer note: {application.reviewNote}
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="mt-2 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-500">
                No formal seller application on file — this seller registered directly with the seller account type.
              </p>
            )}
          </section>

          {/* Listings */}
          <section>
            <div className="flex items-center justify-between gap-3">
              <h4 className="text-sm font-bold text-slate-900">Listings ({formatNumber(listings.length)})</h4>
              <Link href={`/dashboard/admin/listings?search=${encodeURIComponent(seller.businessName || seller.name || "")}`} className="link text-xs" onClick={onClose}>
                Open in listings
              </Link>
            </div>
            {listings.length === 0 ? (
              <p className="mt-2 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-500">No listings from this seller yet.</p>
            ) : (
              <ul className="mt-2 max-h-72 divide-y divide-slate-100 overflow-y-auto rounded-2xl border border-slate-200">
                {listings.map((listing) => (
                  <li key={listing.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5 text-sm">
                    <span className="min-w-0 flex-1 truncate font-semibold text-slate-800">{listing.title}</span>
                    <span className="text-xs text-slate-500">{listing.category?.name || "Uncategorised"}</span>
                    <ListingStatusBadge status={listing.status} />
                    {listing.isFeatured ? <span className="text-xs font-bold text-amber-600">★</span> : null}
                    <span className="w-20 shrink-0 text-right font-bold text-slate-900">{formatTaka(listing.price)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>

          {/* Recent orders */}
          <section>
            <h4 className="text-sm font-bold text-slate-900">Recent orders</h4>
            {recentOrders.length === 0 ? (
              <p className="mt-2 rounded-2xl bg-slate-50 px-4 py-3 text-sm text-slate-500">No orders for this seller yet.</p>
            ) : (
              <ul className="mt-2 divide-y divide-slate-100 rounded-2xl border border-slate-200">
                {recentOrders.map((order) => (
                  <li key={order.id} className="flex flex-wrap items-center gap-2 px-4 py-2.5 text-sm">
                    <Link
                      href={`/dashboard/admin/orders/${order.id}`}
                      className="font-semibold text-brand-700 hover:underline"
                      onClick={onClose}
                    >
                      #{orderCode(order.id)}
                    </Link>
                    <span className="min-w-0 flex-1 truncate text-slate-600">
                      {order.listingTitle || "Order"} · {order.buyerName || "Buyer"}
                    </span>
                    <OrderStatusBadge status={order.status} />
                    <PaymentStatusBadge status={order.paymentStatus} />
                    <span className="w-20 shrink-0 text-right font-bold text-slate-900">{formatTaka(order.amount)}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      ) : null}
    </Modal>
  );
}

function AdminSellersContent() {
  const { searchParams, setParams } = useListParams();
  const status = searchParams.get("status") || "all";
  const search = searchParams.get("search") || "";
  const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [detailId, setDetailId] = useState(null);

  const [decision, setDecision] = useState(null); // { seller, action }
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = buildQuery({ status, search, page, limit: 10 });
      const res = await api.get(`/api/admin/sellers${qs}`);
      setItems(res.data || []);
      setMeta(res.meta || null);
    } catch (err) {
      setError(err?.message || "Could not load sellers.");
    } finally {
      setLoading(false);
    }
  }, [status, search, page]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  const onSearch = useCallback((term) => setParams({ search: term, page: "" }), [setParams]);

  const openDecision = (seller, action) => {
    setNote("");
    setDecision({ seller, action });
  };

  const submitDecision = async () => {
    if (!decision) return;
    const { seller, action } = decision;
    if (action === "reject" && note.trim() && note.trim().length < 3) {
      toast.error("Please write a slightly longer reason for the seller, or leave it blank.");
      return;
    }
    setBusy(true);
    try {
      await api.patch(`/api/admin/sellers/${seller.id}/status`, {
        action,
        ...(note.trim() ? { note: note.trim() } : {}),
      });
      toast.success(
        action === "approve"
          ? `${seller.name || "Seller"} is now an approved seller.`
          : "Seller registration rejected. The account is now a buyer account.",
      );
      setDecision(null);
      setNote("");
      setDetailId(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast.error(err?.message || "Could not update this seller account.");
    } finally {
      setBusy(false);
    }
  };

  const approving = decision?.action === "approve";

  return (
    <DashboardShell
      title="Sellers"
      description="Approve seller signups, review their storefronts and keep the seller community trustworthy."
      actions={
        <Link href="/dashboard/admin/seller-applications" className="btn-secondary btn-sm">
          <FileText className="h-4 w-4" /> Seller applications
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
          <SearchBox value={search} onSearch={onSearch} placeholder="Search seller, business or email…" />
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="card flex items-center gap-4 p-4">
              <div className="skeleton h-11 w-11 shrink-0 rounded-2xl" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-2/5" />
                <div className="skeleton h-3 w-1/3" />
              </div>
              <div className="skeleton hidden h-8 w-28 sm:block" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Store}
          title={status === "pending" ? "No seller signups waiting for approval" : "No sellers match these filters"}
          description={
            status === "pending"
              ? "You're all caught up. New seller signups will appear here for review."
              : "Try another status filter or search term."
          }
          action={
            status !== "all" || search ? (
              <button type="button" className="btn-secondary" onClick={() => setParams({ status: "all", search: "", page: "" })}>
                Show all sellers
              </button>
            ) : null
          }
        />
      ) : (
        <>
          <TableWrap>
            <table className="table-base min-w-[900px]">
              <thead>
                <tr>
                  <th>Seller</th>
                  <th>Business</th>
                  <th>Status</th>
                  <th>Listings</th>
                  <th>Joined</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((seller) => {
                  const isPending = seller.role === "seller" && seller.sellerStatus === "pending";
                  return (
                    <tr key={seller.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <SafeImage
                            src={seller.profileImage}
                            fallback="/avatar.svg"
                            alt={seller.name}
                            className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-slate-200"
                          />
                          <div className="min-w-0">
                            <p className="truncate font-bold text-slate-900">
                              {seller.name || "Unnamed seller"}
                              {seller.isBanned ? (
                                <span className="ml-2 rounded-full bg-rose-50 px-2 py-0.5 text-[10px] font-bold text-rose-700 ring-1 ring-rose-200">
                                  Banned
                                </span>
                              ) : null}
                            </p>
                            <p className="truncate text-xs text-slate-500">{seller.email}</p>
                          </div>
                        </div>
                      </td>
                      <td>
                        <p className="max-w-[180px] truncate font-medium text-slate-800">{seller.businessName || "—"}</p>
                        {seller.sellerRejectionNote ? (
                          <p className="mt-0.5 max-w-[180px] truncate text-xs text-rose-600">{seller.sellerRejectionNote}</p>
                        ) : null}
                      </td>
                      <td>
                        <SellerStatusBadge status={seller.sellerStatus} />
                      </td>
                      <td className="font-semibold text-slate-700">{formatNumber(seller.listingCount)}</td>
                      <td className="whitespace-nowrap text-slate-600">{formatDate(seller.createdAt)}</td>
                      <td>
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <button type="button" className="btn-secondary btn-sm" onClick={() => setDetailId(seller.id)}>
                            <Eye className="h-3.5 w-3.5" /> View
                          </button>
                          {isPending ? (
                            <>
                              <button
                                type="button"
                                className="btn-primary btn-sm"
                                onClick={() => openDecision(seller, "approve")}
                              >
                                <BadgeCheck className="h-3.5 w-3.5" /> Approve
                              </button>
                              <button
                                type="button"
                                className="btn-ghost btn-sm text-rose-600 hover:bg-rose-50"
                                onClick={() => openDecision(seller, "reject")}
                              >
                                <XCircle className="h-3.5 w-3.5" /> Reject
                              </button>
                            </>
                          ) : null}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
          <Pagination meta={meta} onPageChange={(next) => setParams({ page: next })} />
        </>
      )}

      <SellerDetailModal
        sellerId={detailId}
        open={Boolean(detailId) && !decision}
        onClose={() => setDetailId(null)}
        onDecide={({ seller, action }) => openDecision(seller, action)}
      />

      <ConfirmDialog
        open={Boolean(decision)}
        onClose={() => !busy && setDecision(null)}
        onConfirm={submitDecision}
        loading={busy}
        title={approving ? "Approve this seller?" : "Reject this seller registration?"}
        description={
          approving
            ? "The seller gets access to listing tools immediately and is notified."
            : "The account becomes a regular buyer account and is notified."
        }
        confirmLabel={
          busy ? "Saving…" : approving ? "Yes, approve seller" : "Yes, reject registration"
        }
        tone={approving ? "primary" : "danger"}
      >
        {decision ? (
          <div className="space-y-3">
            <p className="text-sm leading-relaxed text-slate-600">
              <strong className="text-slate-900">{decision.seller.name || decision.seller.email}</strong>
              {decision.seller.businessName ? ` (${decision.seller.businessName})` : ""}{" "}
              {approving
                ? "will become an approved seller and can start listing items right away."
                : "will be moved to a buyer account. They can submit a seller application again later."}
            </p>
            <div>
              <label className="label" htmlFor="seller-decision-note">
                {approving ? "Welcome note (optional)" : "Reason for rejection (optional)"}{" "}
                <span className="font-normal text-slate-400">— shown to the seller</span>
              </label>
              <textarea
                id="seller-decision-note"
                className="textarea"
                rows={3}
                maxLength={500}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder={
                  approving
                    ? "e.g. Welcome to Bechedaw! Add clear photos for faster approvals."
                    : "e.g. Business details are incomplete. Please apply again with full information."
                }
              />
            </div>
          </div>
        ) : null}
      </ConfirmDialog>
    </DashboardShell>
  );
}

export default function AdminSellersPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading sellers…" />}>
      <AdminSellersContent />
    </Suspense>
  );
}
