"use client";

import { ReactNode, useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AlertTriangle, Banknote, LayoutDashboard, LogOut, Menu, Package, Settings, ShieldCheck, ShoppingBag, Store, Tags, Warehouse, X, type LucideIcon } from "lucide-react";
import { shopApi, signOut, type StaffUser } from "@/lib/api";

const NAV: { label: string; href: string; icon: LucideIcon; title: string; managerOnly?: boolean }[] = [
  { label: "Overview", href: "/", icon: LayoutDashboard, title: "Shop overview" },
  { label: "Orders", href: "/orders", icon: ShoppingBag, title: "Orders" },
  { label: "Products", href: "/products", icon: Package, title: "Products" },
  { label: "Sellers", href: "/vendors", icon: Store, title: "Sellers" },
  { label: "Payouts", href: "/payouts", icon: Banknote, title: "Seller payouts" },
  { label: "Categories", href: "/categories", icon: Tags, title: "Categories" },
  { label: "Stock", href: "/stock", icon: Warehouse, title: "Stock" },
  { label: "Settings", href: "/settings", icon: Settings, title: "Delivery & pickup" },
  { label: "Staff", href: "/staff", icon: ShieldCheck, title: "Shop staff", managerOnly: true },
];

const isActive = (pathname: string, href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`));

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [user, setUser] = useState<StaffUser | null>(null);
  const [lowCount, setLowCount] = useState(0);
  const [todo, setTodo] = useState({ orders: 0, vendors: 0, products: 0 });

  useEffect(() => {
    shopApi.me().then(setUser).catch(() => {});
  }, []);
  useEffect(() => {
    shopApi.lowStock().then((l) => setLowCount(l.length)).catch(() => {});
    Promise.all([shopApi.orders({ limit: 1 }), shopApi.reviewSummary()])
      .then(([o, r]) => setTodo({ orders: (o.counts.pending ?? 0) + (o.counts.paid ?? 0), vendors: r.pendingVendors, products: r.pendingProducts }))
      .catch(() => {});
  }, [pathname]);
  useEffect(() => setOpen(false), [pathname]);

  const badge = (href: string) => (href === "/stock" ? lowCount : href === "/orders" ? todo.orders : href === "/vendors" ? todo.vendors : href === "/products" ? todo.products : 0);
  const items = NAV.filter((n) => !n.managerOnly || user?.role === "manager");
  const title = pathname.startsWith("/products/") ? "Product" : pathname.startsWith("/orders/") ? "Order" : pathname.startsWith("/vendors/") ? "Seller" : (items.find((n) => isActive(pathname, n.href))?.title ?? "Shop manager");

  return (
    <div className="min-h-dvh bg-[#f7f9fb] text-[#0a0b0d]">
      <div onClick={() => setOpen(false)} aria-hidden="true" className={`fixed inset-0 z-40 bg-[#0a0b0d]/40 transition-opacity lg:hidden ${open ? "opacity-100" : "pointer-events-none opacity-0"}`} />
      <aside className={`fixed inset-y-0 left-0 z-50 flex w-[250px] max-w-[85vw] flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:translate-x-0 ${open ? "translate-x-0 shadow-2xl" : "-translate-x-full"}`}>
        <div className="flex h-[72px] items-center justify-between border-b border-slate-100 px-6">
          <Link href="/" className="leading-tight">
            <span className="block text-lg font-extrabold tracking-tight text-[#007cc2]">Sportinuity</span>
            <span className="block text-[10px] font-bold uppercase tracking-[0.16em] text-[#17633e]">Shop manager</span>
          </Link>
          <button onClick={() => setOpen(false)} className="rounded-lg p-2 text-slate-400 hover:bg-slate-50 lg:hidden" aria-label="Close menu"><X className="size-5" /></button>
        </div>
        <nav aria-label="Main navigation" className="flex-1 space-y-1 overflow-y-auto px-4 py-6">
          {items.map(({ label, href, icon: Icon }) => {
            const active = isActive(pathname, href);
            return (
              <Link key={href} href={href} aria-current={active ? "page" : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${active ? "bg-[#e8f4fb] text-[#007cc2]" : "text-slate-600 hover:bg-slate-50"}`}>
                <Icon className="size-[18px]" />
                {label}
                {badge(href) > 0 && <span className="ml-auto rounded-full bg-[#fff4dc] px-2 py-0.5 text-[10px] font-bold text-[#a36a00]">{badge(href)}</span>}
              </Link>
            );
          })}
        </nav>
        <div className="border-t border-slate-100 p-4">
          <p className="truncate px-3 text-sm font-semibold">{user?.name}</p>
          <p className="truncate px-3 text-xs text-slate-400">{user?.email}</p>
          <button onClick={signOut} className="mt-3 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-slate-600 hover:bg-slate-50"><LogOut className="size-4" />Sign out</button>
        </div>
      </aside>

      <header className="fixed inset-x-0 top-0 z-30 flex h-[72px] items-center gap-3 border-b border-slate-200 bg-white/95 px-4 backdrop-blur sm:px-8 lg:left-[250px]">
        <button onClick={() => setOpen(true)} className="rounded-lg p-2 text-slate-500 hover:bg-slate-50 lg:hidden" aria-label="Open menu"><Menu className="size-5" /></button>
        <h1 className="truncate text-lg font-bold tracking-tight sm:text-xl">{title}</h1>
        {lowCount > 0 && (
          <Link href="/stock" className="ml-auto inline-flex items-center gap-1.5 rounded-full bg-[#fff4dc] px-3 py-1.5 text-xs font-bold text-[#a36a00]">
            <AlertTriangle className="size-3.5" />{lowCount} low on stock
          </Link>
        )}
      </header>

      <main className="px-4 pb-16 pt-[96px] sm:px-8 lg:pl-[282px]">{children}</main>
    </div>
  );
}
