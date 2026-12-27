"use client";

import { useEffect, useState } from "react";
import { ImagePlus, Info, Link2, MapPin, Plus, Save, Tag, Trash2, X } from "lucide-react";
import SafeImage from "@/components/ui/SafeImage";
import { Spinner } from "@/components/ui";
import { api } from "@/lib/api";
import { CONDITION_LABELS, cn, formatTaka } from "@/lib/format";

const CONDITIONS = ["new", "like-new", "used", "refurbished"];
const MAX_IMAGES = 6;

const EMPTY = {
  title: "",
  description: "",
  categoryId: "",
  condition: "used",
  price: "",
  location: "",
  images: [""],
};

function ImageUrlField({ value, index, onChange, onRemove, canRemove }) {
  return (
    <div className="flex items-start gap-3 rounded-2xl border border-slate-200 bg-slate-50/60 p-3">
      <SafeImage
        src={value}
        alt={`Listing image ${index + 1}`}
        className="h-16 w-16 shrink-0 rounded-xl bg-white object-cover ring-1 ring-slate-200"
      />
      <div className="min-w-0 flex-1">
        <label className="mb-1 block text-xs font-semibold text-slate-600" htmlFor={`listing-image-${index}`}>
          Image {index + 1} URL {index === 0 ? <span className="text-rose-500">*</span> : <span className="font-normal text-slate-400">(optional)</span>}
        </label>
        <div className="relative">
          <Link2 className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            id={`listing-image-${index}`}
            type="url"
            className="input bg-white pl-9"
            value={value}
            onChange={(event) => onChange(index, event.target.value)}
            placeholder="https://images.example.com/photo.jpg"
            maxLength={1000}
            required={index === 0}
          />
        </div>
      </div>
      {canRemove ? (
        <button
          type="button"
          onClick={() => onRemove(index)}
          className="btn-icon mt-5 shrink-0 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
          aria-label={`Remove image ${index + 1}`}
        >
          <X className="h-4.5 w-4.5" />
        </button>
      ) : null}
    </div>
  );
}

/**
 * Shared create/edit form for seller listings.
 * `onSubmit(payload)` should throw an Error with `.message` when the API call fails.
 */
