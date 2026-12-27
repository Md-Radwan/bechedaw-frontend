"use client";

import { Suspense, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { Filter, RotateCcw, Search, SlidersHorizontal, X } from "lucide-react";
import ListingCard, { ListingCardSkeleton } from "@/components/listings/ListingCard";
import { EmptyState, ErrorState, PageLoader, Pagination } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { api, buildQuery } from "@/lib/api";
import { CONDITION_LABELS } from "@/lib/format";

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
  { value: "popular", label: "Most viewed" },
];

const LIMIT = 12;

const EMPTY_FILTERS = {
  search: "",
  category: "",
  condition: "",
  minPrice: "",
  maxPrice: "",
  location: "",
  sort: "newest",
  page: 1,
};

function filtersFromParams(params) {
  return {
    search: params.get("search") || "",
    category: params.get("category") || "",
    condition: params.get("condition") || "",
    minPrice: params.get("minPrice") || "",
    maxPrice: params.get("maxPrice") || "",
    location: params.get("location") || "",
    sort: params.get("sort") || "newest",
    page: Math.max(1, Number.parseInt(params.get("page") || "1", 10) || 1),
  };
}

function filtersToQuery(filters) {
  const params = new URLSearchParams();
  if (filters.search.trim()) params.set("search", filters.search.trim());
  if (filters.category) params.set("category", filters.category);
  if (filters.condition) params.set("condition", filters.condition);
  if (filters.minPrice.trim()) params.set("minPrice", filters.minPrice.trim());
  if (filters.maxPrice.trim()) params.set("maxPrice", filters.maxPrice.trim());
  if (filters.location.trim()) params.set("location", filters.location.trim());
  if (filters.sort && filters.sort !== "newest") params.set("sort", filters.sort);
  if (filters.page > 1) params.set("page", String(filters.page));
  return params.toString();
}

