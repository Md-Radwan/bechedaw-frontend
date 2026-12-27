import Link from "next/link";
import { Eye, Heart, MapPin } from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import { Badge } from "@/components/ui";
import { CONDITION_LABELS, CONDITION_TONES, cn, formatNumber, formatTaka, timeAgo } from "@/lib/format";

export default function ListingCard({ listing, wishlisted = false, onToggleWishlist, showStatus = false }) {
  if (!listing) return null;
  const image = listing.images?.[0];

  return (
    <article className="card group relative flex flex-col overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-[var(--shadow-soft)]">
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        <SafeImage
          src={image}
          alt={listing.title}
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
          <span
            className={cn(
              "badge bg-white/95 shadow-sm backdrop-blur",
              CONDITION_TONES[listing.condition] || "",
            )}
          >
            {CONDITION_LABELS[listing.condition] || listing.condition}
          </span>
          {listing.isFeatured ? (
            <span className="badge bg-amber-400/95 text-amber-950 shadow-sm ring-amber-500/40">★ Featured</span>
          ) : null}
          {showStatus && listing.status && listing.status !== "approved" ? (
            <span className="badge bg-slate-900/90 text-white shadow-sm ring-slate-700">{listing.status}</span>
          ) : null}
        </div>
        {onToggleWishlist ? (
          <button
            type="button"
            onClick={(event) => {
              event.preventDefault();
              event.stopPropagation();
              onToggleWishlist(listing);
            }}
            aria-label={wishlisted ? "Remove from wishlist" : "Save to wishlist"}
            aria-pressed={wishlisted}
            className={cn(
              "absolute top-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/95 shadow-sm ring-1 backdrop-blur transition hover:scale-105",
              wishlisted ? "text-rose-500 ring-rose-200" : "text-slate-500 ring-slate-200 hover:text-rose-500",
            )}
          >
            <Heart className={cn("h-4.5 w-4.5", wishlisted && "fill-current")} />
          </button>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
          <span className="truncate font-medium text-brand-700">{listing.category?.name || "Uncategorised"}</span>
          <span className="inline-flex shrink-0 items-center gap-1">
            <Eye className="h-3.5 w-3.5" /> {formatNumber(listing.views)}
          </span>
        </div>
        <h3 className="mt-1.5 line-clamp-2 text-[0.98rem] leading-snug font-semibold text-slate-900 transition group-hover:text-brand-700">
          <Link href={`/listings/${listing.id}`} className="after:absolute after:inset-0 after:z-[1]">
            {listing.title}
          </Link>
        </h3>
        <p className="mt-2 flex items-center gap-1 text-xs text-slate-500">
          <MapPin className="h-3.5 w-3.5 shrink-0" />
          <span className="truncate">{listing.location || "Bangladesh"}</span>
          {listing.createdAt ? <span className="ml-auto shrink-0 text-slate-400">{timeAgo(listing.createdAt)}</span> : null}
        </p>
        <div className="mt-3 flex items-end justify-between gap-2 border-t border-slate-100 pt-3">
          <p className="text-xl font-extrabold tracking-tight text-slate-900">{formatTaka(listing.price)}</p>
          {listing.seller?.name ? (
            <p className="max-w-[55%] truncate text-xs text-slate-500">{listing.seller.name}</p>
          ) : null}
        </div>
      </div>
    </article>
  );
}

export function ListingCardSkeleton() {
  return (
    <div className="card overflow-hidden">
      <div className="skeleton aspect-[4/3] rounded-none" />
      <div className="space-y-3 p-4">
        <div className="skeleton h-3 w-1/3" />
        <div className="skeleton h-4 w-5/6" />
        <div className="skeleton h-3 w-1/2" />
        <div className="skeleton h-6 w-2/5" />
      </div>
    </div>
  );
}