export default function ListingForm({ initial, submitLabel = "Publish listing", onSubmit, submitHint }) {
  const [form, setForm] = useState(() => ({
    ...EMPTY,
    ...(initial || {}),
    price: initial?.price !== undefined && initial?.price !== null ? String(initial.price) : "",
    images: initial?.images?.length ? initial.images : [""],
  }));
  const [categories, setCategories] = useState([]);
  const [categoriesLoading, setCategoriesLoading] = useState(true);
  const [categoriesError, setCategoriesError] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    api
      .get("/api/categories", { auth: false })
      .then((res) => {
        if (!cancelled) setCategories(res.data || []);
      })
      .catch(() => {
        if (!cancelled) setCategoriesError(true);
      })
      .finally(() => {
        if (!cancelled) setCategoriesLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const setField = (key) => (event) => setForm((prev) => ({ ...prev, [key]: event.target.value }));

  const setImage = (index, value) =>
    setForm((prev) => ({ ...prev, images: prev.images.map((img, i) => (i === index ? value : img)) }));

  const addImage = () =>
    setForm((prev) => (prev.images.length >= MAX_IMAGES ? prev : { ...prev, images: [...prev.images, ""] }));

  const removeImage = (index) =>
    setForm((prev) => ({ ...prev, images: prev.images.filter((_, i) => i !== index) }));

  const validate = () => {
    const title = form.title.trim();
    const description = form.description.trim();
    const location = form.location.trim();
    const price = Number(form.price);
    const images = form.images.map((img) => img.trim()).filter(Boolean);

    if (title.length < 3) return "Title must be at least 3 characters.";
    if (!form.categoryId) return "Please choose a category.";
    if (!CONDITIONS.includes(form.condition)) return "Please choose a valid condition.";
    if (!Number.isFinite(price) || price <= 0) return "Enter a price greater than 0.";
    if (price > 100000000) return "Price is unrealistically high. Please enter a lower price.";
    if (location.length < 2) return "Please enter a location (at least 2 characters).";
    if (description.length < 10) return "Description must be at least 10 characters.";
    if (images.length < 1) return "Add at least one product image URL.";
    if (images.length > MAX_IMAGES) return `You can add up to ${MAX_IMAGES} images.`;
    if (images.some((url) => !/^(https?:\/\/\S+|\/\S*)$/i.test(url))) {
      return "Image URLs must start with http:// or https://.";
    }
    return null;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError(null);
    const validationError = validate();
    if (validationError) {
      setError(validationError);
      return;
    }
    const payload = {
      title: form.title.trim(),
      description: form.description.trim(),
      categoryId: form.categoryId,
      condition: form.condition,
      price: Number(form.price),
      location: form.location.trim(),
      images: form.images.map((img) => img.trim()).filter(Boolean),
    };
    setSubmitting(true);
    try {
      await onSubmit(payload);
    } catch (err) {
      setError(err?.message || "Could not save your listing. Please try again.");
      setSubmitting(false);
    }
  };

  const previewPrice = Number(form.price);
  const previewImage = form.images.find((img) => img.trim()) || "";

  return (
    <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-12" noValidate>
      <div className="space-y-6 lg:col-span-8">
        {/* Basics */}
        <section className="card p-5 sm:p-6">
          <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
            <Tag className="h-5 w-5 text-brand-600" /> Item details
          </h2>
          <p className="mt-1 text-sm text-slate-500">Clear, honest details help buyers decide with confidence.</p>

          <div className="mt-5 space-y-5">
            <div>
              <label className="label" htmlFor="listing-title">Title</label>
              <input
                id="listing-title"
                className="input"
                required
                minLength={3}
                maxLength={120}
                value={form.title}
                onChange={setField("title")}
                placeholder="e.g. iPhone 13 128GB — Midnight, excellent condition"
              />
              <p className="mt-1 text-xs text-slate-500">{form.title.length}/120 characters</p>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="listing-category">Category</label>
                <select
                  id="listing-category"
                  className="select"
                  required
                  value={form.categoryId}
                  onChange={setField("categoryId")}
                  disabled={categoriesLoading}
                >
                  <option value="">{categoriesLoading ? "Loading categories…" : "Choose a category"}</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
                {categoriesError ? (
                  <p className="field-error">Couldn&apos;t load categories. Refresh the page to try again.</p>
                ) : null}
              </div>
              <div>
                <label className="label" htmlFor="listing-condition">Condition</label>
                <select id="listing-condition" className="select" value={form.condition} onChange={setField("condition")}>
                  {CONDITIONS.map((condition) => (
                    <option key={condition} value={condition}>
                      {CONDITION_LABELS[condition]}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label className="label" htmlFor="listing-price">Price (BDT ৳)</label>
                <div className="relative">
                  <span className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-sm font-bold text-slate-500">৳</span>
                  <input
                    id="listing-price"
                    type="number"
                    className="input pl-8"
                    required
                    min="1"
                    step="0.01"
                    inputMode="decimal"
                    value={form.price}
                    onChange={setField("price")}
                    placeholder="e.g. 45000"
                  />
                </div>
                <p className="mt-1 text-xs text-slate-500">Buyers pay this exact price. Bechedaw adds no hidden markup.</p>
              </div>
              <div>
                <label className="label" htmlFor="listing-location">Location</label>
                <div className="relative">
                  <MapPin className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  <input
                    id="listing-location"
                    className="input pl-10"
                    required
                    minLength={2}
                    maxLength={100}
                    value={form.location}
                    onChange={setField("location")}
                    placeholder="e.g. Dhanmondi, Dhaka"
                  />
                </div>
              </div>
            </div>

            <div>
              <label className="label" htmlFor="listing-description">Description</label>
              <textarea
                id="listing-description"
                className="textarea"
                rows={7}
                required
                minLength={10}
                maxLength={3000}
                value={form.description}
                onChange={setField("description")}
                placeholder="Describe the item's features, age, any flaws or wear, what's included in the box, and how you'll pack it…"
              />
              <p className="mt-1 text-xs text-slate-500">{form.description.length}/3000 characters</p>
            </div>
          </div>
        </section>

        {/* Images */}
        <section className="card p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                <ImagePlus className="h-5 w-5 text-brand-600" /> Photos
              </h2>
              <p className="mt-1 text-sm text-slate-500">
                Add up to {MAX_IMAGES} image URLs. The first photo becomes the cover.
              </p>
            </div>
            <button
              type="button"
              className="btn-secondary btn-sm"
              onClick={addImage}
              disabled={form.images.length >= MAX_IMAGES || submitting}
            >
              <Plus className="h-4 w-4" /> Add image ({form.images.length}/{MAX_IMAGES})
            </button>
          </div>
          <div className="mt-5 space-y-3">
            {form.images.map((image, index) => (
              <ImageUrlField
                key={index}
                value={image}
                index={index}
                onChange={setImage}
                onRemove={removeImage}
                canRemove={form.images.length > 1}
              />
            ))}
          </div>
          <p className="mt-4 flex items-start gap-2 rounded-xl bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-500">
            <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
            Use sharp, well-lit photos of the actual item. Listings with clear cover photos are approved faster and sell
            quicker. Only upload images you have the right to use.
          </p>
        </section>

        {error ? (
          <p className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm font-medium text-rose-700" role="alert">
            {error}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className="btn-primary btn-lg" disabled={submitting}>
            {submitting ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />}
            {submitting ? "Saving listing…" : submitLabel}
          </button>
          {submitHint ? <span className="text-xs text-slate-500">{submitHint}</span> : null}
        </div>
      </div>

      {/* Live preview */}
      <aside className="lg:col-span-4">
        <div className="card p-5 lg:sticky lg:top-24">
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Buyer preview</p>
          <div className="mt-3 overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="aspect-[4/3] bg-slate-100">
              <SafeImage src={previewImage} alt="Listing preview" className="h-full w-full object-cover" />
            </div>
            <div className="p-4">
              <div className="flex items-center justify-between gap-2 text-xs">
                <span className="truncate font-semibold text-brand-700">
                  {categories.find((c) => c.id === form.categoryId)?.name || "Category"}
                </span>
                <span className="rounded-full bg-slate-100 px-2 py-0.5 font-medium text-slate-600">
                  {CONDITION_LABELS[form.condition] || "Condition"}
                </span>
              </div>
              <p className={cn("mt-2 line-clamp-2 text-base font-bold", form.title.trim() ? "text-slate-900" : "text-slate-400")}>
                {form.title.trim() || "Your listing title"}
              </p>
              <p className="mt-1.5 flex items-center gap-1 text-xs text-slate-500">
                <MapPin className="h-3.5 w-3.5" /> {form.location.trim() || "Location"}
              </p>
              <p className={cn("mt-3 border-t border-slate-100 pt-3 text-xl font-extrabold", previewPrice > 0 ? "text-slate-900" : "text-slate-300")}>
                {previewPrice > 0 ? formatTaka(previewPrice) : "৳—"}
              </p>
            </div>
          </div>
          <div className="mt-4 rounded-2xl bg-amber-50 p-4 text-xs leading-relaxed text-amber-900 ring-1 ring-amber-200">
            <p className="font-bold">Every listing is reviewed before going live.</p>
            <p className="mt-1">
              New listings and any edits to existing ones are checked by our moderation team. Sold listings can&apos;t be
              edited or deleted.
            </p>
          </div>
          <button
            type="button"
            className="btn-ghost btn-sm mt-3 w-full text-slate-500"
            disabled={submitting}
            onClick={() => {
              setError(null);
              setForm({ ...EMPTY, ...(initial || {}), price: initial?.price ? String(initial.price) : "", images: initial?.images?.length ? initial.images : [""] });
            }}
          >
            <Trash2 className="h-4 w-4" /> Reset form
          </button>
        </div>
      </aside>
    </form>
  );
}