function BrowseListingsContent() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlKey = searchParams.toString();
  const { isAuthenticated, loading: authLoading } = useAuth();

  const [filters, setFilters] = useState(() => filtersFromParams(searchParams));
  const lastWrittenRef = useRef(urlKey);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const [categories, setCategories] = useState([]);
  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [wishlistIds, setWishlistIds] = useState([]);
  const [wishBusy, setWishBusy] = useState(null);

  // External URL changes (back/forward, links from nav/home) become the new filter state.
  useEffect(() => {
    if (urlKey === lastWrittenRef.current) return;
    lastWrittenRef.current = urlKey;
    setFilters(filtersFromParams(new URLSearchParams(urlKey)));
  }, [urlKey]);

  // Filter state is mirrored into the URL so searches, filters and pages are shareable/refresh-safe.
  useEffect(() => {
    const qs = filtersToQuery(filters);
    if (qs === lastWrittenRef.current) return undefined;
    const timer = setTimeout(() => {
      lastWrittenRef.current = qs;
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
    }, 300);
    return () => clearTimeout(timer);
  }, [filters, pathname, router]);

  const patchFilters = useCallback((patch, { resetPage = true } = {}) => {
    setFilters((prev) => ({ ...prev, ...patch, ...(resetPage ? { page: 1 } : {}) }));
  }, []);

  useEffect(() => {
    let cancelled = false;
    api
      .get("/api/categories", { auth: false })
      .then((res) => !cancelled && setCategories(res.data || []))
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      setWishlistIds([]);
      return;
    }
    api
      .get("/api/wishlist/ids")
      .then((res) => setWishlistIds(res.data || []))
      .catch(() => {});
  }, [isAuthenticated, authLoading]);

  const apiQuery = useMemo(
    () =>
      buildQuery({
        search: filters.search.trim(),
        category: filters.category,
        condition: filters.condition,
        minPrice: filters.minPrice.trim(),
        maxPrice: filters.maxPrice.trim(),
        location: filters.location.trim(),
        sort: filters.sort,
        page: filters.page,
        limit: LIMIT,
      }),
    [filters],
  );

  useEffect(() => {
    const controller = new AbortController();
    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get(`/api/listings${apiQuery}`, { auth: false, signal: controller.signal });
        setItems(res.data || []);
        setMeta(res.meta || null);
      } catch (err) {
        if (err?.name === "AbortError") return;
        setError(err?.message || "Could not load listings.");
        setItems([]);
        setMeta(null);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    run();
    return () => controller.abort();
  }, [apiQuery, reloadKey]);

  const onToggleWishlist = async (listing) => {
    if (!isAuthenticated) {
      toast.error("Please log in to save items to your wishlist.");
      router.push(`/login?next=${encodeURIComponent(pathname + (urlKey ? `?${urlKey}` : ""))}`);
      return;
    }
    const saved = wishlistIds.includes(listing.id);
    setWishBusy(listing.id);
    try {
      if (saved) {
        await api.delete(`/api/wishlist/${listing.id}`);
        setWishlistIds((prev) => prev.filter((id) => id !== listing.id));
        toast.success("Removed from wishlist.");
      } else {
        await api.post(`/api/wishlist/${listing.id}`, {});
        setWishlistIds((prev) => [...prev, listing.id]);
        toast.success("Saved to your wishlist.");
      }
    } catch (err) {
      toast.error(err?.message || "Could not update wishlist.");
    } finally {
      setWishBusy(null);
    }
  };

  const activeFilters = useMemo(() => {
    const chips = [];
    if (filters.search.trim()) chips.push({ key: "search", label: `“${filters.search.trim()}”` });
    if (filters.category) {
      const match = categories.find((c) => c.id === filters.category);
      chips.push({ key: "category", label: match?.name || "Category" });
    }
    if (filters.condition) chips.push({ key: "condition", label: CONDITION_LABELS[filters.condition] || filters.condition });
    if (filters.minPrice.trim()) chips.push({ key: "minPrice", label: `Min ৳${filters.minPrice.trim()}` });
    if (filters.maxPrice.trim()) chips.push({ key: "maxPrice", label: `Max ৳${filters.maxPrice.trim()}` });
    if (filters.location.trim()) chips.push({ key: "location", label: `Near ${filters.location.trim()}` });
    return chips;
  }, [filters, categories]);

  const clearAll = () => setFilters({ ...EMPTY_FILTERS });

  const clearOne = (key) => patchFilters({ [key]: key === "sort" ? "newest" : "" });

  const total = meta?.total ?? 0;

  const filtersPanel = (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <h2 className="flex items-center gap-2 text-sm font-bold tracking-wide text-slate-900 uppercase">
          <SlidersHorizontal className="h-4 w-4 text-brand-600" /> Refine results
        </h2>
        {activeFilters.length > 0 ? (
          <button type="button" onClick={clearAll} className="inline-flex items-center gap-1 text-xs font-semibold text-brand-700 hover:underline">
            <RotateCcw className="h-3.5 w-3.5" /> Clear all
          </button>
        ) : null}
      </div>

      <div>
        <label className="label" htmlFor="filter-search">Keyword</label>
        <div className="relative">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id="filter-search"
            type="search"
            value={filters.search}
            onChange={(event) => patchFilters({ search: event.target.value })}
            placeholder="Title or description"
            className="input pl-9"
            maxLength={100}
          />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="filter-category">Category</label>
        <select
          id="filter-category"
          value={filters.category}
          onChange={(event) => patchFilters({ category: event.target.value })}
          className="select"
        >
          <option value="">All categories</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.id}>
              {cat.name} ({cat.listingCount})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="label" htmlFor="filter-condition">Condition</label>
        <select
          id="filter-condition"
          value={filters.condition}
          onChange={(event) => patchFilters({ condition: event.target.value })}
          className="select"
        >
          <option value="">Any condition</option>
          {Object.entries(CONDITION_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
      </div>

      <div>
        <span className="label">Price range (৳)</span>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            inputMode="numeric"
            value={filters.minPrice}
            onChange={(event) => patchFilters({ minPrice: event.target.value })}
            placeholder="Min"
            aria-label="Minimum price"
            className="input"
          />
          <input
            type="number"
            min="0"
            inputMode="numeric"
            value={filters.maxPrice}
            onChange={(event) => patchFilters({ maxPrice: event.target.value })}
            placeholder="Max"
            aria-label="Maximum price"
            className="input"
          />
        </div>
      </div>

      <div>
        <label className="label" htmlFor="filter-location">Location</label>
        <input
          id="filter-location"
          type="text"
          value={filters.location}
          onChange={(event) => patchFilters({ location: event.target.value })}
          placeholder="e.g. Dhaka, Sylhet"
          className="input"
          maxLength={80}
        />
      </div>

      <div>
        <label className="label" htmlFor="filter-sort">Sort by</label>
        <select
          id="filter-sort"
          value={filters.sort}
          onChange={(event) => patchFilters({ sort: event.target.value }, { resetPage: false })}
          className="select"
        >
          {SORT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>{option.label}</option>
          ))}
        </select>
      </div>

      <button type="button" className="btn-secondary w-full lg:hidden" onClick={() => setFiltersOpen(false)}>
        Show {total} result{total === 1 ? "" : "s"}
      </button>
    </div>
  );

  return (
    <div className="bg-slate-50/60">
      <div className="border-b border-slate-200 bg-white">
        <div className="container-page py-8 sm:py-10">
          <nav className="text-xs font-medium text-slate-500" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-brand-700">Home</Link> <span className="mx-1.5">/</span> Browse Listings
          </nav>
          <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Browse Listings</h1>
          <p className="mt-2 max-w-2xl text-slate-600">
            Every item here is approved by our moderation team. Use the filters to search by keyword, category,
            price, condition and location.
          </p>
        </div>
      </div>

      <div className="container-page py-8">
        <div className="grid gap-8 lg:grid-cols-[280px_1fr]">
          <aside className="lg:sticky lg:top-24 lg:h-fit">
            <button
              type="button"
              onClick={() => setFiltersOpen((open) => !open)}
              className="btn-secondary mb-4 w-full lg:hidden"
              aria-expanded={filtersOpen}
            >
              <Filter className="h-4 w-4" /> {filtersOpen ? "Hide filters" : "Show filters"}
            </button>
            <div className={`${filtersOpen ? "block" : "hidden"} card p-5 lg:block`}>{filtersPanel}</div>
          </aside>

          <section aria-label="Listings">
            <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm font-medium text-slate-600">
                {loading && items.length === 0 ? (
                  "Searching listings…"
                ) : (
                  <>
                    Showing <span className="font-bold text-slate-900">{items.length}</span> of{" "}
                    <span className="font-bold text-slate-900">{total}</span> listing{total === 1 ? "" : "s"}
                    {filters.search.trim() ? <> for “{filters.search.trim()}”</> : null}
                  </>
                )}
              </p>
              {activeFilters.length > 0 ? (
                <div className="flex flex-wrap items-center gap-1.5">
                  {activeFilters.map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={() => clearOne(chip.key)}
                      className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2.5 py-1 text-xs font-semibold text-brand-800 ring-1 ring-brand-200 transition hover:bg-brand-100"
                    >
                      {chip.label} <X className="h-3 w-3" />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            {loading ? (
              <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {Array.from({ length: 6 }).map((_, index) => (
                  <ListingCardSkeleton key={index} />
                ))}
              </div>
            ) : error ? (
              <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
            ) : items.length === 0 ? (
              <EmptyState
                icon={Search}
                title="No listings matched your search"
                description="Try removing a filter, widening your price range or searching for a different keyword."
                action={
                  activeFilters.length > 0 ? (
                    <button type="button" className="btn-primary" onClick={clearAll}>
                      <RotateCcw className="h-4 w-4" /> Clear all filters
                    </button>
                  ) : (
                    <Link href="/" className="btn-primary">Back to home</Link>
                  )
                }
              />
            ) : (
              <>
                <div className={`grid gap-5 transition-opacity sm:grid-cols-2 xl:grid-cols-3 ${loading ? "opacity-60" : "opacity-100"}`}>
                  {items.map((listing) => (
                    <ListingCard
                      key={listing.id}
                      listing={listing}
                      wishlisted={wishlistIds.includes(listing.id)}
                      onToggleWishlist={onToggleWishlist}
                    />
                  ))}
                </div>
                <Pagination
                  meta={meta}
                  onPageChange={(nextPage) => {
                    patchFilters({ page: nextPage }, { resetPage: false });
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                />
              </>
            )}
          </section>
        </div>
      </div>
      <span className="sr-only" aria-live="polite">{wishBusy ? "Updating wishlist" : ""}</span>
    </div>
  );
}

export default function BrowseListingsPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading listings…" />}>
      <BrowseListingsContent />
    </Suspense>
  );
}
