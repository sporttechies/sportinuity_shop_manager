"use client";

import { FormEvent, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { shopApi, ApiError, type Staff } from "@/lib/api";
import { ErrorNote, Modal, Notice, errMsg, ghostBtn, inputCls, primaryBtn } from "@/components/modal";
import { formatDateTime } from "@/lib/format";

export default function StaffPage() {
  const [rows, setRows] = useState<Staff[] | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [adding, setAdding] = useState(false);
  const [formError, setFormError] = useState("");
  const [forbidden, setForbidden] = useState(false);

  const load = () => shopApi.staff().then(setRows).catch((e) => (e instanceof ApiError && e.status === 403 ? setForbidden(true) : setError(errMsg(e))));
  useEffect(() => { load(); }, []);

  async function create(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setFormError("");
    try {
      await shopApi.createStaff({ name: String(f.get("name")).trim(), email: String(f.get("email")).trim(), password: String(f.get("password")) });
      setAdding(false);
      setNotice("Staff account created. Share the password with them securely.");
      load();
    } catch (err) {
      setFormError(errMsg(err));
    }
  }
  async function patch(s: Staff, body: { status?: "active" | "disabled"; password?: string }, msg: string) {
    setError("");
    setNotice("");
    try { await shopApi.updateStaff(s.id, body); setNotice(msg); load(); } catch (e) { setError(errMsg(e)); }
  }

  if (forbidden) return <p className="rounded-2xl border border-slate-200 bg-white p-6">Only a full manager can manage shop staff.</p>;
  return (
    <div className="max-w-3xl space-y-5">
      <div className="flex items-center justify-between">
        <p className="text-slate-600">People who can sign in to this app.</p>
        <button onClick={() => { setAdding(true); setFormError(""); }} className={`${primaryBtn} inline-flex items-center gap-2`}><Plus className="size-4" />Add staff</button>
      </div>
      <ErrorNote message={error} />
      <Notice message={notice} />
      {rows?.length === 0 && <p className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-slate-500">No shop staff yet.</p>}
      <ul className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
        {rows?.map((s) => (
          <li key={s.id} className="flex flex-wrap items-center gap-3 p-4">
            <div className="min-w-0 flex-1">
              <p className="font-semibold">{s.name}{s.status === "disabled" && <span className="ml-2 rounded-full bg-red-50 px-2 py-0.5 text-xs font-medium text-red-700">Disabled</span>}</p>
              <p className="text-sm text-slate-500">{s.email} · added {formatDateTime(s.createdAt)}</p>
            </div>
            <button className={ghostBtn} onClick={() => { const pw = prompt(`New password for ${s.name} (at least 8 characters)`); if (pw) patch(s, { password: pw }, "Password changed."); }}>Reset password</button>
            <button className={ghostBtn} onClick={() => patch(s, { status: s.status === "active" ? "disabled" : "active" }, s.status === "active" ? "Account disabled." : "Account enabled.")}>{s.status === "active" ? "Disable" : "Enable"}</button>
          </li>
        ))}
      </ul>
      {adding && (
        <Modal title="Add shop staff" onClose={() => setAdding(false)}>
          <form onSubmit={create} className="space-y-4">
            <label className="block text-sm font-semibold">Name<input name="name" required minLength={2} className={inputCls} /></label>
            <label className="block text-sm font-semibold">Email<input name="email" type="email" required className={inputCls} /></label>
            <label className="block text-sm font-semibold">Temporary password<input name="password" type="text" required minLength={8} autoComplete="off" className={inputCls} /></label>
            <ErrorNote message={formError} />
            <div className="flex gap-2"><button className={primaryBtn}>Create account</button><button type="button" onClick={() => setAdding(false)} className={ghostBtn}>Cancel</button></div>
          </form>
        </Modal>
      )}
    </div>
  );
}
