"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { MessageSquareText, ShieldAlert, Star, Trash2 } from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { SearchBox } from "@/components/dashboard/AdminBits";
import { ReviewStars } from "@/components/dashboard/OrderBits";
import { useListParams } from "@/components/dashboard/useListParams";
import SafeImage from "@/components/ui/SafeImage";
import { ConfirmDialog, EmptyState, ErrorState, PageLoader, Pagination } from "@/components/ui";
import { api, buildQuery } from "@/lib/api";
import { formatDate, formatNumber, orderCode } from "@/lib/format";

const RATING_OPTIONS = [
  { value: "", label: "All ratings" },
  { value: "5", label: "5 stars" },
  { value: "4", label: "4 stars" },
  { value: "3", label: "3 stars" },
  { value: "2", label: "2 stars" },
  { value: "1", label: "1 star" },
];

function AdminReviewsContent() {
  const { searchParams, setParams } = useListParams();
  const rating = searchParams.get("rating") || "";
  const search = searchParams.get("search") || "";
  const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = buildQuery({ rating, search, page, limit: 8 });
      const res = await api.get(`/api/admin/reviews${qs}`);
      setItems(res.data || []);
      setMeta(res.meta || null);
    } catch (err) {
      setError(err?.message || "Could not load reviews.");
    } finally {
      setLoading(false);
    }
  }, [rating, search, page]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  const onSearch = useCallback((term) => setParams({ search: term, page: "" }), [setParams]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/admin/reviews/${deleteTarget.id}`);
      toast.success("Review deleted. The listing and seller rating will update.");
      setDeleteTarget(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast.error(err?.message || "Could not delete this review.");
      setDeleteTarget(null);
      setReloadKey((key) => key + 1);
    } finally {
      setDeleting(false);
    }
  };

  const summary = meta?.summary || { average: 0, count: 0 };
  const hasFilters = Boolean(search || rating);

  return (
    <DashboardShell
      title="Reviews"
      description="Moderate buyer reviews. Delete spam, abuse or fake feedback to keep Bechedaw trustworthy."
    >
      {/* Summary + filters */}
      <div className="mb-5 grid gap-4 lg:grid-cols-12 lg:items-stretch">
        <div className="card flex items-center gap-4 p-5 lg:col-span-4">
          <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-200">
            <Star className="h-6 w-6 fill-amber-400 text-amber-400" />
          </span>
          <div>
            <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Marketplace rating</p>
            {loading ? (
              <div className="skeleton mt-1 h-7 w-24" />
            ) : (
              <p className="mt-0.5 flex items-center gap-2 text-2xl font-extrabold tracking-tight text-slate-900">
                {summary.count ? `${summary.average} / 5` : "—"}
                {summary.count ? <ReviewStars rating={summary.average} className="h-4 w-4" /> : null}
              </p>
            )}
            <p className="mt-0.5 text-xs text-slate-500">
              Across {formatNumber(summary.count)} review{summary.count === 1 ? "" : "s"}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center lg:col-span-8 lg:justify-end">
          <div className="w-full sm:max-w-xs">
            <SearchBox value={search} onSearch={onSearch} placeholder="Search review, reviewer, seller or item…" />
          </div>
          <select
            className="select w-full sm:w-40"
            value={rating}
            onChange={(event) => setParams({ rating: event.target.value, page: "" })}
            aria-label="Filter by star rating"
          >
            {RATING_OPTIONS.map((option) => (
              <option key={option.value || "all"} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
          {hasFilters ? (
            <button
              type="button"
              className="btn-ghost btn-sm shrink-0 text-slate-500"
              onClick={() => setParams({ rating: "", search: "", page: "" })}
            >
              Clear filters
            </button>
          ) : null}
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="card space-y-4 p-5">
              <div className="flex items-center gap-3">
                <div className="skeleton h-10 w-10 rounded-full" />
                <div className="space-y-2">
                  <div className="skeleton h-3.5 w-32" />
                  <div className="skeleton h-3 w-20" />
                </div>
              </div>
              <div className="skeleton h-3 w-full" />
              <div className="skeleton h-3 w-2/3" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={MessageSquareText}
          title={hasFilters ? "No reviews match these filters" : "No reviews yet"}
          description={
            hasFilters
              ? "Try a different rating filter or search term."
              : "Buyers can review delivered, paid orders. Genuine reviews will show up here for moderation."
          }
          action={
            hasFilters ? (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setParams({ rating: "", search: "", page: "" })}
              >
                Clear filters
              </button>
            ) : null
          }
        />
      ) : (
        <>
          <div className="space-y-4">
            {items.map((review) => (
              <article key={review.id} className="card p-5 sm:p-6">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3.5">
                    <SafeImage
                      src={review.reviewerImage}
                      fallback="/avatar.svg"
                      alt={review.reviewerName}
                      className="h-11 w-11 shrink-0 rounded-full object-cover ring-1 ring-slate-200"
                    />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-bold text-slate-900">{review.reviewerName || "Bechedaw buyer"}</p>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <ReviewStars rating={review.rating} className="h-4 w-4" />
                        <span className="text-xs text-slate-500">{formatDate(review.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    {review.orderId ? (
                      <Link href={`/dashboard/admin/orders/${review.orderId}`} className="btn-secondary btn-sm">
                        Order #{orderCode(review.orderId)}
                      </Link>
                    ) : null}
                    <button
                      type="button"
                      className="btn-ghost btn-sm text-rose-600 hover:bg-rose-50"
                      onClick={() => setDeleteTarget(review)}
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Delete
                    </button>
                  </div>
                </div>

                <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-3.5 text-sm leading-relaxed whitespace-pre-line text-slate-700">
                  {review.comment}
                </p>

                <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                  <span className="flex min-w-0 items-center gap-2">
                    <SafeImage
                      src={review.listingImage}
                      alt={review.listingTitle || "Reviewed item"}
                      className="h-9 w-9 shrink-0 rounded-lg object-cover ring-1 ring-slate-200"
                    />
                    <span className="min-w-0">
                      <span className="block max-w-[260px] truncate font-semibold text-slate-700">
                        {review.listingTitle || "Bechedaw item"}
                      </span>
                      {review.sellerName ? (
                        <span className="block truncate">Sold by {review.sellerName}</span>
                      ) : null}
                    </span>
                  </span>
                  {review.listingId ? (
                    <Link href={`/listings/${review.listingId}`} className="link ml-auto text-xs" target="_blank">
                      View listing
                    </Link>
                  ) : null}
                </div>
              </article>
            ))}
          </div>
          <Pagination meta={meta} onPageChange={(next) => setParams({ page: next })} />
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete this review?"
        description="The review is removed permanently from the listing page, seller profile and buyer's review history."
        confirmLabel={deleting ? "Deleting…" : "Yes, delete review"}
        tone="danger"
      >
        {deleteTarget ? (
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-sm text-slate-700">
              <ReviewStars rating={deleteTarget.rating} />
              <span className="font-semibold">{deleteTarget.reviewerName}</span>
              <span className="text-xs text-slate-500">on {deleteTarget.listingTitle || "a Bechedaw item"}</span>
            </div>
            <p className="rounded-xl bg-slate-50 px-3.5 py-3 text-sm leading-relaxed text-slate-600">
              &ldquo;{deleteTarget.comment}&rdquo;
            </p>
            <p className="flex items-start gap-2 text-xs text-slate-500">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
              Only delete reviews that are spam, abusive, or violate Bechedaw guidelines. Honest negative reviews should
              stay.
            </p>
          </div>
        ) : null}
      </ConfirmDialog>
    </DashboardShell>
  );
}

export default function AdminReviewsPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading reviews…" />}>
      <AdminReviewsContent />
    </Suspense>
  );
}
