"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import type { User } from "./types";
import { get, post, setToken, ApiError } from "./api";

type MessageTone = "success" | "error" | "info";

interface Store {
  user: User | null;
  loading: boolean;
  message: string | null;
  messageTone: MessageTone;
  say: (msg: string, tone?: MessageTone) => void;
  clearMessage: () => void;
  confirm: (message: string) => Promise<boolean>;
  login: (payload: { name: string; phone: string; role: "citizen" | "official"; department: string; password?: string }) => Promise<User>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const [messageTone, setMessageTone] = useState<MessageTone>("success");
  const [confirmState, setConfirmState] = useState<{ message: string; resolve: (v: boolean) => void } | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  const say = useCallback((msg: string, tone: MessageTone = "success") => {
    setMessageTone(tone);
    setMessage(msg);
    window.setTimeout(() => setMessage((m) => (m === msg ? null : m)), 4500);
  }, []);
  const clearMessage = useCallback(() => setMessage(null), []);
  const confirm = useCallback((msg: string) => {
    return new Promise<boolean>((resolve) => setConfirmState({ message: msg, resolve }));
  }, []);

  const refreshMe = useCallback(async () => {
    try {
      const me = await get<User>("/auth/me");
      setUser(me);
      localStorage.setItem("ta_user", JSON.stringify(me));
    } catch {
      setUser(null);
      setToken(null);
      localStorage.removeItem("ta_user");
    }
  }, []);

  useEffect(() => {
    // hydrate from localStorage then verify
    const raw = typeof window !== "undefined" ? localStorage.getItem("ta_user") : null;
    if (raw) {
      try { setUser(JSON.parse(raw)); } catch { /* ignore */ }
    }
    const token = typeof window !== "undefined" ? localStorage.getItem("ta_token") : null;
    if (!token) {
      setLoading(false);
      return;
    }
    refreshMe().finally(() => setLoading(false));
  }, [refreshMe]);

  // route guard
  useEffect(() => {
    if (loading) return;
    const publicPaths = ["/"];
    const staffPublic = ["/staff", "/admin", "/police", "/hospital", "/security", "/fire-rescue", "/taxi", "/mechanic", "/district-admin"];
    const isPublic = publicPaths.includes(pathname) || staffPublic.some((p) => pathname === p || pathname.startsWith(p + "/"));
    if (!user && !isPublic) {
      router.replace("/");
    }
    if (user && isPublic) {
      // already signed in - send to appropriate home
      if (user.role === "official") {
        router.replace("/dashboard");
      } else {
        router.replace("/home");
      }
    }
  }, [user, loading, pathname, router]);

  const login = async (payload: { name: string; phone: string; role: "citizen" | "official"; department: string; password?: string }) => {
    const res = await post<{ token: string; user: User }>("/auth/login", payload);
    setToken(res.token);
    setUser(res.user);
    localStorage.setItem("ta_user", JSON.stringify(res.user));
    return res.user;
  };

  const logout = async () => {
    try { await post("/auth/logout"); } catch { /* ignore */ }
    setToken(null);
    localStorage.removeItem("ta_user");
    setUser(null);
    router.push("/");
  };

  return (
    <Ctx.Provider value={{ user, loading, message, messageTone, say, clearMessage, confirm, login, logout, refreshMe }}>
      {children}
      {confirmState && (
        <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Confirmation">
          <div className="modal-card">
            <h3 style={{ marginTop: 0 }}>Please confirm</h3>
            <p className="m" style={{ marginBottom: 16 }}>{confirmState.message}</p>
            <div className="row">
              <button className="btn-secondary" onClick={() => { confirmState.resolve(false); setConfirmState(null); }}>Cancel</button>
              <button className="p" onClick={() => { confirmState.resolve(true); setConfirmState(null); }}>Confirm</button>
            </div>
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error("useStore must be used within StoreProvider");
  return v;
}

export function useRequireAuth() {
  const s = useStore();
  return s;
}
