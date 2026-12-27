"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  ArrowRightLeft,
  FolderTree,
  ImageIcon,
  Pencil,
  Plus,
  Power,
  Trash2,
} from "lucide-react";
import DashboardShell from "@/components/dashboard/DashboardShell";
import { TableWrap } from "@/components/dashboard/AdminBits";
import SafeImage from "@/components/ui/SafeImage";
import { Badge, ConfirmDialog, EmptyState, ErrorState, Modal, Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import { categoryIcon } from "@/lib/categoryIcons";
import { cn, formatNumber } from "@/lib/format";

const EMPTY_FORM = { name: "", description: "", image: "", isActive: true };

function CategoryFormModal({ open, editing, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setForm(
      editing
        ? {
            name: editing.name || "",
            description: editing.description || "",
            image: editing.image || "",
            isActive: editing.isActive !== false,
          }
        : EMPTY_FORM,
    );
  }, [open, editing]);

  const setField = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const submit = async (event) => {
    event.preventDefault();
    setError(null);
    const name = form.name.trim();
    if (name.length < 2) {
      setError("Category name must be at least 2 characters.");
      return;
    }
    if (name.length > 60) {
      setError("Category name must be at most 60 characters.");
      return;
    }
    const image = form.image.trim();
    if (image && !/^https?:\/\/\S+$/i.test(image) && !/^\/\S*$/.test(image)) {
      setError("Image must be a valid http(s) URL, or leave it empty.");
      return;
    }
    setSaving(true);
    try {
      const payload = {
        name,
        description: form.description.trim(),
        image,
        isActive: Boolean(form.isActive),
      };
      if (editing) {
        await api.patch(`/api/admin/categories/${editing.id}`, payload);
        toast.success(`"${name}" was updated.`);
      } else {
        await api.post("/api/admin/categories", payload);
        toast.success(`"${name}" was created.`);
      }
      onSaved?.();
    } catch (err) {
      setError(err?.message || "Could not save this category. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={() => !saving && onClose()}
      title={editing ? "Edit category" : "New category"}
      description={
        editing
          ? "Changes apply to the public Categories page right away."
          : "Categories help buyers browse listings and power the homepage category grid."
      }
      size="md"
    >
      <form onSubmit={submit} className="space-y-5" noValidate>
        <div>
          <label className="label" htmlFor="category-name">
            Name
          </label>
          <input
            id="category-name"
            className="input"
            required
            minLength={2}
            maxLength={60}
            value={form.name}
            onChange={setField("name")}
            placeholder="e.g. Electronics"
          />
          <p className="mt-1 text-xs text-slate-500">{form.name.length}/60 characters · must be unique</p>
        </div>

        <div>
          <label className="label" htmlFor="category-description">
            Description <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <textarea
            id="category-description"
            className="textarea"
            rows={3}
            maxLength={500}
            value={form.description}
            onChange={setField("description")}
            placeholder="What kinds of items belong in this category?"
          />
          <p className="mt-1 text-xs text-slate-500">{form.description.length}/500 characters</p>
        </div>

        <div>
          <label className="label" htmlFor="category-image">
            Cover image URL <span className="font-normal text-slate-400">(optional)</span>
          </label>
          <div className="flex items-start gap-3">
            <div className="relative h-16 w-20 shrink-0 overflow-hidden rounded-xl bg-slate-100 ring-1 ring-slate-200">
              {form.image.trim() ? (
                <SafeImage src={form.image.trim()} alt="Category preview" className="h-full w-full object-cover" />
              ) : (
                <span className="flex h-full w-full items-center justify-center text-slate-400">
                  <ImageIcon className="h-6 w-6" />
                </span>
              )}
            </div>
            <input
              id="category-image"
              className="input"
              type="url"
              value={form.image}
              onChange={setField("image")}
              placeholder="https://images.example.com/category.jpg"
              maxLength={1000}
            />
          </div>
          <p className="mt-1.5 text-xs text-slate-500">
            Leave empty and Bechedaw shows an icon based on the category name.
          </p>
        </div>

        <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-slate-50 p-4">
          <input
            type="checkbox"
            className="mt-0.5 h-4.5 w-4.5 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
            checked={form.isActive}
            onChange={(event) => setForm((prev) => ({ ...prev, isActive: event.target.checked }))}
          />
          <span>
            <span className="block text-sm font-semibold text-slate-800">Visible to the public</span>
            <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">
              Inactive categories are hidden from buyers and can&apos;t be chosen for new listings, but existing listings
              keep their category.
            </span>
          </span>
        </label>

        {error ? (
          <p className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700" role="alert">
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-slate-100 pt-4">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={saving}>
            Cancel
          </button>
          <button type="submit" className="btn-primary" disabled={saving}>
            {saving ? <Spinner className="h-4 w-4" /> : null}
            {saving ? "Saving…" : editing ? "Save changes" : "Create category"}
          </button>
        </div>
      </form>
    </Modal>
  );
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [reloadKey, setReloadKey] = useState(0);

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [togglingId, setTogglingId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [reassignTo, setReassignTo] = useState("");
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await api.get("/api/admin/categories");
      setCategories(res.data || []);
    } catch (err) {
      setError(err?.message || "Could not load categories.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load, reloadKey]);

  const activeCount = useMemo(() => categories.filter((category) => category.isActive).length, [categories]);
  const totalListings = useMemo(
    () => categories.reduce((sum, category) => sum + (category.listingCount || 0), 0),
    [categories],
  );

  const openCreate = () => {
    setEditing(null);
    setFormOpen(true);
  };

  const openEdit = (category) => {
    setEditing(category);
    setFormOpen(true);
  };

  const toggleActive = async (category) => {
    setTogglingId(category.id);
    try {
      await api.patch(`/api/admin/categories/${category.id}`, { isActive: !category.isActive });
      toast.success(category.isActive ? `"${category.name}" is now hidden from buyers.` : `"${category.name}" is now live.`);
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast.error(err?.message || "Could not update this category.");
    } finally {
      setTogglingId(null);
    }
  };

  const openDelete = (category) => {
    setReassignTo("");
    setDeleteTarget(category);
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    const needsReassign = (deleteTarget.listingCount || 0) > 0;
    if (needsReassign && !reassignTo) {
      toast.error("Choose the category that should receive these listings first.");
      return;
    }
    setDeleting(true);
    try {
      const res = await api.delete(
        `/api/admin/categories/${deleteTarget.id}${needsReassign ? `?reassignTo=${encodeURIComponent(reassignTo)}` : ""}`,
      );
      const moved = res.data?.reassignedCount || 0;
      toast.success(
        moved > 0
          ? `"${deleteTarget.name}" deleted. ${moved} listing${moved === 1 ? "" : "s"} moved to the new category.`
          : `"${deleteTarget.name}" deleted.`,
      );
      setDeleteTarget(null);
      setReassignTo("");
      setReloadKey((key) => key + 1);
    } catch (err) {
      toast.error(err?.message || "Could not delete this category.");
      setReloadKey((key) => key + 1);
    } finally {
      setDeleting(false);
    }
  };

  const reassignOptions = deleteTarget ? categories.filter((category) => category.id !== deleteTarget.id) : [];

  return (
    <DashboardShell
      title="Categories"
      description="Organise the marketplace. Categories power homepage browsing and the listing filters."
      actions={
        <button type="button" className="btn-primary btn-sm" onClick={openCreate}>
          <Plus className="h-4 w-4" /> New category
        </button>
      }
    >
      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="card flex items-center gap-4 p-4">
              <div className="skeleton h-12 w-12 shrink-0 rounded-2xl" />
              <div className="flex-1 space-y-2">
                <div className="skeleton h-4 w-1/4" />
                <div className="skeleton h-3 w-2/5" />
              </div>
              <div className="skeleton hidden h-8 w-24 sm:block" />
            </div>
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={() => setReloadKey((key) => key + 1)} />
      ) : categories.length === 0 ? (
        <EmptyState
          icon={FolderTree}
          title="No categories yet"
          description="Create your first category so sellers can list items and buyers can browse by type."
          action={
            <button type="button" className="btn-primary" onClick={openCreate}>
              <Plus className="h-4 w-4" /> Create category
            </button>
          }
        />
      ) : (
        <>
          <div className="mb-5 grid gap-3 sm:grid-cols-3">
            <div className="card flex items-center justify-between gap-3 p-4">
              <div>
                <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Total categories</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">{formatNumber(categories.length)}</p>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <FolderTree className="h-5 w-5" />
              </span>
            </div>
            <div className="card flex items-center justify-between gap-3 p-4">
              <div>
                <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Visible to buyers</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">{formatNumber(activeCount)}</p>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <Power className="h-5 w-5" />
              </span>
            </div>
            <div className="card flex items-center justify-between gap-3 p-4">
              <div>
                <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Listings categorised</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">{formatNumber(totalListings)}</p>
              </div>
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
                <ArrowRightLeft className="h-5 w-5" />
              </span>
            </div>
          </div>

          <TableWrap>
            <table className="table-base min-w-[820px]">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Listings</th>
                  <th>Live now</th>
                  <th>Visibility</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {categories.map((category) => {
                  const Icon = categoryIcon(category.name);
                  return (
                    <tr key={category.id}>
                      <td>
                        <div className="flex items-center gap-3">
                          <div className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-brand-50 text-brand-700 ring-1 ring-brand-100">
                            {category.image ? (
                              <SafeImage src={category.image} alt={category.name} className="h-full w-full object-cover" />
                            ) : (
                              <Icon className="h-5 w-5" />
                            )}
                          </div>
                          <div className="min-w-0">
                            <p className="font-bold text-slate-900">{category.name}</p>
                            <p className="max-w-[340px] truncate text-xs text-slate-500">
                              {category.description || "No description yet"}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="font-semibold text-slate-700">{formatNumber(category.listingCount)}</td>
                      <td className="text-slate-600">{formatNumber(category.approvedListingCount)}</td>
                      <td>
                        {category.isActive ? <Badge tone="emerald">Visible</Badge> : <Badge tone="neutral">Hidden</Badge>}
                      </td>
                      <td>
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          <Link href={`/listings?category=${category.id}`} className="btn-secondary btn-sm" target="_blank">
                            View
                          </Link>
                          <button
                            type="button"
                            className="btn-secondary btn-sm"
                            onClick={() => toggleActive(category)}
                            disabled={togglingId === category.id}
                          >
                            {togglingId === category.id ? <Spinner className="h-3.5 w-3.5" /> : <Power className="h-3.5 w-3.5" />}
                            {category.isActive ? "Hide" : "Show"}
                          </button>
                          <button type="button" className="btn-secondary btn-sm" onClick={() => openEdit(category)}>
                            <Pencil className="h-3.5 w-3.5" /> Edit
                          </button>
                          <button
                            type="button"
                            className="btn-ghost btn-sm text-rose-600 hover:bg-rose-50"
                            onClick={() => openDelete(category)}
                          >
                            <Trash2 className="h-3.5 w-3.5" /> Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
        </>
      )}

      <CategoryFormModal
        open={formOpen}
        editing={editing}
        onClose={() => {
          setFormOpen(false);
          setEditing(null);
        }}
        onSaved={() => {
          setFormOpen(false);
          setEditing(null);
          setReloadKey((key) => key + 1);
        }}
      />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete this category?"
        description="Deleting a category can't be undone. Listings never lose their category — they move to the one you choose."
        confirmLabel={deleting ? "Deleting…" : "Yes, delete category"}
        tone="danger"
      >
        {deleteTarget ? (
          <div className="space-y-3">
            <p className="text-sm leading-relaxed text-slate-600">
              <strong className="text-slate-900">{deleteTarget.name}</strong> is used by{" "}
              <strong className="text-slate-900">{formatNumber(deleteTarget.listingCount)}</strong> listing
              {deleteTarget.listingCount === 1 ? "" : "s"} (including pending, sold and rejected items).
            </p>
            {deleteTarget.listingCount > 0 ? (
              reassignOptions.length > 0 ? (
                <div>
                  <label className="label" htmlFor="category-reassign">
                    Move those listings to
                  </label>
                  <select
                    id="category-reassign"
                    className="select"
                    value={reassignTo}
                    onChange={(event) => setReassignTo(event.target.value)}
                  >
                    <option value="">Choose a category…</option>
                    {reassignOptions.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                        {category.isActive ? "" : " (hidden)"}
                      </option>
                    ))}
                  </select>
                  <p className="mt-1.5 text-xs text-slate-500">
                    All {formatNumber(deleteTarget.listingCount)} listing{deleteTarget.listingCount === 1 ? "" : "s"} will
                    be moved in one step before the category is removed.
                  </p>
                </div>
              ) : (
                <p className={cn("rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900")}>
                  This is the only category, so its listings have nowhere to move. Create another category first, or keep
                  this one and simply hide it from buyers.
                </p>
              )
            ) : (
              <p className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-500">
                No listings use this category, so it can be removed safely.
              </p>
            )}
          </div>
        ) : null}
      </ConfirmDialog>
    </DashboardShell>
  );
}
