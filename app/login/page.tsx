"use client";

import { FormEvent, useEffect, useState } from "react";
import { getToken, saveToken, shopApi } from "@/lib/api";
import { ErrorNote, errMsg, inputCls, primaryBtn } from "@/components/modal";

export default function LoginPage() {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (getToken()) window.location.replace("/");
  }, []);

  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError("");
    try {
      const r = await shopApi.login(String(f.get("email") || "").trim(), String(f.get("password") || ""));
      saveToken(r.token);
      window.location.replace("/");
    } catch (err) {
      setError(errMsg(err));
      setBusy(false);
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-3xl border border-slate-200 bg-white p-8 shadow-sm">
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.16em] text-[#17633e]">Sportinuity</p>
          <h1 className="mt-1 text-2xl font-bold">Shop manager</h1>
          <p className="mt-1 text-sm text-slate-500">Sign in to manage products and stock.</p>
        </div>
        <label className="block text-sm font-semibold">Email<input name="email" type="email" required autoComplete="email" className={inputCls} /></label>
        <label className="block text-sm font-semibold">Password<input name="password" type="password" required minLength={8} autoComplete="current-password" className={inputCls} /></label>
        <ErrorNote message={error} />
        <button disabled={busy} className={`${primaryBtn} w-full`}>{busy ? "Signing in…" : "Sign in"}</button>
      </form>
    </main>
  );
}
