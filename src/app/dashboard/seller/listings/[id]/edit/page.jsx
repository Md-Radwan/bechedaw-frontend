"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { ArrowLeft, Info } from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import ListingForm from "@/components/dashboard/ListingForm";
import { ListingStatusBadge } from "@/components/dashboard/OrderBits";
import { EmptyState, ErrorState, PageLoader } from "@/components/ui";
import { api } from "@/lib/api";
import { formatDate } from "@/lib/format";

export default function EditListingPage() {
  const params = useParams();
  const listingId = params?.id;
  const router = useRouter();

  const [listing, setListing] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const res = await api.get(`/api/seller/listings/${listingId}`);
      setListing(res.data || null);
    } catch (err) {
      if (err?.status === 404) setNotFound(true);
      else setError(err?.message || "Could not load this listing.");
    } finally {
      setLoading(false);
    }
  }, [listingId]);

  useEffect(() => {
    if (!listingId) return;
    load();
  }, [listingId, load, reloadKey]);

  const onSubmit = async (payload) => {
    await api.patch(`/api/seller/listings/${listingId}`, payload);
    toast.success("Listing updated and sent for admin review.");
    router.push("/dashboard/seller/listings?status=pending");
  };

  if (loading) {
    return (
      <DashboardShell title="Edit Listing">
        <PageLoader label="Loading listing…" />
      </DashboardShell>
    );
  }

  if (notFound) {
    return (
      <DashboardShell title="Edit Listing">
        <EmptyState
          icon={Info}
          title="Listing not found"
          description="This listing doesn't exist, was deleted, or belongs to another seller."
          action={
            <Link href="/dashboard/seller/listings" className="btn-primary">
              <ArrowLeft className="h-4 w-4" /> Back to my listings
            </Link>
          }
        />
      </DashboardShell>
    );
  }

  if (error || !listing) {
    return (
      <DashboardShell title="Edit Listing">
        <ErrorState message={error || "Could not load this listing."} onRetry={() => setReloadKey((key) => key + 1)} />
      </DashboardShell>
    );
  }

  const isSold = listing.status === "sold";

  return (
    <DashboardShell
      title="Edit Listing"
      description={`Update "${listing.title}". Any change sends the listing back to admin review.`}
      actions={
        <Link href="/dashboard/seller/listings" className="btn-secondary btn-sm">
          <ArrowLeft className="h-4 w-4" /> Back to listings
        </Link>
      }
    >
      <div className="mb-6 flex flex-wrap items-center gap-x-3 gap-y-2 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm">
        <span className="text-slate-500">Current status:</span>
        <ListingStatusBadge status={listing.status} />
        <span className="text-xs text-slate-400">Last updated {formatDate(listing.updatedAt)}</span>
        {listing.isFeatured ? (
          <span className="badge bg-amber-50 text-amber-800 ring-amber-200">★ Featured</span>
        ) : null}
      </div>

      {listing.status === "rejected" && listing.rejectionReason ? (
        <div className="mb-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
          <Info className="mt-0.5 h-5 w-5 shrink-0" />
          <div>
            <p className="font-semibold">Changes requested by our moderation team</p>
            <p className="mt-0.5">{listing.rejectionReason}</p>
          </div>
        </div>
      ) : null}

      {isSold ? (
        <div className="card p-6 sm:p-8">
          <h2 className="text-lg font-bold text-slate-900">This listing has been sold</h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
            Sold listings are part of your order history and can no longer be edited or deleted. You can still view the
            listing page or manage the order from your sales dashboard.
          </p>
          <div className="mt-5 flex flex-wrap gap-2">
            <Link href="/dashboard/seller/sales" className="btn-primary btn-sm">View sales</Link>
            <Link href={`/listings/${listing.id}`} className="btn-secondary btn-sm">View listing</Link>
          </div>
        </div>
      ) : (
        <>
          <div className="mb-6 flex items-start gap-2.5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <Info className="mt-0.5 h-4.5 w-4.5 shrink-0" />
            <p>
              Editing an approved listing pauses it and sends it back to <strong>Pending review</strong>. It becomes
              publicly visible again once an admin approves the changes.
            </p>
          </div>
          <ListingForm
            key={listing.id}
            initial={{
              title: listing.title || "",
              description: listing.description || "",
              categoryId: listing.categoryId || "",
              condition: listing.condition || "used",
              price: listing.price,
              location: listing.location || "",
              images: listing.images?.length ? listing.images : [""],
            }}
            submitLabel="Save changes & resubmit"
            onSubmit={onSubmit}
            submitHint="Changed details are re-moderated before going live."
          />
        </>
      )}
    </DashboardShell>
  );
}
