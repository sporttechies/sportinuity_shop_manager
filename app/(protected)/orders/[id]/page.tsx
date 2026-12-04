"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft, FileText, Pencil } from "lucide-react";
import { ApiError, shopApi, type Order, type OrderPatch, type Shipment } from "@/lib/api";
import { formatDateTime, formatMoney } from "@/lib/format";
import { ErrorNote, Modal, Notice, areaCls, dangerBtn, errMsg, ghostBtn, inputCls, primaryBtn } from "@/components/modal";
import { OrderStatusBadge } from "@/components/status";
import { PromptModal } from "@/components/prompt-modal";

type Prompt =
  | { kind: "shipAll" }
  | { kind: "cancelOrder" }
  | { kind: "ship"; shipment: Shipment }
  | { kind: "cancelShipment"; shipment: Shipment };

const EVENT_LABELS: Record<string, string> = {
  created: "Order placed", split: "Split by seller", paid: "Paid", shipped: "Shipped", completed: "Completed", cancelled: "Cancelled", pending: "Back to awaiting payment",
  invoice_issued: "Invoice issued", invoice_paid: "Invoice paid", invoice_unpaid: "Invoice marked unpaid", invoice_voided: "Invoice voided",
  shipment_shipped: "Shipment sent", shipment_completed: "Shipment completed", shipment_cancelled: "Shipment cancelled", shipment_paid: "Shipment back to paid",
};

