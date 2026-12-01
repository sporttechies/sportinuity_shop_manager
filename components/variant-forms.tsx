"use client";

import { useState, type FormEvent } from "react";
import { shopApi, type StockMovement, type Variant, type VariantInput } from "@/lib/api";
import { fromCents, toCents, formatDateTime } from "@/lib/format";
import { ErrorNote, Modal, errMsg, ghostBtn, inputCls, primaryBtn } from "./modal";

const OPTION_ROWS = 3;

/** Add or edit a variant. Stock for an existing variant is changed with the stock dialog instead. */
export function VariantModal({
  variant, currency, onClose, onSave,
}: {
  variant?: Variant;
  currency: string;
  onClose: () => void;
  onSave: (b: VariantInput) => Promise<void>;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const opts = Object.entries(variant?.options ?? {});

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const price = toCents(String(f.get("price")));
    if (price === null) return setError("Enter a price. Use 0 for free items.");
    const compareText = String(f.get("compare") || "");
    const compare = compareText.trim() === "" ? null : toCents(compareText);
    if (compareText.trim() !== "" && compare === null) return setError("Enter a valid 'was' price or leave it blank.");
    const options: Record<string, string> = {};
    for (let i = 0; i < OPTION_ROWS; i++) {
      const k = String(f.get(`ok${i}`) || "").trim();
      const v = String(f.get(`ov${i}`) || "").trim();
      if (k && v) options[k] = v;
      else if (k || v) return setError("Fill in both the option name and its value, or clear both.");
    }
    const stockText = String(f.get("stock") ?? "");
    setBusy(true);
    setError("");
    try {
      await onSave({
        name: String(f.get("name") || "").trim(),
        sku: String(f.get("sku") || "").trim() || null,
        options,
        priceCents: price,
        compareAtCents: compare,
        ...(variant ? {} : { stock: stockText.trim() === "" ? 0 : Number(stockText) }),
        trackStock: f.get("track") === "on",
        lowStockThreshold: Number(f.get("low") || 0),
        active: f.get("active") === "on",
      });
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  }

  return (
    <Modal title={variant ? "Edit variant" : "Add variant"} onClose={onClose} wide>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">Variant name<input name="name" required maxLength={120} defaultValue={variant?.name} placeholder="Medium / Blue" className={inputCls} /></label>
          <label className="block text-sm font-semibold">SKU <span className="font-normal text-slate-400">(blank = automatic)</span><input name="sku" maxLength={40} defaultValue={variant?.sku} className={inputCls} /></label>
          <label className="block text-sm font-semibold">Price ({currency})<input name="price" type="number" min="0" step="0.01" required defaultValue={fromCents(variant?.priceCents)} className={inputCls} /></label>
          <label className="block text-sm font-semibold">'Was' price <span className="font-normal text-slate-400">(optional, for sales)</span><input name="compare" type="number" min="0" step="0.01" defaultValue={fromCents(variant?.compareAtCents)} className={inputCls} /></label>
          {!variant && <label className="block text-sm font-semibold">Opening stock<input name="stock" type="number" min="0" defaultValue={0} className={inputCls} /></label>}
          <label className="block text-sm font-semibold">Low-stock warning at<input name="low" type="number" min="0" defaultValue={variant?.lowStockThreshold ?? 5} className={inputCls} /></label>
        </div>
        <div>
          <p className="text-sm font-semibold">Options <span className="font-normal text-slate-400">(like Size = M, Colour = Blue)</span></p>
          <div className="mt-1 grid gap-2 sm:grid-cols-2">
            {Array.from({ length: OPTION_ROWS }, (_, i) => (
              <div key={i} className="flex gap-2">
                <input name={`ok${i}`} aria-label={`Option ${i + 1} name`} placeholder="Size" defaultValue={opts[i]?.[0] ?? ""} className={`${inputCls} mt-0`} />
                <input name={`ov${i}`} aria-label={`Option ${i + 1} value`} placeholder="M" defaultValue={opts[i]?.[1] ?? ""} className={`${inputCls} mt-0`} />
              </div>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-semibold">
          <label className="flex items-center gap-2"><input type="checkbox" name="track" defaultChecked={variant?.trackStock ?? true} className="size-4" />Track stock</label>
          <label className="flex items-center gap-2"><input type="checkbox" name="active" defaultChecked={variant?.active ?? true} className="size-4" />Available to buy</label>
        </div>
        <ErrorNote message={error} />
        <div className="flex gap-2">
          <button disabled={busy} className={primaryBtn}>{busy ? "Saving…" : "Save variant"}</button>
          <button type="button" onClick={onClose} className={ghostBtn}>Cancel</button>
        </div>
      </form>
    </Modal>
  );
}

export function StockModal({ variant, onClose, onDone }: { variant: Variant; onClose: () => void; onDone: (p: Awaited<ReturnType<typeof shopApi.adjustStock>>) => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState<StockMovement[] | null>(null);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const raw = Number(f.get("amount"));
    if (!Number.isInteger(raw) || raw <= 0) return setError("Enter how many units, as a whole number above 0.");
    const reason = String(f.get("reason"));
    const delta = reason === "restock" || reason === "return" || f.get("dir") === "add" ? raw : -raw;
    setBusy(true);
    setError("");
    try {
      onDone(await shopApi.adjustStock(variant.id, { delta, reason, note: String(f.get("note") || "").trim() || null }));
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  }

  return (
    <Modal title={`Stock: ${variant.name}`} onClose={onClose}>
      <p className="mb-4 text-sm text-slate-600">SKU {variant.sku} · now <strong>{variant.stock}</strong> in stock</p>
      <form onSubmit={submit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <label className="block text-sm font-semibold">Reason
            <select name="reason" className={inputCls} defaultValue="restock">
              <option value="restock">Restock (adds)</option>
              <option value="return">Customer return (adds)</option>
              <option value="adjustment">Adjustment</option>
              <option value="correction">Count correction</option>
            </select>
          </label>
          <label className="block text-sm font-semibold">Units<input name="amount" type="number" min="1" step="1" required className={inputCls} /></label>
        </div>
        <fieldset className="text-sm">
          <legend className="font-semibold">For adjustments and corrections</legend>
          <div className="mt-1 flex gap-4">
            <label className="flex items-center gap-2"><input type="radio" name="dir" value="remove" defaultChecked />Remove units</label>
            <label className="flex items-center gap-2"><input type="radio" name="dir" value="add" />Add units</label>
          </div>
        </fieldset>
        <label className="block text-sm font-semibold">Note <span className="font-normal text-slate-400">(optional)</span><input name="note" maxLength={300} className={inputCls} /></label>
        <ErrorNote message={error} />
        <div className="flex gap-2">
          <button disabled={busy} className={primaryBtn}>{busy ? "Saving…" : "Update stock"}</button>
          <button type="button" onClick={() => shopApi.movements(variant.id).then(setHistory).catch((e) => setError(errMsg(e)))} className={ghostBtn}>History</button>
        </div>
      </form>
      {history && (
        <ul className="mt-5 max-h-60 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-200 text-sm">
          {history.length === 0 && <li className="p-3 text-slate-500">No stock changes yet.</li>}
          {history.map((m) => (
            <li key={m.id} className="flex items-start justify-between gap-3 p-3">
              <span>
                <span className="font-semibold capitalize">{m.reason}</span>{m.note ? ` · ${m.note}` : ""}
                <span className="block text-xs text-slate-400">{formatDateTime(m.createdAt)}{m.by ? ` · ${m.by}` : ""}</span>
              </span>
              <span className="whitespace-nowrap text-right"><strong className={m.delta > 0 ? "text-[#1c673e]" : "text-red-600"}>{m.delta > 0 ? `+${m.delta}` : m.delta}</strong><span className="block text-xs text-slate-400">now {m.balanceAfter}</span></span>
            </li>
          ))}
        </ul>
      )}
    </Modal>
  );
}
