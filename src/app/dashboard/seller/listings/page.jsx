"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { Eye, PackagePlus, Pencil, Plus, Search, Trash2 } from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { FilterTabs, ListingStatusBadge } from "@/components/dashboard/OrderBits";
import SafeImage from "@/components/ui/SafeImage";
import { ConfirmDialog, EmptyState, ErrorState, PageLoader, Pagination, Spinner } from "@/components/ui";
import { api, buildQuery } from "@/lib/api";
import {
  CONDITION_LABELS,
  LISTING_STATUS_LABELS,
  formatDate,
  formatNumber,
  formatTaka,
  timeAgo,
} from "@/lib/format";

const STATUS_TABS = [
  { value: "all", label: "All listings" },
  { value: "approved", label: LISTING_STATUS_LABELS.approved },
  { value: "pending", label: LISTING_STATUS_LABELS.pending },
  { value: "rejected", label: LISTING_STATUS_LABELS.rejected },
  { value: "sold", label: LISTING_STATUS_LABELS.sold },
];

function SellerListingsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const status = searchParams.get("status") || "all";
  const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);
  const urlSearch = searchParams.get("search") || "";

  const [search, setSearch] = useState(urlSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(urlSearch);
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const lastUrlSearch = useRef(urlSearch);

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

  // Keep input in sync when URL search changes externally (back button / reset).
  useEffect(() => {
    if (urlSearch !== lastUrlSearch.current) {
      lastUrlSearch.current = urlSearch;
      setSearch(urlSearch);
      setDebouncedSearch(urlSearch);
    }
  }, [urlSearch]);

  // Debounce free-text search into the URL.
  useEffect(() => {
    if (search === urlSearch) return undefined;
    const timer = setTimeout(() => {
      lastUrlSearch.current = search.trim();
      setDebouncedSearch(search.trim());
      setParams({ search: search.trim(), page: "" });
    }, 400);
    return () => clearTimeout(timer);
  }, [search, urlSearch, setParams]);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const qs = buildQuery({ status, search: debouncedSearch, page, limit: 8 });
        const res = await api.get(`/api/seller/listings${qs}`);
        if (cancelled) return;
        setItems(res.data || []);
        setMeta(res.meta || null);
      } catch (err) {
        if (cancelled) return;
        setError(err?.message || "Could not load your listings.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [status, debouncedSearch, page, reloadKey]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await api.delete(`/api/seller/listings/${deleteTarget.id}`);
      toast.success(`"${deleteTarget.title}" was deleted.`);
      setDeleteTarget(null);
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast.error(err?.message || "Could not delete this listing.");
      setDeleteTarget(null);
      setReloadKey((key) => key + 1);
    } finally {
      setDeleting(false);
    }
  };

  const statusCounts = meta?.statusCounts || {};

  return (
    <DashboardShell
      title="My Listings"
      description="Create and manage the items you're selling. New and edited listings go through admin review before going live."
      actions={
        <Link href="/dashboard/seller/listings/create" className="btn-primary btn-sm">
          <Plus className="h-4 w-4" /> Create listing
        </Link>
      }
    >
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <FilterTabs
          options={STATUS_TABS}
          value={status}
          counts={statusCounts}
          onChange={(value) => setParams({ status: value, page: "" })}
        />
        <div className="relative w-full lg:max-w-xs">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search your listings…"
            aria-label="Search your listings"
            className="input pl-10"
            maxLength={100}
          />
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <div key={index} className="card flex items-center gap-4 p-4">
              <div className="skeleton h-20 w-24 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-2/5" />
                <div className="skeleton h-3 w-1/4" />
              </div>
              <div className="skeleton hidden h-8 w-28 sm:block" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={PackagePlus}
          title={
            debouncedSearch
              ? "No listings match your search"
              : status === "all"
                ? "You haven't created any listings yet"
                : `No ${LISTING_STATUS_LABELS[status]?.toLowerCase() || status} listings`
          }
          description={
            debouncedSearch || status !== "all"
              ? "Try clearing the search or choosing a different status filter."
              : "List your first item — it takes just a couple of minutes and goes live after a quick review."
          }
          action={
            debouncedSearch || status !== "all" ? (
              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setSearch("");
                  setParams({ status: "all", search: "", page: "" });
                }}
              >
                Clear filters
              </button>
            ) : (
              <Link href="/dashboard/seller/listings/create" className="btn-primary">
                <Plus className="h-4 w-4" /> Create listing
              </Link>
            )
          }
        />
      ) : (
        <>
          <div className="space-y-3">
            {items.map((listing) => {
              const isSold = listing.status === "sold";
              return (
                <article key={listing.id} className="card p-4 transition hover:border-brand-200">
                  <div className="flex flex-col gap-4 lg:flex-row lg:items-center">
                    <div className="flex min-w-0 flex-1 items-start gap-4">
                      <SafeImage
                        src={listing.images?.[0]}
                        alt={listing.title}
                        className="h-20 w-24 shrink-0 rounded-xl object-cover ring-1 ring-slate-200 sm:h-22 sm:w-28"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <ListingStatusBadge status={listing.status} />
                          {listing.isFeatured ? (
                            <span className="badge bg-amber-50 text-amber-800 ring-amber-200">★ Featured</span>
                          ) : null}
                          <span className="text-xs text-slate-400">Listed {formatDate(listing.createdAt)}</span>
                        </div>
                        <h2 className="mt-1.5 line-clamp-2 text-base leading-snug font-bold text-slate-900">{listing.title}</h2>
                        <p className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                          <span className="font-bold text-slate-800">{formatTaka(listing.price)}</span>
                          <span>{listing.category?.name || "Uncategorised"}</span>
                          <span>{CONDITION_LABELS[listing.condition] || listing.condition}</span>
                          <span className="inline-flex items-center gap-1">
                            <Eye className="h-3.5 w-3.5" /> {formatNumber(listing.views)} views
                          </span>
                        </p>
                        {listing.status === "rejected" && listing.rejectionReason ? (
                          <p className="mt-2.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs leading-relaxed text-rose-800">
                            <strong>Not approved:</strong> {listing.rejectionReason} — edit the listing and resubmit for review.
                          </p>
                        ) : null}
                        {listing.status === "pending" ? (
                          <p className="mt-2.5 rounded-xl bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-800 ring-1 ring-amber-200">
                            Waiting for admin review. Pending listings aren&apos;t publicly visible yet.
                          </p>
                        ) : null}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3 lg:shrink-0 lg:flex-col lg:items-stretch lg:border-t-0 lg:border-l lg:pt-0 lg:pl-4">
                      {!isSold ? (
                        <Link href={`/dashboard/seller/listings/${listing.id}/edit`} className="btn-secondary btn-sm">
                          <Pencil className="h-3.5 w-3.5" /> Edit
                        </Link>
                      ) : null}
                      <Link href={`/listings/${listing.id}`} className="btn-secondary btn-sm">
                        <Eye className="h-3.5 w-3.5" /> View
                      </Link>
                      {!isSold ? (
                        <button
                          type="button"
                          className="btn-ghost btn-sm text-rose-600 hover:bg-rose-50"
                          onClick={() => setDeleteTarget(listing)}
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Delete
                        </button>
                      ) : null}
                    </div>
                  </div>
                  {isSold ? (
                    <p className="mt-3 border-t border-slate-100 pt-3 text-xs text-slate-500">
                      Sold {listing.soldAt ? timeAgo(listing.soldAt) : "on Bechedaw"} — sold listings are kept for order history and can&apos;t be edited or deleted.
                    </p>
                  ) : null}
                </article>
              );
            })}
          </div>
          <Pagination meta={meta} onPageChange={(next) => setParams({ page: next })} />
        </>
      )}

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete this listing?"
        description="The listing will be removed from Bechedaw and won't be visible to buyers."
        confirmLabel={deleting ? "Deleting…" : "Delete listing"}
        tone="danger"
      >
        {deleteTarget ? (
          <p className="text-sm leading-relaxed text-slate-600">
            <strong className="text-slate-900">{deleteTarget.title}</strong> ({formatTaka(deleteTarget.price)}) will be
            soft-deleted. Listings with an open checkout or that are already sold can&apos;t be deleted.
          </p>
        ) : null}
      </ConfirmDialog>
    </DashboardShell>
  );
}

export default function SellerListingsPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading your listings…" />}>
      <SellerListingsContent />
    </Suspense>
  );
}
