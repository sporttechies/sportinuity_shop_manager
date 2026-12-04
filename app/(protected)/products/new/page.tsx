"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { shopApi, type Category, type Vendor } from "@/lib/api";
import { ProductForm } from "@/components/product-form";

export default function NewProductPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  useEffect(() => { shopApi.categories().then(setCategories).catch(() => {}); shopApi.vendors({ status: "approved" }).then((r) => setVendors(r.data)).catch(() => {}); }, []);
  return (
    <div className="max-w-3xl space-y-5">
      <Link href="/products" className="inline-flex items-center gap-1 text-sm font-semibold text-[#007cc2] hover:underline"><ChevronLeft className="size-4" />Products</Link>
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <h2 className="mb-1 text-lg font-bold">New product</h2>
        <p className="mb-5 text-sm text-slate-500">Start with the basics. You&apos;ll add variants (sizes, colours), prices, stock and photos next.</p>
        <ProductForm categories={categories} vendors={vendors} submitLabel="Create and continue" onSubmit={async (b) => { const p = await shopApi.createProduct(b); router.push(`/products/${p.id}`); }} />
      </div>
    </div>
  );
}
