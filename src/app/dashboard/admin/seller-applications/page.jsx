"use client";

import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  BadgeCheck,
  CalendarDays,
  CheckCircle2,
  FileCheck2,
  FileText,
  IdCard,
  Store,
  UserRound,
  XCircle,
} from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { SearchBox } from "@/components/dashboard/AdminBits";
import { FilterTabs, SellerStatusBadge } from "@/components/dashboard/OrderBits";
import { useListParams } from "@/components/dashboard/useListParams";
import SafeImage from "@/components/ui/SafeImage";
import { Badge, ConfirmDialog, EmptyState, ErrorState, PageLoader, Pagination } from "@/components/ui";
import { api, buildQuery } from "@/lib/api";
import { formatDate, formatDateTime, roleLabel } from "@/lib/format";

const STATUS_TABS = [
  { value: "all", label: "All applications" },
  { value: "pending", label: "Pending review" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

function ApplicationCard({ application, onDecide }) {
  const applicant = application.applicant;
  const pending = application.status === "pending";

  return (
    <article className="card overflow-hidden">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-slate-100 bg-slate-50/70 px-5 py-3.5">
        <SellerStatusBadge status={application.status} />
        <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
          <CalendarDays className="h-3.5 w-3.5" /> Submitted {formatDateTime(application.createdAt)}
        </span>
        {application.reviewedAt ? (
          <span className="text-xs text-slate-500">· Reviewed {formatDate(application.reviewedAt)}</span>
        ) : null}
      </div>

      <div className="grid gap-5 p-5 lg:grid-cols-12">
        {/* Business */}
        <div className="lg:col-span-7">
          <div className="flex items-start gap-3.5">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
              <Store className="h-5.5 w-5.5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-lg leading-snug font-bold text-slate-900">{application.businessName}</h2>
              <p className="mt-1 text-sm leading-relaxed whitespace-pre-line text-slate-600">
                {application.businessDescription}
              </p>
            </div>
          </div>

          <div className="mt-4 rounded-2xl bg-slate-50 p-4">
            <p className="flex items-center gap-2 text-xs font-bold tracking-wide text-slate-500 uppercase">
              <IdCard className="h-4 w-4" /> NID / supporting document
            </p>
            <p className="mt-1.5 text-sm break-words text-slate-800">{application.nidOrDocument}</p>
          </div>

          {application.reviewNote ? (
            <p className="mt-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-700">
              <span className="font-semibold text-slate-900">Reviewer note:</span> {application.reviewNote}
            </p>
          ) : null}
        </div>

        {/* Applicant + actions */}
        <div className="space-y-4 lg:col-span-5">
          <div className="rounded-2xl border border-slate-200 p-4">
            <p className="text-xs font-bold tracking-wide text-slate-500 uppercase">Applicant</p>
            {applicant ? (
              <>
                <div className="mt-3 flex items-center gap-3">
                  <SafeImage
                    src={applicant.image}
                    fallback="/avatar.svg"
                    alt={applicant.name}
                    className="h-11 w-11 shrink-0 rounded-full object-cover ring-1 ring-slate-200"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-slate-900">{applicant.name || "Unnamed member"}</p>
                    <p className="truncate text-xs text-slate-500">{applicant.email}</p>
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <Badge tone="sky">{roleLabel(applicant.role, applicant.sellerStatus)}</Badge>
                  {applicant.sellerStatus ? <SellerStatusBadge status={applicant.sellerStatus} /> : null}
                  {applicant.isBanned ? <Badge tone="rose">Banned</Badge> : null}
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Link href={`/dashboard/admin/users?search=${encodeURIComponent(applicant.email || applicant.name)}`} className="btn-secondary btn-sm">
                    <UserRound className="h-3.5 w-3.5" /> Find account
                  </Link>
                </div>
              </>
            ) : (
              <p className="mt-2 text-sm text-slate-500">The applicant account no longer exists.</p>
            )}
          </div>

          {pending ? (
            <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
              <button
                type="button"
                className="btn-primary"
                onClick={() => onDecide(application, "approve")}
                disabled={!applicant}
              >
                <CheckCircle2 className="h-4 w-4" /> Approve &amp; make seller
              </button>
              <button
                type="button"
                className="btn-danger"
                onClick={() => onDecide(application, "reject")}
                disabled={!applicant}
              >
                <XCircle className="h-4 w-4" /> Reject application
              </button>
            </div>
          ) : (
            <p className="flex items-start gap-2 rounded-2xl bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-500">
              <BadgeCheck className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
              This application was {application.status} on{" "}
              {application.reviewedAt ? formatDate(application.reviewedAt) : "an earlier date"}. No further action is
              needed.
            </p>
          )}
        </div>
      </div>
    </article>
  );
}

function AdminApplicationsContent() {
  const { searchParams, setParams } = useListParams();
  const status = searchParams.get("status") || "all";
  const search = searchParams.get("search") || "";
  const page = Math.max(1, Number.parseInt(searchParams.get("page") || "1", 10) || 1);

  const [items, setItems] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [decision, setDecision] = useState(null); // { application, action }
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const qs = buildQuery({ status, search, page, limit: 8 });
      const res = await api.get(`/api/admin/seller-applications${qs}`);
      setItems(res.data || []);
      setMeta(res.meta || null);
    } catch (err) {
      setError(err?.message || "Could not load seller applications.");
    } finally {
      setLoading(false);
    }
  }, [status, search, page]);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  const onSearch = useCallback((term) => setParams({ search: term, page: "" }), [setParams]);

  const openDecision = (application, action) => {
    setNote("");
    setDecision({ application, action });
  };

  const submitDecision = async () => {
    if (!decision) return;
    const { application, action } = decision;
    if (action === "reject" && !note.trim()) {
      toast.error("Please add a short reason so the applicant knows what to improve.");
      return;
    }
    if (action === "reject" && note.trim().length < 5) {
      toast.error("Please write at least a few words for the rejection reason.");
      return;
    }
    setBusy(true);
    try {
      await api.patch(`/api/admin/seller-applications/${application.id}`, {
        action,
        ...(note.trim() ? { note: note.trim() } : {}),
      });
      toast.success(
        action === "approve"
          ? `${application.applicant?.name || "The applicant"} is now an approved seller.`
          : "Application rejected. The applicant can apply again with updated details.",
      );
      setDecision(null);
      setNote("");
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast.error(err?.message || "Could not review this application.");
      setReloadKey((key) => key + 1);
    } finally {
      setBusy(false);
    }
  };

  const approving = decision?.action === "approve";
  const pendingCount = meta?.statusCounts?.pending || 0;

  return (
    <DashboardShell
      title="Seller Applications"
      description="Buyers apply here to become sellers. Approving switches their account to a seller with listing tools unlocked."
      actions={
        <Link href="/dashboard/admin/sellers" className="btn-secondary btn-sm">
          <Store className="h-4 w-4" /> Seller accounts
        </Link>
      }
    >
      <div className="mb-5 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <FilterTabs
          options={STATUS_TABS}
          value={status}
          counts={meta?.statusCounts}
          onChange={(value) => setParams({ status: value, page: "" })}
        />
        <div className="relative w-full lg:max-w-xs">
          <SearchBox value={search} onSearch={onSearch} placeholder="Search business name or description…" />
        </div>
      </div>

      {!loading && !error && pendingCount > 0 && status !== "pending" ? (
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-violet-200 bg-violet-50 px-4 py-3.5 text-sm text-violet-900">
          <p className="flex items-center gap-2 font-semibold">
            <FileCheck2 className="h-4.5 w-4.5" /> {pendingCount} application{pendingCount === 1 ? "" : "s"} waiting for review.
          </p>
          <button type="button" className="btn-secondary btn-sm" onClick={() => setParams({ status: "pending", page: "" })}>
            Review pending
          </button>
        </div>
      ) : null}

      {loading ? (
        <div className="space-y-4">
          {Array.from({ length: 3 }).map((_, index) => (
            <div key={index} className="card space-y-4 p-5">
              <div className="skeleton h-4 w-1/4" />
              <div className="skeleton h-5 w-2/5" />
              <div className="skeleton h-3 w-full" />
              <div className="skeleton h-3 w-3/4" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={FileText}
          title={status === "pending" ? "No applications waiting for review" : "No seller applications found"}
          description={
            status === "pending"
              ? "You're all caught up. New applications from buyers will show up here."
              : "Try a different status filter or search term."
          }
          action={
            status !== "all" || search ? (
              <button type="button" className="btn-secondary" onClick={() => setParams({ status: "all", search: "", page: "" })}>
                Show all applications
              </button>
            ) : null
          }
        />
      ) : (
        <>
          <div className="space-y-4">
            {items.map((application) => (
              <ApplicationCard key={application.id} application={application} onDecide={openDecision} />
            ))}
          </div>
          <Pagination meta={meta} onPageChange={(next) => setParams({ page: next })} />
        </>
      )}

      <ConfirmDialog
        open={Boolean(decision)}
        onClose={() => !busy && setDecision(null)}
        onConfirm={submitDecision}
        loading={busy}
        title={approving ? "Approve this seller application?" : "Reject this seller application?"}
        description={
          approving
            ? "The applicant becomes an approved seller and can immediately start listing items."
            : "The applicant stays a buyer and can submit a fresh application later."
        }
        confirmLabel={
          busy
            ? "Saving…"
            : approving
              ? "Yes, approve & make seller"
              : "Yes, reject application"
        }
        tone={approving ? "primary" : "danger"}
      >
        {decision ? (
          <div className="space-y-3">
            <p className="text-sm leading-relaxed text-slate-600">
              <strong className="text-slate-900">{decision.application.applicant?.name || "The applicant"}</strong>{" "}
              applied as <strong className="text-slate-900">{decision.application.businessName}</strong>.
              {approving
                ? " Approving grants seller access and notifies them straight away."
                : " Rejecting keeps their buyer account active and notifies them with your note."}
            </p>
            <div>
              <label className="label" htmlFor="application-note">
                {approving ? "Welcome note (optional)" : "Reason for rejection"}{" "}
                <span className="font-normal text-slate-400">
                  {approving ? "— included in the approval notification" : "— required, shown to the applicant"}
                </span>
              </label>
              <textarea
                id="application-note"
                className="textarea"
                rows={3}
                maxLength={500}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder={
                  approving
                    ? "e.g. Welcome aboard! Add clear photos to your first listings."
                    : "e.g. Please provide a clearer NID number and a fuller business description."
                }
              />
              <p className="mt-1 text-xs text-slate-500">{note.length}/500 characters</p>
            </div>
          </div>
        ) : null}
      </ConfirmDialog>
    </DashboardShell>
  );
}

export default function AdminSellerApplicationsPage() {
  return (
    <Suspense fallback={<PageLoader label="Loading seller applications…" />}>
      <AdminApplicationsContent />
    </Suspense>
  );
}
