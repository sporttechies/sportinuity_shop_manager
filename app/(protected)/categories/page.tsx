"use client";

import { FormEvent, useEffect, useState } from "react";
import Link from "next/link";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { shopApi, type Category } from "@/lib/api";
import { ErrorNote, Modal, Notice, areaCls, errMsg, ghostBtn, inputCls, primaryBtn } from "@/components/modal";

function CategoryModal({ category, onClose, onDone }: { category?: Category; onClose: () => void; onDone: () => void }) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const body = {
      name: String(f.get("name") || "").trim(),
      description: String(f.get("description") || "").trim() || null,
      imageUrl: String(f.get("imageUrl") || "").trim() || null,
      sortOrder: Number(f.get("sortOrder") || 0),
      active: f.get("active") === "on",
    };
    setBusy(true);
    setError("");
    try {
      if (category) await shopApi.updateCategory(category.id, body);
      else await shopApi.createCategory(body);
      onDone();
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  }
  return (
    <Modal title={category ? "Edit category" : "New category"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        <label className="block text-sm font-semibold">Name<input name="name" required minLength={2} maxLength={80} defaultValue={category?.name} className={inputCls} /></label>
        <label className="block text-sm font-semibold">Description<textarea name="description" rows={3} maxLength={500} defaultValue={category?.description ?? ""} className={areaCls} /></label>
        <label className="block text-sm font-semibold">Image link <span className="font-normal text-slate-400">(optional)</span><input name="imageUrl" type="url" placeholder="https://" defaultValue={category?.imageUrl ?? ""} className={inputCls} /></label>
        <label className="block text-sm font-semibold">Order <span className="font-normal text-slate-400">(lower shows first)</span><input name="sortOrder" type="number" min="0" defaultValue={category?.sortOrder ?? 0} className={inputCls} /></label>
        <label className="flex items-center gap-2 text-sm font-semibold"><input type="checkbox" name="active" defaultChecked={category?.active ?? true} className="size-4" />Show in the shop</label>
        <ErrorNote message={error} />
        <div className="flex gap-2"><button disabled={busy} className={primaryBtn}>{busy ? "Saving…" : "Save"}</button><button type="button" onClick={onClose} className={ghostBtn}>Cancel</button></div>
      </form>
    </Modal>
  );
}

export default function CategoriesPage() {
  const [rows, setRows] = useState<Category[] | null>(null);
  const [modal, setModal] = useState<{ category?: Category } | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const load = () => shopApi.categories().then(setRows).catch((e) => setError(errMsg(e)));
  useEffect(() => { load(); }, []);

  async function remove(c: Category) {
    if (!confirm(`Delete "${c.name}"?`)) return;
    setError("");
    setNotice("");
    try { await shopApi.deleteCategory(c.id); setNotice("Category deleted."); load(); } catch (e) { setError(errMsg(e)); }
  }

  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-slate-600">Group products so shoppers can browse them.</p>
        <button onClick={() => setModal({})} className={`${primaryBtn} inline-flex items-center gap-2`}><Plus className="size-4" />New category</button>
      </div>
      <ErrorNote message={error} />
      <Notice message={notice} />
      {rows === null && !error && <p className="text-sm text-slate-500" aria-busy="true">Loading…</p>}
      {rows?.length === 0 && <p className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">No categories yet.</p>}
      <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
        {rows?.map((c) => (
          <li key={c.id} className="flex items-center gap-3 p-4">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{c.name}{!c.active && <span className="ml-2 rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium text-slate-500">Hidden</span>}</p>
              <p className="text-sm text-slate-500">{c.description || "No description"}</p>
            </div>
            <Link href={`/products?categoryId=${c.id}`} className="text-sm font-semibold text-[#007cc2] hover:underline">{c.productCount} product{c.productCount === 1 ? "" : "s"}</Link>
            <button aria-label={`Edit ${c.name}`} onClick={() => setModal({ category: c })} className="rounded-lg p-2 text-slate-400 hover:bg-slate-50 hover:text-slate-600"><Pencil className="size-4" /></button>
            <button aria-label={`Delete ${c.name}`} onClick={() => remove(c)} className="rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 className="size-4" /></button>
          </li>
        ))}
      </ul>
      {modal && <CategoryModal category={modal.category} onClose={() => setModal(null)} onDone={() => { setModal(null); setNotice("Saved."); load(); }} />}
    </div>
  );
}
