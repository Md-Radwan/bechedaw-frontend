"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { Eye, EyeOff, Lock, Mail } from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";
import { PageLoader, Spinner } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { authClient } from "@/lib/auth-client";
import { clearApiToken } from "@/lib/api";

function safeNext(value) {
  if (!value || typeof value !== "string") return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  if (value.startsWith("/login") || value.startsWith("/register") || value.startsWith("/signup")) return null;
  return value;
}

function dashboardHome(role, sellerStatus) {
  if (role === "admin") return "/dashboard/admin";
  if (role === "seller" && sellerStatus === "approved") return "/dashboard/seller";
  return "/dashboard/user";
}

function LoginContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get("next"));
  const { login, isAuthenticated, loading: authLoading } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [justSignedIn, setJustSignedIn] = useState(false);

  useEffect(() => {
    if (!authLoading && isAuthenticated && !justSignedIn) {
      router.replace(next || "/dashboard");
    }
  }, [authLoading, isAuthenticated, justSignedIn, next, router]);

  const onSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError("Please enter your email and password.");
      return;
    }
    setSubmitting(true);
    try {
      clearApiToken();
      const { error: signInError } = await authClient.signIn.email({
        email: email.trim().toLowerCase(),
        password,
        rememberMe: true,
      });
      if (signInError) {
        setError(signInError.message || "Invalid email or password. Please try again.");
        setSubmitting(false);
        return;
      }
      setJustSignedIn(true);
      const profile = await login();
      const target = next || dashboardHome(profile?.user?.role, profile?.user?.sellerStatus);
      toast.success(`Welcome back${profile?.user?.name ? `, ${profile.user.name.split(" ")[0]}` : ""}!`);
      router.replace(target);
    } catch (err) {
      setError(err?.message || "Something went wrong while signing in. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to manage your orders, wishlist, listings and messages."
      badge="Good to see you again"
      footer={
        <>
          New to Bechedaw?{" "}
          <Link href={next ? `/register?next=${encodeURIComponent(next)}` : "/register"} className="link">
            Create a free account
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        <div>
          <label className="label" htmlFor="login-email">Email address</label>
          <div className="relative">
            <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="login-email"
              type="email"
              className="input pl-10"
              autoComplete="email"
              required
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
            />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="login-password">Password</label>
          <div className="relative">
            <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="login-password"
              type={showPassword ? "text" : "password"}
              className="input pr-11 pl-10"
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Your password"
            />
            <button
              type="button"
              onClick={() => setShowPassword((show) => !show)}
              className="absolute top-1/2 right-2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {error ? (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700" role="alert">
            {error}
          </p>
        ) : null}

        <button type="submit" className="btn-primary btn-lg w-full" disabled={submitting}>
          {submitting ? <Spinner className="h-4 w-4" /> : <Lock className="h-4 w-4" />}
          {submitting ? "Signing you in…" : "Log in"}
        </button>
      </form>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading login…" />}>
      <LoginContent />
    </Suspense>
  );
}
