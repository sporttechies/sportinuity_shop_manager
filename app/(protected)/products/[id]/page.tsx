"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { ChevronLeft, Pencil, Plus, Trash2 } from "lucide-react";
import { ApiError, shopApi, type Category, type Product, type ProductStatus, type Variant, type Vendor } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import { ErrorNote, Modal, Notice, areaCls, dangerBtn, errMsg, ghostBtn, primaryBtn } from "@/components/modal";
import { ProductForm } from "@/components/product-form";
import { ImagesPanel } from "@/components/images-panel";
import { StockModal, VariantModal } from "@/components/variant-forms";
import { ProductStatusBadge, StockBadge } from "@/components/status";

export default function ProductPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const [p, setP] = useState<Product | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [missing, setMissing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [variantModal, setVariantModal] = useState<{ variant?: Variant } | null>(null);
  const [stockFor, setStockFor] = useState<Variant | null>(null);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [sendBack, setSendBack] = useState(false);
  const [backNote, setBackNote] = useState("");

  useEffect(() => {
    shopApi.product(id).then(setP).catch((e) => (e instanceof ApiError && [400, 404].includes(e.status) ? setMissing(true) : setError(errMsg(e))));
    shopApi.categories().then(setCategories).catch(() => {});
    shopApi.vendors().then((r) => setVendors(r.data)).catch(() => {});
  }, [id]);

  if (missing) return <p className="rounded-2xl border border-slate-200 bg-white p-6">Product not found. <Link href="/products" className="font-semibold text-[#007cc2] hover:underline">Back to products</Link></p>;
  if (!p) return error ? <ErrorNote message={error} /> : <p className="text-sm text-slate-500" aria-busy="true">Loading…</p>;

  async function act(fn: () => Promise<Product>, msg = "") {
    setError("");
    setNotice("");
    try {
      setP(await fn());
      setNotice(msg);
    } catch (e) {
      setError(errMsg(e));
    }
  }
  const product = p;
  const setStatus = (s: Exclude<ProductStatus, "pending_review">, msg: string, note?: string | null) => act(() => shopApi.setStatus(product.id, s, note), msg);

  async function remove() {
    if (!confirm(`Delete "${product.name}" permanently?`)) return;
    try {
      await shopApi.deleteProduct(product.id);
      router.push("/products");
    } catch (e) {
      setError(errMsg(e));
    }
  }

  return (
    <div className="space-y-5">
      <Link href="/products" className="inline-flex items-center gap-1 text-sm font-semibold text-[#007cc2] hover:underline"><ChevronLeft className="size-4" />Products</Link>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3"><h2 className="text-2xl font-bold">{product.name}</h2><ProductStatusBadge status={product.status} /></div>
          <p className="mt-1 text-sm text-slate-500">{product.categoryName ?? "No category"}{product.brand ? ` · ${product.brand}` : ""} · {product.currency}{product.vendorName ? <> · Sold by <Link href={`/vendors/${product.vendorId}`} className="font-semibold text-[#007cc2] hover:underline">{product.vendorName}</Link></> : " · Sportinuity item"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {product.status === "pending_review" && <button onClick={() => setSendBack(true)} className={ghostBtn}>Send back with a note</button>}
          {product.status !== "published" && <button onClick={() => setStatus("published", product.status === "pending_review" ? "Approved and published. The seller has been told." : "Published. It is now visible in the shop.")} className={primaryBtn}>{product.status === "pending_review" ? "Approve and publish" : "Publish"}</button>}
          {product.status === "published" && <button onClick={() => setStatus("draft", "Unpublished. It is hidden from the shop.")} className={ghostBtn}>Unpublish</button>}
          {product.status !== "archived" && <button onClick={() => setStatus("archived", "Archived.")} className={ghostBtn}>Archive</button>}
          {product.status === "archived" && <button onClick={() => setStatus("draft", "Restored as a draft.")} className={ghostBtn}>Restore</button>}
          {product.status !== "published" && <button onClick={remove} className={dangerBtn}>Delete</button>}
        </div>
      </header>
      <ErrorNote message={error} />
      <Notice message={notice} />
      {product.status === "pending_review" && (
        <p className="rounded-xl border border-[#f1dfae] bg-[#fff9e8] px-4 py-3 text-sm text-[#7a5200]">
          <strong>{product.vendorName ?? "A seller"}</strong> submitted this product for review. Check the photos, price and description, then approve it or send it back with a note.
        </p>
      )}
      {product.status === "draft" && product.reviewNote && (
        <p className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600"><strong>Sent back with this note:</strong> {product.reviewNote}</p>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-5 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-bold">Variants</h2>
              <button onClick={() => setVariantModal({})} className="inline-flex items-center gap-1.5 rounded-lg bg-[#e8f4fb] px-3 py-1.5 text-sm font-semibold text-[#007cc2] hover:bg-[#d7ecf8]"><Plus className="size-4" />Add variant</button>
            </div>
            {product.variants.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No variants yet. Add at least one (for a single item, just one called &ldquo;Standard&rdquo;) with a price and stock.</p>
            ) : (
              <ul className="divide-y divide-slate-100">
                {product.variants.map((v) => (
                  <li key={v.id} className={`flex flex-wrap items-center gap-3 py-3 ${v.active ? "" : "opacity-60"}`}>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{v.name}{!v.active && <span className="ml-2 text-xs font-normal text-slate-400">Hidden</span>}</p>
                      <p className="text-xs text-slate-400">{v.sku}{Object.entries(v.options).map(([k, val]) => ` · ${k}: ${val}`).join("")}</p>
                    </div>
                    <p className="text-sm font-semibold">
                      {formatMoney(v.priceCents, product.currency)}
                      {v.compareAtCents ? <span className="ml-1.5 text-xs font-normal text-slate-400 line-through">{formatMoney(v.compareAtCents, product.currency)}</span> : null}
                    </p>
                    <button onClick={() => setStockFor(v)} title="Adjust stock" className="rounded-full"><StockBadge stock={v.stock} low={v.lowStock} tracked={v.trackStock} /></button>
                    <button aria-label={`Edit ${v.name}`} onClick={() => setVariantModal({ variant: v })} className="rounded-lg p-2 text-slate-400 hover:bg-slate-50 hover:text-slate-600"><Pencil className="size-4" /></button>
                    <button aria-label={`Delete ${v.name}`} onClick={() => confirm(`Delete variant "${v.name}"?`) && act(() => shopApi.deleteVariant(v.id), "Variant deleted.")} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 className="size-4" /></button>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <ImagesPanel product={product} onChange={setP} />
        </section>

        <aside className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="font-bold">Details</h2>
              <button onClick={() => setEditing((v) => !v)} className="text-sm font-semibold text-[#007cc2] hover:underline">{editing ? "Cancel" : "Edit"}</button>
            </div>
            {editing ? (
              <ProductForm product={product} categories={categories} vendors={vendors} submitLabel="Save changes"
                onSubmit={async (b) => { setP(await shopApi.updateProduct(product.id, b)); setEditing(false); setNotice("Saved."); }} />
            ) : (
              <dl className="space-y-3 text-sm">
                {product.summary && <p className="font-medium">{product.summary}</p>}
                {product.description && <p className="whitespace-pre-line text-slate-600">{product.description}</p>}
                <div><dt className="text-slate-400">Featured</dt><dd>{product.featured ? "Yes, on the shop home page" : "No"}</dd></div>
                {product.tags.length > 0 && <div><dt className="text-slate-400">Tags</dt><dd className="flex flex-wrap gap-1.5 pt-1">{product.tags.map((t) => <span key={t} className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs">{t}</span>)}</dd></div>}
                <div><dt className="text-slate-400">Shop address</dt><dd className="break-all font-mono text-xs">/products/{product.slug}</dd></div>
              </dl>
            )}
          </div>
        </aside>
      </div>

      {variantModal && (
        <VariantModal variant={variantModal.variant} currency={product.currency} onClose={() => setVariantModal(null)}
          onSave={async (b) => {
            const { stock: _unused, ...patch } = b;
            void _unused;
            setP(variantModal.variant ? await shopApi.updateVariant(variantModal.variant.id, patch) : await shopApi.addVariant(product.id, b));
            setVariantModal(null);
            setNotice("Variant saved.");
          }} />
      )}
      {sendBack && (
        <Modal title="Send back to the seller" onClose={() => setSendBack(false)}>
          <div className="space-y-4">
            <label className="block text-sm font-semibold">What needs changing?<textarea value={backNote} onChange={(e) => setBackNote(e.target.value)} rows={4} maxLength={1000} className={areaCls} placeholder="e.g. The photo is too dark" /></label>
            <p className="text-xs text-slate-500">The seller gets this by email and sees it on the product.</p>
            <div className="flex gap-2">
              <button className={primaryBtn} disabled={backNote.trim().length < 3} onClick={async () => { await setStatus("draft", "Sent back to the seller.", backNote.trim()); setSendBack(false); setBackNote(""); }}>Send back</button>
              <button className={ghostBtn} onClick={() => setSendBack(false)}>Cancel</button>
            </div>
          </div>
        </Modal>
      )}
      {stockFor && <StockModal variant={stockFor} onClose={() => setStockFor(null)} onDone={(np) => { setP(np); setStockFor(null); setNotice("Stock updated."); }} />}
    </div>
  );
}
