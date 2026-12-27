"use client";

import { Star } from "lucide-react";
import { Badge } from "@/components/ui";
import {
  LISTING_STATUS_LABELS,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
  SELLER_STATUS_LABELS,
  cn,
  listingStatusTone,
  orderStatusTone,
  paymentStatusTone,
  sellerStatusTone,
} from "@/lib/format";

export function OrderStatusBadge({ status }) {
  return <Badge tone={orderStatusTone(status)}>{ORDER_STATUS_LABELS[status] || status}</Badge>;
}

export function PaymentStatusBadge({ status }) {
  const label =
    status === "failed"
      ? "Failed attempt"
      : status === "paid"
        ? "Paid"
        : status === "refunded"
          ? "Refunded"
          : status === "pending"
            ? "Pending"
            : PAYMENT_STATUS_LABELS[status] || status || "—";
  return <Badge tone={paymentStatusTone(status)}>{label}</Badge>;
}

export function ListingStatusBadge({ status }) {
  return <Badge tone={listingStatusTone(status)}>{LISTING_STATUS_LABELS[status] || status}</Badge>;
}

export function SellerStatusBadge({ status }) {
  if (!status) return <Badge tone="neutral">Buyer</Badge>;
  return <Badge tone={sellerStatusTone(status)}>{SELLER_STATUS_LABELS[status] || status}</Badge>;
}

export function ReviewStars({ rating = 0, className = "h-3.5 w-3.5" }) {
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          className={cn(className, star <= Math.round(rating) ? "fill-amber-400 text-amber-400" : "text-slate-200")}
        />
      ))}
    </span>
  );
}

/** Two-way segmented filter pills used across dashboard lists. */
export function FilterTabs({ options, value, onChange, counts }) {
  return (
    <div className="no-scrollbar -mx-1 flex max-w-full items-center gap-1.5 overflow-x-auto px-1 pb-1" role="tablist">
      {options.map((option) => {
        const active = value === option.value;
        const count = counts?.[option.value];
        return (
          <button
            key={option.value}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(option.value)}
            className={cn(
              "inline-flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold ring-1 transition",
              active
                ? "bg-slate-900 text-white ring-slate-900"
                : "bg-white text-slate-600 ring-slate-200 hover:bg-slate-50 hover:text-slate-900",
            )}
          >
            {option.label}
            {count !== undefined ? (
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                  active ? "bg-white/20 text-white" : "bg-slate-100 text-slate-600",
                )}
              >
                {count}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

/** Simple horizontal loading skeleton for table-like lists. */
export function ListSkeleton({ rows = 4 }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, index) => (
        <div key={index} className="card flex items-center gap-4 p-4">
          <div className="skeleton h-12 w-12 shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="skeleton h-4 w-2/5" />
            <div className="skeleton h-3 w-3/5" />
          </div>
          <div className="skeleton hidden h-6 w-20 sm:block" />
        </div>
      ))}
    </div>
  );
}
