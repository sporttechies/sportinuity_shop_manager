"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ImageOff, Plus, Search, Star } from "lucide-react";
import { shopApi, type Category, type ProductListItem, type ProductStatus, type Vendor } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import { ErrorNote, errMsg, inputCls, primaryBtn } from "@/components/modal";
import { ProductStatusBadge, STATUS_LABELS, StockBadge } from "@/components/status";

const STATUSES = Object.keys(STATUS_LABELS) as ProductStatus[];

function ProductsList() {
  const router = useRouter();
  const params = useSearchParams();
  const status = params.get("status") || "";
  const categoryId = params.get("categoryId") || "";
  const urlQ = params.get("q") || "";
  const vendorId = params.get("vendorId") || "";
  const [q, setQ] = useState(urlQ);
  const [rows, setRows] = useState<ProductListItem[] | null>(null);
  const [counts, setCounts] = useState<Partial<Record<ProductStatus, number>>>({});
  const [categories, setCategories] = useState<Category[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [error, setError] = useState("");

  const setFilter = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    router.replace(`/products${next.toString() ? `?${next}` : ""}`);
  };

  useEffect(() => { shopApi.categories().then(setCategories).catch(() => {}); shopApi.vendors().then((r) => setVendors(r.data)).catch(() => {}); }, []);
  useEffect(() => {
    const t = setTimeout(() => urlQ !== q.trim() && setFilter({ q: q.trim() }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  useEffect(() => {
    let live = true;
    shopApi.products({ status, categoryId, q: urlQ, vendorId })
      .then((r) => { if (live) { setRows(r.data); setCounts(r.counts); setError(""); } })
      .catch((e) => live && setError(errMsg(e)));
    return () => { live = false; };
  }, [status, categoryId, urlQ, vendorId]);

  const total = STATUSES.reduce((n, s) => n + (counts[s] ?? 0), 0);

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[{ key: "", label: "All", n: total }, ...STATUSES.map((s) => ({ key: s, label: STATUS_LABELS[s], n: counts[s] ?? 0 }))].map((t) => (
            <button key={t.key} aria-pressed={status === t.key} onClick={() => setFilter({ status: t.key })}
              className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${status === t.key ? "bg-[#007cc2] text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"}`}>
              {t.label} <span className="opacity-70">{t.n}</span>
            </button>
          ))}
        </div>
        <Link href="/products/new" className={`${primaryBtn} inline-flex items-center gap-2`}><Plus className="size-4" />New product</Link>
      </div>
      <div className="flex flex-wrap gap-3">
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search products" placeholder="Name, brand or SKU" className={`${inputCls} mt-0 pl-9`} />
        </div>
        <select aria-label="Category" value={categoryId} onChange={(e) => setFilter({ categoryId: e.target.value })} className={`${inputCls} mt-0 w-full sm:w-56`}>
          <option value="">All categories</option>
          {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>
        <select aria-label="Seller" value={vendorId} onChange={(e) => setFilter({ vendorId: e.target.value })} className={`${inputCls} mt-0 w-full sm:w-56`}>
          <option value="">All sellers</option>
          <option value="none">Sportinuity only</option>
          {vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
        </select>
      </div>
      <ErrorNote message={error} />
      {rows === null && !error && <p className="text-sm text-slate-500" aria-busy="true">Loading…</p>}
      {rows?.length === 0 && <p className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">{status || q || categoryId || vendorId ? "No products match." : "No products yet. Add the first one."}</p>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {rows?.map((p) => (
          <Link key={p.id} href={`/products/${p.id}`} className="flex gap-4 rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-[#007cc2]/40 hover:shadow-sm">
            {p.coverUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.coverUrl} alt="" className="size-20 shrink-0 rounded-xl object-cover" />
            ) : (
              <span className="grid size-20 shrink-0 place-items-center rounded-xl bg-slate-100 text-slate-300"><ImageOff className="size-6" /></span>
            )}
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <h2 className="truncate font-bold">{p.featured && <Star className="mr-1 inline size-4 fill-[#d0ee27] text-[#a3b800]" aria-label="Featured" />}{p.name}</h2>
                <ProductStatusBadge status={p.status} />
              </div>
              <p className="truncate text-sm text-slate-500">{p.categoryName ?? "No category"}{p.brand ? ` · ${p.brand}` : ""}{p.vendorName ? ` · Sold by ${p.vendorName}` : ""}</p>
              <p className="mt-1 text-sm font-semibold">
                {p.priceFromCents === null ? "No price yet" : p.priceFromCents === p.priceToCents ? formatMoney(p.priceFromCents, p.currency) : `${formatMoney(p.priceFromCents, p.currency)} – ${formatMoney(p.priceToCents ?? 0, p.currency)}`}
              </p>
              <p className="mt-1 flex items-center gap-2 text-xs text-slate-500">{p.variantCount} variant{p.variantCount === 1 ? "" : "s"} <StockBadge stock={p.totalStock} low={p.lowStockCount > 0} tracked={p.variantCount > 0} /></p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

export default function ProductsPage() {
  return <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}><ProductsList /></Suspense>;
}
