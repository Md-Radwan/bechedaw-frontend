"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  Ban,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  MapPin,
  Package,
  PackageCheck,
  Phone,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  Star,
  Store,
  Truck,
  Undo2,
  XCircle,
} from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { OrderStatusBadge, PaymentStatusBadge, ReviewStars } from "@/components/dashboard/OrderBits";
import SafeImage from "@/components/ui/SafeImage";
import { ConfirmDialog, EmptyState, ErrorState, PageLoader, Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import {
  cn,
  formatDate,
  formatDateTime,
  formatTaka,
  orderCode,
} from "@/lib/format";

function SummaryRow({ label, children, mono = false }) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      <dt className="shrink-0 text-slate-500">{label}</dt>
      <dd className={cn("min-w-0 text-right font-medium text-slate-900", mono && "font-mono text-xs break-all")}>
        {children}
      </dd>
    </div>
  );
}

function TimelineStep({ done, current, icon: Icon, title, date, last = false }) {
  return (
    <li className="relative flex gap-3.5 pb-6 last:pb-0">
      {!last ? (
        <span
          className={cn("absolute top-9 left-[17px] h-[calc(100%-2rem)] w-0.5 rounded", done ? "bg-brand-300" : "bg-slate-200")}
          aria-hidden="true"
        />
      ) : null}
      <span
        className={cn(
          "relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ring-1",
          done
            ? "bg-brand-600 text-white ring-brand-600"
            : current
              ? "bg-amber-50 text-amber-700 ring-amber-300"
              : "bg-slate-100 text-slate-400 ring-slate-200",
        )}
      >
        <Icon className="h-4.5 w-4.5" />
      </span>
      <div className="min-w-0 pt-0.5">
        <p className={cn("text-sm font-bold", done || current ? "text-slate-900" : "text-slate-400")}>{title}</p>
        <p className="mt-0.5 text-xs text-slate-500">{date ? formatDateTime(date) : done ? "Done" : current ? "In progress" : "Pending"}</p>
      </div>
    </li>
  );
}

