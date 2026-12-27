"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { ArrowLeft, Clock3, CreditCard, LogIn, RefreshCw, ShieldCheck, ShoppingBag } from "lucide-react";
import { PageLoader, Spinner } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { api, buildQuery } from "@/lib/api";
import { formatTaka, orderCode } from "@/lib/format";

function PaymentCancelContent() {
  const searchParams = useSearchParams();
  const orderId = searchParams.get("order_id") || "";
  const queryString = searchParams.toString();
  const { isAuthenticated, loading: authLoading, refresh } = useAuth();

  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);

  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated || !orderId) {
      setLoading(false);
      return;
    }
    let cancelled = false;
    api
      .get(`/api/orders/${orderId}`)
      .then((res) => {
        if (!cancelled) setOrder(res.data?.order || null);
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authLoading, isAuthenticated, orderId, queryString]);

  const retryPayment = async () => {
    if (!orderId) return;
    setRetrying(true);
    try {
      const res = await api.post(`/api/orders/${orderId}/retry-payment`, {});
      if (res.data?.checkoutUrl) {
        window.location.assign(res.data.checkoutUrl);
        return;
      }
      toast.error("We couldn't start a new payment session. Please try again from your order page.");
    } catch (error) {
      toast.error(error?.message || "We couldn't start a new payment session right now.");
      setRetrying(false);
    }
  };

  if (authLoading || loading) return <PageLoader label="Loading your order…" />;

  if (!isAuthenticated) {
    return (
      <div className="container-page py-14">
        <div className="card mx-auto max-w-2xl p-8 text-center sm:p-10">
          <span className="mx-auto flex h-18 w-18 items-center justify-center rounded-full bg-amber-50 text-amber-700 ring-1 ring-amber-200">
            <LogIn className="h-9 w-9" />
          </span>
          <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">Checkout was cancelled</h1>
          <p className="mt-3 text-slate-600">
            No payment was taken. Log in to your account to see your saved order and try payment again whenever
            you&apos;re ready.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link
              href={`/login?next=${encodeURIComponent(`/payment/cancel${queryString ? `?${queryString}` : ""}`)}`}
              className="btn-primary btn-lg"
            >
              <LogIn className="h-4 w-4" /> Log in to continue
            </Link>
            <Link href="/listings" className="btn-secondary btn-lg">Back to listings</Link>
          </div>
        </div>
      </div>
    );
  }

  const canRetry = order && order.status === "pending" && order.paymentStatus === "unpaid";

  return (
    <div className="container-page py-14">
      <div className="card mx-auto max-w-2xl p-8 text-center sm:p-10">
        <span className="mx-auto flex h-18 w-18 items-center justify-center rounded-full bg-amber-50 text-amber-700 ring-1 ring-amber-200">
          <Clock3 className="h-9 w-9" />
        </span>
        <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">
          Checkout cancelled — no payment was taken
        </h1>
        <p className="mt-3 text-slate-600">
          Your order is still saved with us. You can complete the payment any time from this page or from your orders
          dashboard — the price is locked to the listing on our server.
        </p>

        {order ? (
          <div className="mx-auto mt-7 max-w-md rounded-2xl bg-slate-50 p-4 text-left ring-1 ring-slate-200">
            <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
              <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
                Order #{orderCode(order.id)}
              </span>
              <span className="text-sm font-extrabold text-slate-900">{formatTaka(order.amount)}</span>
            </div>
            <dl className="mt-3 space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Item</dt>
                <dd className="max-w-[65%] truncate text-right font-medium text-slate-900">{order.listing?.title}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Seller</dt>
                <dd className="max-w-[65%] truncate text-right font-medium text-slate-900">{order.sellerName || "Bechedaw Seller"}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-slate-500">Payment status</dt>
                <dd className="font-semibold text-amber-700">Unpaid · awaiting payment</dd>
              </div>
            </dl>
          </div>
        ) : orderId ? (
          <p className="mx-auto mt-6 max-w-md rounded-2xl bg-slate-50 p-4 text-sm text-slate-600 ring-1 ring-slate-200">
            We couldn&apos;t load the order summary right now, but your order is safe. Open your orders dashboard to view
            it.
          </p>
        ) : null}

        {order && !canRetry ? (
          <p className="mt-5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-700">
            This order is no longer awaiting payment (status: {order.status.replace("_", " ")}
            {order.paymentStatus === "paid" ? " · paid" : ""}). Check the order page for the latest details.
          </p>
        ) : null}

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          {canRetry ? (
            <button type="button" className="btn-primary btn-lg" onClick={retryPayment} disabled={retrying}>
              {retrying ? <Spinner className="h-4 w-4" /> : <CreditCard className="h-4 w-4" />}
              {retrying ? "Starting secure checkout…" : "Try payment again"}
            </button>
          ) : null}
          {orderId ? (
            <Link href={`/dashboard/user/orders/${orderId}`} className="btn-secondary btn-lg">
              View order
            </Link>
          ) : (
            <Link href="/dashboard/user/orders" className="btn-secondary btn-lg">
              My orders
            </Link>
          )}
          <Link href="/listings" className="btn-ghost btn-lg">
            <ShoppingBag className="h-4 w-4" /> Keep browsing
          </Link>
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-brand-600" /> You&apos;re still logged in</span>
          <span className="inline-flex items-center gap-1.5"><RefreshCw className="h-4 w-4 text-brand-600" /> Retry anytime — the old session is replaced securely</span>
        </div>
        <Link href="/dashboard/user/orders" className="link mt-5 inline-flex items-center gap-1 text-sm">
          <ArrowLeft className="h-4 w-4" /> Back to my orders
        </Link>
      </div>
    </div>
  );
}

export default function PaymentCancelPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading…" />}>
      <PaymentCancelContent />
    </Suspense>
  );
}
