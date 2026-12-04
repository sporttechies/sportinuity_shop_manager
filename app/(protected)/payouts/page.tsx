"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { shopApi, type Balance, type Payout } from "@/lib/api";
import { formatMoney } from "@/lib/format";
import { ErrorNote, Notice, errMsg, ghostBtn, primaryBtn } from "@/components/modal";
import { PromptModal } from "@/components/prompt-modal";
import { PayoutModal } from "@/components/payout-modal";

export default function PayoutsPage() {
  const [balances, setBalances] = useState<Balance[] | null>(null);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [paying, setPaying] = useState<{ vendorId: string; vendorName: string; currency: string } | null>(null);
  const [voiding, setVoiding] = useState<Payout | null>(null);

  const load = useCallback(() => {
    Promise.all([shopApi.balances(), shopApi.payouts()]).then(([b, p]) => { setBalances(b); setPayouts(p); setError(""); }).catch((e) => setError(errMsg(e)));
  }, []);
  useEffect(() => { load(); }, [load]);

  const owed = (balances ?? []).filter((b) => b.payableCents > 0);
  return (
    <div className="space-y-6">
      <p className="max-w-2xl text-slate-600">Customers pay Sportinuity. Once an order is completed, the seller&apos;s share (sale less commission) becomes ready to pay out. Pay them yourself, then record it here so the books stay right.</p>
      <ErrorNote message={error} />
      <Notice message={notice} />

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 font-bold">What sellers are owed</h2>
        {balances === null ? <p className="text-sm text-slate-500" aria-busy="true">Loading…</p> : balances.length === 0 ? <p className="text-sm text-slate-500">No seller sales yet.</p> : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead className="text-xs text-slate-400"><tr><th className="py-2 pr-3 font-medium">Seller</th><th className="py-2 pr-3 text-right font-medium">Ready to pay out</th><th className="py-2 pr-3 text-right font-medium">Not ready yet</th><th className="py-2 pr-3 text-right font-medium">Paid so far</th><th /></tr></thead>
              <tbody className="divide-y divide-slate-100">
                {balances.map((b) => (
                  <tr key={`${b.vendorId}${b.currency}`}>
                    <td className="py-3 pr-3 font-semibold"><Link href={`/vendors/${b.vendorId}`} className="hover:text-[#007cc2]">{b.vendorName}</Link></td>
                    <td className="py-3 pr-3 text-right font-bold">{formatMoney(b.payableCents, b.currency)}</td>
                    <td className="py-3 pr-3 text-right text-slate-500">{formatMoney(b.pendingCents, b.currency)}</td>
                    <td className="py-3 pr-3 text-right text-slate-500">{formatMoney(b.paidCents, b.currency)}</td>
                    <td className="py-3 text-right"><button disabled={b.payableCents <= 0} onClick={() => setPaying({ vendorId: b.vendorId, vendorName: b.vendorName, currency: b.currency })} className={primaryBtn}>Record payout</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {balances && balances.length > 0 && owed.length === 0 && <p className="mt-3 text-sm text-slate-500">Nothing is ready to pay out right now.</p>}
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="mb-3 font-bold">Recorded payouts</h2>
        {payouts.length === 0 ? <p className="text-sm text-slate-500">No payouts recorded yet.</p> : (
          <ul className="divide-y divide-slate-100 text-sm">
            {payouts.map((p) => (
              <li key={p.id} className={`flex flex-wrap items-center gap-3 py-3 ${p.status === "void" ? "opacity-50" : ""}`}>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{p.reference} · <Link href={`/vendors/${p.vendorId}`} className="hover:text-[#007cc2]">{p.vendorName}</Link>{p.status === "void" && <span className="ml-2 text-xs font-normal text-red-600">Void: {p.voidReason}</span>}</p>
                  <p className="text-xs text-slate-400">{p.paidOn} · {[p.method, p.paymentReference].filter(Boolean).join(" · ") || "No details"}{p.note ? ` · ${p.note}` : ""}</p>
                </div>
                <span className="font-semibold">{formatMoney(p.amountCents, p.currency)}</span>
                {p.status === "paid" && <button onClick={() => setVoiding(p)} className={ghostBtn}>Void</button>}
              </li>
            ))}
          </ul>
        )}
      </section>

      {paying && <PayoutModal vendorId={paying.vendorId} vendorName={paying.vendorName}
        options={(balances ?? []).filter((b) => b.vendorId === paying.vendorId).map((b) => ({ currency: b.currency, payableCents: b.payableCents }))}
        onClose={() => setPaying(null)} onDone={(p) => { setPaying(null); setNotice(`Payout ${p.reference} recorded and the seller has been emailed.`); load(); }} />}
      {voiding && <PromptModal title={`Void ${voiding.reference}`} label="Why is it being voided?" danger confirmLabel="Void payout" hint="Use this if it was recorded by mistake. The earnings become ready to pay out again."
        onConfirm={async (t) => { await shopApi.voidPayout(voiding.id, t); setNotice("Payout voided."); load(); }} onClose={() => setVoiding(null)} />}
    </div>
  );
}
