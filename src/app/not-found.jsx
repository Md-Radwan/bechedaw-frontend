import Link from "next/link";
import { ArrowLeft, Compass, Search } from "lucide-react";

export default function NotFound() {
  return (
    <div className="container-page flex min-h-[65vh] flex-col items-center justify-center py-16 text-center">
      <div className="relative">
        <p className="text-[7rem] leading-none font-black tracking-tighter text-brand-100 select-none sm:text-[10rem]">404</p>
        <span className="absolute top-1/2 left-1/2 flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-3xl bg-white text-brand-700 shadow-xl ring-1 ring-brand-100">
          <Compass className="h-10 w-10" />
        </span>
      </div>
      <h1 className="mt-6 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl">Oops! This page wandered off</h1>
      <p className="mt-3 max-w-lg text-slate-600">
        The page you&apos;re looking for doesn&apos;t exist, was moved, or the link might be broken. Let&apos;s get you
        back to the good stuff.
      </p>
      <div className="mt-8 flex flex-wrap justify-center gap-3">
        <Link href="/listings" className="btn-primary btn-lg">
          <Search className="h-4 w-4" /> Browse listings
        </Link>
        <Link href="/" className="btn-secondary btn-lg">
          <ArrowLeft className="h-4 w-4" /> Back to home
        </Link>
      </div>
    </div>
  );
}
