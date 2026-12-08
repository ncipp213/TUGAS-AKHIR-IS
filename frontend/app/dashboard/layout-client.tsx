"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";

/**
 * Kerangka dashboard: penjaga sesi + sidebar + info user.
 * Semua halaman di /dashboard/* dibungkus ini.
 */
export default function LayoutDashboard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const { ready, user, token } = useAuth();

  useEffect(() => {
    if (ready && !token) router.replace("/");
  }, [ready, token, router]);

  if (!ready || !token) {
    return (
      <main className="grid min-h-dvh place-items-center">
        <div className="flex items-center gap-3 text-sm text-muted">
          <span className="h-2 w-2 animate-pulse rounded-full bg-accent" />
          Memuat sesi…
        </div>
      </main>
    );
  }

  return (
    <div className="flex min-h-dvh flex-col bg-background">
      <header className="border-b border-line/80 bg-surface/80 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-8 w-8 place-items-center rounded-lg bg-accent text-on-accent">
              <svg viewBox="0 0 24 24" className="h-4.5 w-4.5" fill="none" stroke="currentColor" strokeWidth="1.8">
                <path
                  d="M3 15.5h18M5 15.5V12l3-1.2 1.4-2.6h3.2L14 11l4 1.6v2.9"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path d="M10.6 15.5v-1.6M13.4 15.5v-1.6" strokeLinecap="round" />
              </svg>
            </span>
            <div className="leading-tight">
              <p className="text-[15px] font-semibold">KicksVault</p>
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-muted">
                stock barang
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="hidden text-right sm:block">
              <p className="text-[13px] font-medium leading-tight">{user?.username}</p>
              <p className="text-[11px] text-muted">role: {user?.role}</p>
            </div>
            <TombolKeluar />
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-5 py-8">{children}</main>

      <footer className="border-t border-line/80 px-5 py-4 text-center font-mono text-[11px] text-muted">
        KicksVault &middot; Next.js frontend &middot; FastAPI + JWT backend
      </footer>
    </div>
  );
}

function TombolKeluar() {
  const router = useRouter();
  const { logout } = useAuth();

  return (
    <button
      type="button"
      onClick={() => {
        logout("Kamu sudah logout.");
        router.replace("/");
      }}
      className="rounded-lg border border-line bg-surface px-3 py-1.5 text-[13px] font-medium text-foreground transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700"
    >
      Keluar
    </button>
  );
}
