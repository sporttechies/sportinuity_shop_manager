"use client";

import { ReactNode, useEffect, useState } from "react";
import { getToken, shopApi, signOut } from "@/lib/api";

/** Renders children only for a signed-in shop account; otherwise sends the visitor to /login. */
export function AuthGate({ children }: { children: ReactNode }) {
  const [ok, setOk] = useState(false);
  useEffect(() => {
    if (!getToken()) {
      window.location.replace("/login");
      return;
    }
    shopApi.me().then(() => setOk(true)).catch((e) => {
      if (e?.status === 401 || e?.status === 403) signOut();
      else setOk(true); // network trouble: let the page show its own error
    });
  }, []);
  return ok ? <>{children}</> : <div className="grid min-h-dvh place-items-center text-sm text-slate-500" aria-busy="true">Loading…</div>;
}
