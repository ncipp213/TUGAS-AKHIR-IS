"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import {
  ApiError,
  clearSession,
  formatCountdown,
  getStoredUser,
  getToken,
  login as loginRequest,
  logout as logoutSession,
  me as meRequest,
  tokenSecondsLeft,
} from "@/lib/api";

type AuthUser = { username: string; role: string };

/** Sesi yang tersimpan, dibaca sekali (lazy init), bukan di dalam efek. */
function readSession(): { hasToken: boolean; token: string | null; user: AuthUser | null; secondsLeft: number } {
  if (typeof window === "undefined") {
    return { hasToken: false, token: null, user: null, secondsLeft: 0 };
  }
  const stored = getToken();
  const storedUser = getStoredUser();
  const left = tokenSecondsLeft();

  if (!stored || !storedUser || left <= 0) {
    clearSession();
    return { hasToken: false, token: null, user: null, secondsLeft: 0 };
  }

  return { hasToken: true, token: stored, user: storedUser, secondsLeft: left };
}

type AuthState = {
  /** masih membaca localStorage saat mount */
  ready: boolean;
  user: AuthUser | null;
  token: string | null;
  secondsLeft: number;
  /** pesan kalau sesi berakhir otomatis */
  notice: string | null;
  login: (username: string, password: string) => Promise<void>;
  logout: (message?: string) => void;
  /** dipanggil api helper saat dapat 401 */
  expire: () => void;
  clearNotice: () => void;
};

const AuthContext = createContext<AuthState | null>(null);

const PERINGATAN_DETIK = 60;

export function AuthProvider({ children }: { children: React.ReactNode }) {
  // null = belum dibaca; dibaca dari localStorage sekali saat init (lazy,
  // bukan setState di dalam efek, biar tidak memicu render berantai)
  const [boot] = useState(readSession);
  const [ready, setReady] = useState(!boot.hasToken);
  const [user, setUser] = useState<AuthUser | null>(boot.user);
  const [token, setToken] = useState<string | null>(boot.token);
  const [secondsLeft, setSecondsLeft] = useState(boot.secondsLeft);
  const [notice, setNotice] = useState<string | null>(null);

  const expire = useCallback(() => {
    logoutSession();
    setToken(null);
    setUser(null);
    setSecondsLeft(0);
    setNotice("Sesi kamu sudah berakhir. Silakan login ulang.");
    setReady(true);
  }, []);

  const logout = useCallback((message?: string) => {
    logoutSession();
    setToken(null);
    setUser(null);
    setSecondsLeft(0);
    setNotice(message ?? null);
    setReady(true);
  }, []);

  /* --- token dari localStorage dipastikan masih diterima server --- */
  useEffect(() => {
    if (!boot.hasToken) return;

    meRequest()
      .then((fresh) => {
        setUser(fresh);
        setReady(true);
      })
      .catch((err) => {
        if (err instanceof ApiError && err.isUnauthorized) {
          clearSession();
          setToken(null);
          setUser(null);
          setSecondsLeft(0);
          setNotice("Sesi sebelumnya sudah tidak valid. Silakan login ulang.");
        }
        setReady(true);
      });
  }, [boot.hasToken]);


  /* --- hitung mundur token, auto-logout saat habis --- */
  useEffect(() => {
    if (!token) return;

    const id = window.setInterval(() => {
      const left = tokenSecondsLeft();
      setSecondsLeft(left);
      if (left <= 0) {
        window.clearInterval(id);
        expire();
      }
    }, 1000);

    return () => window.clearInterval(id);
  }, [token, expire]);

  const login = useCallback(async (username: string, password: string) => {
    const result = await loginRequest(username, password);
    setToken(result.access_token);
    setUser(result.user);
    setSecondsLeft(result.expires_in);
    setNotice(null);
  }, []);

  const clearNotice = useCallback(() => setNotice(null), []);

  const value = useMemo<AuthState>(
    () => ({ ready, user, token, secondsLeft, notice, login, logout, expire, clearNotice }),
    [ready, user, token, secondsLeft, notice, login, logout, expire, clearNotice],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthState {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth harus dipakai di dalam <AuthProvider>");
  return ctx;
}

/**
 * Banner kecil yang muncul saat token hampir habis atau sesi baru berakhir.
 * Dipakai di halaman dashboard.
 */
export function SessionBadge() {
  const { secondsLeft, notice, token } = useAuth();

  if (notice) {
    return (
      <div className="rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
        {notice}
      </div>
    );
  }

  if (!token) return null;

  const mendesak = secondsLeft <= PERINGATAN_DETIK;

  return (
    <div
      className={`flex items-center gap-2 rounded-xl border px-4 py-2 text-sm ${
        mendesak
          ? "border-rose-300 bg-rose-50 text-rose-800"
          : "border-emerald-200 bg-emerald-50 text-emerald-800"
      }`}
    >
      <span className={`h-2 w-2 rounded-full ${mendesak ? "bg-rose-500" : "bg-emerald-500"}`} />
      <span>
        Sesi aktif &middot; token kedaluwarsa dalam{" "}
        <strong className="font-mono tabular-nums">{formatCountdown(secondsLeft)}</strong>
      </span>
    </div>
  );
}
