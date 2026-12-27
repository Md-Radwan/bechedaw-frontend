"use client";

import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import {
  ArrowRight,
  BadgeCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  HelpCircle,
  Hourglass,
  LogIn,
  Package,
  RefreshCw,
  ShieldAlert,
  Undo2,
  XCircle,
} from "lucide-react";
import { PageLoader, Spinner } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { formatDateTime, formatTaka, orderCode } from "@/lib/format";

const MAX_POLLS = 10;
const POLL_INTERVAL = 3000;

function StateCard({ icon: Icon, tone = "brand", title, children, actions }) {
  const tones = {
    brand: "bg-brand-50 text-brand-700 ring-brand-200",
    green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    amber: "bg-amber-50 text-amber-700 ring-amber-200",
    red: "bg-rose-50 text-rose-700 ring-rose-200",
    slate: "bg-slate-100 text-slate-700 ring-slate-200",
  };
  return (
    <div className="card mx-auto max-w-2xl p-7 text-center sm:p-10">
      <span className={`mx-auto flex h-18 w-18 items-center justify-center rounded-full ring-1 ${tones[tone]}`}>
        <Icon className="h-9 w-9" />
      </span>
      <h1 className="mt-5 text-2xl font-extrabold tracking-tight text-slate-900 sm:text-3xl">{title}</h1>
      <div className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">{children}</div>
      {actions ? <div className="mt-7 flex flex-wrap justify-center gap-3">{actions}</div> : null}
    </div>
  );
}

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id") || "";
  const orderIdParam = searchParams.get("order_id") || "";
  const queryString = searchParams.toString();

  const { isAuthenticated, loading: authLoading, refresh } = useAuth();

  const [phase, setPhase] = useState("loading");
  const [message, setMessage] = useState("");
  const [payment, setPayment] = useState(null);
  const [order, setOrder] = useState(null);
  const [attempts, setAttempts] = useState(0);
  const [retrying, setRetrying] = useState(false);
  const verifiedRef = useRef(false);
  const pollTimerRef = useRef(null);

  const orderId = payment?.orderId || orderIdParam;

  const loadOrder = useCallback(async (id) => {
    if (!id) return;
    try {
      const res = await api.get(`/api/orders/${id}`);
      setOrder(res.data?.order || null);
    } catch {
      /* order summary is optional */
    }
  }, []);

  const applyResult = useCallback(
    (data, fallbackOrderId) => {
      setPayment(data || null);
      const status = data?.status;
      setMessage(data?.message || "");
      if (status === "paid") {
        setPhase("paid");
        refresh();
        loadOrder(data.orderId || fallbackOrderId);
      } else if (status === "pending") {
        setPhase("pending");
      } else if (status === "expired") {
        setPhase("expired");
      } else if (status === "refunded") {
        setPhase("refunded");
        refresh();
        loadOrder(data.orderId || fallbackOrderId);
      } else if (status === "failed") {
        setPhase("failed");
      } else if (status === "unpaid") {
        setPhase("unpaid");
      } else {
        setPhase("pending");
      }
    },
    [loadOrder, refresh],
  );

  const verify = useCallback(async () => {
    if (!sessionId) {
      setPhase("missing");
      return;
    }
    setPhase("verifying");
    setMessage("");
    try {
      const res = await api.post("/api/payments/verify", { sessionId });
      applyResult(res.data, orderIdParam);
    } catch (error) {
      if (error?.status === 401) {
        setPhase("unauthenticated");
        return;
      }
      setPhase("error");
      setMessage(error?.message || "We couldn't confirm your payment right now. Your order is safe — please try again.");
    }
  }, [sessionId, applyResult, orderIdParam]);

  const checkStatus = useCallback(async () => {
    if (!orderId) {
      setPhase("missing");
      return false;
    }
    try {
      const res = await api.get(`/api/payments/status/${orderId}`);
      applyResult(res.data, orderId);
      return true;
    } catch (error) {
      if (error?.status === 401) {
        setPhase("unauthenticated");
        return false;
      }
      return false;
    }
  }, [orderId, applyResult]);

  // First load: if we have a session_id, ask the backend to verify it directly with Stripe.
  useEffect(() => {
    if (authLoading) return;
    if (!isAuthenticated) {
      setPhase("unauthenticated");
      return;
    }
    if (verifiedRef.current) return;
    verifiedRef.current = true;
    if (sessionId) verify();
    else if (orderIdParam) checkStatus();
    else setPhase("missing");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [authLoading, isAuthenticated]);

  // Limited polling while payment is still being confirmed by Stripe.
  useEffect(() => {
    if (phase !== "pending" || attempts >= MAX_POLLS) return undefined;
    pollTimerRef.current = setTimeout(async () => {
      setAttempts((count) => count + 1);
      const ok = await checkStatus();
      if (!ok) setAttempts((count) => count + 1);
    }, POLL_INTERVAL);
    return () => clearTimeout(pollTimerRef.current);
  }, [phase, attempts, checkStatus]);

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
    } finally {
      setRetrying(false);
    }
  };

  if (authLoading) return <PageLoader label="Loading payment confirmation…" />;

  const orderBox =
    order && (phase === "paid" || phase === "pending" || phase === "refunded" || phase === "failed" || phase === "expired") ? (
      <div className="mx-auto mt-7 max-w-md rounded-2xl bg-slate-50 p-4 text-left ring-1 ring-slate-200">
        <div className="flex items-center justify-between gap-3 border-b border-slate-200 pb-3">
          <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Order #{orderCode(order.id)}</span>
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
          {order.paidAt ? (
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Paid on</dt>
              <dd className="text-right font-medium text-slate-900">{formatDateTime(order.paidAt)}</dd>
            </div>
          ) : null}
          {payment?.transactionId ? (
            <div className="flex justify-between gap-4">
              <dt className="text-slate-500">Transaction</dt>
              <dd className="max-w-[65%] truncate text-right font-mono text-xs text-slate-700">{payment.transactionId}</dd>
            </div>
          ) : null}
        </dl>
      </div>
    ) : null;

  if (phase === "unauthenticated") {
    return (
      <div className="container-page py-14">
        <StateCard
          icon={LogIn}
          tone="brand"
          title="Log in to confirm your payment"
          actions={
            <>
              <Link href={`/login?next=${encodeURIComponent(`/payment/success?${queryString}`)}`} className="btn-primary btn-lg">
                <LogIn className="h-4 w-4" /> Log in to continue
              </Link>
              <Link href="/" className="btn-secondary btn-lg">Back to home</Link>
            </>
          }
        >
          For your security, payment confirmation is only shown to the buyer who placed the order. Log in with the same
          account you used at checkout.
        </StateCard>
      </div>
    );
  }

  if (phase === "loading" || phase === "verifying") {
    return (
      <div className="container-page py-14">
        <StateCard icon={CreditCard} tone="brand" title="Verifying your payment with Stripe…">
          <span className="mx-auto flex max-w-sm flex-col items-center gap-3">
            <Spinner className="h-6 w-6 text-brand-600" />
            Please keep this page open for a few seconds. We&apos;re confirming the payment directly with Stripe — you
            will never be charged twice.
          </span>
        </StateCard>
      </div>
    );
  }

  if (phase === "paid") {
    return (
      <div className="container-page py-14">
        <StateCard
          icon={CheckCircle2}
          tone="green"
          title="Payment confirmed — thank you!"
          actions={
            <>
              {orderId ? (
                <Link href={`/dashboard/user/orders/${orderId}`} className="btn-primary btn-lg">
                  <Package className="h-4 w-4" /> View order details
                </Link>
              ) : null}
              <Link href="/listings" className="btn-secondary btn-lg">
                Continue shopping <ArrowRight className="h-4 w-4" />
              </Link>
            </>
          }
        >
          <p>
            {message || "Your payment was verified."} The seller has been notified and will prepare your item for
            shipping. You&apos;ll get a notification as soon as it&apos;s on the way.
          </p>
          {orderBox}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-xs text-slate-500">
            <span className="inline-flex items-center gap-1.5"><BadgeCheck className="h-4 w-4 text-brand-600" /> Verified server-side with Stripe</span>
            <span className="inline-flex items-center gap-1.5"><ShieldAlert className="h-4 w-4 text-brand-600" /> Only buyers with delivered orders can leave reviews</span>
          </div>
        </StateCard>
      </div>
    );
  }

  if (phase === "pending") {
    const exhausted = attempts >= MAX_POLLS;
    return (
      <div className="container-page py-14">
        <StateCard
          icon={Hourglass}
          tone="amber"
          title={exhausted ? "Still waiting for Stripe to finalize" : "Confirming your payment…"}
          actions={
            <>
              <button type="button" className="btn-primary btn-lg" onClick={() => { setAttempts(0); checkStatus(); }}>
                <RefreshCw className="h-4 w-4" /> Check status now
              </button>
              {orderId ? (
                <Link href={`/dashboard/user/orders/${orderId}`} className="btn-secondary btn-lg">
                  View my order
                </Link>
              ) : null}
            </>
          }
        >
          <p>
            {exhausted
              ? "Stripe hasn't finalized this payment yet. This can happen with some banks. Don't worry — your order stays pending and you won't be marked as paid until Stripe confirms it. You can safely check again in a moment."
              : message || "We're waiting for Stripe to confirm the payment. This usually takes just a few seconds."}
          </p>
          {!exhausted ? (
            <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-amber-50 px-3.5 py-1.5 text-xs font-semibold text-amber-800 ring-1 ring-amber-200">
              <Spinner className="h-3.5 w-3.5" /> Auto-checking… attempt {Math.min(attempts + 1, MAX_POLLS)} of {MAX_POLLS}
            </p>
          ) : null}
          {orderBox}
          {orderId ? (
            <p className="mt-5 text-sm">
              Paid by a different card or session?{" "}
              <button type="button" onClick={retryPayment} disabled={retrying} className="link inline-flex items-center gap-1">
                {retrying ? <Spinner className="h-3.5 w-3.5" /> : null} Start a fresh payment
              </button>
            </p>
          ) : null}
        </StateCard>
      </div>
    );
  }

  if (phase === "failed" || phase === "expired") {
    return (
      <div className="container-page py-14">
        <StateCard
          icon={XCircle}
          tone="red"
          title={phase === "expired" ? "Checkout session expired" : "Payment not completed"}
          actions={
            <>
              {orderId ? (
                <button type="button" className="btn-primary btn-lg" onClick={retryPayment} disabled={retrying}>
                  {retrying ? <Spinner className="h-4 w-4" /> : <RefreshCw className="h-4 w-4" />}
                  {retrying ? "Starting new payment…" : "Retry payment"}
                </button>
              ) : null}
              {orderId ? (
                <Link href={`/dashboard/user/orders/${orderId}`} className="btn-secondary btn-lg">View my order</Link>
              ) : (
                <Link href="/dashboard/user/orders" className="btn-primary btn-lg">My orders</Link>
              )}
            </>
          }
        >
          <p>{message || "No money was taken for this attempt. Your order is still saved and you can retry payment at any time."}</p>
          {orderBox}
          <p className="mt-4 text-xs text-slate-500">
            You have not been signed out. If you see a charge on your card statement, please contact Bechedaw support with
            order #{orderCode(orderId || "")}.
          </p>
        </StateCard>
      </div>
    );
  }

  if (phase === "refunded") {
    return (
      <div className="container-page py-14">
        <StateCard
          icon={Undo2}
          tone="amber"
          title="Payment refunded"
          actions={
            orderId ? (
              <Link href={`/dashboard/user/orders/${orderId}`} className="btn-primary btn-lg">View order details</Link>
            ) : null
          }
        >
          <p>{message || "This payment has been refunded to your original payment method."}</p>
          {orderBox}
        </StateCard>
      </div>
    );
  }

  if (phase === "unpaid") {
    return (
      <div className="container-page py-14">
        <StateCard
          icon={CreditCard}
          tone="amber"
          title="No completed payment found yet"
          actions={
            <>
              {orderId ? (
                <button type="button" className="btn-primary btn-lg" onClick={retryPayment} disabled={retrying}>
                  {retrying ? <Spinner className="h-4 w-4" /> : <CreditCard className="h-4 w-4" />} Pay for this order
                </button>
              ) : null}
              {orderId ? (
                <Link href={`/dashboard/user/orders/${orderId}`} className="btn-secondary btn-lg">View my order</Link>
              ) : null}
            </>
          }
        >
          <p>{message || "We couldn't find a completed payment for this order. If you cancelled checkout, no money was taken."}</p>
          {orderBox}
        </StateCard>
      </div>
    );
  }

  if (phase === "missing") {
    return (
      <div className="container-page py-14">
        <StateCard
          icon={HelpCircle}
          tone="slate"
          title="Missing checkout reference"
          actions={
            <>
              <Link href="/dashboard/user/orders" className="btn-primary btn-lg">Go to my orders</Link>
              <Link href="/listings" className="btn-secondary btn-lg">Browse listings</Link>
            </>
          }
        >
          This page needs a checkout session or order reference. Open your orders dashboard to check the status of any
          purchase.
        </StateCard>
      </div>
    );
  }

  // phase === "error"
  return (
    <div className="container-page py-14">
      <StateCard
        icon={ShieldAlert}
        tone="amber"
        title="We couldn't reach Stripe just now"
        actions={
          <>
            <button type="button" className="btn-primary btn-lg" onClick={() => (sessionId ? verify() : checkStatus())}>
              <RefreshCw className="h-4 w-4" /> Try verification again
            </button>
            {orderId ? (
              <Link href={`/dashboard/user/orders/${orderId}`} className="btn-secondary btn-lg">View my order</Link>
            ) : (
              <Link href="/dashboard/user/orders" className="btn-secondary btn-lg">My orders</Link>
            )}
          </>
        }
      >
        <p>{message || "Your payment may still have gone through. Your order is safe and was NOT marked as failed — we simply couldn't confirm it right now. Please try again in a moment."}</p>
        <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-slate-100 px-3.5 py-1.5 text-xs font-semibold text-slate-700">
          <Clock className="h-3.5 w-3.5" /> You are still logged in. Nothing was charged twice.
        </p>
        {orderBox}
      </StateCard>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading payment confirmation…" />}>
      <PaymentSuccessContent />
    </Suspense>
  );
}
