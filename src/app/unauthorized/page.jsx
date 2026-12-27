"use client";

import Link from "next/link";
import { ArrowLeft, LayoutDashboard, LockKeyhole, ShieldAlert } from "lucide-react";
import { useAuth } from "@/context/AuthContext";

export default function UnauthorizedPage() {
  const { isAuthenticated, role, sellerStatus } = useAuth();

  const home =
    role === "admin" ? "/dashboard/admin" : role === "seller" && sellerStatus === "approved" ? "/dashboard/seller" : "/dashboard/user";

  return (
    <div className="container-page flex min-h-[65vh] flex-col items-center justify-center py-16 text-center">
      <div className="relative">
        <span className="flex h-20 w-20 items-center justify-center rounded-3xl bg-rose-50 text-rose-600 ring-1 ring-rose-200">
          <ShieldAlert className="h-10 w-10" />
        </span>
        <span className="absolute -right-2 -bottom-2 flex h-8 w-8 items-center justify-center rounded-xl bg-white text-slate-600 shadow-md ring-1 ring-slate-200">
          <LockKeyhole className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-7 text-sm font-bold tracking-[0.2em] text-rose-600 uppercase">Error 403 · Access denied</p>
      <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">You don&apos;t have permission to view this page</h1>
      <p className="mt-3 max-w-lg text-slate-600">
        This area is restricted to a different account role. If you think this is a mistake, make sure you&apos;re
        signed in with the right account, or head back to your own dashboard.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        {isAuthenticated ? (
          <Link href={home} className="btn-primary btn-lg">
            <LayoutDashboard className="h-4 w-4" /> Go to my dashboard
          </Link>
        ) : (
          <Link href="/login" className="btn-primary btn-lg">
            <LockKeyhole className="h-4 w-4" /> Log in
          </Link>
        )}
        <Link href="/" className="btn-secondary btn-lg">
          <ArrowLeft className="h-4 w-4" /> Back to home
        </Link>
      </div>
    </div>
  );
}
