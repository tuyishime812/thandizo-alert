"use client";

import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { useRouter, usePathname } from "next/navigation";
import type { User } from "./types";
import { get, post, setToken, ApiError } from "./api";

interface Store {
  user: User | null;
  loading: boolean;
  message: string | null;
  say: (msg: string) => void;
  clearMessage: () => void;
  login: (payload: { name: string; phone: string; role: "citizen" | "official"; department: string }) => Promise<User>;
  logout: () => Promise<void>;
  refreshMe: () => Promise<void>;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState<string | null>(null);
  const router = useRouter();
  const pathname = usePathname();

  const say = useCallback((msg: string) => {
    setMessage(msg);
    window.setTimeout(() => setMessage((m) => (m === msg ? null : m)), 4500);
  }, []);
  const clearMessage = useCallback(() => setMessage(null), []);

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
    const isPublic = publicPaths.includes(pathname);
    if (!user && !isPublic) {
      router.replace("/");
    }
    if (user && pathname === "/") {
      // send to appropriate home
      if (user.role === "official") {
        router.replace(user.department ? "/dashboard" : "/department");
      } else {
        router.replace("/home");
      }
    }
  }, [user, loading, pathname, router]);

  const login = async (payload: { name: string; phone: string; role: "citizen" | "official"; department: string }) => {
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

  return <Ctx.Provider value={{ user, loading, message, say, clearMessage, login, logout, refreshMe }}>{children}</Ctx.Provider>;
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
