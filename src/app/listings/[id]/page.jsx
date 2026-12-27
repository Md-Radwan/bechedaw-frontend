"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  Clock,
  Eye,
  Flag,
  Heart,
  Lock,
  MapPin,
  MessageSquareText,
  Package,
  Pencil,
  ShieldCheck,
  ShoppingBag,
  Star,
  Store,
  Tag,
  Truck,
} from "lucide-react";
import ListingCard from "@/components/listings/ListingCard";
import SafeImage from "@/components/ui/SafeImage";
import { Badge, EmptyState, Modal, PageLoader, Spinner } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import {
  CONDITION_LABELS,
  CONDITION_TONES,
  LISTING_STATUS_LABELS,
  cn,
  formatDate,
  formatNumber,
  formatTaka,
  listingStatusTone,
  timeAgo,
} from "@/lib/format";

function Stars({ rating = 0, className = "h-4 w-4" }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star key={star} className={cn(className, star <= Math.round(rating) ? "fill-amber-400 text-amber-400" : "text-slate-200")} />
      ))}
    </span>
  );
}

function DetailSkeleton() {
  return (
    <div className="container-page py-10">
      <div className="skeleton h-4 w-40" />
      <div className="mt-6 grid gap-10 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-7">
          <div className="skeleton aspect-[4/3] w-full rounded-3xl" />
          <div className="flex gap-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <div key={index} className="skeleton h-20 w-24" />
            ))}
          </div>
        </div>
        <div className="space-y-4 lg:col-span-5">
          <div className="skeleton h-6 w-24" />
          <div className="skeleton h-10 w-4/5" />
          <div className="skeleton h-12 w-1/2" />
          <div className="skeleton h-24 w-full" />
          <div className="skeleton h-14 w-full" />
        </div>
      </div>
    </div>
  );
}

