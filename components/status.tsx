import type { ProductStatus } from "@/lib/api";

const STYLES: Record<ProductStatus, string> = {
  draft: "bg-slate-100 text-slate-600",
  published: "bg-[#eaf5ee] text-[#1c673e]",
  archived: "bg-slate-100 text-slate-400",
};
export const STATUS_LABELS: Record<ProductStatus, string> = { draft: "Draft", published: "Published", archived: "Archived" };

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${STYLES[status]}`}>{STATUS_LABELS[status]}</span>;
}

export function StockBadge({ stock, low, tracked = true }: { stock: number; low: boolean; tracked?: boolean }) {
  if (!tracked) return <span className="text-xs text-slate-400">Not tracked</span>;
  const cls = stock === 0 ? "bg-red-50 text-red-700" : low ? "bg-[#fff4dc] text-[#a36a00]" : "bg-slate-100 text-slate-600";
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${cls}`}>{stock === 0 ? "Out of stock" : `${stock} in stock`}</span>;
}
