"use client";

import { useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { ArrowRight, Mail, MapPin, Phone } from "lucide-react";
import { FaFacebookF, FaInstagram, FaLinkedinIn } from "react-icons/fa6";
import { LogoMark } from "@/components/Logo";
import { api } from "@/lib/api";
import { Spinner } from "@/components/ui";

function XIcon({ className = "h-4 w-4" }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="currentColor" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231 5.45-6.231Zm-1.161 17.52h1.833L7.084 4.126H5.117l11.966 15.644Z" />
    </svg>
  );
}

const socials = [
  { label: "X (formerly Twitter)", href: "https://x.com/bechedaw", icon: XIcon },
  { label: "Facebook", href: "https://facebook.com/bechedaw", icon: FaFacebookF },
  { label: "Instagram", href: "https://instagram.com/bechedaw", icon: FaInstagram },
  { label: "LinkedIn", href: "https://linkedin.com/company/bechedaw", icon: FaLinkedinIn },
];

export default function Footer() {
  const [email, setEmail] = useState("");
  const [subscribing, setSubscribing] = useState(false);
  const [subscribed, setSubscribed] = useState(false);

  const onSubscribe = async (event) => {
    event.preventDefault();
    if (!email.trim()) return;
    setSubscribing(true);
    try {
      const res = await api.post("/api/newsletter", { email: email.trim() }, { auth: false });
      setSubscribed(true);
      setEmail("");
      toast.success(res.data?.message || "You're subscribed!");
    } catch (error) {
      toast.error(error?.message || "Could not subscribe right now. Please try again.");
    } finally {
      setSubscribing(false);
    }
  };

  return (
    <footer className="mt-auto bg-brand-950 text-brand-100">
      <div className="container-page grid gap-10 py-14 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Link href="/" className="inline-flex items-center gap-2.5">
            <LogoMark className="h-10 w-10" />
            <span className="text-2xl font-extrabold tracking-tight text-white">
              Bechedaw<span className="text-brand-300">.com</span>
            </span>
          </Link>
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-brand-200/85">
            Bechedaw.com is Bangladesh&apos;s friendly community marketplace — buy and sell pre-loved and new items
            with real people near you, backed by verified sellers and secure card payments.
          </p>
          <div className="mt-6 flex items-center gap-2.5">
            {socials.map(({ label, href, icon: Icon }) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={label}
                title={label}
                className="flex h-10 w-10 items-center justify-center rounded-xl bg-white/8 text-brand-100 ring-1 ring-white/10 transition hover:-translate-y-0.5 hover:bg-brand-500 hover:text-white"
              >
                <Icon className="h-4 w-4" />
              </a>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 lg:col-span-5">
          <div>
            <h3 className="text-sm font-bold tracking-wider text-white uppercase">Marketplace</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-brand-200/85">
              <li><Link href="/listings" className="transition hover:text-white">Browse Listings</Link></li>
              <li><Link href="/categories" className="transition hover:text-white">Categories</Link></li>
              <li><Link href="/become-seller" className="transition hover:text-white">Become a Seller</Link></li>
              <li><Link href="/dashboard/user/wishlist" className="transition hover:text-white">Wishlist</Link></li>
            </ul>
          </div>
          <div>
            <h3 className="text-sm font-bold tracking-wider text-white uppercase">Company</h3>
            <ul className="mt-4 space-y-2.5 text-sm text-brand-200/85">
              <li><Link href="/about" className="transition hover:text-white">About Us</Link></li>
              <li><Link href="/contact" className="transition hover:text-white">Contact</Link></li>
              <li><Link href="/terms" className="transition hover:text-white">Terms &amp; Conditions</Link></li>
              <li><Link href="/login" className="transition hover:text-white">Log In</Link></li>
            </ul>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <h3 className="text-sm font-bold tracking-wider text-white uppercase">Get in touch</h3>
            <ul className="mt-4 space-y-3 text-sm text-brand-200/85">
              <li className="flex items-start gap-2.5">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" /> Dhaka, Bangladesh
              </li>
              <li className="flex items-start gap-2.5">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" /> support@bechedaw.com
              </li>
              <li className="flex items-start gap-2.5">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-brand-300" /> +880 1700-000000
              </li>
            </ul>
          </div>
        </div>

        <div className="lg:col-span-3">
          <h3 className="text-sm font-bold tracking-wider text-white uppercase">Deals in your inbox</h3>
          <p className="mt-3 text-sm text-brand-200/85">
            Join our newsletter for fresh community listings, seller tips and seasonal picks. No spam, ever.
          </p>
          <form onSubmit={onSubscribe} className="mt-4">
            <div className="flex items-center gap-2 rounded-2xl bg-white/8 p-1.5 ring-1 ring-white/15 focus-within:ring-brand-400">
              <input
                type="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                aria-label="Email address for newsletter"
                className="min-w-0 flex-1 bg-transparent px-3 py-2 text-sm text-white placeholder:text-brand-200/55 focus:outline-none"
              />
              <button
                type="submit"
                disabled={subscribing}
                className="btn bg-brand-500 px-3.5 py-2 text-white hover:bg-brand-400 disabled:opacity-60"
                aria-label="Subscribe to newsletter"
              >
                {subscribing ? <Spinner className="h-4 w-4" /> : <ArrowRight className="h-4 w-4" />}
              </button>
            </div>
            {subscribed ? (
              <p className="mt-2 text-xs font-medium text-brand-300">You&apos;re on the list — thanks for subscribing!</p>
            ) : (
              <p className="mt-2 text-xs text-brand-200/60">Unsubscribe anytime with one click.</p>
            )}
          </form>
        </div>
      </div>

      <div className="border-t border-white/10">
        <div className="container-page flex flex-col items-center justify-between gap-3 py-5 text-xs text-brand-200/70 sm:flex-row">
          <p>© {new Date().getFullYear()} Bechedaw.com — All rights reserved.</p>
          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
            <Link href="/terms" className="transition hover:text-white">Terms &amp; Conditions</Link>
            <Link href="/about" className="transition hover:text-white">About</Link>
            <Link href="/contact" className="transition hover:text-white">Support</Link>
            <span className="hidden sm:inline">Made with care for Bangladeshi communities</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
