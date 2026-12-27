"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import {
  Check,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Lock,
  Mail,
  ShoppingBag,
  Store,
  User,
  X,
} from "lucide-react";
import AuthShell from "@/components/auth/AuthShell";
import SafeImage from "@/components/ui/SafeImage";
import { PageLoader, Spinner } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { authClient } from "@/lib/auth-client";
import { clearApiToken } from "@/lib/api";
import { cn } from "@/lib/format";

function safeNext(value) {
  if (!value || typeof value !== "string") return null;
  if (!value.startsWith("/") || value.startsWith("//")) return null;
  if (value.startsWith("/login") || value.startsWith("/register") || value.startsWith("/signup")) return null;
  return value;
}

function avatarFor(name) {
  const seed = encodeURIComponent(name.trim() || "Bechedaw Member");
  return `https://api.dicebear.com/9.x/initials/svg?seed=${seed}&backgroundColor=15694b,27a271,14543d&textColor=ffffff&fontWeight=600`;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function RegisterContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = safeNext(searchParams.get("next"));
  const initialRole = searchParams.get("role") === "seller" ? "seller" : "user";
  const { login, isAuthenticated, loading: authLoading } = useAuth();

  const [role, setRole] = useState(initialRole);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [image, setImage] = useState(() => avatarFor(""));
  const [imageTouched, setImageTouched] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [justSignedUp, setJustSignedUp] = useState(false);

  useEffect(() => {
    if (!imageTouched) setImage(avatarFor(name));
  }, [name, imageTouched]);

  useEffect(() => {
    if (!authLoading && isAuthenticated && !justSignedUp) {
      router.replace(next || "/dashboard");
    }
  }, [authLoading, isAuthenticated, justSignedUp, next, router]);

  const passwordChecks = useMemo(
    () => [
      { label: "At least 6 characters", ok: password.length >= 6 },
      { label: "One uppercase letter", ok: /[A-Z]/.test(password) },
      { label: "One lowercase letter", ok: /[a-z]/.test(password) },
    ],
    [password],
  );
  const passwordValid = passwordChecks.every((check) => check.ok);
  const passwordsMatch = confirmPassword.length > 0 && password === confirmPassword;

  const onSubmit = async (event) => {
    event.preventDefault();
    setError(null);

    if (name.trim().length < 2) return setError("Please enter your full name (at least 2 characters).");
    if (!EMAIL_RE.test(email.trim())) return setError("Please enter a valid email address.");
    if (!image.trim() || !/^https?:\/\/\S+$/i.test(image.trim())) {
      return setError("Please enter a valid profile image URL (starting with http:// or https://).");
    }
    if (!passwordValid) return setError("Password must be at least 6 characters and include uppercase and lowercase letters.");
    if (!passwordsMatch) return setError("Passwords do not match. Please re-enter them.");

    setSubmitting(true);
    try {
      clearApiToken();
      const { error: signUpError } = await authClient.signUp.email({
        name: name.trim(),
        email: email.trim().toLowerCase(),
        password,
        image: image.trim(),
        role,
      });
      if (signUpError) {
        const message = signUpError.message || "Could not create your account.";
        setError(
          /exist/i.test(message)
            ? "An account with this email already exists. Try logging in instead."
            : message,
        );
        setSubmitting(false);
        return;
      }
      setJustSignedUp(true);
      const profile = await login();
      if (role === "seller") {
        toast.success("Your seller account is pending admin approval. Welcome to Bechedaw!");
        router.replace(next || "/dashboard/seller");
      } else {
        toast.success(`Welcome to Bechedaw${profile?.user?.name ? `, ${profile.user.name.split(" ")[0]}` : ""}!`);
        router.replace(next || "/dashboard/user");
      }
    } catch (err) {
      setError(err?.message || "Something went wrong while creating your account. Please try again.");
      setSubmitting(false);
    }
  };

  return (
    <AuthShell
      title="Create your Bechedaw account"
      subtitle="Join thousands of neighbours buying and selling safely. It only takes a minute."
      badge="Join the community"
      footer={
        <>
          Already have an account?{" "}
          <Link href={next ? `/login?next=${encodeURIComponent(next)}` : "/login"} className="link">
            Log in instead
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-5" noValidate>
        {/* Role choice */}
        <fieldset>
          <legend className="label">How do you want to use Bechedaw?</legend>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setRole("user")}
              aria-pressed={role === "user"}
              className={cn(
                "flex items-start gap-3 rounded-2xl border-2 p-3.5 text-left transition",
                role === "user"
                  ? "border-brand-500 bg-brand-50/70 ring-4 ring-brand-500/10"
                  : "border-slate-200 bg-white hover:border-slate-300",
              )}
            >
              <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", role === "user" ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600")}>
                <ShoppingBag className="h-4.5 w-4.5" />
              </span>
              <span>
                <span className="block text-sm font-bold text-slate-900">Buy</span>
                <span className="mt-0.5 block text-xs leading-snug text-slate-500">Shop great local deals right away</span>
              </span>
            </button>
            <button
              type="button"
              onClick={() => setRole("seller")}
              aria-pressed={role === "seller"}
              className={cn(
                "flex items-start gap-3 rounded-2xl border-2 p-3.5 text-left transition",
                role === "seller"
                  ? "border-brand-500 bg-brand-50/70 ring-4 ring-brand-500/10"
                  : "border-slate-200 bg-white hover:border-slate-300",
              )}
            >
              <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-xl", role === "seller" ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-600")}>
                <Store className="h-4.5 w-4.5" />
              </span>
              <span>
                <span className="block text-sm font-bold text-slate-900">Sell</span>
                <span className="mt-0.5 block text-xs leading-snug text-slate-500">Apply for a seller account (admin approval)</span>
              </span>
            </button>
          </div>
          {role === "seller" ? (
            <p className="mt-2.5 rounded-xl bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-800 ring-1 ring-amber-200">
              Seller accounts are reviewed by our admin team before you can publish listings. You can still shop as a
              buyer while you wait.
            </p>
          ) : null}
        </fieldset>

        <div>
          <label className="label" htmlFor="register-name">Full name</label>
          <div className="relative">
            <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="register-name"
              className="input pl-10"
              required
              minLength={2}
              maxLength={80}
              autoComplete="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="e.g. Ayesha Rahman"
            />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="register-email">Email address</label>
          <div className="relative">
            <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              id="register-email"
              type="email"
              className="input pl-10"
              required
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              placeholder="you@example.com"
            />
          </div>
        </div>

        <div>
          <label className="label" htmlFor="register-image">Profile photo URL</label>
          <div className="flex items-center gap-3">
            <SafeImage
              src={image}
              fallback="/avatar.svg"
              alt="Profile preview"
              className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-slate-200"
            />
            <div className="relative flex-1">
              <ImageIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="register-image"
                type="url"
                className="input pl-10"
                required
                value={image}
                onChange={(event) => {
                  setImageTouched(true);
                  setImage(event.target.value);
                }}
                placeholder="https://…"
              />
            </div>
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            We&apos;ve generated an avatar for you — paste any image URL to use your own photo.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="label" htmlFor="register-password">Password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="register-password"
                type={showPassword ? "text" : "password"}
                className="input pr-10 pl-10"
                required
                autoComplete="new-password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Create a password"
              />
              <button
                type="button"
                onClick={() => setShowPassword((show) => !show)}
                className="absolute top-1/2 right-1.5 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>
          <div>
            <label className="label" htmlFor="register-confirm">Confirm password</label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                id="register-confirm"
                type={showPassword ? "text" : "password"}
                className={cn(
                  "input pl-10",
                  confirmPassword.length > 0 && !passwordsMatch && "border-rose-300 focus:border-rose-400 focus:ring-rose-500/10",
                )}
                required
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Repeat password"
              />
            </div>
          </div>
        </div>

        <ul className="grid gap-1.5 rounded-xl bg-slate-50 p-3.5 text-xs sm:grid-cols-3" aria-label="Password requirements">
          {passwordChecks.map((check) => (
            <li key={check.label} className={cn("flex items-center gap-1.5 font-medium", check.ok ? "text-brand-700" : "text-slate-500")}>
              {check.ok ? <Check className="h-3.5 w-3.5" /> : <X className="h-3.5 w-3.5 text-slate-400" />}
              {check.label}
            </li>
          ))}
        </ul>
        {confirmPassword.length > 0 && !passwordsMatch ? (
          <p className="text-xs font-medium text-rose-600">Passwords don&apos;t match yet.</p>
        ) : null}

        {error ? (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700" role="alert">
            {error}
          </p>
        ) : null}

        <button type="submit" className="btn-primary btn-lg w-full" disabled={submitting}>
          {submitting ? <Spinner className="h-4 w-4" /> : <User className="h-4 w-4" />}
          {submitting ? "Creating your account…" : role === "seller" ? "Create seller account" : "Create my account"}
        </button>

        <p className="text-center text-xs leading-relaxed text-slate-500">
          By creating an account you agree to our{" "}
          <Link href="/terms" className="link">Terms &amp; Conditions</Link>.
        </p>
      </form>
    </AuthShell>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading sign up…" />}>
      <RegisterContent />
    </Suspense>
  );
}
