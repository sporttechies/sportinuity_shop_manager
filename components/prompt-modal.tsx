"use client";

import { useState } from "react";
import { ErrorNote, Modal, areaCls, errMsg, ghostBtn, inputCls, primaryBtn } from "./modal";

/** Asks for one piece of text (a reason, tracking details…) and runs the action. Stays open and shows the error if the action fails. */
export function PromptModal({
  title, label, hint, placeholder, required = true, multiline = false, confirmLabel, danger = false, onConfirm, onClose,
}: {
  title: string; label: string; hint?: string; placeholder?: string; required?: boolean; multiline?: boolean; confirmLabel: string; danger?: boolean;
  onConfirm: (text: string) => Promise<void>; onClose: () => void;
}) {
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function go() {
    setBusy(true);
    setError("");
    try {
      await onConfirm(text.trim());
      onClose();
    } catch (e) {
      setError(errMsg(e));
      setBusy(false);
    }
  }
  const disabled = busy || (required && text.trim().length < 2);
  return (
    <Modal title={title} onClose={onClose}>
      <div className="space-y-4">
        <label className="block text-sm font-semibold">{label}
          {multiline ? <textarea value={text} onChange={(e) => setText(e.target.value)} rows={4} maxLength={1000} placeholder={placeholder} className={areaCls} />
            : <input value={text} onChange={(e) => setText(e.target.value)} maxLength={500} placeholder={placeholder} className={inputCls} />}
        </label>
        {hint && <p className="text-xs text-slate-500">{hint}</p>}
        <ErrorNote message={error} />
        <div className="flex gap-2">
          <button onClick={go} disabled={disabled} className={danger ? "rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-60" : primaryBtn}>{busy ? "Working…" : confirmLabel}</button>
          <button onClick={onClose} className={ghostBtn}>Cancel</button>
        </div>
      </div>
    </Modal>
  );
}