export default function BuyerOrderDetailPage() {
  const params = useParams();
  const orderId = params?.id;
  const router = useRouter();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState(null);
  const [actionError, setActionError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [paying, setPaying] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [delivering, setDelivering] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);

  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState(null);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    if (!orderId) return undefined;
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      setError(null);
      setNotFound(false);
      try {
        const res = await api.get(`/api/orders/${orderId}`);
        if (!cancelled) setOrder(res.data?.order || null);
      } catch (err) {
        if (cancelled) return;
        if (err?.status === 404) setNotFound(true);
        else setError(err?.message || "Could not load this order.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    run();
    return () => {
      cancelled = true;
    };
  }, [orderId, reloadKey]);

  const payNow = async () => {
    setActionError(null);
    setPaying(true);
    try {
      const res = await api.post(`/api/orders/${orderId}/retry-payment`, {});
      if (res.data?.checkoutUrl) {
        window.location.assign(res.data.checkoutUrl);
        return;
      }
      setActionError("We couldn't start a payment session. Please try again.");
      setPaying(false);
    } catch (err) {
      setActionError(err?.message || "We couldn't start a payment session right now.");
      setPaying(false);
      reload();
    }
  };

  const cancelOrder = async () => {
    setActionError(null);
    setCancelling(true);
    try {
      await api.post(`/api/orders/${orderId}/cancel`, {});
      toast.success("Order cancelled. No payment was taken.");
      setCancelOpen(false);
      reload();
    } catch (err) {
      const message = err?.message || "Could not cancel this order.";
      setActionError(message);
      toast.error(message);
      setCancelOpen(false);
      reload();
    } finally {
      setCancelling(false);
    }
  };

  const markDelivered = async () => {
    setActionError(null);
    setDelivering(true);
    try {
      await api.post(`/api/orders/${orderId}/deliver`, {});
      toast.success("Order marked as delivered. Enjoy your item!");
      reload();
    } catch (err) {
      const message = err?.message || "Could not mark this order as delivered.";
      setActionError(message);
      toast.error(message);
      reload();
    } finally {
      setDelivering(false);
    }
  };

  const submitReview = async (event) => {
    event.preventDefault();
    setReviewError(null);
    if (rating < 1 || rating > 5) {
      setReviewError("Please choose a star rating from 1 to 5.");
      return;
    }
    if (comment.trim().length < 5) {
      setReviewError("Please write at least a few words about your experience.");
      return;
    }
    setReviewSubmitting(true);
    try {
      await api.post("/api/reviews", { orderId, rating, comment: comment.trim() });
      toast.success("Thanks for your review!");
      setComment("");
      setRating(0);
      reload();
    } catch (err) {
      setReviewError(err?.message || "Could not submit your review. Please try again.");
    } finally {
      setReviewSubmitting(false);
    }
  };

  if (loading) {
    return (
      <DashboardShell title="Order details">
        <PageLoader label="Loading your order…" />
      </DashboardShell>
    );
  }

  if (notFound) {
    return (
      <DashboardShell title="Order not found">
        <EmptyState
          icon={Package}
          title="We couldn't find that order"
          description="It may have been removed, or it belongs to a different account."
          action={
            <Link href="/dashboard/user/orders" className="btn-primary">
              <ArrowLeft className="h-4 w-4" /> Back to my orders
            </Link>
          }
        />
      </DashboardShell>
    );
  }

  if (error || !order) {
    return (
      <DashboardShell title="Order details">
        <ErrorState message={error || "Could not load this order."} onRetry={reload} />
      </DashboardShell>
    );
  }

  const permissions = order.permissions || {};
  const payment = order.payment || null;
  const review = order.review || null;
  const seller = order.seller || null;
  const item = order.listing || {};
  const isUnpaidPending = order.status === "pending" && order.paymentStatus === "unpaid";
  const isCancelled = order.status === "cancelled";
  const isRefunded = order.status === "refunded" || order.paymentStatus === "refunded";
  const paid = Boolean(order.paidAt) || order.paymentStatus === "paid" || order.paymentStatus === "refunded";

  const steps = [
    {
      icon: ReceiptText,
      title: "Order placed",
      date: order.createdAt,
      done: true,
    },
    {
      icon: CreditCard,
      title: paid ? "Payment confirmed" : isCancelled ? "Payment not taken" : "Awaiting payment",
      date: order.paidAt,
      done: paid,
      current: isUnpaidPending,
    },
    {
      icon: Truck,
      title: "Shipped by seller",
      date: order.shippedAt,
      done: Boolean(order.shippedAt),
      current: order.status === "confirmed" && order.paymentStatus === "paid",
    },
    {
      icon: PackageCheck,
      title: "Delivered to you",
      date: order.deliveredAt,
      done: order.status === "delivered",
      current: order.status === "shipped" && order.paymentStatus === "paid",
    },
  ];

  if (isRefunded) {
    steps.push({ icon: Undo2, title: "Refunded to original payment method", date: order.refundedAt, done: true });
  }
  if (isCancelled) {
    steps.push({ icon: Ban, title: "Order cancelled", date: order.cancelledAt, done: true });
  }

  return (
    <DashboardShell title={`Order #${orderCode(order.id)}`} description={`Placed on ${formatDate(order.createdAt)}`}>
      <Link href="/dashboard/user/orders" className="link mb-5 inline-flex items-center gap-1.5 text-sm">
        <ArrowLeft className="h-4 w-4" /> Back to my orders
      </Link>

      {/* Status banner */}
      {isUnpaidPending ? (
        <div className="mb-6 rounded-2xl border border-amber-200 bg-amber-50 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-amber-700 ring-1 ring-amber-200">
                <Clock className="h-5.5 w-5.5" />
              </span>
              <div>
                <h2 className="text-base font-bold text-amber-950">Complete your payment to confirm this order</h2>
                <p className="mt-0.5 text-sm leading-relaxed text-amber-900">
                  {permissions.canPay
                    ? "Your order is reserved but not paid yet. Continue to Stripe's secure checkout to finish your purchase — the price is locked from the listing."
                    : "This item is no longer available to buy, so this order can't be paid online. You can cancel it safely."}
                </p>
              </div>
            </div>
            <div className="flex shrink-0 flex-wrap gap-2">
              {permissions.canPay ? (
                <button type="button" className="btn-primary" onClick={payNow} disabled={paying}>
                  {paying ? <Spinner className="h-4 w-4" /> : <CreditCard className="h-4 w-4" />}
                  {paying ? "Starting checkout…" : "Pay now"}
                </button>
              ) : null}
              {permissions.canCancel ? (
                <button
                  type="button"
                  className="btn-secondary"
                  onClick={() => setCancelOpen(true)}
                  disabled={cancelling || paying}
                >
                  <Ban className="h-4 w-4" /> Cancel order
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}

      {order.status === "shipped" && order.paymentStatus === "paid" && permissions.canMarkDelivered ? (
        <div className="mb-6 rounded-2xl border border-brand-200 bg-brand-50 p-5 sm:p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-white text-brand-700 ring-1 ring-brand-200">
                <Truck className="h-5.5 w-5.5" />
              </span>
              <div>
                <h2 className="text-base font-bold text-brand-950">Your item is on the way</h2>
                <p className="mt-0.5 text-sm leading-relaxed text-brand-900">
                  {seller?.name ? `${seller.name} has shipped it. ` : "The seller has shipped it. "}
                  Once you receive it, confirm delivery to unlock your review.
                </p>
              </div>
            </div>
            <button type="button" className="btn-primary shrink-0" onClick={markDelivered} disabled={delivering}>
              {delivering ? <Spinner className="h-4 w-4" /> : <PackageCheck className="h-4 w-4" />}
              {delivering ? "Confirming…" : "Mark as delivered"}
            </button>
          </div>
        </div>
      ) : null}

      {actionError ? (
        <p className="mb-6 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700" role="alert">
          {actionError}
        </p>
      ) : null}

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main column */}
        <div className="space-y-6 lg:col-span-8">
          {/* Item */}
          <section className="card overflow-hidden">
            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-start sm:p-6">
              <SafeImage
                src={item.image}
                alt={item.title || "Order item"}
                className="h-28 w-full rounded-2xl object-cover ring-1 ring-slate-200 sm:h-24 sm:w-28"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Item</p>
                <h2 className="mt-1 text-lg leading-snug font-bold text-slate-900">{item.title || "Bechedaw item"}</h2>
                <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-500">
                  {item.location ? (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-4 w-4" /> {item.location}
                    </span>
                  ) : null}
                  {order.listingId ? (
                    <Link
                      href={`/listings/${order.listingId}`}
                      className="link inline-flex items-center gap-1 text-sm"
                    >
                      View listing <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  ) : null}
                </div>
              </div>
              <p className="shrink-0 text-2xl font-extrabold tracking-tight text-slate-900">{formatTaka(order.amount)}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 bg-slate-50/70 px-5 py-3.5 sm:px-6">
              <OrderStatusBadge status={order.status} />
              <PaymentStatusBadge status={order.paymentStatus} />
              {order.cancelReason ? <span className="text-xs text-slate-500">· {order.cancelReason}</span> : null}
            </div>
          </section>

          {/* Timeline */}
          <section className="card p-5 sm:p-6">
            <h2 className="text-lg font-bold text-slate-900">Order progress</h2>
            <p className="mt-0.5 text-sm text-slate-500">A step-by-step record of your purchase.</p>
            <ol className="mt-5">
              {steps.map((step, index) => (
                <TimelineStep key={`${step.title}-${index}`} {...step} last={index === steps.length - 1} />
              ))}
            </ol>
          </section>

          {/* Review */}
          <section className="card p-5 sm:p-6">
            <div className="flex items-center gap-2">
              <Star className="h-5 w-5 text-amber-500" />
              <h2 className="text-lg font-bold text-slate-900">Your review</h2>
            </div>

            {review ? (
              <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <ReviewStars rating={review.rating} className="h-4.5 w-4.5" />
                  <span className="text-xs text-slate-500">{formatDateTime(review.createdAt)}</span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-700">{review.comment}</p>
                <Link href="/dashboard/user/reviews" className="link mt-3 inline-block text-xs">
                  View all my reviews
                </Link>
              </div>
            ) : permissions.canReview ? (
              <form onSubmit={submitReview} className="mt-4 space-y-4">
                <p className="text-sm text-slate-600">
                  You received this order — how was it? Your review helps other buyers and rewards great sellers.
                </p>
                <div>
                  <span className="label">Rating</span>
                  <div className="flex items-center gap-1.5" onMouseLeave={() => setHoverRating(0)}>
                    {[1, 2, 3, 4, 5].map((star) => {
                      const active = star <= (hoverRating || rating);
                      return (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setRating(star)}
                          onMouseEnter={() => setHoverRating(star)}
                          aria-label={`${star} star${star === 1 ? "" : "s"}`}
                          aria-pressed={rating === star}
                          className="rounded-lg p-1 transition hover:scale-110"
                        >
                          <Star className={cn("h-7 w-7", active ? "fill-amber-400 text-amber-400" : "text-slate-300")} />
                        </button>
                      );
                    })}
                    {rating > 0 ? (
                      <span className="ml-2 text-sm font-semibold text-slate-600">
                        {rating} / 5 · {["Poor", "Fair", "Good", "Very good", "Excellent"][rating - 1]}
                      </span>
                    ) : null}
                  </div>
                </div>
                <div>
                  <label className="label" htmlFor="review-comment">Your review</label>
                  <textarea
                    id="review-comment"
                    className="textarea"
                    rows={4}
                    minLength={5}
                    maxLength={1000}
                    required
                    value={comment}
                    onChange={(event) => setComment(event.target.value)}
                    placeholder="How was the item, packaging and communication with the seller?"
                  />
                  <p className="mt-1 text-xs text-slate-500">{comment.length}/1000 characters</p>
                </div>
                {reviewError ? (
                  <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700" role="alert">
                    {reviewError}
                  </p>
                ) : null}
                <button type="submit" className="btn-primary" disabled={reviewSubmitting}>
                  {reviewSubmitting ? <Spinner className="h-4 w-4" /> : <Star className="h-4 w-4" />}
                  {reviewSubmitting ? "Posting review…" : "Post review"}
                </button>
              </form>
            ) : order.status === "delivered" && order.paymentStatus === "paid" && review ? null : (
              <p className="mt-3 rounded-xl bg-slate-50 px-4 py-4 text-sm leading-relaxed text-slate-600">
                {order.status === "delivered" && order.paymentStatus === "paid"
                  ? "You've already shared a review for this order."
                  : "You can leave a review once your order has been paid for, shipped by the seller and marked as delivered by you."}
              </p>
            )}
          </section>
        </div>

        {/* Side column */}
        <div className="space-y-6 lg:col-span-4">
          <section className="card p-5 sm:p-6">
            <h2 className="text-lg font-bold text-slate-900">Order summary</h2>
            <dl className="mt-4 space-y-3">
              <SummaryRow label="Order number" mono>#{orderCode(order.id)}</SummaryRow>
              <SummaryRow label="Item price">{formatTaka(order.amount)}</SummaryRow>
              <SummaryRow label="Total charged">{formatTaka(order.amount)}</SummaryRow>
              <div className="border-t border-slate-100 pt-3">
                <SummaryRow label="Order status">
                  <OrderStatusBadge status={order.status} />
                </SummaryRow>
              </div>
              <SummaryRow label="Payment">
                <PaymentStatusBadge status={order.paymentStatus} />
              </SummaryRow>
              {order.paidAt ? <SummaryRow label="Paid on">{formatDateTime(order.paidAt)}</SummaryRow> : null}
              {payment?.method ? <SummaryRow label="Method">{payment.method}</SummaryRow> : null}
              {payment?.transactionId ? <SummaryRow label="Transaction" mono>{payment.transactionId}</SummaryRow> : null}
              {payment?.refundId ? <SummaryRow label="Refund ID" mono>{payment.refundId}</SummaryRow> : null}
              {order.refundReason ? <SummaryRow label="Refund reason">{order.refundReason}</SummaryRow> : null}
            </dl>
            <p className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 p-3 text-xs leading-relaxed text-slate-500">
              <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
              Payments are verified directly with Stripe on our server. Card details are never stored by Bechedaw.
            </p>
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="text-lg font-bold text-slate-900">Delivery details</h2>
            <div className="mt-4 flex items-start gap-3">
              <MapPin className="mt-0.5 h-4.5 w-4.5 shrink-0 text-brand-600" />
              <div>
                <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Shipping address</p>
                <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-slate-700">{order.shippingAddress || "—"}</p>
              </div>
            </div>
            {order.phone ? (
              <div className="mt-3 flex items-start gap-3">
                <Phone className="mt-0.5 h-4.5 w-4.5 shrink-0 text-brand-600" />
                <div>
                  <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Contact phone</p>
                  <p className="mt-1 text-sm text-slate-700">{order.phone}</p>
                </div>
              </div>
            ) : null}
            {order.deliveredAt ? (
              <div className="mt-3 flex items-start gap-3">
                <CheckCircle2 className="mt-0.5 h-4.5 w-4.5 shrink-0 text-brand-600" />
                <div>
                  <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Delivered</p>
                  <p className="mt-1 text-sm text-slate-700">{formatDateTime(order.deliveredAt)}</p>
                </div>
              </div>
            ) : null}
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="text-lg font-bold text-slate-900">Seller</h2>
            {seller ? (
              <div className="mt-4 flex items-center gap-3.5">
                <SafeImage
                  src={seller.image}
                  fallback="/avatar.svg"
                  alt={seller.name}
                  className="h-12 w-12 rounded-2xl object-cover ring-1 ring-slate-200"
                />
                <div className="min-w-0">
                  <p className="truncate font-bold text-slate-900">{seller.name}</p>
                  <p className="text-xs text-slate-500">Member since {formatDate(seller.memberSince)}</p>
                </div>
              </div>
            ) : (
              <p className="mt-3 text-sm text-slate-500">{order.sellerName || "Bechedaw Seller"}</p>
            )}
            {order.status === "refunded" || order.paymentStatus === "refunded" ? (
              <p className="mt-4 flex items-start gap-2 rounded-xl bg-violet-50 p-3 text-xs leading-relaxed text-violet-800 ring-1 ring-violet-200">
                <XCircle className="mt-0.5 h-4 w-4 shrink-0" /> This order was refunded. Refunds are returned to your original
                payment method, usually within 5–10 business days.
              </p>
            ) : null}
            <Link href="/dashboard/user/orders" className="btn-secondary btn-sm mt-5 w-full">
              <RefreshCw className="h-3.5 w-3.5" /> Refresh order
            </Link>
          </section>

          {seller ? null : (
            <Link href={`/listings/${order.listingId}`} className="btn-primary w-full">
              <Store className="h-4 w-4" /> Visit listing again
            </Link>
          )}
        </div>
      </div>

      <ConfirmDialog
        open={cancelOpen}
        onClose={() => !cancelling && setCancelOpen(false)}
        onConfirm={cancelOrder}
        loading={cancelling}
        title="Cancel this order?"
        description="No payment has been taken for this order. You can always buy the item later if it's still available."
        confirmLabel={cancelling ? "Cancelling…" : "Yes, cancel order"}
        tone="danger"
      >
        <p className="text-sm text-slate-600">
          Order <strong>#{orderCode(order.id)}</strong> for <strong>{item.title}</strong> ({formatTaka(order.amount)}) will be
          cancelled. Any open Stripe checkout session for it is expired securely.
        </p>
      </ConfirmDialog>
    </DashboardShell>
  );
}