export default function ListingDetailPage() {
  const params = useParams();
  const listingId = params?.id;
  const router = useRouter();
  const { isAuthenticated, loading: authLoading, role, isAdmin, isSeller } = useAuth();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [activeImage, setActiveImage] = useState(0);
  const [wishlisted, setWishlisted] = useState(false);
  const [wishBusy, setWishBusy] = useState(false);
  const [stripeReady, setStripeReady] = useState(null);

  const [buyOpen, setBuyOpen] = useState(false);
  const [address, setAddress] = useState("");
  const [phone, setPhone] = useState("");
  const [buyError, setBuyError] = useState(null);
  const [buying, setBuying] = useState(false);

  useEffect(() => {
    if (authLoading) return undefined;
    const controller = new AbortController();
    const run = async () => {
      setLoading(true);
      setError(null);
      setNotFound(false);
      try {
        const res = await api.get(`/api/listings/${listingId}`, {
          auth: isAuthenticated,
          signal: controller.signal,
        });
        setData(res.data);
        setActiveImage(0);
      } catch (err) {
        if (err?.name === "AbortError") return;
        if (err?.status === 404) setNotFound(true);
        else setError(err?.message || "Could not load this listing.");
        setData(null);
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    if (listingId) run();
    return () => controller.abort();
  }, [listingId, isAuthenticated, authLoading, reloadKey]);

  useEffect(() => {
    api
      .get("/api/health", { auth: false })
      .then((res) => setStripeReady(Boolean(res.data?.stripeConfigured)))
      .catch(() => setStripeReady(null));
  }, []);

  useEffect(() => {
    if (authLoading || !isAuthenticated) {
      setWishlisted(false);
      return;
    }
    api
      .get("/api/wishlist/ids")
      .then((res) => setWishlisted((res.data || []).includes(listingId)))
      .catch(() => {});
  }, [listingId, isAuthenticated, authLoading]);

  const toggleWishlist = useCallback(async () => {
    if (!isAuthenticated) {
      toast.error("Please log in to save this item.");
      router.push(`/login?next=${encodeURIComponent(`/listings/${listingId}`)}`);
      return;
    }
    setWishBusy(true);
    try {
      if (wishlisted) {
        await api.delete(`/api/wishlist/${listingId}`);
        setWishlisted(false);
        toast.success("Removed from wishlist.");
      } else {
        await api.post(`/api/wishlist/${listingId}`, {});
        setWishlisted(true);
        toast.success("Saved to your wishlist.");
      }
    } catch (err) {
      toast.error(err?.message || "Could not update your wishlist.");
    } finally {
      setWishBusy(false);
    }
  }, [isAuthenticated, wishlisted, listingId, router]);

  const openBuy = () => {
    if (!isAuthenticated) {
      toast.error("Please log in to buy this item.");
      router.push(`/login?next=${encodeURIComponent(`/listings/${listingId}`)}`);
      return;
    }
    setBuyError(null);
    setBuyOpen(true);
  };

  const submitBuy = async (event) => {
    event.preventDefault();
    setBuyError(null);
    if (address.trim().length < 10) {
      setBuyError("Please enter a complete delivery address (at least 10 characters).");
      return;
    }
    setBuying(true);
    try {
      const res = await api.post("/api/orders/checkout", {
        listingId,
        shippingAddress: address.trim(),
        phone: phone.trim(),
      });
      if (res.data?.checkoutUrl) {
        window.location.assign(res.data.checkoutUrl);
        return;
      }
      setBuyError("We couldn't start the payment session. Please try again.");
      setBuying(false);
    } catch (err) {
      setBuyError(err?.message || "Checkout could not be started. Please try again.");
      setBuying(false);
    }
  };

  if (loading) return <DetailSkeleton />;

  if (notFound) {
    return (
      <div className="container-page py-20">
        <EmptyState
          icon={Package}
          title="Listing not found"
          description="This listing may have been removed, sold, or is awaiting approval. Explore other great finds from our community instead."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Link href="/listings" className="btn-primary">
                <ArrowLeft className="h-4 w-4" /> Browse listings
              </Link>
              <Link href="/" className="btn-secondary">Home</Link>
            </div>
          }
        />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="container-page py-20">
        <EmptyState
          icon={Flag}
          title="We couldn't load this listing"
          description={error || "Please try again in a moment."}
          action={
            <button type="button" className="btn-primary" onClick={() => setReloadKey((key) => key + 1)}>
              Try again
            </button>
          }
        />
      </div>
    );
  }

  const { listing, reviews, related, ownership } = data;
  const images = listing.images?.length ? listing.images : ["/placeholder.svg"];
  const isOwner = ownership?.isOwner;
  const isPublic = listing.status === "approved";
  const canBuy = isPublic && !isOwner && !isAdmin;
  const seller = listing.seller;

  return (
    <div className="bg-slate-50/60 pb-16">
      <div className="border-b border-slate-200 bg-white">
        <div className="container-page flex flex-wrap items-center gap-2 py-3.5 text-xs font-medium text-slate-500">
          <Link href="/" className="hover:text-brand-700">Home</Link>
          <span>/</span>
          <Link href="/listings" className="hover:text-brand-700">Listings</Link>
          {listing.category ? (
            <>
              <span>/</span>
              <Link href={`/listings?category=${listing.category.id}`} className="hover:text-brand-700">
                {listing.category.name}
              </Link>
            </>
          ) : null}
          <span>/</span>
          <span className="max-w-[16rem] truncate text-slate-700">{listing.title}</span>
        </div>
      </div>

      <div className="container-page pt-8">
        {!isPublic ? (
          <div className="mb-6 flex flex-col gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <p className="text-sm font-semibold text-amber-900">
                  {isOwner ? "This listing is not public yet" : "This listing is not publicly visible"}
                </p>
                <p className="text-sm text-amber-800">
                  Status: <strong>{LISTING_STATUS_LABELS[listing.status] || listing.status}</strong>.
                  {listing.status === "pending" && " Our moderation team reviews new and edited listings before they go live."}
                  {listing.status === "rejected" && listing.rejectionReason ? ` Reason: ${listing.rejectionReason}` : ""}
                  {listing.status === "sold" && " This item has been sold."}
                  {listing.status === "removed" && " This listing was removed by a moderator."}
                </p>
              </div>
            </div>
            {isOwner && listing.status !== "sold" ? (
              <Link href={`/dashboard/seller/listings/${listing.id}/edit`} className="btn-secondary btn-sm shrink-0">
                <Pencil className="h-3.5 w-3.5" /> Edit listing
              </Link>
            ) : null}
            {isAdmin ? (
              <Link href="/dashboard/admin/listings" className="btn-secondary btn-sm shrink-0">
                Open moderation
              </Link>
            ) : null}
          </div>
        ) : null}

        <div className="grid gap-8 lg:grid-cols-12">
          {/* Gallery + description */}
          <div className="lg:col-span-7">
            <div className="card overflow-hidden">
              <div className="relative aspect-[4/3] bg-slate-100">
                <SafeImage
                  src={images[activeImage]}
                  alt={listing.title}
                  className="h-full w-full object-contain"
                />
                <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                  <span className={cn("badge bg-white/95 shadow-sm backdrop-blur", CONDITION_TONES[listing.condition])}>
                    {CONDITION_LABELS[listing.condition] || listing.condition}
                  </span>
                  {listing.isFeatured ? (
                    <span className="badge bg-amber-400/95 text-amber-950 shadow-sm ring-amber-500/40">★ Featured</span>
                  ) : null}
                </div>
              </div>
              {images.length > 1 ? (
                <div className="flex gap-3 overflow-x-auto p-4 no-scrollbar">
                  {images.map((image, index) => (
                    <button
                      key={`${image}-${index}`}
                      type="button"
                      onClick={() => setActiveImage(index)}
                      aria-label={`View image ${index + 1}`}
                      className={cn(
                        "h-20 w-24 shrink-0 overflow-hidden rounded-xl ring-2 transition",
                        index === activeImage ? "ring-brand-500" : "ring-transparent opacity-70 hover:opacity-100",
                      )}
                    >
                      <SafeImage src={image} alt={`${listing.title} image ${index + 1}`} className="h-full w-full object-cover" />
                    </button>
                  ))}
                </div>
              ) : null}
            </div>

            <div className="card mt-6 p-6 sm:p-7">
              <h2 className="text-lg font-bold text-slate-900">Description</h2>
              <p className="mt-3 leading-relaxed whitespace-pre-line text-slate-700">{listing.description}</p>

              <dl className="mt-7 grid gap-4 border-t border-slate-100 pt-6 sm:grid-cols-2">
                <div className="flex items-start gap-3">
                  <Tag className="mt-0.5 h-4.5 w-4.5 text-brand-600" />
                  <div>
                    <dt className="text-xs font-medium text-slate-500">Category</dt>
                    <dd className="text-sm font-semibold text-slate-900">
                      {listing.category ? (
                        <Link href={`/listings?category=${listing.category.id}`} className="hover:text-brand-700 hover:underline">
                          {listing.category.name}
                        </Link>
                      ) : (
                        "Uncategorised"
                      )}
                    </dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 text-brand-600" />
                  <div>
                    <dt className="text-xs font-medium text-slate-500">Condition</dt>
                    <dd className="text-sm font-semibold text-slate-900">{CONDITION_LABELS[listing.condition] || listing.condition}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <MapPin className="mt-0.5 h-4.5 w-4.5 text-brand-600" />
                  <div>
                    <dt className="text-xs font-medium text-slate-500">Location</dt>
                    <dd className="text-sm font-semibold text-slate-900">{listing.location || "Bangladesh"}</dd>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <CalendarDays className="mt-0.5 h-4.5 w-4.5 text-brand-600" />
                  <div>
                    <dt className="text-xs font-medium text-slate-500">Posted</dt>
                    <dd className="text-sm font-semibold text-slate-900">{formatDate(listing.createdAt)}</dd>
                  </div>
                </div>
              </dl>
            </div>

            {/* Reviews */}
            <div className="card mt-6 p-6 sm:p-7">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                  <MessageSquareText className="h-5 w-5 text-brand-600" /> Buyer reviews
                </h2>
                {listing.rating?.count > 0 ? (
                  <div className="flex items-center gap-2 text-sm">
                    <Stars rating={listing.rating.average} />
                    <span className="font-bold text-slate-900">{listing.rating.average}</span>
                    <span className="text-slate-500">({listing.rating.count} review{listing.rating.count === 1 ? "" : "s"})</span>
                  </div>
                ) : null}
              </div>

              {reviews.length === 0 ? (
                <p className="mt-4 rounded-xl bg-slate-50 px-4 py-5 text-sm text-slate-600">
                  No reviews for this item yet. Reviews can only be left by buyers after a delivered order.
                </p>
              ) : (
                <ul className="mt-5 space-y-4">
                  {reviews.map((review) => (
                    <li key={review.id} className="rounded-2xl border border-slate-100 bg-slate-50/60 p-4">
                      <div className="flex items-center gap-3">
                        <SafeImage
                          src={review.reviewerImage}
                          fallback="/avatar.svg"
                          alt={review.reviewerName}
                          className="h-9 w-9 rounded-full object-cover"
                        />
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold text-slate-900">{review.reviewerName}</p>
                          <p className="text-xs text-slate-500">{formatDate(review.createdAt)}</p>
                        </div>
                        <Stars rating={review.rating} className="h-3.5 w-3.5" />
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-slate-700">{review.comment}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>

          {/* Price + seller */}
          <div className="space-y-6 lg:col-span-5">
            <div className="card p-6 sm:p-7 lg:sticky lg:top-24">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h1 className="text-2xl leading-tight font-extrabold tracking-tight text-slate-900 sm:text-[1.7rem]">
                    {listing.title}
                  </h1>
                  <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
                    <span className="inline-flex items-center gap-1"><MapPin className="h-4 w-4" /> {listing.location || "Bangladesh"}</span>
                    <span className="inline-flex items-center gap-1"><Eye className="h-4 w-4" /> {formatNumber(listing.views)} views</span>
                    <span className="inline-flex items-center gap-1"><Clock className="h-4 w-4" /> {timeAgo(listing.createdAt)}</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={toggleWishlist}
                  disabled={wishBusy || isOwner}
                  aria-label={wishlisted ? "Remove from wishlist" : "Save to wishlist"}
                  aria-pressed={wishlisted}
                  className={cn(
                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border transition hover:scale-105 disabled:opacity-40",
                    wishlisted
                      ? "border-rose-200 bg-rose-50 text-rose-500"
                      : "border-slate-200 bg-white text-slate-500 hover:text-rose-500",
                  )}
                >
                  {wishBusy ? <Spinner className="h-5 w-5" /> : <Heart className={cn("h-5 w-5", wishlisted && "fill-current")} />}
                </button>
              </div>

              <div className="mt-5 flex items-end justify-between gap-4 border-y border-slate-100 py-5">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Price</p>
                  <p className="mt-1 text-4xl font-extrabold tracking-tight text-brand-700">{formatTaka(listing.price)}</p>
                </div>
                {listing.rating?.count > 0 ? (
                  <div className="text-right">
                    <Stars rating={listing.rating.average} />
                    <p className="mt-1 text-xs text-slate-500">{listing.rating.average} · {listing.rating.count} review{listing.rating.count === 1 ? "" : "s"}</p>
                  </div>
                ) : null}
              </div>

              {isOwner ? (
                <div className="mt-5 space-y-3">
                  <div className="flex items-start gap-2.5 rounded-xl bg-brand-50 p-3.5 text-sm text-brand-900 ring-1 ring-brand-100">
                    <Store className="mt-0.5 h-4.5 w-4.5 shrink-0 text-brand-700" />
                    <span>This is your listing. Buyers can purchase it once it&apos;s approved using the Buy Now button.</span>
                  </div>
                  {listing.status !== "sold" ? (
                    <Link href={`/dashboard/seller/listings/${listing.id}/edit`} className="btn-secondary w-full">
                      <Pencil className="h-4 w-4" /> Edit listing
                    </Link>
                  ) : null}
                </div>
              ) : listing.status === "sold" ? (
                <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-slate-100 p-3.5 text-sm font-medium text-slate-700">
                  <Package className="mt-0.5 h-4.5 w-4.5 shrink-0" /> This item has already been sold. Check out similar listings below.
                </div>
              ) : isPublic ? (
                <div className="mt-5 space-y-3">
                  <button type="button" onClick={openBuy} className="btn-primary btn-lg w-full">
                    <ShoppingBag className="h-5 w-5" /> Buy Now
                  </button>
                  <p className="flex items-center justify-center gap-1.5 text-xs text-slate-500">
                    <Lock className="h-3.5 w-3.5" /> Secure card checkout via Stripe. You&apos;ll be redirected to pay.
                  </p>
                </div>
              ) : (
                <div className="mt-5 flex items-start gap-2.5 rounded-xl bg-slate-100 p-3.5 text-sm font-medium text-slate-700">
                  <Clock className="mt-0.5 h-4.5 w-4.5 shrink-0" /> This listing isn&apos;t available for purchase right now.
                </div>
              )}

              <div className="mt-6 grid gap-2.5 rounded-2xl bg-slate-50 p-4 text-sm text-slate-600">
                <p className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-brand-600" /> Price &amp; payment verified on our server</p>
                <p className="flex items-center gap-2"><Truck className="h-4 w-4 text-brand-600" /> Seller ships after payment is confirmed</p>
                <p className="flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-brand-600" /> Review the item once you receive it</p>
              </div>
            </div>

            {/* Seller card */}
            {seller ? (
              <div className="card p-6">
                <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Sold by</p>
                <div className="mt-3 flex items-center gap-3.5">
                  <SafeImage
                    src={seller.image}
                    fallback="/avatar.svg"
                    alt={seller.name}
                    className="h-13 w-13 rounded-2xl object-cover ring-1 ring-slate-200"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 truncate font-bold text-slate-900">
                      {seller.name}
                      {seller.isVerifiedSeller ? (
                        <span title="Approved seller" className="inline-flex items-center gap-0.5 rounded-full bg-brand-50 px-1.5 py-0.5 text-[10px] font-bold text-brand-700 ring-1 ring-brand-200">
                          <BadgeCheck className="h-3 w-3" /> Verified
                        </span>
                      ) : null}
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500">
                      Member since {formatDate(seller.memberSince)}
                    </p>
                  </div>
                </div>
                <div className="mt-4 flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-sm">
                  <span className="text-slate-600">Seller rating</span>
                  {seller.rating?.count > 0 ? (
                    <span className="flex items-center gap-2">
                      <Stars rating={seller.rating.average} className="h-3.5 w-3.5" />
                      <span className="font-semibold text-slate-900">{seller.rating.average}</span>
                      <span className="text-xs text-slate-500">({seller.rating.count})</span>
                    </span>
                  ) : (
                    <span className="text-xs text-slate-500">No ratings yet</span>
                  )}
                </div>
              </div>
            ) : null}

            {isAdmin ? (
              <Link href="/dashboard/admin/listings" className="btn-secondary w-full">
                Moderate listings in admin
              </Link>
            ) : !isOwner && isSeller ? null : null}
          </div>
        </div>

        {/* Related */}
        {related?.length > 0 ? (
          <section className="mt-14">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-slate-900">You might also like</h2>
                <p className="mt-1 text-sm text-slate-600">More approved listings from the same category.</p>
              </div>
              <Link href={`/listings?category=${listing.categoryId || ""}`} className="btn-secondary btn-sm shrink-0">
                View category
              </Link>
            </div>
            <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((item) => (
                <ListingCard key={item.id} listing={item} />
              ))}
            </div>
          </section>
        ) : null}
      </div>

      {/* Buy modal */}
      <Modal
        open={buyOpen}
        onClose={() => {
          if (!buying) setBuyOpen(false);
        }}
        title="Checkout"
        description="Confirm your delivery details to continue to Stripe's secure payment page."
        size="lg"
        footer={
          <>
            <button type="button" className="btn-secondary" onClick={() => setBuyOpen(false)} disabled={buying}>
              Cancel
            </button>
            <button type="submit" form="checkout-form" className="btn-primary" disabled={buying}>
              {buying ? <Spinner className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
              {buying ? "Starting secure checkout…" : `Pay ${formatTaka(listing.price)} securely`}
            </button>
          </>
        }
      >
        <div className="flex items-center gap-4 rounded-2xl bg-slate-50 p-3.5">
          <SafeImage src={images[0]} alt={listing.title} className="h-16 w-16 rounded-xl object-cover" />
          <div className="min-w-0 flex-1">
            <p className="line-clamp-1 font-semibold text-slate-900">{listing.title}</p>
            <p className="text-xs text-slate-500">Sold by {seller?.name || "Bechedaw Seller"} · {listing.location || "Bangladesh"}</p>
          </div>
          <p className="shrink-0 text-lg font-extrabold text-brand-700">{formatTaka(listing.price)}</p>
        </div>

        {stripeReady === false ? (
          <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <strong>Payments are not configured on this server yet.</strong> Online card checkout will become available
            once the Stripe keys are added to the server environment. Your order won&apos;t be created until payment can
            be processed.
          </div>
        ) : null}

        <form id="checkout-form" onSubmit={submitBuy} className="mt-5 space-y-4">
          <div>
            <label className="label" htmlFor="checkout-address">Delivery address</label>
            <textarea
              id="checkout-address"
              className="textarea"
              rows={3}
              required
              minLength={10}
              maxLength={500}
              value={address}
              onChange={(event) => setAddress(event.target.value)}
              placeholder="House / road, area, city, postal code"
            />
          </div>
          <div>
            <label className="label" htmlFor="checkout-phone">Contact phone</label>
            <input
              id="checkout-phone"
              type="tel"
              className="input"
              maxLength={30}
              value={phone}
              onChange={(event) => setPhone(event.target.value)}
              placeholder="e.g. 01712345678"
            />
          </div>
          {buyError ? (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700" role="alert">
              {buyError}
            </p>
          ) : null}
          <p className="text-xs leading-relaxed text-slate-500">
            By continuing you agree to our{" "}
            <Link href="/terms" className="link">Terms &amp; Conditions</Link>. The item price is locked from the listing
            on our server; shipping is arranged directly with the seller after payment.
          </p>
        </form>
      </Modal>
    </div>
  );
}
