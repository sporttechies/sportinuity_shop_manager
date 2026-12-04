"use client";

import { FormEvent, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { ApiError, shopApi, type LedgerEntry, type Payout, type Totals, type Vendor } from "@/lib/api";
import { CURRENCIES, formatDateTime, formatMoney } from "@/lib/format";
import { ErrorNote, Modal, Notice, areaCls, dangerBtn, errMsg, ghostBtn, inputCls, primaryBtn } from "@/components/modal";
import { VendorStatusBadge } from "@/components/status";
import { PromptModal } from "@/components/prompt-modal";
import { PayoutModal } from "@/components/payout-modal";

type Action = "approve" | "reject" | "suspend" | "reinstate";
const ACTIONS: Record<Action, { title: string; label: string; hint: string; needNote: boolean; danger?: boolean; done: string }> = {
  approve: { title: "Approve seller", label: "Welcome note (optional)", hint: "They're emailed and can start adding products. Each new product is still checked by you before it goes live.", needNote: false, done: "Seller approved." },
  reject: { title: "Don't approve", label: "Reason", hint: "They'll see this and are emailed.", needNote: true, danger: true, done: "Application declined." },
  suspend: { title: "Suspend seller", label: "Reason", hint: "Their products disappear from the shop right away and they can't change anything until reinstated. Orders already paid still need handling.", needNote: true, danger: true, done: "Seller suspended." },
  reinstate: { title: "Reinstate seller", label: "Note (optional)", hint: "Their published products show in the shop again.", needNote: false, done: "Seller reinstated." },
};

export default function VendorPage() {
  const { id } = useParams<{ id: string }>();
  const [v, setV] = useState<Vendor | null>(null);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [totals, setTotals] = useState<Totals>({});
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [missing, setMissing] = useState(false);
  const [action, setAction] = useState<Action | null>(null);
  const [editing, setEditing] = useState(false);
  const [paying, setPaying] = useState(false);
  const [adjusting, setAdjusting] = useState(false);

  const reload = useCallback(async () => {
    try {
      const [vendor, l] = await Promise.all([shopApi.vendor(id), shopApi.ledger(id)]);
      setV(vendor); setLedger(l.data); setTotals(l.totals); setPayouts(l.payouts);
    } catch (e) {
      if (e instanceof ApiError && [400, 404].includes(e.status)) setMissing(true); else setError(errMsg(e));
    }
  }, [id]);
  useEffect(() => { reload(); }, [reload]);

  if (missing) return <p className="rounded-2xl border border-slate-200 bg-white p-6">Seller not found. <Link href="/vendors" className="font-semibold text-[#007cc2] hover:underline">Back to sellers</Link></p>;
  if (!v) return error ? <ErrorNote message={error} /> : <p className="text-sm text-slate-500" aria-busy="true">Loading…</p>;
  const vendor = v;
  const currencies = Object.keys(totals);
  const payable = currencies.map((c) => ({ currency: c, payableCents: totals[c].payableCents }));
  const canPay = payable.some((p) => p.payableCents > 0);

  return (
    <div className="space-y-5">
      <Link href="/vendors" className="inline-flex items-center gap-1 text-sm font-semibold text-[#007cc2] hover:underline"><ChevronLeft className="size-4" />Sellers</Link>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3"><h2 className="text-2xl font-bold">{vendor.name}</h2><VendorStatusBadge status={vendor.status} /></div>
          <p className="mt-1 text-sm text-slate-500">Applied {formatDateTime(vendor.createdAt)}{vendor.approvedAt ? ` · approved ${formatDateTime(vendor.approvedAt)}` : ""}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(vendor.status === "pending" || vendor.status === "rejected") && <button onClick={() => setAction("approve")} className={primaryBtn}>Approve</button>}
          {vendor.status === "pending" && <button onClick={() => setAction("reject")} className={dangerBtn}>Don&apos;t approve</button>}
          {vendor.status === "approved" && <button onClick={() => setAction("suspend")} className={dangerBtn}>Suspend</button>}
          {vendor.status === "suspended" && <button onClick={() => setAction("reinstate")} className={primaryBtn}>Reinstate</button>}
        </div>
      </header>
      <ErrorNote message={error} />
      <Notice message={notice} />
      {vendor.reviewNote && vendor.status !== "approved" && <p className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600"><strong>Note given to the seller:</strong> {vendor.reviewNote}</p>}

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-5 lg:col-span-2">
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-bold">Earnings</h3>
              <div className="flex gap-2">
                <button onClick={() => setAdjusting(true)} className={ghostBtn}>Add adjustment</button>
                <button onClick={() => setPaying(true)} disabled={!canPay} className={primaryBtn}>Record payout</button>
              </div>
            </div>
            {currencies.length === 0 ? <p className="text-sm text-slate-500">No sales yet.</p> : currencies.map((c) => (
              <div key={c} className="mb-3 grid grid-cols-3 gap-3 text-sm">
                {([["Not ready yet", totals[c].pendingCents], ["Ready to pay out", totals[c].payableCents], ["Paid out", totals[c].paidCents]] as const).map(([label, cents]) => (
                  <div key={label} className="rounded-xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{label}</p><p className="font-bold">{formatMoney(cents, c)}</p></div>
                ))}
              </div>
            ))}
            <p className="text-xs text-slate-400">&ldquo;Ready to pay out&rdquo; means the order was completed. Pay the seller yourself, then record it here.</p>
            {ledger.length > 0 && (
              <ul className="mt-4 divide-y divide-slate-100 text-sm">
                {ledger.slice(0, 30).map((e) => (
                  <li key={e.id} className={`flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5 ${e.status === "void" ? "opacity-50" : ""}`}>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{e.kind === "sale" ? `Sale ${e.orderReference ?? ""}` : "Adjustment"}{e.shipmentReference ? <span className="ml-1 font-normal text-slate-400">{e.shipmentReference}</span> : null}</p>
                      <p className="text-xs text-slate-400">{e.kind === "sale" ? `${formatMoney(e.grossCents, e.currency)} less ${e.commissionBps / 100}% (${formatMoney(e.commissionCents, e.currency)})` : e.note}{e.payoutReference ? ` · ${e.payoutReference}` : ""} · {formatDateTime(e.createdAt)}</p>
                    </div>
                    <span className="font-semibold">{formatMoney(e.netCents, e.currency)}</span>
                    <span className="w-20 text-right text-xs text-slate-500">{e.status === "payable" ? "Ready" : e.status === "pending" ? "Not ready" : e.status === "paid" ? "Paid" : "Cancelled"}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h3 className="mb-3 font-bold">Payouts</h3>
            {payouts.length === 0 ? <p className="text-sm text-slate-500">No payouts recorded yet.</p> : (
              <ul className="divide-y divide-slate-100 text-sm">
                {payouts.map((p) => (
                  <li key={p.id} className={`flex flex-wrap items-center gap-3 py-2.5 ${p.status === "void" ? "opacity-50" : ""}`}>
                    <div className="min-w-0 flex-1"><p className="font-semibold">{p.reference}{p.status === "void" && <span className="ml-2 text-xs font-normal text-red-600">Void: {p.voidReason}</span>}</p>
                      <p className="text-xs text-slate-400">{p.paidOn} · {[p.method, p.paymentReference].filter(Boolean).join(" · ") || "No details"}</p></div>
                    <span className="font-semibold">{formatMoney(p.amountCents, p.currency)}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        <aside className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm">
            <div className="mb-3 flex items-center justify-between"><h3 className="font-bold">Seller details</h3><button onClick={() => setEditing(true)} className="font-semibold text-[#007cc2] hover:underline">Edit</button></div>
            <dl className="space-y-2.5">
              <div><dt className="text-xs text-slate-400">Commission</dt><dd className="font-semibold">{vendor.commissionPercent}% <span className="font-normal text-slate-400">applies to new orders</span></dd></div>
              <div><dt className="text-xs text-slate-400">Contact</dt><dd>{vendor.contactName}<br /><span className="break-all text-slate-600">{vendor.contactEmail}</span>{vendor.contactPhone ? <><br />{vendor.contactPhone}</> : null}</dd></div>
              {(vendor.city || vendor.country || vendor.address) && <div><dt className="text-xs text-slate-400">Location</dt><dd>{[vendor.address, vendor.city, vendor.country].filter(Boolean).join(", ")}</dd></div>}
              {vendor.websiteUrl && <div><dt className="text-xs text-slate-400">Website</dt><dd className="break-all"><a href={vendor.websiteUrl} target="_blank" rel="noopener noreferrer" className="text-[#007cc2] hover:underline">{vendor.websiteUrl}</a></dd></div>}
              {vendor.description && <div><dt className="text-xs text-slate-400">About</dt><dd className="whitespace-pre-line text-slate-600">{vendor.description}</dd></div>}
              {vendor.payoutDetails && <div><dt className="text-xs text-slate-400">Payout details</dt><dd className="whitespace-pre-line">{vendor.payoutDetails}</dd></div>}
              {vendor.managerNotes && <div className="rounded-lg bg-[#fff9e8] p-2.5"><dt className="text-xs text-slate-400">Team note</dt><dd className="whitespace-pre-line text-slate-600">{vendor.managerNotes}</dd></div>}
            </dl>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm">
            <h3 className="mb-3 font-bold">Catalogue</h3>
            <p>{vendor.productCount} product{vendor.productCount === 1 ? "" : "s"} · {vendor.publishedCount} live</p>
            <div className="mt-3 flex flex-wrap gap-2">
              <Link href={`/products?vendorId=${vendor.id}`} className={ghostBtn}>See products</Link>
              {vendor.reviewCount > 0 && <Link href={`/products?vendorId=${vendor.id}&status=pending_review`} className={primaryBtn}>{vendor.reviewCount} to review</Link>}
              <Link href={`/orders?vendorId=${vendor.id}`} className={ghostBtn}>See orders</Link>
            </div>
          </div>
        </aside>
      </div>

      {action && (
        <PromptModal title={ACTIONS[action].title} label={ACTIONS[action].label} hint={ACTIONS[action].hint} multiline required={ACTIONS[action].needNote} danger={ACTIONS[action].danger} confirmLabel={ACTIONS[action].title}
          onConfirm={async (t) => { const a = action; setV(await shopApi.vendorAction(vendor.id, a, t || null)); setNotice(ACTIONS[a].done); setError(""); reload(); }} onClose={() => setAction(null)} />
      )}
      {paying && <PayoutModal vendorId={vendor.id} vendorName={vendor.name} options={payable} onClose={() => setPaying(false)} onDone={(p) => { setPaying(false); setNotice(`Payout ${p.reference} recorded and the seller has been emailed.`); reload(); }} />}
      {adjusting && <AdjustModal vendorId={vendor.id} currencies={currencies} onClose={() => setAdjusting(false)} onDone={() => { setAdjusting(false); setNotice("Adjustment added."); reload(); }} />}
      {editing && <EditVendor vendor={vendor} onClose={() => setEditing(false)} onSaved={(n) => { setV(n); setEditing(false); setNotice("Saved."); }} />}
    </div>
  );
}

function AdjustModal({ vendorId, currencies, onClose, onDone }: { vendorId: string; currencies: string[]; onClose: () => void; onDone: () => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const opts = currencies.length ? currencies : CURRENCIES;
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const n = Number(f.get("amount"));
    if (!Number.isFinite(n) || n === 0) { setError("Enter an amount (use a minus for a deduction)"); return; }
    setBusy(true); setError("");
    try { await shopApi.adjust(vendorId, { amountCents: Math.round(n * 100), currency: String(f.get("currency")), note: String(f.get("note") || "").trim() }); onDone(); } catch (err) { setError(errMsg(err)); setBusy(false); }
  }
  return (
    <Modal title="Add adjustment" onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <p className="text-sm text-slate-500">A manual line on the seller&apos;s earnings, for example a minus amount to take back earnings on an order you refunded after it was sent.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">Amount<input name="amount" type="number" step="0.01" required placeholder="-500.00" className={inputCls} /></label>
          <label className="block text-sm font-semibold">Currency<select name="currency" className={inputCls}>{opts.map((c) => <option key={c}>{c}</option>)}</select></label>
        </div>
        <label className="block text-sm font-semibold">What is it for?<input name="note" required minLength={3} maxLength={500} className={inputCls} /></label>
        <ErrorNote message={error} />
        <div className="flex gap-2"><button disabled={busy} className={primaryBtn}>{busy ? "Adding…" : "Add adjustment"}</button><button type="button" onClick={onClose} className={ghostBtn}>Cancel</button></div>
      </form>
    </Modal>
  );
}

function EditVendor({ vendor, onClose, onSaved }: { vendor: Vendor; onClose: () => void; onSaved: (v: Vendor) => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Modal title="Edit seller" onClose={onClose} wide>
      <form className="space-y-4" onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const s = (k: string) => String(f.get(k) || "").trim() || null;
        setBusy(true); setError("");
        try {
          onSaved(await shopApi.updateVendor(vendor.id, { name: String(f.get("name") || "").trim(), commissionPercent: Number(f.get("commission")), description: s("description"), contactPhone: s("contactPhone"), country: s("country"), city: s("city"), address: s("address"), websiteUrl: s("websiteUrl"), payoutDetails: s("payoutDetails"), managerNotes: s("managerNotes") }));
        } catch (err) { setError(errMsg(err)); setBusy(false); }
      }}>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">Business name<input name="name" required defaultValue={vendor.name} className={inputCls} /></label>
          <label className="block text-sm font-semibold">Commission % <span className="font-normal text-slate-400">(new orders only)</span><input name="commission" type="number" min={0} max={100} step="0.1" required defaultValue={vendor.commissionPercent} className={inputCls} /></label>
          <label className="block text-sm font-semibold">Phone<input name="contactPhone" defaultValue={vendor.contactPhone ?? ""} className={inputCls} /></label>
          <label className="block text-sm font-semibold">Website<input name="websiteUrl" defaultValue={vendor.websiteUrl ?? ""} placeholder="https://" className={inputCls} /></label>
          <label className="block text-sm font-semibold">Country<input name="country" defaultValue={vendor.country ?? ""} className={inputCls} /></label>
          <label className="block text-sm font-semibold">City<input name="city" defaultValue={vendor.city ?? ""} className={inputCls} /></label>
        </div>
        <label className="block text-sm font-semibold">Address<input name="address" defaultValue={vendor.address ?? ""} className={inputCls} /></label>
        <label className="block text-sm font-semibold">About<textarea name="description" rows={3} defaultValue={vendor.description ?? ""} className={areaCls} /></label>
        <label className="block text-sm font-semibold">Payout details <span className="font-normal text-slate-400">(bank or M-Pesa)</span><textarea name="payoutDetails" rows={2} defaultValue={vendor.payoutDetails ?? ""} className={areaCls} /></label>
        <label className="block text-sm font-semibold">Team note <span className="font-normal text-slate-400">(only you see this)</span><textarea name="managerNotes" rows={2} defaultValue={vendor.managerNotes ?? ""} className={areaCls} /></label>
        <ErrorNote message={error} />
        <div className="flex gap-2"><button disabled={busy} className={primaryBtn}>{busy ? "Saving…" : "Save"}</button><button type="button" onClick={onClose} className={ghostBtn}>Cancel</button></div>
      </form>
    </Modal>
  );
}
