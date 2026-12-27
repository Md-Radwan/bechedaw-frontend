export function cn(...classes) {
  return classes.filter(Boolean).join(" ");
}

export function formatTaka(amount, { decimals = false } = {}) {
  const value = Number(amount);
  if (!Number.isFinite(value)) return "৳0";
  return `৳${value.toLocaleString("en-US", {
    minimumFractionDigits: decimals || !Number.isInteger(value) ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

export function formatNumber(value) {
  return (Number(value) || 0).toLocaleString("en-US");
}

export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

export function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function timeAgo(value) {
  if (!value) return "—";
  const date = new Date(value);
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000);
  if (!Number.isFinite(seconds)) return "—";
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 30) return `${days}d ago`;
  return formatDate(value);
}

export function initials(name = "") {
  return String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "B";
}

export function orderCode(id = "") {
  return String(id).slice(-6).toUpperCase();
}

export const CONDITION_LABELS = {
  new: "New",
  "like-new": "Like new",
  used: "Used",
  refurbished: "Refurbished",
};

export const CONDITION_TONES = {
  new: "bg-brand-50 text-brand-700 ring-brand-200",
  "like-new": "bg-sky-50 text-sky-700 ring-sky-200",
  used: "bg-amber-50 text-amber-700 ring-amber-200",
  refurbished: "bg-violet-50 text-violet-700 ring-violet-200",
};

export const LISTING_STATUS_LABELS = {
  pending: "Pending review",
  approved: "Live",
  rejected: "Rejected",
  sold: "Sold",
  removed: "Removed",
};

export const ORDER_STATUS_LABELS = {
  pending: "Awaiting payment",
  confirmed: "Confirmed",
  shipped: "Shipped",
  delivered: "Delivered",
  cancelled: "Cancelled",
  refunded: "Refunded",
};

export const PAYMENT_STATUS_LABELS = {
  unpaid: "Unpaid",
  paid: "Paid",
  failed: "Failed",
  refunded: "Refunded",
};

export const SELLER_STATUS_LABELS = {
  pending: "Pending approval",
  approved: "Approved seller",
  rejected: "Application rejected",
};

export const TONES = {
  neutral: "bg-slate-100 text-slate-700 ring-slate-200",
  brand: "bg-brand-50 text-brand-700 ring-brand-200",
  green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  amber: "bg-amber-50 text-amber-800 ring-amber-200",
  red: "bg-rose-50 text-rose-700 ring-rose-200",
  sky: "bg-sky-50 text-sky-700 ring-sky-200",
  violet: "bg-violet-50 text-violet-700 ring-violet-200",
  slate: "bg-slate-800 text-white ring-slate-700",
};

export function listingStatusTone(status) {
  return (
    {
      pending: "amber",
      approved: "green",
      rejected: "red",
      sold: "violet",
      removed: "neutral",
    }[status] || "neutral"
  );
}

export function orderStatusTone(status) {
  return (
    {
      pending: "amber",
      confirmed: "sky",
      shipped: "violet",
      delivered: "green",
      cancelled: "neutral",
      refunded: "red",
    }[status] || "neutral"
  );
}

export function paymentStatusTone(status) {
  return (
    {
      unpaid: "amber",
      paid: "green",
      failed: "red",
      refunded: "violet",
      pending: "amber",
    }[status] || "neutral"
  );
}

export function sellerStatusTone(status) {
  return (
    {
      pending: "amber",
      approved: "green",
      rejected: "red",
    }[status] || "neutral"
  );
}

export function roleLabel(role, sellerStatus) {
  if (role === "admin") return "Admin";
  if (role === "seller") return sellerStatus === "approved" ? "Seller" : "Seller (pending)";
  return "Buyer";
}

export function extractErrorMessage(error, fallback = "Something went wrong. Please try again.") {
  return error?.message || fallback;
}
