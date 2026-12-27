"use client";

import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { AtSign, BadgeCheck, CalendarDays, Image as ImageIcon, MapPin, Phone, Save, Store, UserRound } from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { SellerStatusBadge } from "@/components/dashboard/OrderBits";
import SafeImage from "@/components/ui/SafeImage";
import { Spinner } from "@/components/ui";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/lib/api";
import { formatDate, roleLabel } from "@/lib/format";

export default function ProfilePage() {
  const { user, role, sellerStatus, refresh, loading } = useAuth();
  const [form, setForm] = useState({
    name: "",
    profileImage: "",
    phone: "",
    address: "",
    businessName: "",
    businessDescription: "",
  });
  const [initialized, setInitialized] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!user || initialized) return;
    setForm({
      name: user.name || "",
      profileImage: user.profileImage || "",
      phone: user.phone || "",
      address: user.address || "",
      businessName: user.businessName || "",
      businessDescription: user.businessDescription || "",
    });
    setInitialized(true);
  }, [user, initialized]);

  const update = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const onSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    if (form.name.trim().length < 2) return setError("Please enter your name (at least 2 characters).");
    if (form.phone.trim() && !/^[0-9+\-\s()]{6,30}$/.test(form.phone.trim())) {
      return setError("Please enter a valid phone number (digits, spaces, +, - and brackets only).");
    }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        profileImage: form.profileImage.trim(),
        phone: form.phone.trim(),
        address: form.address.trim(),
      };
      if (role === "seller") {
        payload.businessName = form.businessName.trim();
        payload.businessDescription = form.businessDescription.trim();
      }
      await api.patch("/api/users/me", payload);
      await refresh();
      toast.success("Profile updated successfully.");
    } catch (err) {
      setError(err?.message || "Could not update your profile. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell
      title="Profile"
      description="Manage your personal details, contact info and profile photo."
    >
      <div className="grid gap-6 lg:grid-cols-12">
        {/* Profile form */}
        <form onSubmit={onSubmit} className="card p-5 sm:p-7 lg:col-span-8" noValidate>
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <UserRound className="h-5 w-5 text-brand-600" /> Personal information
          </h2>
          <p className="mt-1 text-sm text-slate-500">This is how you appear to buyers and sellers on Bechedaw.</p>

          <div className="mt-6 flex flex-col gap-4 rounded-2xl bg-slate-50 p-4 sm:flex-row sm:items-center">
            <SafeImage
              src={form.profileImage}
              fallback="/avatar.svg"
              alt={form.name || "Profile photo"}
              className="h-18 w-18 shrink-0 rounded-2xl object-cover ring-2 ring-white"
            />
            <div className="min-w-0 flex-1">
              <label className="label" htmlFor="profile-image">Profile photo URL</label>
              <div className="relative">
                <ImageIcon className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="profile-image"
                  type="url"
                  className="input pl-10"
                  value={form.profileImage}
                  onChange={update("profileImage")}
                  placeholder="https://example.com/photo.jpg"
                  maxLength={1000}
                />
              </div>
              <p className="mt-1.5 text-xs text-slate-500">Paste a link to any photo, or leave empty to use your initials avatar.</p>
            </div>
          </div>

          <div className="mt-5 grid gap-5 sm:grid-cols-2">
            <div>
              <label className="label" htmlFor="profile-name">Full name</label>
              <div className="relative">
                <UserRound className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="profile-name"
                  className="input pl-10"
                  required
                  minLength={2}
                  maxLength={80}
                  value={form.name}
                  onChange={update("name")}
                  autoComplete="name"
                  placeholder="Your full name"
                />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="profile-email">Email address</label>
              <div className="relative">
                <AtSign className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="profile-email"
                  className="input pl-10"
                  value={user?.email || ""}
                  disabled
                  readOnly
                />
              </div>
              <p className="mt-1.5 text-xs text-slate-500">Your sign-in email can&apos;t be changed here.</p>
            </div>
            <div>
              <label className="label" htmlFor="profile-phone">Phone number</label>
              <div className="relative">
                <Phone className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="profile-phone"
                  type="tel"
                  className="input pl-10"
                  value={form.phone}
                  onChange={update("phone")}
                  maxLength={30}
                  autoComplete="tel"
                  placeholder="e.g. 01712345678"
                />
              </div>
            </div>
            <div>
              <label className="label" htmlFor="profile-address">Address</label>
              <div className="relative">
                <MapPin className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  id="profile-address"
                  className="input pl-10"
                  value={form.address}
                  onChange={update("address")}
                  maxLength={300}
                  autoComplete="street-address"
                  placeholder="House, road, area, city"
                />
              </div>
            </div>
          </div>

          {role === "seller" ? (
            <div className="mt-7 border-t border-slate-100 pt-6">
              <h3 className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Store className="h-4.5 w-4.5 text-brand-600" /> Business details
                {sellerStatus === "approved" ? (
                  <span className="inline-flex items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-bold text-brand-700 ring-1 ring-brand-200">
                    <BadgeCheck className="h-3 w-3" /> Verified
                  </span>
                ) : null}
              </h3>
              <p className="mt-1 text-sm text-slate-500">Shown to buyers on your listings and seller profile.</p>
              <div className="mt-4 space-y-5">
                <div>
                  <label className="label" htmlFor="profile-business-name">Business / shop name</label>
                  <input
                    id="profile-business-name"
                    className="input"
                    maxLength={100}
                    value={form.businessName}
                    onChange={update("businessName")}
                    placeholder="e.g. Radwan's Gadget Hub"
                  />
                </div>
                <div>
                  <label className="label" htmlFor="profile-business-desc">Business description</label>
                  <textarea
                    id="profile-business-desc"
                    className="textarea"
                    rows={4}
                    maxLength={1500}
                    value={form.businessDescription}
                    onChange={update("businessDescription")}
                    placeholder="Tell buyers what you sell and how you ship…"
                  />
                  <p className="mt-1 text-xs text-slate-500">{form.businessDescription.length}/1500 characters</p>
                </div>
              </div>
            </div>
          ) : null}

          {error ? (
            <p className="mt-5 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700" role="alert">
              {error}
            </p>
          ) : null}

          <div className="mt-7 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-5">
            <button type="submit" className="btn-primary" disabled={saving || loading}>
              {saving ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />}
              {saving ? "Saving changes…" : "Save changes"}
            </button>
            <button
              type="button"
              className="btn-ghost"
              disabled={saving}
              onClick={() => {
                if (!user) return;
                setError(null);
                setForm({
                  name: user.name || "",
                  profileImage: user.profileImage || "",
                  phone: user.phone || "",
                  address: user.address || "",
                  businessName: user.businessName || "",
                  businessDescription: user.businessDescription || "",
                });
              }}
            >
              Reset
            </button>
          </div>
        </form>

        {/* Account summary */}
        <aside className="space-y-6 lg:col-span-4">
          <section className="card p-5 sm:p-6">
            <h2 className="text-base font-bold text-slate-900">Account</h2>
            <dl className="mt-4 space-y-3.5 text-sm">
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Role</dt>
                <dd className="font-semibold text-slate-900">{roleLabel(role, sellerStatus)}</dd>
              </div>
              {role === "seller" || sellerStatus ? (
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-slate-500">Seller status</dt>
                  <dd>
                    <SellerStatusBadge status={sellerStatus || "pending"} />
                  </dd>
                </div>
              ) : null}
              <div className="flex items-center justify-between gap-3">
                <dt className="flex items-center gap-1.5 text-slate-500">
                  <CalendarDays className="h-3.5 w-3.5" /> Joined
                </dt>
                <dd className="font-semibold text-slate-900">{formatDate(user?.createdAt)}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Wishlist items</dt>
                <dd className="font-semibold text-slate-900">{user?.wishlistCount || 0}</dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-slate-500">Account status</dt>
                <dd>
                  <span className="badge bg-emerald-50 text-emerald-700 ring-emerald-200">Active</span>
                </dd>
              </div>
            </dl>
          </section>

          <section className="rounded-2xl border border-brand-200 bg-brand-50 p-5 text-sm text-brand-900">
            <p className="font-bold">Privacy &amp; security</p>
            <p className="mt-1.5 text-xs leading-relaxed text-brand-800">
              Your personal details are only used to run your account, deliver orders and keep the marketplace safe. We
              never share your email or address publicly. To change your password, sign out and use the account recovery
              options on the login page.
            </p>
          </section>
        </aside>
      </div>
    </DashboardShell>
  );
}
