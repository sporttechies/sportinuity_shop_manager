"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { shopApi, type LowStockVariant, type Variant } from "@/lib/api";
import { ErrorNote, Notice, errMsg } from "@/components/modal";
import { StockBadge } from "@/components/status";
import { StockModal } from "@/components/variant-forms";

export default function StockPage() {
  const [rows, setRows] = useState<LowStockVariant[] | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [stockFor, setStockFor] = useState<Variant | null>(null);

  const load = () => shopApi.lowStock().then(setRows).catch((e) => setError(errMsg(e)));
  useEffect(() => { load(); }, []);

  return (
    <div className="max-w-3xl space-y-5">
      <p className="text-slate-600">Variants at or below their low-stock level. Click a stock badge to restock or adjust it.</p>
      <ErrorNote message={error} />
      <Notice message={notice} />
      {rows === null && !error && <p className="text-sm text-slate-500" aria-busy="true">Loading…</p>}
      {rows?.length === 0 && <p className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">Nothing is running low.</p>}
      <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
        {rows?.map((v) => (
          <li key={v.id} className="flex flex-wrap items-center gap-3 p-4">
            <div className="min-w-0 flex-1">
              <Link href={`/products/${v.productId}`} className="font-semibold hover:text-[#007cc2]">{v.productName}</Link>
              <p className="text-sm text-slate-500">{v.name} · {v.sku}{v.productStatus !== "published" ? ` · ${v.productStatus}` : ""}</p>
            </div>
            <p className="text-xs text-slate-400">warns at {v.lowStockThreshold}</p>
            <button onClick={() => setStockFor(v)} title="Adjust stock"><StockBadge stock={v.stock} low /></button>
          </li>
        ))}
      </ul>
      {stockFor && <StockModal variant={stockFor} onClose={() => setStockFor(null)} onDone={() => { setStockFor(null); setNotice("Stock updated."); load(); }} />}
    </div>
  );
}
