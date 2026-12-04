import type { OrderStatus, ProductStatus, VendorStatus } from "@/lib/api";

const STYLES: Record<ProductStatus, string> = {
  draft: "bg-slate-100 text-slate-600",
  pending_review: "bg-[#fff4dc] text-[#a36a00]",
  published: "bg-[#eaf5ee] text-[#1c673e]",
  archived: "bg-slate-100 text-slate-400",
};
export const STATUS_LABELS: Record<ProductStatus, string> = { draft: "Draft", pending_review: "Needs review", published: "Published", archived: "Archived" };

const pill = "inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold";

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  return <span className={`${pill} ${STYLES[status]}`}>{STATUS_LABELS[status]}</span>;
}

export function StockBadge({ stock, low, tracked = true }: { stock: number; low: boolean; tracked?: boolean }) {
  if (!tracked) return <span className="text-xs text-slate-400">Not tracked</span>;
  const cls = stock === 0 ? "bg-red-50 text-red-700" : low ? "bg-[#fff4dc] text-[#a36a00]" : "bg-slate-100 text-slate-600";
  return <span className={`${pill} ${cls}`}>{stock === 0 ? "Out of stock" : `${stock} in stock`}</span>;
}

export const ORDER_LABELS: Record<OrderStatus, string> = { pending: "Awaiting payment", paid: "Paid", shipped: "Shipped", completed: "Completed", cancelled: "Cancelled" };
const ORDER_STYLES: Record<OrderStatus, string> = {
  pending: "bg-[#fff4dc] text-[#a36a00]", paid: "bg-[#e8f4fb] text-[#007cc2]", shipped: "bg-[#eef0fb] text-[#4a55b8]",
  completed: "bg-[#eaf5ee] text-[#1c673e]", cancelled: "bg-slate-100 text-slate-400",
};
export function OrderStatusBadge({ status, label }: { status: OrderStatus; label?: string }) {
  return <span className={`${pill} ${ORDER_STYLES[status]}`}>{label ?? ORDER_LABELS[status]}</span>;
}

export const VENDOR_LABELS: Record<VendorStatus, string> = { pending: "Applied", approved: "Approved", suspended: "Suspended", rejected: "Not approved" };
const VENDOR_STYLES: Record<VendorStatus, string> = {
  pending: "bg-[#fff4dc] text-[#a36a00]", approved: "bg-[#eaf5ee] text-[#1c673e]", suspended: "bg-red-50 text-red-700", rejected: "bg-slate-100 text-slate-500",
};
export function VendorStatusBadge({ status }: { status: VendorStatus }) {
  return <span className={`${pill} ${VENDOR_STYLES[status]}`}>{VENDOR_LABELS[status]}</span>;
}
