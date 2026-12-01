"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AlertTriangle, Package, Plus } from "lucide-react";
import { shopApi, type LowStockVariant, type ProductStatus } from "@/lib/api";
import { ErrorNote, errMsg, primaryBtn } from "@/components/modal";
import { StockBadge } from "@/components/status";

export default function OverviewPage() {
  const [counts, setCounts] = useState<Partial<Record<ProductStatus, number>> | null>(null);
  const [low, setLow] = useState<LowStockVariant[]>([]);
  const [categories, setCategories] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    Promise.all([shopApi.products(), shopApi.lowStock(), shopApi.categories()])
      .then(([p, l, c]) => { setCounts(p.counts); setLow(l); setCategories(c.length); })
      .catch((e) => setError(errMsg(e)));
  }, []);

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
        <p className="text-slate-600">Add products, keep stock up to date and publish them to the shop.</p>
        <Link href="/products/new" className={`${primaryBtn} inline-flex items-center gap-2`}><Plus className="size-4" />New product</Link>
      </div>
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
