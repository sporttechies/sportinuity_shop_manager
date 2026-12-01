"use client";

import { useRef, useState } from "react";
import { ArrowLeft, ArrowRight, ImagePlus, Link2, Trash2 } from "lucide-react";
import { shopApi, type Product } from "@/lib/api";
import { photoToDataUrl } from "@/lib/image";
import { ErrorNote, errMsg, ghostBtn, inputCls } from "./modal";

export function ImagesPanel({ product, onChange }: { product: Product; onChange: (p: Product) => void }) {
  const fileRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [link, setLink] = useState("");
  const imgs = product.images;

  async function run(fn: () => Promise<Product>): Promise<boolean> {
    setBusy(true);
    setError("");
    try {
      onChange(await fn());
      return true;
    } catch (e) {
      setError(errMsg(e));
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function upload(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    setError("");
    try {
      let latest = product;
      for (const file of Array.from(files)) {
        latest = await shopApi.addImage(product.id, { dataUrl: await photoToDataUrl(file), alt: product.name });
        onChange(latest);
      }
    } catch (e) {
      setError(errMsg(e));
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  const move = (i: number, d: number) => {
    const ids = imgs.map((x) => x.id);
    [ids[i], ids[i + d]] = [ids[i + d], ids[i]];
    run(() => shopApi.reorderImages(product.id, ids));
  };

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold">Photos <span className="font-normal text-slate-400">· the first one is the cover</span></h2>
        <div>
          <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" multiple hidden onChange={(e) => upload(e.target.files)} />
          <button disabled={busy || imgs.length >= 12} onClick={() => fileRef.current?.click()} className="inline-flex items-center gap-1.5 rounded-lg bg-[#e8f4fb] px-3 py-1.5 text-sm font-semibold text-[#007cc2] hover:bg-[#d7ecf8] disabled:opacity-60">
            <ImagePlus className="size-4" />{busy ? "Working…" : "Upload photos"}
          </button>
        </div>
      </div>
      {imgs.length === 0 ? (
        <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-500">No photos yet. Products need at least one photo before they can be published.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {imgs.map((img, i) => (
            <li key={img.id} className="overflow-hidden rounded-xl border border-slate-200">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img.url} alt={img.alt ?? ""} className="aspect-square w-full object-cover" />
              <div className="flex items-center justify-between gap-1 p-1.5">
                <span className="text-xs font-semibold text-slate-400">{i === 0 ? "Cover" : `#${i + 1}`}</span>
                <span className="flex">
                  <button aria-label="Move earlier" disabled={busy || i === 0} onClick={() => move(i, -1)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"><ArrowLeft className="size-4" /></button>
                  <button aria-label="Move later" disabled={busy || i === imgs.length - 1} onClick={() => move(i, 1)} className="rounded p-1.5 text-slate-500 hover:bg-slate-100 disabled:opacity-30"><ArrowRight className="size-4" /></button>
                  <button aria-label="Delete photo" disabled={busy} onClick={() => confirm("Delete this photo?") && run(() => shopApi.deleteImage(img.id))} className="rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"><Trash2 className="size-4" /></button>
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
      <form className="mt-4 flex gap-2" onSubmit={(e) => { e.preventDefault(); if (link.trim()) run(() => shopApi.addImage(product.id, { url: link.trim(), alt: product.name })).then((ok) => ok && setLink("")); }}>
        <input value={link} onChange={(e) => setLink(e.target.value)} type="url" placeholder="Or paste a photo link (https://…)" aria-label="Photo link" className={`${inputCls} mt-0`} />
        <button disabled={busy || !link.trim()} className={ghostBtn}><Link2 className="size-4" /></button>
      </form>
      <div className="mt-3"><ErrorNote message={error} /></div>
    </div>
  );
}
