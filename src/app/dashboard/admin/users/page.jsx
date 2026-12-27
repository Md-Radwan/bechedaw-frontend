"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Ban, Eye, RefreshCw, ShieldCheck, Store, Users } from "lucide-react";
import toast from "react-hot-toast";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { SearchBox, TableWrap } from "@/components/dashboard/AdminBits";
import { FilterTabs, OrderStatusBadge, PaymentStatusBadge, SellerStatusBadge } from "@/components/dashboard/OrderBits";
import { useListParams } from "@/components/dashboard/useListParams";
import SafeImage from "@/components/ui/SafeImage";
import { Badge, ConfirmDialog, EmptyState, ErrorState, Modal, PageLoader, Pagination, Spinner } from "@/components/ui";
import { api, buildQuery } from "@/lib/api";
import { formatDate, formatNumber, formatTaka, orderCode, roleLabel } from "@/lib/format";

const ROLE_TABS = [
  { value: "all", label: "All roles" },
  { value: "user", label: "Buyers" },
  { value: "seller", label: "Sellers" },
  { value: "admin", label: "Admins" },
];

const STATUS_TABS = [
  { value: "all", label: "All accounts" },
  { value: "active", label: "Active" },
  { value: "banned", label: "Banned" },
];

function roleTone(role) {
  if (role === "admin") return "violet";
  if (role === "seller") return "brand";
  return "sky";
}

