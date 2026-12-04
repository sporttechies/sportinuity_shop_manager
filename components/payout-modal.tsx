"use client";

import { FormEvent, useState } from "react";
import { shopApi, type Payout } from "@/lib/api";
import { ErrorNote, Modal, areaCls, errMsg, ghostBtn, inputCls, primaryBtn } from "./modal";
import { formatMoney } from "@/lib/format";

/** Records a payout we've already made to a seller (by bank transfer, M-Pesa…). Pays out everything that is ready, in one currency. */
export function PayoutModal({
  vendorId, vendorName, options, onClose, onDone,
}: {
  vendorId: string; vendorName: string; options: { currency: string; payableCents: number }[]; onClose: () => void; onDone: (p: Payout) => void;
}) {
  const ready = options.filter((o) => o.payableCents > 0);
  const [currency, setCurrency] = useState(ready[0]?.currency ?? options[0]?.currency ?? "KES");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const amount = options.find((o) => o.currency === currency)?.payableCents ?? 0;
  const today = new Date().toISOString().slice(0, 10);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const s = (k: string) => String(f.get(k) || "").trim() || null;
    setBusy(true);
    setError("");
    try {
      onDone(await shopApi.createPayout(vendorId, { currency, method: s("method"), paymentReference: s("paymentReference"), note: s("note"), paidOn: s("paidOn") }));
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  }
  return (
    <Modal title={`Record payout to ${vendorName}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-600">Pay the seller first (bank transfer, M-Pesa…), then record it here. This pays out everything that is ready for them.</p>
        {options.length > 1 && (
          <label className="block text-sm font-semibold">Currency
            <select value={currency} onChange={(e) => setCurrency(e.target.value)} className={inputCls}>{options.map((o) => <option key={o.currency} value={o.currency}>{o.currency}</option>)}</select>
          </label>
        )}
        <p className="text-sm">Amount: <strong className="text-lg">{formatMoney(amount, currency)}</strong></p>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">Method<input name="method" maxLength={80} placeholder="Bank transfer, M-Pesa…" className={inputCls} /></label>
          <label className="block text-sm font-semibold">Payment reference<input name="paymentReference" maxLength={120} className={inputCls} /></label>
        </div>
        <label className="block text-sm font-semibold">Date paid<input name="paidOn" type="date" max={today} defaultValue={today} className={inputCls} /></label>
        <label className="block text-sm font-semibold">Note <span className="font-normal text-slate-400">(optional)</span><textarea name="note" rows={2} maxLength={500} className={areaCls} /></label>
        <ErrorNote message={error} />
        <div className="flex gap-2"><button disabled={busy || amount <= 0} className={primaryBtn}>{busy ? "Recording…" : "Record payout"}</button><button type="button" onClick={onClose} className={ghostBtn}>Cancel</button></div>
      </form>
    </Modal>
  );
}
