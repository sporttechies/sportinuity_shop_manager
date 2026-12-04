"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Package, Plus } from "lucide-react";
import { shopApi, type LowStockVariant, type OrderStatus, type ProductStatus } from "@/lib/api";
import { ErrorNote, errMsg, primaryBtn } from "@/components/modal";
import { StockBadge } from "@/components/status";

export default function OverviewPage() {
  const [counts, setCounts] = useState<Partial<Record<ProductStatus, number>> | null>(null);
  const [low, setLow] = useState<LowStockVariant[]>([]);
  const [categories, setCategories] = useState(0);
  const [orders, setOrders] = useState<Partial<Record<OrderStatus, number>> | null>(null);
  const [review, setReview] = useState<{ pendingVendors: number; pendingProducts: number } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([shopApi.products(), shopApi.lowStock(), shopApi.categories()])
      .then(([p, l, c]) => { setCounts(p.counts); setLow(l); setCategories(c.length); })
      .catch((e) => setError(errMsg(e)));
    shopApi.orders({ limit: 1 }).then((r) => setOrders(r.counts)).catch(() => {});
    shopApi.reviewSummary().then(setReview).catch(() => {});
  }, []);

  const attention = [
    { label: "Awaiting payment", value: orders?.pending, href: "/orders?status=pending", hint: "Invoice sent, waiting for the customer" },
    { label: "Paid, to be sent", value: orders?.paid, href: "/orders?status=paid", hint: "Sellers and you are sending these" },
    { label: "Seller applications", value: review?.pendingVendors, href: "/vendors?status=pending", hint: "Waiting for your decision" },
    { label: "Products to review", value: review?.pendingProducts, href: "/products?status=pending_review", hint: "Submitted by sellers" },
  ];
  const tiles = [
    { label: "Published", value: counts?.published ?? 0, href: "/products?status=published" },
    { label: "Drafts", value: counts?.draft ?? 0, href: "/products?status=draft" },
    { label: "Archived", value: counts?.archived ?? 0, href: "/products?status=archived" },
    { label: "Categories", value: categories, href: "/categories" },
  ];

  return (
    <div className="space-y-6">
      <ErrorNote message={error} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-slate-600">Handle orders, approve sellers and their products, and keep the shop stocked.</p>
        <Link href="/products/new" className={`${primaryBtn} inline-flex items-center gap-2`}><Plus className="size-4" />New product</Link>
      </div>
      <section>
        <h2 className="mb-3 font-bold">Needs your attention</h2>
        <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
          {attention.map((t) => (
            <Link key={t.label} href={t.href} className={`rounded-2xl border bg-white p-5 transition hover:border-[#007cc2]/40 ${t.value ? "border-[#f1dfae]" : "border-slate-200"}`}>
              <p className="text-sm text-slate-500">{t.label}</p>
              <p className="mt-1 text-3xl font-bold">{t.value === undefined ? "–" : t.value}</p>
              <p className="mt-1 text-xs text-slate-400">{t.hint}</p>
            </Link>
          ))}
        </div>
      </section>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {tiles.map((t) => (
          <Link key={t.label} href={t.href} className="rounded-2xl border border-slate-200 bg-white p-5 transition hover:border-[#007cc2]/40">
            <p className="text-sm text-slate-500">{t.label}</p>
            <p className="mt-1 text-3xl font-bold">{counts === null ? "–" : t.value}</p>
          </Link>
        ))}
      </div>
      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="flex items-center gap-2 font-bold"><AlertTriangle className="size-5 text-[#a36a00]" />Needs restocking</h2>
        {low.length === 0 ? (
          <p className="mt-3 flex items-center gap-2 text-sm text-slate-500"><Package className="size-4" />Everything is well stocked.</p>
        ) : (
          <ul className="mt-3 divide-y divide-slate-100">
            {low.slice(0, 8).map((v) => (
              <li key={v.id}>
                <Link href={`/products/${v.productId}`} className="flex items-center justify-between gap-3 py-2.5 text-sm hover:text-[#007cc2]">
                  <span><span className="font-semibold">{v.productName}</span> · {v.name}<span className="block text-xs text-slate-400">{v.sku}</span></span>
                  <StockBadge stock={v.stock} low />
                </Link>
              </li>
            ))}
          </ul>
        )}
        {low.length > 8 && <Link href="/stock" className="mt-3 inline-block text-sm font-semibold text-[#007cc2] hover:underline">See all {low.length}</Link>}
      </section>
    </div>
  );
}
