"use client";

import { FormEvent, useEffect, useState } from "react";
import { shopApi, type ShopSettings } from "@/lib/api";
import { CURRENCIES, fromCents, toCents } from "@/lib/format";
import { ErrorNote, Notice, areaCls, errMsg, inputCls, primaryBtn } from "@/components/modal";

export default function SettingsPage() {
  const [s, setS] = useState<ShopSettings | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const [delivery, setDelivery] = useState(true);
  const [pickup, setPickup] = useState(false);

  useEffect(() => { shopApi.settings().then((r) => { setS(r); setDelivery(r.deliveryEnabled); setPickup(r.pickupEnabled); }).catch((e) => setError(errMsg(e))); }, []);

  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const text = (k: string) => String(f.get(k) || "").trim() || null;
    const fee = toCents(String(f.get("fee") || "0"));
    const freeText = String(f.get("free") || "").trim();
    const free = freeText === "" ? null : toCents(freeText);
    if (fee === null || (freeText !== "" && free === null)) { setError("Enter amounts as numbers, like 250 or 250.50"); return; }
    setBusy(true); setError(""); setNotice("");
    try {
      setS(await shopApi.saveSettings({
        currency: String(f.get("currency")), deliveryEnabled: delivery, deliveryFeeCents: fee, freeDeliveryOverCents: free, deliveryInfo: text("deliveryInfo"),
        pickupEnabled: pickup, pickupAddress: text("pickupAddress"), pickupInstructions: text("pickupInstructions"),
      }));
      setNotice("Saved. Customers see the new options at checkout.");
    } catch (err) { setError(errMsg(err)); } finally { setBusy(false); }
  }

  if (!s) return error ? <ErrorNote message={error} /> : <p className="text-sm text-slate-500" aria-busy="true">Loading…</p>;
  return (
    <form onSubmit={save} className="max-w-2xl space-y-5">
      <ErrorNote message={error} />
      <Notice message={notice} />
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-bold">Delivery</h2>
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={delivery} onChange={(e) => setDelivery(e.target.checked)} className="size-4 rounded border-slate-300" />Offer delivery</label>
        <div className="grid gap-4 sm:grid-cols-3">
          <label className="block text-sm font-semibold">Shop currency
            <select name="currency" defaultValue={s.currency} className={inputCls}>{CURRENCIES.map((c) => <option key={c}>{c}</option>)}</select>
          </label>
          <label className="block text-sm font-semibold">Delivery fee<input name="fee" type="number" min={0} step="0.01" defaultValue={fromCents(s.deliveryFeeCents)} className={inputCls} /></label>
          <label className="block text-sm font-semibold">Free over <span className="font-normal text-slate-400">(optional)</span><input name="free" type="number" min={0} step="0.01" defaultValue={fromCents(s.freeDeliveryOverCents)} className={inputCls} /></label>
        </div>
        <label className="block text-sm font-semibold">Delivery information <span className="font-normal text-slate-400">(shown at checkout)</span><textarea name="deliveryInfo" rows={2} defaultValue={s.deliveryInfo ?? ""} className={areaCls} /></label>
        <p className="text-xs text-slate-500">One delivery fee per order, kept by Sportinuity. Sellers send their own items, so delivery times can differ by seller.</p>
      </section>
      <section className="space-y-4 rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="font-bold">Pickup</h2>
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" checked={pickup} onChange={(e) => setPickup(e.target.checked)} className="size-4 rounded border-slate-300" />Offer pickup</label>
        <label className="block text-sm font-semibold">Pickup address<input name="pickupAddress" required={pickup} defaultValue={s.pickupAddress ?? ""} className={inputCls} /></label>
        <label className="block text-sm font-semibold">Pickup instructions<textarea name="pickupInstructions" rows={2} defaultValue={s.pickupInstructions ?? ""} className={areaCls} /></label>
        <p className="text-xs text-slate-500">Pickup is only offered for items sold by Sportinuity. A cart with a seller&apos;s items must be delivered.</p>
      </section>
      <button disabled={busy || (!delivery && !pickup)} className={primaryBtn}>{busy ? "Saving…" : "Save settings"}</button>
      {!delivery && !pickup && <p className="text-sm text-red-600">Turn on delivery, pickup or both.</p>}
    </form>
  );
}