export default function OrderPage() {
  const { id } = useParams<{ id: string }>();
  const [o, setO] = useState<Order | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [missing, setMissing] = useState(false);
  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const [editing, setEditing] = useState(false);
  const [dueOpen, setDueOpen] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    shopApi.order(id).then(setO).catch((e) => (e instanceof ApiError && [400, 404].includes(e.status) ? setMissing(true) : setError(errMsg(e))));
  }, [id]);

  const act = useCallback(async (fn: () => Promise<Order>, msg: string) => {
    setError("");
    setNotice("");
    setBusy(true);
    try { setO(await fn()); setNotice(msg); } catch (e) { setError(errMsg(e)); } finally { setBusy(false); }
  }, []);

  if (missing) return <p className="rounded-2xl border border-slate-200 bg-white p-6">Order not found. <Link href="/orders" className="font-semibold text-[#007cc2] hover:underline">Back to orders</Link></p>;
  if (!o) return error ? <ErrorNote message={error} /> : <p className="text-sm text-slate-500" aria-busy="true">Loading…</p>;
  const order = o;
  const money = (c: number) => formatMoney(c, order.currency);
  const inv = order.invoice;
  const invoiceOpen = !!inv && inv.status !== "void";
  const vendorParts = order.shipments.filter((s) => s.vendorId).length;

  async function openPdf() {
    try {
      const blob = await shopApi.invoicePdf(order.id);
      window.open(URL.createObjectURL(blob), "_blank", "noopener");
    } catch (e) { setError(errMsg(e)); }
  }

  return (
    <div className="space-y-5">
      <Link href="/orders" className="inline-flex items-center gap-1 text-sm font-semibold text-[#007cc2] hover:underline"><ChevronLeft className="size-4" />Orders</Link>
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3"><h2 className="text-2xl font-bold">{order.reference}</h2><OrderStatusBadge status={order.status} /></div>
          <p className="mt-1 text-sm text-slate-500">Placed {formatDateTime(order.createdAt)} · {order.itemCount} item{order.itemCount === 1 ? "" : "s"} · {money(order.totalCents)}{vendorParts > 0 ? ` · ${order.shipments.length} shipments` : ""}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {order.status === "pending" && !inv && <button disabled={busy} onClick={() => setDueOpen(true)} className={ghostBtn}>Issue invoice</button>}
          {order.status === "pending" && (
            <button disabled={busy} className={primaryBtn}
              onClick={() => act(() => (invoiceOpen && inv?.status === "issued" ? shopApi.invoicePaid(order.id) : shopApi.setOrderStatus(order.id, { status: "paid" })), "Marked as paid. Sellers have been told to send their items.")}>Payment received</button>
          )}
          {order.status === "paid" && <button disabled={busy} onClick={() => setPrompt({ kind: "shipAll" })} className={primaryBtn}>{order.deliveryMethod === "pickup" ? "Ready for pickup" : "Mark all as sent"}</button>}
          {order.status === "shipped" && <button disabled={busy} onClick={() => act(() => shopApi.setOrderStatus(order.id, { status: "completed" }), "Order completed. Sellers' earnings are now ready to pay out.")} className={primaryBtn}>Mark completed</button>}
          {order.status === "shipped" && <button disabled={busy} onClick={() => act(() => shopApi.setOrderStatus(order.id, { status: "paid" }), "Moved back to paid.")} className={ghostBtn}>Back to paid</button>}
          {(order.status === "pending" || order.status === "paid") && <button disabled={busy} onClick={() => setPrompt({ kind: "cancelOrder" })} className={dangerBtn}>Cancel order</button>}
        </div>
      </header>
      <ErrorNote message={error} />
      <Notice message={notice} />
      {order.status === "cancelled" && <p className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600"><strong>Cancelled</strong>{order.cancelReason ? `: ${order.cancelReason}` : ""}</p>}

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="space-y-5 lg:col-span-2">
          {order.shipments.map((s) => {
            const items = order.items.filter((i) => i.shipmentId === s.id);
            const canAct = s.status !== "cancelled" && order.status !== "cancelled";
            return (
              <div key={s.id} className={`rounded-2xl border bg-white p-5 ${s.status === "cancelled" ? "border-slate-100 opacity-70" : "border-slate-200"}`}>
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <h3 className="font-bold">{s.sellerName}</h3>
                  {s.vendorId && <Link href={`/vendors/${s.vendorId}`} className="text-xs font-semibold text-[#007cc2] hover:underline">View seller</Link>}
                  <span className="text-xs text-slate-400">{s.reference}</span>
                  <span className="ml-auto"><OrderStatusBadge status={s.status} label={order.status === "pending" && s.status === "pending" ? "Waiting for payment" : undefined} /></span>
                </div>
                <ul className="divide-y divide-slate-100">
                  {items.map((i) => (
                    <li key={i.id} className="flex items-center gap-3 py-2.5 text-sm">
                      {i.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={i.imageUrl} alt="" className="size-12 shrink-0 rounded-lg object-cover" />
                      ) : <span className="size-12 shrink-0 rounded-lg bg-slate-100" />}
                      <div className="min-w-0 flex-1">
                        <p className="font-semibold">{i.productName}</p>
                        <p className="text-xs text-slate-400">{i.variantName} · {i.sku}</p>
                      </div>
                      <span className="text-slate-500">{i.quantity} × {money(i.unitPriceCents)}</span>
                      <span className="w-24 text-right font-semibold">{money(i.quantity * i.unitPriceCents)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm">
                  <div className="space-y-1 text-slate-600">
                    {s.trackingInfo && <p><span className="text-slate-400">Tracking:</span> {s.trackingInfo}{s.shippedAt ? ` · sent ${formatDateTime(s.shippedAt)}` : ""}</p>}
                    {s.cancelReason && <p><span className="text-slate-400">Cancelled:</span> {s.cancelReason}</p>}
                    {s.earning && (
                      <p className="text-xs text-slate-500">Seller earns {money(s.earning.netCents)} ({money(s.earning.grossCents)} less {s.earning.commissionBps / 100}% commission {money(s.earning.commissionCents)}) · {s.earning.status === "payable" ? "ready to pay out" : s.earning.status === "paid" ? "paid out" : s.earning.status === "void" ? "voided" : "not ready yet"}</p>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {canAct && s.status === "paid" && <button disabled={busy} onClick={() => setPrompt({ kind: "ship", shipment: s })} className={ghostBtn}>Mark sent</button>}
                    {canAct && s.status === "shipped" && <button disabled={busy} onClick={() => act(() => shopApi.setShipmentStatus(order.id, s.id, { status: "completed" }), "Shipment completed.")} className={ghostBtn}>Mark completed</button>}
                    {canAct && s.status === "shipped" && <button disabled={busy} onClick={() => act(() => shopApi.setShipmentStatus(order.id, s.id, { status: "paid" }), "Moved back to paid.")} className={ghostBtn}>Undo sent</button>}
                    {canAct && s.status === "paid" && order.shipments.filter((x) => x.status !== "cancelled").length > 1 && <button disabled={busy} onClick={() => setPrompt({ kind: "cancelShipment", shipment: s })} className={dangerBtn}>Cancel this part</button>}
                  </div>
                </div>
              </div>
            );
          })}
          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm">
            <dl className="space-y-1.5">
              <div className="flex justify-between"><dt className="text-slate-500">Items</dt><dd>{money(order.subtotalCents)}</dd></div>
              <div className="flex justify-between"><dt className="text-slate-500">{order.deliveryMethod === "pickup" ? "Pickup" : "Delivery"}</dt><dd>{order.deliveryFeeCents ? money(order.deliveryFeeCents) : "Free"}</dd></div>
              <div className="flex justify-between border-t border-slate-100 pt-2 text-base font-bold"><dt>Total</dt><dd>{money(order.totalCents)}</dd></div>
            </dl>
          </div>
        </section>

        <aside className="space-y-5">
          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm">
            <div className="mb-3 flex items-center justify-between"><h3 className="font-bold">Customer</h3>
              {!["cancelled", "completed"].includes(order.status) && <button onClick={() => setEditing(true)} className="inline-flex items-center gap-1 text-sm font-semibold text-[#007cc2] hover:underline"><Pencil className="size-3.5" />Edit</button>}
            </div>
            <p className="font-semibold">{order.contactName}</p>
            {order.contactEmail && <p className="break-all text-slate-600">{order.contactEmail}</p>}
            {order.contactPhone && <p className="text-slate-600">{order.contactPhone}</p>}
            <div className="mt-3 border-t border-slate-100 pt-3">
              {order.deliveryMethod === "delivery" && order.shipping ? (
                <p className="text-slate-600">{[order.shipping.address, order.shipping.city, order.shipping.country].filter(Boolean).join(", ")}{order.shipping.notes ? <span className="block text-xs text-slate-400">{order.shipping.notes}</span> : null}</p>
              ) : <p className="text-slate-600">Customer collects (pickup)</p>}
            </div>
            {order.notes && <p className="mt-3 rounded-lg bg-slate-50 p-2.5 text-slate-600"><span className="block text-xs text-slate-400">Customer note</span>{order.notes}</p>}
            {order.managerNotes && <p className="mt-3 rounded-lg bg-[#fff9e8] p-2.5 text-slate-600"><span className="block text-xs text-slate-400">Team note</span>{order.managerNotes}</p>}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm">
            <h3 className="mb-3 font-bold">Invoice</h3>
            {!inv ? (
              <p className="text-slate-500">{order.status === "cancelled" ? "No invoice was issued." : order.totalCents === 0 ? "Nothing to pay." : "Not issued yet. The customer pays Sportinuity by bank transfer."}</p>
            ) : (
              <div className="space-y-2">
                <p><span className="font-semibold">{inv.number}</span> · {inv.status === "paid" ? "paid" : inv.status === "void" ? "void" : "awaiting payment"}</p>
                <p className="text-slate-500">{inv.dueDate ? `Due ${inv.dueDate}` : ""}{inv.paidAt ? ` · paid ${formatDateTime(inv.paidAt)}` : ""}</p>
                <div className="flex flex-wrap gap-2 pt-1">
                  <button onClick={openPdf} className={`${ghostBtn} inline-flex items-center gap-1.5`}><FileText className="size-4" />Open PDF</button>
                  {inv.status === "issued" && order.status === "pending" && <button disabled={busy} onClick={() => act(() => shopApi.invoicePaid(order.id), "Invoice marked paid.")} className={ghostBtn}>Mark paid</button>}
                  {inv.status === "paid" && ["pending", "paid"].includes(order.status) && <button disabled={busy} onClick={() => act(() => shopApi.invoiceUnpaid(order.id), "Invoice marked unpaid.")} className={ghostBtn}>Mark unpaid</button>}
                </div>
              </div>
            )}
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white p-5 text-sm">
            <h3 className="mb-3 font-bold">Timeline</h3>
            <ol className="space-y-3">
              {[...order.events].reverse().map((e) => (
                <li key={e.id}>
                  <p className="font-semibold">{EVENT_LABELS[e.action] ?? e.action}</p>
                  {e.note && <p className="text-slate-600">{e.note}</p>}
                  <p className="text-xs text-slate-400">{formatDateTime(e.createdAt)}{e.actorName ? ` · ${e.actorName}` : ""}</p>
                </li>
              ))}
            </ol>
          </div>
        </aside>
      </div>

      {prompt?.kind === "shipAll" && (
        <PromptModal title={order.deliveryMethod === "pickup" ? "Ready for pickup" : "Mark all as sent"} label={order.deliveryMethod === "pickup" ? "Note for the customer (optional)" : "Tracking details (optional)"} required={false}
          hint="Applies to every part that is paid but not yet sent. Sellers normally send their own parts from their portal." confirmLabel="Confirm"
          onConfirm={async (t) => { await act(() => shopApi.setOrderStatus(order.id, { status: "shipped", trackingInfo: t || null }), "Marked as sent."); }} onClose={() => setPrompt(null)} />
      )}
      {prompt?.kind === "ship" && (
        <PromptModal title={`Mark ${prompt.shipment.sellerName}'s part as sent`} label="Courier and tracking number" required={false} confirmLabel="Mark sent"
          onConfirm={async (t) => { await act(() => shopApi.setShipmentStatus(order.id, prompt.shipment.id, { status: "shipped", trackingInfo: t || null }), "Shipment marked as sent. The customer has been emailed."); }} onClose={() => setPrompt(null)} />
      )}
      {prompt?.kind === "cancelOrder" && (
        <PromptModal title="Cancel this order" label="Reason" multiline danger confirmLabel="Cancel order"
          hint="Stock goes back on the shelf, the invoice is voided and sellers' earnings for it are cancelled. The customer is emailed."
          onConfirm={async (t) => { await act(() => shopApi.setOrderStatus(order.id, { status: "cancelled", reason: t }), "Order cancelled."); }} onClose={() => setPrompt(null)} />
      )}
      {prompt?.kind === "cancelShipment" && (
        <PromptModal title={`Cancel ${prompt.shipment.sellerName}'s part`} label="Reason" multiline danger confirmLabel="Cancel this part"
          hint={`Stock goes back and the seller's earning is cancelled. The customer already paid, so refund ${money(prompt.shipment.subtotalCents)} to them yourself.`}
          onConfirm={async (t) => { await act(() => shopApi.setShipmentStatus(order.id, prompt.shipment.id, { status: "cancelled", reason: t }), "Part cancelled. Remember to refund the customer."); }} onClose={() => setPrompt(null)} />
      )}
      {dueOpen && (
        <Modal title="Issue invoice" onClose={() => setDueOpen(false)}>
          <form onSubmit={async (e) => { e.preventDefault(); const d = String(new FormData(e.currentTarget).get("due") || ""); setDueOpen(false); await act(() => shopApi.issueInvoice(order.id, d || null), "Invoice issued and emailed to the customer."); }} className="space-y-4">
            <label className="block text-sm font-semibold">Due date <span className="font-normal text-slate-400">(leave blank for the usual payment terms)</span><input type="date" name="due" min={new Date().toISOString().slice(0, 10)} className={inputCls} /></label>
            <div className="flex gap-2"><button className={primaryBtn}>Issue invoice</button><button type="button" onClick={() => setDueOpen(false)} className={ghostBtn}>Cancel</button></div>
          </form>
        </Modal>
      )}
      {editing && <EditOrder order={order} onClose={() => setEditing(false)} onSaved={(n) => { setO(n); setEditing(false); setNotice("Saved."); }} />}
    </div>
  );
}

function EditOrder({ order, onClose, onSaved }: { order: Order; onClose: () => void; onSaved: (o: Order) => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  return (
    <Modal title="Edit order details" onClose={onClose}>
      <form className="space-y-4" onSubmit={async (e) => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        const s = (k: string) => String(f.get(k) || "").trim() || null;
        const body: OrderPatch = { contactName: String(f.get("contactName") || "").trim(), contactEmail: s("contactEmail"), contactPhone: s("contactPhone"), managerNotes: s("managerNotes") };
        if (order.deliveryMethod === "delivery") Object.assign(body, { shipAddress: s("shipAddress"), shipCity: s("shipCity"), shipCountry: s("shipCountry"), shipNotes: s("shipNotes") });
        setBusy(true); setError("");
        try { onSaved(await shopApi.updateOrder(order.id, body)); } catch (err) { setError(errMsg(err)); setBusy(false); }
      }}>
        <label className="block text-sm font-semibold">Name<input name="contactName" required defaultValue={order.contactName} className={inputCls} /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-semibold">Email<input name="contactEmail" type="email" defaultValue={order.contactEmail ?? ""} className={inputCls} /></label>
          <label className="block text-sm font-semibold">Phone<input name="contactPhone" defaultValue={order.contactPhone ?? ""} className={inputCls} /></label>
        </div>
        {order.deliveryMethod === "delivery" && (
          <>
            <label className="block text-sm font-semibold">Address<input name="shipAddress" required defaultValue={order.shipping?.address ?? ""} className={inputCls} /></label>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold">City<input name="shipCity" required defaultValue={order.shipping?.city ?? ""} className={inputCls} /></label>
              <label className="block text-sm font-semibold">Country code<input name="shipCountry" maxLength={2} defaultValue={order.shipping?.country ?? ""} className={inputCls} /></label>
            </div>
            <label className="block text-sm font-semibold">Delivery notes<input name="shipNotes" defaultValue={order.shipping?.notes ?? ""} className={inputCls} /></label>
          </>
        )}
        <label className="block text-sm font-semibold">Team note <span className="font-normal text-slate-400">(only you see this)</span><textarea name="managerNotes" rows={3} defaultValue={order.managerNotes ?? ""} className={areaCls} /></label>
        <ErrorNote message={error} />
        <div className="flex gap-2"><button disabled={busy} className={primaryBtn}>{busy ? "Saving…" : "Save"}</button><button type="button" onClick={onClose} className={ghostBtn}>Cancel</button></div>
      </form>
    </Modal>
  );
}
