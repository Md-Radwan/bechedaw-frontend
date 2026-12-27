"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { ArrowRight, Heart, MapPin, Search, Trash2 } from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import SafeImage from "@/components/ui/SafeImage";
import { Badge, EmptyState, ErrorState, Spinner } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import {
  CONDITION_LABELS,
  CONDITION_TONES,
  LISTING_STATUS_LABELS,
  cn,
  formatDate,
  formatTaka,
  listingStatusTone,
} from "@/lib/format";

export default function WishlistPage() {
  const { refresh } = useAuth();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/api/wishlist");
      setItems(res.data || []);
    } catch (err) {
      setError(err?.message || "Could not load your wishlist.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  const removeItem = async (item) => {
    setBusyId(item.listingId);
    try {
      await api.delete(`/api/wishlist/${item.listingId}`);
      setItems((prev) => prev.filter((row) => row.listingId !== item.listingId));
      toast.success("Removed from your wishlist.");
      refresh();
    } catch (err) {
      toast.error(err?.message || "Could not remove this item from your wishlist.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <DashboardShell
      title="Wishlist"
      description="Items you've saved for later. We'll show you here if they're still available."
      actions={
        <Link href="/listings" className="btn-primary btn-sm">
          <Search className="h-4 w-4" /> Find more items
        </Link>
      }
    >
      {loading ? (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="card overflow-hidden">
              <div className="skeleton aspect-[4/3] rounded-none" />
              <div className="space-y-3 p-4">
                <div className="skeleton h-4 w-3/4" />
                <div className="skeleton h-3 w-1/2" />
                <div className="skeleton h-6 w-1/3" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Heart}
          title="Your wishlist is empty"
          description="Tap the heart on any listing to save it here and keep track of items you love."
          action={
            <Link href="/listings" className="btn-primary">
              Browse listings <ArrowRight className="h-4 w-4" />
            </Link>
          }
        />
      ) : (
        <>
          <p className="mb-5 text-sm font-medium text-slate-600">
            {items.length} saved item{items.length === 1 ? "" : "s"}
          </p>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {items.map((item) => {
              const available = item.isAvailable;
              return (
                <article key={item.listingId} className="card group flex flex-col overflow-hidden">
                  <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                    {available ? (
                      <Link href={`/listings/${item.listingId}`} aria-label={item.title}>
                        <SafeImage
                          src={item.images?.[0]}
                          alt={item.title}
                          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      </Link>
                    ) : (
                      <SafeImage
                        src={item.images?.[0]}
                        alt={item.title}
                        className="h-full w-full object-cover opacity-60 grayscale"
                      />
                    )}
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <span className={cn("badge bg-white/95 shadow-sm backdrop-blur", CONDITION_TONES[item.condition])}>
                        {CONDITION_LABELS[item.condition] || item.condition}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeItem(item)}
                      disabled={busyId === item.listingId}
                      aria-label={`Remove ${item.title} from wishlist`}
                      className="absolute top-3 right-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-rose-500 shadow-sm ring-1 ring-rose-200 backdrop-blur transition hover:scale-105 hover:bg-rose-50 disabled:opacity-60"
                    >
                      {busyId === item.listingId ? <Spinner className="h-4 w-4" /> : <Trash2 className="h-4 w-4" />}
                    </button>
                  </div>

                  <div className="flex flex-1 flex-col p-4">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-brand-700">{item.category?.name || "Uncategorised"}</span>
                      {available ? (
                        <span className="shrink-0 text-slate-500">Saved {formatDate(item.addedAt)}</span>
                      ) : (
                        <Badge tone={listingStatusTone(item.status)}>
                          {LISTING_STATUS_LABELS[item.status] || item.status || "Unavailable"}
                        </Badge>
                      )}
                    </div>
                    <h2 className="mt-1.5 line-clamp-2 text-base leading-snug font-semibold text-slate-900">
                      {available ? (
                        <Link href={`/listings/${item.listingId}`} className="hover:text-brand-700">
                          {item.title}
                        </Link>
                      ) : (
                        item.title
                      )}
                    </h2>
                    <p className="mt-2 flex items-center gap-1 text-xs text-slate-500">
                      <MapPin className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{item.location || "Bangladesh"}</span>
                      {item.sellerName ? <span className="ml-auto truncate">by {item.sellerName}</span> : null}
                    </p>
                    <div className="mt-3.5 flex items-center justify-between gap-2 border-t border-slate-100 pt-3.5">
                      <p className="text-xl font-extrabold tracking-tight text-slate-900">{formatTaka(item.price)}</p>
                      {available ? (
                        <Link href={`/listings/${item.listingId}`} className="btn-primary btn-sm">
                          View item
                        </Link>
                      ) : (
                        <span className="text-xs font-medium text-slate-500">No longer available</span>
                      )}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}
    </DashboardShell>
  );
}
