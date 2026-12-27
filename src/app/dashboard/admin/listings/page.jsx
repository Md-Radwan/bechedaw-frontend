"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  CheckCircle2,
  Eye,
  MapPin,
  PackageSearch,
  Pencil,
  Star,
  Trash2,
  XCircle,
} from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { SearchBox } from "@/components/dashboard/AdminBits";
import { FilterTabs, ListingStatusBadge } from "@/components/dashboard/OrderBits";
import { useListParams } from "@/components/dashboard/useListParams";
import SafeImage from "@/components/ui/SafeImage";
import { ConfirmDialog, EmptyState, ErrorState, PageLoader, Pagination, Spinner } from "@/components/ui";
import { api, buildQuery } from "@/lib/api";
import { CONDITION_LABELS, formatDate, formatNumber, formatTaka, timeAgo } from "@/lib/format";

const STATUS_TABS = [
  { value: "all", label: "All listings" },
  { value: "pending", label: "Pending review" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "sold", label: "Sold" },
];

const CONDITIONS = ["new", "like-new", "used", "refurbished"];

function AdminListingsContent() {
  const { searchParams, setParams } = useListParams();
  const status = searchParams.get("status") || "all";
  const condition = searchParams.get("condition") || "";
  const category = searchParams.get("category") || "";
  const search = searchParams.get("search") || "";
  const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);
  const hasFilters = Boolean(condition || category || search);

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [decision, setDecision] = useState(null); // { listing, action: "approve" | "reject" }
  const [removeTarget, setRemoveTarget] = useState(null);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [featuringId, setFeaturingId] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = buildQuery({ status, condition, category, search, page, limit: 8 });
      const res = await api.get(`/api/admin/listings${qs}`);
      setItems(res.data || []);
      setMeta(res.meta || null);
    } catch (err) {
      setError(err?.message || "Could not load listings.");
    } finally {
      setLoading(false);
    }
  }, [status, condition, category, search, page]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  useEffect(() => {
    let cancelled = false;
    api
      .get("/api/admin/categories")
      .then((res) => {
        if (!cancelled) setCategories(res.data || []);
      })
      .catch(() => {
        /* category filter is optional */
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const onSearch = useCallback((term) => setParams({ search: term, page: "" }), [setParams]);

  const openDecision = (listing, action) => {
    setReason("");
    setDecision({ listing, action });
  };

  const submitDecision = async () => {
    if (!decision) return;
    const { listing, action } = decision;
    if (action === "reject" && reason.trim().length < 3) {
      toast.error("Please tell the seller why the listing wasn't approved.");
      return;
    }
    setBusy(true);
    try {
      await api.patch(`/api/admin/listings/${listing.id}/status`, {
        status: action === "approve" ? "approved" : "rejected",
        ...(action === "reject" ? { reason: reason.trim() } : {}),
      });
      toast.success(
        action === "approve"
          ? `"${listing.title}" is now live on the marketplace.`
          : `"${listing.title}" was sent back to the seller with your note.`,
      );
      setDecision(null);
      setReason("");
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast.error(err?.message || "Could not update this listing.");
      setDecision(null);
      setReloadKey((key) => key + 1);
    } finally {
      setBusy(false);
    }
  };

  const submitRemove = async () => {
    if (!removeTarget) return;
    setBusy(true);
    try {
      await api.delete(`/api/admin/listings/${removeTarget.id}`, {
        ...(reason.trim() ? { reason: reason.trim() } : {}),
      });
      toast.success(`"${removeTarget.title}" was removed from Bechedaw.`);
      setRemoveTarget(null);
      setReason("");
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast.error(err?.message || "Could not remove this listing.");
      setRemoveTarget(null);
      setReloadKey((key) => key + 1);
    } finally {
      setBusy(false);
    }
  };

  const toggleFeatured = async (listing) => {
    setFeaturingId(listing.id);
    try {
      await api.patch(`/api/admin/listings/${listing.id}/feature`, { featured: !listing.isFeatured });
      toast.success(listing.isFeatured ? "Removed from featured listings." : "Added to featured listings on the homepage.");
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast.error(err?.message || "Could not update the featured status.");
    } finally {
      setFeaturingId(null);
    }
  };

  const clearFilters = () => setParams({ status: "all", condition: "", category: "", search: "", page: "" });
  const approving = decision?.action === "approve";

  return (
    <DashboardShell
      title="Listings"
      description="Moderate every listing on Bechedaw. Approve good items, feature standouts and send back anything that needs changes."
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
            <SearchBox value={search} onSearch={onSearch} placeholder="Search title, description or location…" />
          </div>
          <select
            className="select w-full sm:w-44"
            value={category}
            onChange={(event) => setParams({ category: event.target.value, page: "" })}
            aria-label="Filter by category"
          >
            <option value="">All categories</option>
            {categories.map((item) => (
              <option key={item.id} value={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <select
            className="select w-full sm:w-40"
            value={condition}
            onChange={(event) => setParams({ condition: event.target.value, page: "" })}
            aria-label="Filter by condition"
          >
            <option value="">Any condition</option>
            {CONDITIONS.map((item) => (
              <option key={item} value={item}>
                {CONDITION_LABELS[item]}
              </option>
            ))}
          </select>
          {hasFilters || status !== "all" ? (
            <button type="button" className="btn-ghost btn-sm shrink-0 text-slate-500" onClick={clearFilters}>
              Clear filters
            </button>
          ) : null}
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="card flex items-center gap-4 p-4">
              <div className="skeleton h-24 w-28 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-2/5" />
                <div className="skeleton h-3 w-1/4" />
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
          icon={PackageSearch}
          title={status === "pending" && !hasFilters ? "Moderation queue is empty" : "No listings match these filters"}
          description={
            status === "pending" && !hasFilters
              ? "You're all caught up — new and edited listings will appear here for review."
              : "Try a different status, category, condition or search term."
          }
          action={
            hasFilters || status !== "all" ? (
              <button type="button" className="btn-secondary" onClick={clearFilters}>
                Clear filters
              </button>
            ) : null
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {items.map((listing) => {
              const isSold = listing.status === "sold";
              const isPending = listing.status === "pending";
              const isApproved = listing.status === "approved";
              const isRejected = listing.status === "rejected";
              return (
                <article key={listing.id} className="card p-4 transition hover:border-brand-200 sm:p-5">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-start">
                    {/* Item */}
                    <div className="flex min-w-0 flex-1 items-start gap-4">
                      <SafeImage
                        src={listing.images?.[0]}
                        alt={listing.title}
                        className="h-24 w-28 shrink-0 rounded-2xl object-cover ring-1 ring-slate-200 sm:h-26 sm:w-32"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <ListingStatusBadge status={listing.status} />
                          {listing.isFeatured ? (
                            <span className="badge bg-amber-50 text-amber-800 ring-amber-200">★ Featured</span>
                          ) : null}
                          <span className="badge bg-slate-100 text-slate-600 ring-slate-200">
                            {CONDITION_LABELS[listing.condition] || listing.condition}
                          </span>
                          <span className="text-xs text-slate-400">
                            {listing.createdAt ? `Listed ${timeAgo(listing.createdAt)}` : ""}
                          </span>
                        </div>
                        <h2 className="mt-1.5 line-clamp-2 text-base leading-snug font-bold text-slate-900">
                          {isApproved || isSold ? (
                            <Link href={`/listings/${listing.id}`} className="hover:text-brand-700">
                              {listing.title}
                            </Link>
                          ) : (
                            listing.title
                          )}
                        </h2>
                        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                          <span className="text-sm font-extrabold text-slate-900">{formatTaka(listing.price)}</span>
                          <span>{listing.category?.name || "Uncategorised"}</span>
                          {listing.location ? (
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5" /> {listing.location}
                            </span>
                          ) : null}
                          <span className="inline-flex items-center gap-1">
                            <Eye className="h-3.5 w-3.5" /> {formatNumber(listing.views)} views
                          </span>
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Seller:{" "}
                          <span className="font-semibold text-slate-700">
                            {listing.seller?.name || "Bechedaw Seller"}
                          </span>
                          {listing.seller?.email ? ` · ${listing.seller.email}` : ""}
                        </p>
                        {listing.description ? (
                          <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-slate-500">{listing.description}</p>
                        ) : null}
                        {isRejected && listing.rejectionReason ? (
                          <p className="mt-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-relaxed text-rose-800">
                            <strong>Rejection note:</strong> {listing.rejectionReason}
                          </p>
                        ) : null}
                        {isPending ? (
                          <p className="mt-2.5 rounded-xl bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800 ring-1 ring-amber-200">
                            {listing.rejectionReason
                              ? "Resubmitted after changes — waiting for another review."
                              : "New listing waiting for admin review. Not visible to buyers yet."}
                          </p>
                        ) : null}
                        {isSold ? (
                          <p className="mt-2.5 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500">
                            Sold {listing.soldAt ? timeAgo(listing.soldAt) : "on Bechedaw"} — part of order history, can&apos;t
                            be moderated or removed.
                          </p>
                        ) : null}
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 lg:w-48 lg:shrink-0 lg:flex-col lg:items-stretch lg:border-t-0 lg:border-l lg:pt-0 lg:pl-5">
                      {isPending || isRejected ? (
                        <button
                          type="button"
                          className="btn-primary btn-sm"
                          onClick={() => openDecision(listing, "approve")}
                        >
                          <CheckCircle2 className="h-3.5 w-3.5" /> {isRejected ? "Approve again" : "Approve"}
                        </button>
                      ) : null}
                      {isPending || isApproved ? (
                        <button
                          type="button"
                          className="btn-danger btn-sm"
                          onClick={() => openDecision(listing, "reject")}
                        >
                          <XCircle className="h-3.5 w-3.5" /> {isApproved ? "Unpublish" : "Reject"}
                        </button>
                      ) : null}
                      {isApproved ? (
                        <button
                          type="button"
                          className="btn-secondary btn-sm"
                          onClick={() => toggleFeatured(listing)}
                          disabled={featuringId === listing.id}
                        >
                          {featuringId === listing.id ? (
                            <Spinner className="h-3.5 w-3.5" />
                          ) : (
                            <Star className={listing.isFeatured ? "h-3.5 w-3.5 fill-amber-400 text-amber-500" : "h-3.5 w-3.5"} />
                          )}
                          {listing.isFeatured ? "Unfeature" : "Feature"}
                        </button>
                      ) : null}
                      {isApproved || isSold ? (
                        <Link href={`/listings/${listing.id}`} className="btn-secondary btn-sm">
                          <Eye className="h-3.5 w-3.5" /> View live
                        </Link>
                      ) : null}
                      {!isSold ? (
                        <button
                          type="button"
                          className="btn-ghost btn-sm text-rose-600 hover:bg-rose-50"
                          onClick={() => {
                            setReason("");
                            setRemoveTarget(listing);
                          }}
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </button>
                      ) : null}
                      {isSold ? (
                        <span className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-500">
                          <Pencil className="h-3.5 w-3.5" /> Locked
                        </span>
                      ) : null}
                    </div>
                  </div>
                  <p className="mt-3 border-t border-slate-100 pt-2.5 text-[11px] text-slate-400">
                    Listing ID {listing.id} · Submitted {formatDate(listing.createdAt)}
                    {listing.updatedAt ? ` · Last updated ${formatDate(listing.updatedAt)}` : ""}
                  </p>
                </article>
              );
            })}
          </div>
          <Pagination meta={meta} onPageChange={(next) => setParams({ page: next })} />
        </>
      )}

      {/* Approve / reject dialog */}
      <ConfirmDialog
        open={Boolean(decision)}
        onClose={() => !busy && setDecision(null)}
        onConfirm={submitDecision}
        loading={busy}
        title={
          approving
            ? decision?.listing?.status === "rejected"
              ? "Approve this listing again?"
              : "Approve this listing?"
            : decision?.listing?.status === "approved"
              ? "Unpublish this listing?"
              : "Reject this listing?"
        }
        description={
          approving
            ? "The listing goes live immediately and the seller is notified."
            : decision?.listing?.status === "approved"
              ? "The listing is hidden from buyers until you approve it again. The seller is notified."
              : "The seller sees your note and can edit and resubmit the listing."
        }
        confirmLabel={
          busy
            ? "Saving…"
            : approving
              ? "Yes, approve & publish"
              : decision?.listing?.status === "approved"
                ? "Yes, unpublish listing"
                : "Yes, reject listing"
        }
        tone={approving ? "primary" : "danger"}
      >
        {decision ? (
          <div className="space-y-3">
            <p className="text-sm leading-relaxed text-slate-600">
              <strong className="text-slate-900">{decision.listing.title}</strong> — {formatTaka(decision.listing.price)} by{" "}
              {decision.listing.seller?.name || "Bechedaw Seller"}.
            </p>
            {!approving ? (
              <div>
                <label className="label" htmlFor="listing-reject-reason">
                  {decision.listing.status === "approved" ? "Reason (shown to the seller)" : "Reason for rejection"}
                </label>
                <textarea
                  id="listing-reject-reason"
                  className="textarea"
                  rows={3}
                  maxLength={500}
                  value={reason}
                  onChange={(event) => setReason(event.target.value)}
                  placeholder="e.g. The photos are blurry and don't clearly show the item. Please add sharper, well-lit photos."
                />
                <p className="mt-1 text-xs text-slate-500">{reason.length}/500 characters</p>
              </div>
            ) : null}
          </div>
        ) : null}
      </ConfirmDialog>

      {/* Remove dialog */}
      <ConfirmDialog
        open={Boolean(removeTarget)}
        onClose={() => !busy && setRemoveTarget(null)}
        onConfirm={submitRemove}
        loading={busy}
        title="Remove this listing permanently?"
        description="The listing is soft-deleted, its open unpaid checkout orders are cancelled, and the seller is notified."
        confirmLabel={busy ? "Removing…" : "Yes, remove listing"}
        tone="danger"
      >
        {removeTarget ? (
          <div className="space-y-3">
            <p className="text-sm leading-relaxed text-slate-600">
              <strong className="text-slate-900">{removeTarget.title}</strong> will disappear from Bechedaw and its
              public listing page will stop working. Sold listings can&apos;t be removed.
            </p>
            <div>
              <label className="label" htmlFor="listing-remove-reason">
                Reason <span className="font-normal text-slate-400">(optional, shared with the seller)</span>
              </label>
              <textarea
                id="listing-remove-reason"
                className="textarea"
                rows={2}
                maxLength={500}
                value={reason}
                onChange={(event) => setReason(event.target.value)}
                placeholder="e.g. Prohibited or counterfeit item"
              />
            </div>
          </div>
        ) : null}
      </ConfirmDialog>
    </DashboardShell>
  );
}

export default function AdminListingsPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading listings…" />}>
      <AdminListingsContent />
    </Suspense>
  );
}
