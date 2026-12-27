"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Layers, Tag } from "lucide-react";
import { EmptyState, ErrorState } from "@/components/ui";
import { categoryIcon } from "@/lib/categoryIcons";
import { api } from "@/lib/api";

export default function CategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      setError(null);
      try {
        const res = await api.get("/api/categories", { auth: false });
        if (!cancelled) setCategories(res.data || []);
      } catch (err) {
        if (!cancelled) setError(err?.message || "Could not load categories.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  return (
    <div>
      <section className="relative overflow-hidden bg-gradient-to-br from-brand-950 via-brand-900 to-brand-800 text-white">
        <div className="absolute inset-0 bg-grid opacity-50" aria-hidden="true" />
        <div className="container-page relative py-14 sm:py-20">
          <nav className="text-xs font-medium text-brand-200/80" aria-label="Breadcrumb">
            <Link href="/" className="hover:text-white">Home</Link> <span className="mx-1.5">/</span> Categories
          </nav>
          <span className="mt-5 inline-flex items-center gap-2 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-brand-100 ring-1 ring-white/20">
            <Layers className="h-3.5 w-3.5" /> Explore the marketplace
          </span>
          <h1 className="mt-4 max-w-2xl text-3xl font-extrabold tracking-tight sm:text-5xl">Browse by category</h1>
          <p className="mt-4 max-w-2xl text-brand-100/90">
            Whatever you&apos;re looking for, start with a category. Each one shows real, admin-approved listings from
            verified sellers across Bangladesh.
          </p>
        </div>
      </section>

      <section className="container-page py-12 sm:py-16">
        {loading ? (
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <div key={index} className="card flex items-start gap-4 p-6">
                <div className="skeleton h-12 w-12 rounded-2xl" />
                <div className="flex-1 space-y-2.5">
                  <div className="skeleton h-4 w-1/2" />
                  <div className="skeleton h-3 w-full" />
                  <div className="skeleton h-3 w-2/3" />
                </div>
              </div>
            ))}
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
        ) : categories.length === 0 ? (
          <EmptyState
            icon={Tag}
            title="No categories yet"
            description="Categories will appear here as soon as the Bechedaw team publishes them."
            action={<Link href="/listings" className="btn-primary">Browse all listings</Link>}
          />
        ) : (
          <>
            <p className="mb-6 text-sm font-medium text-slate-600">
              {categories.length} categor{categories.length === 1 ? "y" : "ies"} ·{" "}
              {categories.reduce((sum, cat) => sum + (cat.listingCount || 0), 0)} live listings
            </p>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {categories.map((category) => {
                const Icon = categoryIcon(category.name);
                return (
                  <Link
                    key={category.id}
                    href={`/listings?category=${category.id}`}
                    className="card group flex flex-col p-6 transition hover:-translate-y-1 hover:border-brand-300 hover:shadow-[var(--shadow-soft)]"
                  >
                    <div className="flex items-start justify-between gap-4">
                      <span className="flex h-13 w-13 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100 transition group-hover:bg-brand-600 group-hover:text-white">
                        <Icon className="h-6 w-6" />
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
                        {category.listingCount} live listing{category.listingCount === 1 ? "" : "s"}
                      </span>
                    </div>
                    <h2 className="mt-5 text-lg font-bold text-slate-900 group-hover:text-brand-700">{category.name}</h2>
                    <p className="mt-1.5 flex-1 text-sm leading-relaxed text-slate-600">
                      {category.description || `Discover ${category.name.toLowerCase()} listings from the Bechedaw community.`}
                    </p>
                    <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-brand-700">
                      Browse {category.name} <ArrowRight className="h-4 w-4 transition group-hover:translate-x-1" />
                    </span>
                  </Link>
                );
              })}
            </div>
          </>
        )}
      </section>
    </div>
  );
}
