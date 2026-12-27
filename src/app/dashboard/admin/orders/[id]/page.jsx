"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  Ban,
  Building2,
  CheckCircle2,
  Clock,
  CreditCard,
  ExternalLink,
  FileText,
  Mail,
  MapPin,
  Package,
  Phone,
  ReceiptText,
  RotateCcw,
  ShieldCheck,
  Star,
  Store,
  Truck,
  Undo2,
  UserRound,
} from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { OrderStatusBadge, PaymentStatusBadge, ReviewStars } from "@/components/dashboard/OrderBits";
import SafeImage from "@/components/ui/SafeImage";
import { ConfirmDialog, EmptyState, ErrorState, PageLoader } from "@/components/ui";
import { api } from "@/lib/api";
import { CONDITION_LABELS, formatDateTime, formatTaka, orderCode } from "@/lib/format";

function Row({ label, children, mono = false }) {
  return (
    <div className="flex items-start justify-between gap-4 text-sm">
      <dt className="shrink-0 text-slate-500">{label}</dt>
      <dd className={mono ? "min-w-0 text-right font-mono text-xs break-all text-slate-800" : "min-w-0 text-right font-semibold text-slate-900"}>
        {children}
      </dd>
    </div>
  );
}

function PersonCard({ title, person, role, icon: Icon, emptyText }) {
  return (
    <section className="card p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
          <Icon className="h-4.5 w-4.5 text-brand-600" /> {title}
        </h2>
        {person ? (
          <Link
            href={`/dashboard/admin/users?search=${encodeURIComponent(person.email || person.name || "")}`}
            className="link text-xs"
          >
            Open account
          </Link>
        ) : null}
      </div>
      {person ? (
        <div className="mt-4 space-y-3 text-sm">
          <div className="flex items-center gap-3">
            <SafeImage
              src={person.profileImage}
              fallback="/avatar.svg"
              alt={person.name}
              className="h-11 w-11 shrink-0 rounded-full object-cover ring-1 ring-slate-200"
            />
            <div className="min-w-0">
              <p className="truncate font-bold text-slate-900">{person.name || "Unnamed member"}</p>
              <p className="truncate text-xs text-slate-500">{role}</p>
            </div>
          </div>
          <p className="flex items-start gap-2 text-slate-600">
            <Mail className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
            <span className="break-all">{person.email || "—"}</span>
          </p>
          {person.phone ? (
            <p className="flex items-center gap-2 text-slate-600">
              <Phone className="h-4 w-4 shrink-0 text-slate-400" />
              <a href={`tel:${person.phone}`} className="hover:text-brand-700 hover:underline">
                {person.phone}
              </a>
            </p>
          ) : null}
          {person.businessName ? (
            <p className="flex items-center gap-2 text-slate-600">
              <Building2 className="h-4 w-4 shrink-0 text-slate-400" /> {person.businessName}
            </p>
          ) : null}
          {person.isBanned ? (
            <p className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
              This account is currently banned.
            </p>
          ) : null}
        </div>
      ) : (
        <p className="mt-3 text-sm text-slate-500">{emptyText}</p>
      )}
    </section>
  );
}

