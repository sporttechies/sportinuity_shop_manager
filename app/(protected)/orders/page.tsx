"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Search } from "lucide-react";
import { shopApi, type OrderStatus, type OrderSummary, type Vendor } from "@/lib/api";
import { formatDateTime, formatMoney } from "@/lib/format";
import { ErrorNote, errMsg, ghostBtn, inputCls } from "@/components/modal";
import { ORDER_LABELS, OrderStatusBadge } from "@/components/status";

const STATUSES = Object.keys(ORDER_LABELS) as OrderStatus[];
const PAGE = 25;

function OrdersList() {
  const router = useRouter();
  const params = useSearchParams();
  const status = params.get("status") || "";
  const vendorId = params.get("vendorId") || "";
  const urlQ = params.get("q") || "";
  const page = Math.max(0, Number(params.get("page")) || 0);
  const [q, setQ] = useState(urlQ);
  const [rows, setRows] = useState<OrderSummary[] | null>(null);
  const [total, setTotal] = useState(0);
  const [counts, setCounts] = useState<Partial<Record<OrderStatus, number>>>({});
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [error, setError] = useState("");

  const setFilter = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    if (!("page" in patch)) next.delete("page");
    router.replace(`/orders${next.toString() ? `?${next}` : ""}`);
  };
  useEffect(() => { shopApi.vendors().then((r) => setVendors(r.data)).catch(() => {}); }, []);
  useEffect(() => {
    const t = setTimeout(() => urlQ !== q.trim() && setFilter({ q: q.trim() }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  useEffect(() => {
    let live = true;
    shopApi.orders({ status, q: urlQ, vendorId, limit: PAGE, offset: page * PAGE })
      .then((r) => { if (live) { setRows(r.data); setTotal(r.total); setCounts(r.counts); setError(""); } })
      .catch((e) => live && setError(errMsg(e)));
    return () => { live = false; };
  }, [status, urlQ, vendorId, page]);

  const all = STATUSES.reduce((n, s) => n + (counts[s] ?? 0), 0);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap gap-2">
        {[{ key: "", label: "All", n: all }, ...STATUSES.map((s) => ({ key: s, label: ORDER_LABELS[s], n: counts[s] ?? 0 }))].map((t) => (
          <button key={t.key} aria-pressed={status === t.key} onClick={() => setFilter({ status: t.key })}
            className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${status === t.key ? "bg-[#007cc2] text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"}`}>
            {t.label} <span className="opacity-70">{t.n}</span>
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <div className="relative w-full sm:w-80">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search orders" placeholder="Order, customer, phone or invoice" className={`${inputCls} mt-0 pl-9`} />
        </div>
        <select aria-label="Seller" value={vendorId} onChange={(e) => setFilter({ vendorId: e.target.value })} className={`${inputCls} mt-0 w-full sm:w-56`}>
          <option value="">All sellers</option>
          {vendors.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
        </select>
      </div>
      <ErrorNote message={error} />
      {rows === null && !error && <p className="text-sm text-slate-500" aria-busy="true">Loading…</p>}
      {rows?.length === 0 && <p className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">{status || urlQ || vendorId ? "No orders match." : "No orders yet. They'll appear here as customers check out."}</p>}
      <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
        {rows?.map((o) => (
          <li key={o.id}>
            <Link href={`/orders/${o.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4 transition hover:bg-slate-50">
              <div className="min-w-0 flex-1">
                <p className="font-bold">{o.reference} <span className="ml-1 font-normal text-slate-500">{o.contactName}</span></p>
                <p className="text-xs text-slate-400">{formatDateTime(o.createdAt)} · {o.itemCount} item{o.itemCount === 1 ? "" : "s"} · {o.deliveryMethod === "pickup" ? "Pickup" : "Delivery"}{o.invoice ? ` · ${o.invoice.number} ${o.invoice.status}` : ""}</p>
              </div>
              <span className="text-sm font-semibold">{formatMoney(o.totalCents, o.currency)}</span>
              <OrderStatusBadge status={o.status} />
            </Link>
          </li>
        ))}
      </ul>
      {total > PAGE && (
        <div className="flex items-center justify-between text-sm text-slate-500">
          <span>{page * PAGE + 1}–{Math.min(total, (page + 1) * PAGE)} of {total}</span>
          <div className="flex gap-2">
            <button className={ghostBtn} disabled={page === 0} onClick={() => setFilter({ page: page > 1 ? String(page - 1) : "" })}>Previous</button>
            <button className={ghostBtn} disabled={(page + 1) * PAGE >= total} onClick={() => setFilter({ page: String(page + 1) })}>Next</button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function OrdersPage() {
  return <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}><OrdersList /></Suspense>;
}
