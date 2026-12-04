"use client";

import { useState, type FormEvent } from "react";
import type { Category, Product, ProductInput, Vendor } from "@/lib/api";
import { CURRENCIES } from "@/lib/format";
import { ErrorNote, areaCls, errMsg, inputCls, primaryBtn } from "./modal";

export function ProductForm({
  product, categories, vendors, submitLabel, onSubmit,
}: {
  product?: Product;
  categories: Category[];
  vendors?: Vendor[];
  submitLabel: string;
  onSubmit: (b: ProductInput) => Promise<void>;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const s = (k: string) => String(f.get(k) || "").trim() || null;
    setBusy(true);
    setError("");
    try {
      await onSubmit({
        name: String(f.get("name") || "").trim(),
        categoryId: s("categoryId"),
        ...(vendors ? { vendorId: s("vendorId") } : {}),
        summary: s("summary"),
        description: s("description"),
        brand: s("brand"),
        currency: String(f.get("currency") || "KES"),
        featured: f.get("featured") === "on",
        tags: String(f.get("tags") || "").split(",").map((t) => t.trim()).filter(Boolean),
      });
    } catch (err) {
      setError(errMsg(err));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <label className="block text-sm font-semibold">Product name<input name="name" required minLength={2} maxLength={160} defaultValue={product?.name} className={inputCls} /></label>
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-semibold">Category
          <select name="categoryId" defaultValue={product?.categoryId ?? ""} className={inputCls}>
            <option value="">No category</option>
            {categories.map((c) => <option key={c.id} value={c.id}>{c.name}{c.active ? "" : " (hidden)"}</option>)}
          </select>
        </label>
        {vendors && (
          <label className="block text-sm font-semibold">Seller
            <select name="vendorId" defaultValue={product?.vendorId ?? ""} className={inputCls}>
              <option value="">Sportinuity (our own item)</option>
              {vendors.filter((v) => v.status === "approved" || v.id === product?.vendorId).map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
            </select>
          </label>
        )}
        <label className="block text-sm font-semibold">Brand<input name="brand" maxLength={80} defaultValue={product?.brand ?? ""} className={inputCls} /></label>
        <label className="block text-sm font-semibold">Currency
          <select name="currency" defaultValue={product?.currency ?? "KES"} className={inputCls}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select>
        </label>
        <label className="block text-sm font-semibold">Tags <span className="font-normal text-slate-400">(comma separated)</span><input name="tags" defaultValue={product?.tags.join(", ") ?? ""} className={inputCls} /></label>
      </div>
      <label className="block text-sm font-semibold">Short summary<input name="summary" maxLength={300} defaultValue={product?.summary ?? ""} className={inputCls} /></label>
      <label className="block text-sm font-semibold">Description<textarea name="description" rows={5} maxLength={8000} defaultValue={product?.description ?? ""} className={areaCls} /></label>
      <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="featured" defaultChecked={product?.featured} className="size-4 rounded border-slate-300" />Feature this product on the shop home page</label>
      <ErrorNote message={error} />
      <button disabled={busy} className={primaryBtn}>{busy ? "Saving…" : submitLabel}</button>
    </form>
  );
}
