"use client";

import { FormEvent, Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { shopApi, type Vendor, type VendorStatus } from "@/lib/api";
import { formatDateTime } from "@/lib/format";
import { ErrorNote, Modal, errMsg, ghostBtn, inputCls, primaryBtn } from "@/components/modal";
import { VENDOR_LABELS, VendorStatusBadge } from "@/components/status";

const STATUSES = Object.keys(VENDOR_LABELS) as VendorStatus[];

function VendorsList() {
  const router = useRouter();
  const params = useSearchParams();
  const status = params.get("status") || "";
  const urlQ = params.get("q") || "";
  const [q, setQ] = useState(urlQ);
  const [rows, setRows] = useState<Vendor[] | null>(null);
  const [counts, setCounts] = useState<Partial<Record<VendorStatus, number>>>({});
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [formError, setFormError] = useState("");

  const setFilter = (patch: Record<string, string>) => {
    const next = new URLSearchParams(params.toString());
    Object.entries(patch).forEach(([k, v]) => (v ? next.set(k, v) : next.delete(k)));
    router.replace(`/vendors${next.toString() ? `?${next}` : ""}`);
  };
  useEffect(() => {
    const t = setTimeout(() => urlQ !== q.trim() && setFilter({ q: q.trim() }), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);
  useEffect(() => {
    let live = true;
    shopApi.vendors({ status, q: urlQ })
      .then((r) => { if (live) { setRows(r.data); setCounts(r.counts); setError(""); } })
      .catch((e) => live && setError(errMsg(e)));
    return () => { live = false; };
  }, [status, urlQ]);

  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const s = (k: string) => String(f.get(k) || "").trim();
    setFormError("");
    try {
      const pct = s("commission");
      const v = await shopApi.createVendor({ businessName: s("businessName"), contactName: s("contactName"), email: s("email"), password: String(f.get("password")), phone: s("phone") || null, ...(pct ? { commissionPercent: Number(pct) } : {}) });
      router.push(`/vendors/${v.id}`);
    } catch (err) {
      setFormError(errMsg(err));
    }
  }

  const all = STATUSES.reduce((n, s) => n + (counts[s] ?? 0), 0);
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {[{ key: "", label: "All", n: all }, ...STATUSES.map((s) => ({ key: s, label: VENDOR_LABELS[s], n: counts[s] ?? 0 }))].map((t) => (
            <button key={t.key} aria-pressed={status === t.key} onClick={() => setFilter({ status: t.key })}
              className={`rounded-full px-3.5 py-1.5 text-sm font-semibold transition ${status === t.key ? "bg-[#007cc2] text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"}`}>
              {t.label} <span className="opacity-70">{t.n}</span>
            </button>
          ))}
        </div>
        <button onClick={() => { setAdding(true); setFormError(""); }} className={`${primaryBtn} inline-flex items-center gap-2`}><Plus className="size-4" />Add seller</button>
      </div>
      <div className="relative w-full sm:w-80">
        <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-slate-400" />
        <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search sellers" placeholder="Business, contact or email" className={`${inputCls} mt-0 pl-9`} />
      </div>
      <ErrorNote message={error} />
      {rows === null && !error && <p className="text-sm text-slate-500" aria-busy="true">Loading…</p>}
      {rows?.length === 0 && <p className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">{status || urlQ ? "No sellers match." : "No sellers yet. Applications from the seller portal will appear here."}</p>}
      <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
        {rows?.map((v) => (
          <li key={v.id}>
            <Link href={`/vendors/${v.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 p-4 transition hover:bg-slate-50">
              <div className="min-w-0 flex-1">
                <p className="font-bold">{v.name}</p>
                <p className="truncate text-sm text-slate-500">{v.contactName} · {v.contactEmail}{v.city ? ` · ${v.city}` : ""}</p>
                <p className="text-xs text-slate-400">Applied {formatDateTime(v.createdAt)} · {v.publishedCount} live product{v.publishedCount === 1 ? "" : "s"} · {v.commissionPercent}% commission</p>
              </div>
              {v.reviewCount > 0 && <span className="rounded-full bg-[#fff4dc] px-2.5 py-1 text-xs font-bold text-[#a36a00]">{v.reviewCount} to review</span>}
              <VendorStatusBadge status={v.status} />
            </Link>
          </li>
        ))}
      </ul>
      {adding && (
        <Modal title="Add a seller" onClose={() => setAdding(false)}>
          <form onSubmit={create} className="space-y-4">
            <p className="text-sm text-slate-500">For partners who didn&apos;t apply themselves. They&apos;re approved straight away and can sign in to the seller portal.</p>
            <label className="block text-sm font-semibold">Business name<input name="businessName" required minLength={2} className={inputCls} /></label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold">Contact name<input name="contactName" required minLength={2} className={inputCls} /></label>
              <label className="block text-sm font-semibold">Phone<input name="phone" className={inputCls} /></label>
            </div>
            <label className="block text-sm font-semibold">Email<input name="email" type="email" required className={inputCls} /></label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold">Temporary password<input name="password" required minLength={8} autoComplete="off" className={inputCls} /></label>
              <label className="block text-sm font-semibold">Commission % <span className="font-normal text-slate-400">(default 10)</span><input name="commission" type="number" min={0} max={100} step="0.1" className={inputCls} /></label>
            </div>
            <ErrorNote message={formError} />
            <div className="flex gap-2"><button className={primaryBtn}>Create seller</button><button type="button" onClick={() => setAdding(false)} className={ghostBtn}>Cancel</button></div>
          </form>
        </Modal>
      )}
    </div>
  );
}

export default function VendorsPage() {
  return <Suspense fallback={<p className="text-sm text-slate-500">Loading…</p>}><VendorsList /></Suspense>;
}