export default function AdminOrderDetailPage() {
  const params = useParams();
  const orderId = params?.id;

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notFound, setNotFound] = useState(false);
  const [reloadKey, setReloadKey] = useState(0);

  const [refundOpen, setRefundOpen] = useState(false);
  const [refundReason, setRefundReason] = useState("");
  const [refunding, setRefunding] = useState(false);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);

  useEffect(() => {
    if (!orderId) return undefined;
    let cancelled = false;
    const run = async () => {
      setLoading(true);
      setError(null);
      setNotFound(false);
      try {
        const res = await api.get(`/api/admin/orders/${orderId}`);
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

  const submitRefund = async () => {
    if (!order) return;
    if (refundReason.trim().length > 300) {
      toast.error("Refund reason must be at most 300 characters.");
      return;
    }
    setRefunding(true);
    try {
      const res = await api.post(`/api/admin/orders/${order.id}/refund`, {
        ...(refundReason.trim() ? { reason: refundReason.trim() } : {}),
      });
      const refundId = res.data?.refundId;
      toast.success(
        refundId
          ? `Refund issued to the buyer's card (Stripe refund ${refundId}).`
          : "Order marked as refunded. The buyer and seller were notified.",
      );
      setRefundOpen(false);
      setRefundReason("");
      reload();
    } catch (err) {
      toast.error(err?.message || "Could not refund this order.");
      setRefundOpen(false);
      reload();
    } finally {
      setRefunding(false);
    }
  };

  if (loading) {
    return (
      <DashboardShell title="Order details">
        <PageLoader label="Loading order…" />
      </DashboardShell>
    );
  }

  if (notFound) {
    return (
      <DashboardShell title="Order not found">
        <EmptyState
          icon={Package}
          title="We couldn't find that order"
          description="It may have been removed, or the link is incorrect."
          action={
            <Link href="/dashboard/admin/orders" className="btn-primary">
              <ArrowLeft className="h-4 w-4" /> Back to orders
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

  const payment = order.payment || null;
  const buyer = order.buyer || null;
  const seller = order.seller || null;
  const review = order.review || null;
  const current = order.listingCurrent || null;
  const permissions = order.permissions || {};
  const isRefunded = order.status === "refunded" || order.paymentStatus === "refunded";
  const isCancelled = order.status === "cancelled";
  const isUnpaidPending = order.status === "pending" && order.paymentStatus === "unpaid";
  const canViewPublicListing =
    current && !current.isDeleted && ["approved", "sold"].includes(current.status);

  const banner = (() => {
    if (permissions.canRefund) {
      return {
        tone: "border-amber-200 bg-amber-50 text-amber-950",
        icon: ShieldCheck,
        iconTone: "bg-white text-amber-700 ring-amber-200",
        title: "This paid order is eligible for a refund",
        body:
          order.status === "delivered"
            ? "The buyer has received the item. Refunding returns the full order amount to their original payment method through Stripe (or marks the seeded record refunded if no Stripe payment intent exists)."
            : "Refunding returns the full order amount to the buyer's original payment method through Stripe. The order becomes refunded for both the buyer and seller.",
      };
    }
    if (isRefunded) {
      return {
        tone: "border-violet-200 bg-violet-50 text-violet-950",
        icon: Undo2,
        iconTone: "bg-white text-violet-700 ring-violet-200",
        title: "This order has been refunded",
        body: `Refunded ${order.refundedAt ? formatDateTime(order.refundedAt) : ""}${order.refundId ? ` · Stripe refund ${order.refundId}` : " · No Stripe payment intent on record"}.${order.refundReason ? ` Reason: ${order.refundReason}` : ""}`,
      };
    }
    if (isCancelled) {
      return {
        tone: "border-slate-200 bg-slate-50 text-slate-900",
        icon: Ban,
        iconTone: "bg-white text-slate-600 ring-slate-200",
        title: "This order was cancelled",
        body: `${order.cancelledAt ? `Cancelled ${formatDateTime(order.cancelledAt)}. ` : ""}${order.cancelReason || "No payment was taken."}`,
      };
    }
    if (isUnpaidPending) {
      return {
        tone: "border-amber-200 bg-amber-50 text-amber-950",
        icon: Clock,
        iconTone: "bg-white text-amber-700 ring-amber-200",
        title: "Waiting for the buyer to complete payment",
        body: "The order is reserved but unpaid. The buyer can pay or cancel from their dashboard. Unpaid orders cannot be refunded.",
      };
    }
    if (order.status === "confirmed" && order.paymentStatus === "paid") {
      return {
        tone: "border-sky-200 bg-sky-50 text-sky-950",
        icon: CreditCard,
        iconTone: "bg-white text-sky-700 ring-sky-200",
        title: "Paid — waiting for the seller to ship",
        body: `${seller?.name || "The seller"} has been notified and needs to mark the order as shipped.`,
      };
    }
    if (order.status === "shipped" && order.paymentStatus === "paid") {
      return {
        tone: "border-violet-200 bg-violet-50 text-violet-950",
        icon: Truck,
        iconTone: "bg-white text-violet-700 ring-violet-200",
        title: "Shipped — waiting for the buyer to confirm delivery",
        body: `Shipped ${order.shippedAt ? formatDateTime(order.shippedAt) : ""} to ${order.buyerName || "the buyer"}.`,
      };
    }
    if (order.status === "delivered" && order.paymentStatus === "paid") {
      return {
        tone: "border-emerald-200 bg-emerald-50 text-emerald-950",
        icon: CheckCircle2,
        iconTone: "bg-white text-emerald-700 ring-emerald-200",
        title: "Delivered and paid",
        body: `Delivered ${order.deliveredAt ? formatDateTime(order.deliveredAt) : ""}. ${review ? "The buyer has left a review." : "The buyer can still leave a review."}`,
      };
    }
    return {
      tone: "border-slate-200 bg-slate-50 text-slate-900",
      icon: ReceiptText,
      iconTone: "bg-white text-slate-600 ring-slate-200",
      title: "Order record",
      body: "Review the payment, people and delivery details below.",
    };
  })();

  const BannerIcon = banner.icon;

  return (
    <DashboardShell title={`Order #${orderCode(order.id)}`} description={`Placed ${formatDateTime(order.createdAt)}`}>
      <Link href="/dashboard/admin/orders" className="link mb-5 inline-flex items-center gap-1.5 text-sm">
        <ArrowLeft className="h-4 w-4" /> Back to all orders
      </Link>

      {/* Banner */}
      <div className={`mb-6 flex flex-col gap-4 rounded-2xl border p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6 ${banner.tone}`}>
        <div className="flex items-start gap-3.5">
          <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ring-1 ${banner.iconTone}`}>
            <BannerIcon className="h-5.5 w-5.5" />
          </span>
          <div>
            <h2 className="text-base font-bold">{banner.title}</h2>
            <p className="mt-0.5 max-w-2xl text-sm leading-relaxed opacity-90">{banner.body}</p>
          </div>
        </div>
        {permissions.canRefund ? (
          <button
            type="button"
            className="btn-danger shrink-0"
            onClick={() => {
              setRefundReason("");
              setRefundOpen(true);
            }}
          >
            <RotateCcw className="h-4 w-4" /> Refund {formatTaka(order.amount)}
          </button>
        ) : null}
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Main */}
        <div className="space-y-6 lg:col-span-8">
          {/* Item */}
          <section className="card p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
              <SafeImage
                src={order.listing?.image}
                alt={order.listing?.title || "Order item"}
                className="h-28 w-full rounded-2xl object-cover ring-1 ring-slate-200 sm:h-24 sm:w-28"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">Item ordered</p>
                <h2 className="mt-1 text-lg leading-snug font-bold text-slate-900">
                  {order.listing?.title || "Bechedaw item"}
                </h2>
                <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-slate-500">
                  {order.listing?.condition ? (
                    <span className="badge bg-slate-100 text-slate-700 ring-slate-200">
                      {CONDITION_LABELS[order.listing.condition] || order.listing.condition}
                    </span>
                  ) : null}
                  {order.listing?.location ? (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-4 w-4" /> {order.listing.location}
                    </span>
                  ) : null}
                  {canViewPublicListing ? (
                    <Link href={`/listings/${current.id}`} className="link inline-flex items-center gap-1 text-sm">
                      View listing <ExternalLink className="h-3.5 w-3.5" />
                    </Link>
                  ) : current ? (
                    <span className="text-xs text-slate-500">
                      Listing is now {current.status}
                      {current.isDeleted ? " (removed)" : ""}
                    </span>
                  ) : null}
                </div>
                <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                  <OrderStatusBadge status={order.status} />
                  <PaymentStatusBadge status={order.paymentStatus} />
                </div>
              </div>
              <div className="shrink-0 sm:text-right">
                <p className="text-xs text-slate-500">Order total</p>
                <p className="text-2xl font-extrabold tracking-tight text-slate-900">{formatTaka(order.amount)}</p>
                <p className="text-xs tracking-wide text-slate-400 uppercase">{order.currency}</p>
              </div>
            </div>
            {current && current.title && current.title !== order.listing?.title ? (
              <p className="mt-4 rounded-xl bg-slate-50 px-3.5 py-2.5 text-xs text-slate-500">
                Current listing title is &ldquo;{current.title}&rdquo; (price {formatTaka(current.price)}). The order keeps the
                price and details from checkout time.
              </p>
            ) : null}
          </section>

          {/* Buyer + Seller */}
          <div className="grid gap-6 md:grid-cols-2">
            <PersonCard
              title="Buyer"
              person={buyer}
              role={order.buyerEmail || buyer?.email || "Buyer"}
              icon={UserRound}
              emptyText="Buyer account no longer exists."
            />
            <PersonCard
              title="Seller"
              person={seller}
              role="Approved seller"
              icon={Store}
              emptyText="Seller account no longer exists."
            />
          </div>

          {/* Delivery */}
          <section className="card p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Truck className="h-4.5 w-4.5 text-brand-600" /> Delivery details
            </h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="flex items-start gap-3">
                <MapPin className="mt-0.5 h-4.5 w-4.5 shrink-0 text-slate-400" />
                <div>
                  <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Shipping address</p>
                  <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-slate-700">
                    {order.shippingAddress || "—"}
                  </p>
                </div>
              </div>
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <Phone className="mt-0.5 h-4.5 w-4.5 shrink-0 text-slate-400" />
                  <div>
                    <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Contact phone</p>
                    <p className="mt-1 text-sm text-slate-700">{order.phone || "Not provided"}</p>
                  </div>
                </div>
                <div className="flex items-start gap-3">
                  <UserRound className="mt-0.5 h-4.5 w-4.5 shrink-0 text-slate-400" />
                  <div>
                    <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Recipient</p>
                    <p className="mt-1 text-sm text-slate-700">{order.buyerName || "—"}</p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Payment */}
          <section className="card p-5 sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <CreditCard className="h-4.5 w-4.5 text-brand-600" /> Payment record
              </h2>
              <PaymentStatusBadge status={payment?.status || (order.paymentStatus === "unpaid" ? "pending" : order.paymentStatus)} />
            </div>

            {payment ? (
              <dl className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                <Row label="Amount">{formatTaka(payment.amount)}</Row>
                <Row label="Currency">{String(payment.currency || order.currency || "bdt").toUpperCase()}</Row>
                <Row label="Method">{payment.method || "stripe"}</Row>
                <Row label="Record status">{payment.status}</Row>
                <Row label="Transaction ID" mono>{payment.transactionId || "—"}</Row>
                <Row label="Payment intent" mono>{payment.stripePaymentIntentId || "—"}</Row>
                <Row label="Checkout session" mono>{payment.stripeSessionId || "—"}</Row>
                <Row label="Paid at">{payment.paidAt ? formatDateTime(payment.paidAt) : "—"}</Row>
                <Row label="Refund ID" mono>{payment.refundId || "—"}</Row>
                <Row label="Refunded at">{payment.refundedAt ? formatDateTime(payment.refundedAt) : "—"}</Row>
                <Row label="Failure reason">{payment.failureReason || "—"}</Row>
                <Row label="Created">{formatDateTime(payment.createdAt)}</Row>
              </dl>
            ) : (
              <p className="mt-3 rounded-xl bg-slate-50 px-4 py-4 text-sm text-slate-500">
                No payment record exists for this order yet — the buyer hasn&apos;t started a Stripe checkout.
              </p>
            )}

            {order.gatewayResponse ? (
              <details className="mt-5 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                <summary className="cursor-pointer text-sm font-semibold text-slate-700">
                  Stripe gateway response (raw, sensitive fields stripped)
                </summary>
                <pre className="mt-3 max-h-72 overflow-auto rounded-xl bg-slate-950 p-3.5 text-[11px] leading-relaxed text-slate-100">
                  {JSON.stringify(order.gatewayResponse, null, 2)}
                </pre>
              </details>
            ) : null}
          </section>

          {/* Review */}
          <section className="card p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-slate-900">
              <Star className="h-4.5 w-4.5 text-amber-500" /> Buyer review
            </h2>
            {review ? (
              <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <ReviewStars rating={review.rating} className="h-4.5 w-4.5" />
                  <span className="text-xs text-slate-500">
                    {review.reviewerName || order.buyerName || "Buyer"} · {formatDateTime(review.createdAt)}
                  </span>
                </div>
                <p className="mt-3 text-sm leading-relaxed text-slate-700">{review.comment}</p>
                <Link href="/dashboard/admin/reviews" className="link mt-3 inline-block text-xs">
                  Moderate reviews
                </Link>
              </div>
            ) : (
              <p className="mt-3 rounded-xl bg-slate-50 px-4 py-4 text-sm text-slate-500">
                {order.status === "delivered" && order.paymentStatus === "paid"
                  ? "The buyer has received this order but hasn't written a review yet."
                  : "Reviews unlock only after the order is paid, shipped and marked as delivered."}
              </p>
            )}
          </section>
        </div>

        {/* Sidebar */}
        <div className="space-y-6 lg:col-span-4">
          <section className="card p-5 sm:p-6">
            <h2 className="text-base font-bold text-slate-900">Order summary</h2>
            <dl className="mt-4 space-y-3">
              <Row label="Order number" mono>#{orderCode(order.id)}</Row>
              <Row label="Full order ID" mono>{order.id}</Row>
              <div className="border-t border-slate-100 pt-3">
                <Row label="Order status">
                  <OrderStatusBadge status={order.status} />
                </Row>
              </div>
              <Row label="Payment status">
                <PaymentStatusBadge status={order.paymentStatus} />
              </Row>
              <Row label="Item price">{formatTaka(order.listing?.price ?? order.amount)}</Row>
              <Row label="Total charged">{formatTaka(order.amount)}</Row>
              <div className="border-t border-slate-100 pt-3">
                <Row label="Transaction ID" mono>{order.transactionId || "—"}</Row>
              </div>
              <Row label="Stripe session" mono>{order.stripeSessionId || "—"}</Row>
              <Row label="Created">{formatDateTime(order.createdAt)}</Row>
              <Row label="Paid">{order.paidAt ? formatDateTime(order.paidAt) : "—"}</Row>
              <Row label="Shipped">{order.shippedAt ? formatDateTime(order.shippedAt) : "—"}</Row>
              <Row label="Delivered">{order.deliveredAt ? formatDateTime(order.deliveredAt) : "—"}</Row>
              {order.cancelledAt ? <Row label="Cancelled">{formatDateTime(order.cancelledAt)}</Row> : null}
              {order.refundedAt ? <Row label="Refunded">{formatDateTime(order.refundedAt)}</Row> : null}
              {order.cancelReason ? <Row label="Cancel reason">{order.cancelReason}</Row> : null}
              {order.refundReason ? <Row label="Refund reason">{order.refundReason}</Row> : null}
              {order.refundId ? <Row label="Refund ID" mono>{order.refundId}</Row> : null}
            </dl>
          </section>

          <section className="card p-5 sm:p-6">
            <h2 className="text-base font-bold text-slate-900">Moderation notes</h2>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-500">
              <li className="flex items-start gap-2">
                <FileText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
                Refunds are full-amount only and always return to the buyer&apos;s original payment method.
              </li>
              <li className="flex items-start gap-2">
                <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
                Card details never touch Bechedaw servers — Stripe hosts checkout and processes refunds.
              </li>
              <li className="flex items-start gap-2">
                <ReceiptText className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-600" />
                Every refund and its reason are recorded on the order and shared with both buyer and seller.
              </li>
            </ul>
            <Link href="/dashboard/admin/orders" className="btn-secondary btn-sm mt-5 w-full">
              <ArrowLeft className="h-3.5 w-3.5" /> Back to orders
            </Link>
          </section>
        </div>
      </div>

      <ConfirmDialog
        open={refundOpen}
        onClose={() => !refunding && setRefundOpen(false)}
        onConfirm={submitRefund}
        loading={refunding}
        title={`Refund ${formatTaka(order.amount)} to the buyer?`}
        description="This issues a full refund through Stripe, marks the order and payment as refunded, and notifies both the buyer and seller. It cannot be undone."
        confirmLabel={refunding ? "Processing refund…" : `Yes, refund ${formatTaka(order.amount)}`}
        tone="danger"
      >
        <div className="space-y-3">
          <p className="text-sm leading-relaxed text-slate-600">
            Order <strong className="text-slate-900">#{orderCode(order.id)}</strong> for{" "}
            <strong className="text-slate-900">{order.listing?.title || "Bechedaw item"}</strong> was paid by{" "}
            <strong className="text-slate-900">{order.buyerName || order.buyerEmail || "the buyer"}</strong>.
          </p>
          {payment?.stripePaymentIntentId ? (
            <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600">
              Stripe refund will be created against payment intent{" "}
              <span className="font-mono break-all">{payment.stripePaymentIntentId}</span> with the idempotency key{" "}
              <span className="font-mono break-all">bechedaw-refund-{order.id}</span>.
            </p>
          ) : (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900">
              No Stripe payment intent is on record for this order (for example, a seeded payment). The order and payment
              records will be marked refunded without calling Stripe.
            </p>
          )}
          <div>
            <label className="label" htmlFor="refund-reason">
              Reason <span className="font-normal text-slate-400">(optional, shared with buyer &amp; seller)</span>
            </label>
            <textarea
              id="refund-reason"
              className="textarea"
              rows={3}
              maxLength={300}
              value={refundReason}
              onChange={(event) => setRefundReason(event.target.value)}
              placeholder="e.g. Item not as described — buyer and seller agreed to a refund"
              disabled={refunding}
            />
            <p className="mt-1 text-xs text-slate-500">{refundReason.length}/300 characters</p>
          </div>
        </div>
      </ConfirmDialog>
    </DashboardShell>
  );
}
