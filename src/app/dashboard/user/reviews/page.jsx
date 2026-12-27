"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { MessageSquareText, Star } from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { ReviewStars } from "@/components/dashboard/OrderBits";
import SafeImage from "@/components/ui/SafeImage";
import { EmptyState, ErrorState, Pagination } from "@/components/ui";
import { api, buildQuery } from "@/lib/api";
import { formatDate } from "@/lib/format";

export default function BuyerReviewsPage() {
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/api/reviews/me${buildQuery({ page, limit: 8 })}`);
      setItems(res.data || []);
      setMeta(res.meta || null);
    } catch (err) {
      setError(err?.message || "Could not load your reviews.");
    } finally {
      setLoading(false);
    }
  }, [page]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  return (
    <DashboardShell
      title="My Reviews"
      description="Reviews you've written for orders you received. You can review each delivered order once."
      actions={
        <Link href="/dashboard/user/orders?status=delivered" className="btn-secondary btn-sm">
          <Star className="h-4 w-4" /> Delivered orders
        </Link>
      }
    >
      {loading ? (
        <div className="grid gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="card space-y-3 p-5">
              <div className="skeleton h-5 w-28" />
              <div className="skeleton h-3 w-full" />
              <div className="skeleton h-3 w-2/3" />
              <div className="skeleton h-14 w-full" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={MessageSquareText}
          title="You haven't written any reviews yet"
          description="Once you receive a delivered order, open it from My Orders and share your experience to help the community."
          action={
            <Link href="/dashboard/user/orders" className="btn-primary">
              View my orders
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 md:grid-cols-2">
            {items.map((review) => (
              <article key={review.id} className="card flex h-full flex-col p-5">
                <div className="flex items-start gap-3.5">
                  <SafeImage
                    src={review.listingImage}
                    alt={review.listingTitle || "Reviewed item"}
                    className="h-15 w-15 shrink-0 rounded-xl object-cover ring-1 ring-slate-200"
                  />
                  <div className="min-w-0 flex-1">
                    <h2 className="line-clamp-2 text-sm font-bold text-slate-900">
                      {review.listingTitle || "Bechedaw item"}
                    </h2>
                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {review.sellerName ? `Sold by ${review.sellerName}` : "Bechedaw purchase"}
                    </p>
                    <Link href={`/listings/${review.listingId}`} className="link mt-1 inline-block text-xs">
                      View listing
                    </Link>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                  <ReviewStars rating={review.rating} className="h-4 w-4" />
                  <span className="text-xs text-slate-500">{formatDate(review.createdAt)}</span>
                </div>
                <p className="mt-2.5 flex-1 text-sm leading-relaxed text-slate-700">{review.comment}</p>
              </article>
            ))}
          </div>
          <Pagination meta={meta} onPageChange={setPage} />
        </>
      )}
    </DashboardShell>
  );
}