function UserDetailModal({ userId, open, onClose, onChanged }) {
  const [detail, setDetail] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [promoting, setPromoting] = useState(false);
  const [confirmPromote, setConfirmPromote] = useState(false);

  const load = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.get(`/api/admin/users/${userId}`);
      setDetail(res.data || null);
    } catch (err) {
      setError(err?.message || "Could not load this account.");
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (!open || !userId) {
      setDetail(null);
      setConfirmPromote(false);
      return;
    }
    load();
  }, [open, userId, load]);

  const promote = async () => {
    setPromoting(true);
    try {
      await api.patch(`/api/admin/users/${userId}/promote`, {});
      toast.success("Account promoted to an approved seller.");
      setConfirmPromote(false);
      await load();
      onChanged?.();
    } catch (err) {
      toast.error(err?.message || "Could not promote this account.");
      setConfirmPromote(false);
    } finally {
      setPromoting(false);
    }
  };

  const user = detail?.user;
  const stats = detail?.stats || {};
  const recentOrders = detail?.recentOrders || [];
  const canPromote = user && user.role !== "admin" && !(user.role === "seller" && user.sellerStatus === "approved") && !user.isBanned;

  return (
    <>
      <Modal
        open={open && !confirmPromote}
        onClose={onClose}
        title={user ? user.name || "Member account" : "Account details"}
        description={user?.email}
        size="lg"
        footer={
          user ? (
            <>
              <button type="button" className="btn-secondary" onClick={onClose}>
                Close
              </button>
              {canPromote ? (
                <button type="button" className="btn-primary" onClick={() => setConfirmPromote(true)}>
                  <Store className="h-4 w-4" /> Promote to seller
                </button>
              ) : null}
            </>
          ) : (
            <button type="button" className="btn-secondary" onClick={onClose}>
              Close
            </button>
          )
        }
      >
        {loading ? (
          <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
            <Spinner className="h-5 w-5 text-brand-600" /> Loading account…
          </div>
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : user ? (
          <div className="space-y-5">
            <div className="flex items-start gap-4">
              <SafeImage
                src={user.profileImage}
                fallback="/avatar.svg"
                alt={user.name}
                className="h-16 w-16 shrink-0 rounded-2xl object-cover ring-1 ring-slate-200"
              />
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge tone={roleTone(user.role)}>{roleLabel(user.role, user.sellerStatus)}</Badge>
                  {user.sellerStatus ? <SellerStatusBadge status={user.sellerStatus} /> : null}
                  {user.isBanned ? <Badge tone="rose">Banned</Badge> : <Badge tone="emerald">Active</Badge>}
                </div>
                <p className="mt-2 text-sm text-slate-600">
                  Joined {formatDate(user.createdAt)}
                  {user.phone ? ` · ${user.phone}` : ""}
                </p>
                {user.address ? <p className="mt-0.5 text-sm text-slate-500">{user.address}</p> : null}
                {user.businessName ? (
                  <p className="mt-1 text-sm text-slate-600">
                    Business: <span className="font-semibold text-slate-800">{user.businessName}</span>
                  </p>
                ) : null}
                {user.isBanned && user.bannedReason ? (
                  <p className="mt-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-800">
                    Ban reason: {user.bannedReason}
                    {user.bannedAt ? ` (${formatDate(user.bannedAt)})` : ""}
                  </p>
                ) : null}
                {user.sellerRejectionNote ? (
                  <p className="mt-2 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
                    Seller note: {user.sellerRejectionNote}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Orders as buyer", value: formatNumber(stats.ordersAsBuyer) },
                { label: "Orders as seller", value: formatNumber(stats.ordersAsSeller) },
                { label: "Total spent", value: formatTaka(stats.totalSpent || 0) },
                { label: "Total earned", value: formatTaka(stats.totalEarned || 0) },
              ].map((item) => (
                <div key={item.label} className="rounded-2xl bg-slate-50 p-3.5">
                  <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">{item.label}</p>
                  <p className="mt-1 text-base font-extrabold text-slate-900">{item.value}</p>
                </div>
              ))}
            </div>

            {detail.latestApplication ? (
              <div className="rounded-2xl border border-slate-200 p-4 text-sm">
                <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Latest seller application</p>
                <p className="mt-1 font-semibold text-slate-900">{detail.latestApplication.businessName}</p>
                <p className="mt-0.5 text-xs text-slate-500">
                  Status: {detail.latestApplication.status} · {formatDate(detail.latestApplication.createdAt)}
                </p>
              </div>
            ) : null}

            <div>
              <h3 className="text-sm font-bold text-slate-900">Recent orders</h3>
              {recentOrders.length === 0 ? (
                <p className="mt-2 rounded-xl bg-slate-50 px-4 py-4 text-sm text-slate-500">No orders for this account yet.</p>
              ) : (
                <ul className="mt-2 divide-y divide-slate-100">
                  {recentOrders.map((order) => (
                    <li key={order.id} className="flex flex-wrap items-center gap-2 py-2.5 text-sm">
                      <Link
                        href={`/dashboard/admin/orders/${order.id}`}
                        className="font-semibold text-brand-700 hover:underline"
                        onClick={onClose}
                      >
                        #{orderCode(order.id)}
                      </Link>
                      <span className="min-w-0 flex-1 truncate text-slate-600">{order.listingTitle || "Order"}</span>
                      <OrderStatusBadge status={order.status} />
                      <PaymentStatusBadge status={order.paymentStatus} />
                      <span className="w-24 shrink-0 text-right font-bold text-slate-900">{formatTaka(order.amount)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        ) : null}
      </Modal>

      <ConfirmDialog
        open={confirmPromote}
        onClose={() => !promoting && setConfirmPromote(false)}
        onConfirm={promote}
        loading={promoting}
        title="Promote to approved seller?"
        description="The account gets seller access immediately without a separate application."
        confirmLabel={promoting ? "Promoting…" : "Yes, promote to seller"}
      >
        <p className="text-sm leading-relaxed text-slate-600">
          <strong className="text-slate-900">{user?.name || user?.email}</strong> will be switched to an approved seller
          account and can start listing items right away. They will be notified.
        </p>
      </ConfirmDialog>
    </>
  );
}

function AdminUsersContent() {
  const { searchParams, setParams } = useListParams();
  const role = searchParams.get("role") || "all";
  const status = searchParams.get("status") || "all";
  const search = searchParams.get("search") || "";
  const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [detailId, setDetailId] = useState(null);
  const [banTarget, setBanTarget] = useState(null); // user object or "detail" mode
  const [detailUser, setDetailUser] = useState(null);
  const [banReason, setBanReason] = useState("");
  const [banBusy, setBanBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = buildQuery({ role, status, search, page, limit: 10 });
      const res = await api.get(`/api/admin/users${qs}`);
      setItems(res.data || []);
      setMeta(res.meta || null);
    } catch (err) {
      setError(err?.message || "Could not load users.");
    } finally {
      setLoading(false);
    }
  }, [role, status, search, page]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  const onSearch = useCallback((term) => setParams({ search: term, page: "" }), [setParams]);

  const openBan = async (user) => {
    setBanReason("");
    if (user.isBanned) {
      setBanTarget(user);
      return;
    }
    setBanTarget(user);
  };

  const submitBan = async () => {
    if (!banTarget) return;
    const banning = !banTarget.isBanned;
    if (banning && banReason.trim() && banReason.trim().length < 3) {
      toast.error("Please write a slightly longer reason, or leave it blank.");
      return;
    }
    setBanBusy(true);
    try {
      await api.patch(`/api/admin/users/${banTarget.id}/ban`, {
        banned: banning,
        ...(banning ? { reason: banReason.trim() } : {}),
      });
      toast.success(banning ? "Account banned. Active sessions were revoked." : "Account restored.");
      setBanTarget(null);
      setBanReason("");
      setReloadKey((key) => key + 1);
      // Keep an open detail modal in sync.
      if (detailId) {
        try {
          const res = await api.get(`/api/admin/users/${detailId}`);
          setDetailUser(res.data || null);
        } catch {
          /* detail refresh is best-effort */
        }
      }
    } catch (err) {
      toast.error(err?.message || "Could not update this account.");
    } finally {
      setBanBusy(false);
    }
  };

  const closeDetail = () => {
    setDetailId(null);
    setDetailUser(null);
  };

  return (
    <DashboardShell
      title="Users"
      description="Every account on Bechedaw.com. Promote trusted buyers to sellers, or ban accounts that break the rules."
    >
      <div className="mb-5 space-y-3">
        <FilterTabs options={ROLE_TABS} value={role} onChange={(value) => setParams({ role: value, page: "" })} />
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <FilterTabs options={STATUS_TABS} value={status} onChange={(value) => setParams({ status: value, page: "" })} />
          <div className="relative w-full sm:max-w-xs">
            <SearchBox value={search} onSearch={onSearch} placeholder="Search name, email or business…" />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="card flex items-center gap-4 p-4">
              <div className="skeleton h-11 w-11 shrink-0 rounded-full" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-2/5" />
                <div className="skeleton h-3 w-1/3" />
              </div>
              <div className="skeleton hidden h-8 w-28 sm:block" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No accounts match these filters"
          description="Try a different role, account status or search term."
          action={
            <button
              type="button"
              className="btn-secondary"
              onClick={() => setParams({ role: "all", status: "all", search: "", page: "" })}
            >
              Clear filters
            </button>
          }
        />
      ) : (
        <>
          <TableWrap>
            <table className="table-base min-w-[860px]">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Role</th>
                  <th>Seller status</th>
                  <th>Joined</th>
                  <th>Account</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.map((user) => (
                  <tr key={user.id}>
                    <td>
                      <div className="flex items-center gap-3">
                        <SafeImage
                          src={user.profileImage}
                          fallback="/avatar.svg"
                          alt={user.name}
                          className="h-10 w-10 shrink-0 rounded-full object-cover ring-1 ring-slate-200"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-bold text-slate-900">{user.name || "Unnamed member"}</p>
                          <p className="truncate text-xs text-slate-500">{user.email}</p>
                        </div>
                      </div>
                    </td>
                    <td>
                      <Badge tone={roleTone(user.role)}>{roleLabel(user.role, user.sellerStatus)}</Badge>
                      {user.businessName ? (
                        <p className="mt-1 max-w-[150px] truncate text-xs text-slate-500">{user.businessName}</p>
                      ) : null}
                    </td>
                    <td>
                      {user.sellerStatus ? (
                        <SellerStatusBadge status={user.sellerStatus} />
                      ) : (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </td>
                    <td className="whitespace-nowrap text-slate-600">{formatDate(user.createdAt)}</td>
                    <td>
                      {user.isBanned ? <Badge tone="rose">Banned</Badge> : <Badge tone="emerald">Active</Badge>}
                    </td>
                    <td>
                      <div className="flex flex-wrap items-center justify-end gap-1.5">
                        <button type="button" className="btn-secondary btn-sm" onClick={() => setDetailId(user.id)}>
                          <Eye className="h-3.5 w-3.5" /> View
                        </button>
                        {user.role !== "admin" ? (
                          <button
                            type="button"
                            className={
                              user.isBanned
                                ? "btn-secondary btn-sm text-brand-700"
                                : "btn-ghost btn-sm text-rose-600 hover:bg-rose-50"
                            }
                            onClick={() => openBan(user)}
                          >
                            {user.isBanned ? (
                              <>
                                <RefreshCw className="h-3.5 w-3.5" /> Unban
                              </>
                            ) : (
                              <>
                                <Ban className="h-3.5 w-3.5" /> Ban
                              </>
                            )}
                          </button>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-xs text-slate-400">
                            <ShieldCheck className="h-3.5 w-3.5" /> Protected
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
          <Pagination meta={meta} onPageChange={(next) => setParams({ page: next })} />
        </>
      )}

      <UserDetailModal
        userId={detailId}
        open={Boolean(detailId)}
        onClose={closeDetail}
        onChanged={() => setReloadKey((key) => key + 1)}
      />

      <ConfirmDialog
        open={Boolean(banTarget)}
        onClose={() => !banBusy && setBanTarget(null)}
        onConfirm={submitBan}
        loading={banBusy}
        title={banTarget?.isBanned ? "Restore this account?" : "Ban this account?"}
        description={
          banTarget?.isBanned
            ? "The member will be able to sign in and use Bechedaw again."
            : "The member is signed out everywhere and can no longer use their account."
        }
        confirmLabel={
          banBusy ? "Saving…" : banTarget?.isBanned ? "Yes, restore account" : "Yes, ban account"
        }
        tone={banTarget?.isBanned ? "primary" : "danger"}
      >
        {banTarget ? (
          <div className="space-y-3">
            <p className="text-sm leading-relaxed text-slate-600">
              <strong className="text-slate-900">{banTarget.name || banTarget.email}</strong> ({banTarget.email})
              {banTarget.isBanned ? " will be reinstated and notified." : " will lose access to buying and selling."}
            </p>
            {banTarget.isBanned && banTarget.bannedReason ? (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-800 ring-1 ring-rose-200">
                Previous reason: {banTarget.bannedReason}
              </p>
            ) : null}
            {!banTarget.isBanned ? (
              <div>
                <label className="label" htmlFor="ban-reason">
                  Reason <span className="font-normal text-slate-400">(optional, shown in admin logs)</span>
                </label>
                <textarea
                  id="ban-reason"
                  className="textarea"
                  rows={3}
                  maxLength={500}
                  value={banReason}
                  onChange={(event) => setBanReason(event.target.value)}
                  placeholder="e.g. Repeated fraudulent listings or abusive messages"
                />
              </div>
            ) : null}
          </div>
        ) : null}
      </ConfirmDialog>
    </DashboardShell>
  );
}

export default function AdminUsersPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading users…" />}>
      <AdminUsersContent />
    </Suspense>
  );
}
