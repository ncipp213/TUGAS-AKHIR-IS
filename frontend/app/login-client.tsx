"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";

/**
 * Halaman login JWT.
 *
 * Alur: kirim username/password ke POST /login backend (lewat lib/api.ts),
 * token disimpan di localStorage, lalu pindah ke /dashboard.
 */
export default function HalamanLogin() {
  const router = useRouter();
  const { ready, token, login, notice, clearNotice } = useAuth();

  // sudah punya token valid → langsung ke dashboard
  useEffect(() => {
    if (ready && token) router.replace("/dashboard");
  }, [ready, token, router]);

  return (
    <main className="grid min-h-dvh grid-cols-1 lg:grid-cols-[1.1fr_1fr]">
      {/* sisi kiri: identitas produk */}
      <section className="relative hidden flex-col justify-between overflow-hidden border-r border-line bg-surface p-12 text-foreground lg:flex">
        <Merek />

        <div className="max-w-md">
          <p className="mb-4 font-mono text-xs uppercase tracking-[0.28em] text-accent">
            Integrasi Sistem &middot; FastAPI + JWT
          </p>
          <h1 className="text-4xl font-semibold leading-tight tracking-tight">
            Satu dashboard untuk
            <br />
            semua stok sepatu.
          </h1>
          <p className="mt-5 text-[15px] leading-relaxed text-muted">
            Kelola inventaris KicksVault: cek jumlah stok, perbarui harga, dan
            tambah model baru. Setiap aksi dikirim ke API yang dijaga JWT.
          </p>

          <ul className="mt-10 space-y-4 text-sm text-foreground/80">
            <Poin>Token Bearer dipasang otomatis di setiap request</Poin>
            <Poin>Sesi dihitung mundur, logout otomatis saat kedaluwarsa</Poin>
            <Poin>GET, POST, PUT, DELETE lengkap di dashboard</Poin>
          </ul>
        </div>

        <p className="font-mono text-[11px] text-muted">
          backend &middot; http://127.0.0.1:8000
        </p>

        <div
          aria-hidden
          className="pointer-events-none absolute -right-32 top-1/3 h-88 w-88 rounded-full bg-accent/15 blur-3xl"
        />
      </section>

      {/* sisi kanan: form */}
      <section className="flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Merek gelap />
          </div>

          <h2 className="text-2xl font-semibold tracking-tight">Masuk ke dashboard</h2>
          <p className="mt-1.5 text-sm text-muted">
            Gunakan akun admin FastAPI untuk mendapatkan token JWT.
          </p>

          {notice && (
            <div className="mt-5 flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2.5 text-[13px] text-amber-900">
              <p className="flex-1">{notice}</p>
              <button
                type="button"
                onClick={clearNotice}
                aria-label="Tutup pesan"
                className="text-amber-700 transition hover:text-amber-900"
              >
                ×
              </button>
            </div>
          )}

          {!ready ? (
            <div className="mt-8 h-56 animate-pulse rounded-xl bg-line/40" />
          ) : (
            <FormLogin
              onSubmit={async (u, p) => {
                await login(u, p);
                router.replace("/dashboard");
              }}
            />
          )}

          <p className="mt-6 text-center text-xs text-muted">
            Belum punya akun? Hubungi admin KicksVault.
          </p>
        </div>
      </section>
    </main>
  );
}

/* ------------------------------------------------------------------ */

function FormLogin({
  onSubmit,
}: {
  onSubmit: (u: string, p: string) => Promise<void>;
}) {
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [lihat, setLihat] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (loading) return;
    setError(null);

    if (!username.trim() || !password) {
      setError("Username dan password wajib diisi.");
      return;
    }

    setLoading(true);
    try {
      await onSubmit(username.trim(), password);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login gagal.");
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4" noValidate>
      <label className="block">
        <span className="mb-1.5 block text-[13px] font-medium">Username</span>
        <input
          type="text"
          autoComplete="username"
          autoCapitalize="none"
          spellCheck={false}
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          disabled={loading}
          className="w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15 disabled:opacity-60"
        />
      </label>

      <label className="block">
        <span className="mb-1.5 block text-[13px] font-medium">Password</span>
        <div className="relative">
          <input
            type={lihat ? "text" : "password"}
            autoComplete="current-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
            className="w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 pr-20 text-sm outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/15 disabled:opacity-60"
          />
          <button
            type="button"
            onClick={() => setLihat((v) => !v)}
            tabIndex={-1}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md px-2.5 py-1 text-[11px] font-medium text-muted transition hover:bg-background hover:text-foreground"
          >
            {lihat ? "Sembunyi" : "Lihat"}
          </button>
        </div>
      </label>

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2.5 text-[13px] leading-relaxed text-rose-800"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-lg bg-accent text-sm font-medium text-on-accent transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-70"
      >
        {loading && (
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-on-accent/30 border-t-on-accent" />
        )}
        {loading ? "Memeriksa kredensial…" : "Masuk"}
      </button>
    </form>
  );
}

function Merek({ gelap = false }: { gelap?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        className="grid h-9 w-9 place-items-center rounded-lg bg-accent text-on-accent"
      >
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.8">
          <path
            d="M3 15.5h18M5 15.5V12l3-1.2 1.4-2.6h3.2L14 11l4 1.6v2.9"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="M10.6 15.5v-1.6M13.4 15.5v-1.6" strokeLinecap="round" />
        </svg>
      </span>
      <div className="leading-tight">
        <p className="text-[15px] font-semibold text-foreground">
          KicksVault
        </p>
        <p
          className={`font-mono text-[10px] uppercase tracking-[0.2em] ${
            gelap ? "text-muted" : "text-accent"
          }`}
        >
          stock barang
        </p>
      </div>
    </div>
  );
}

function Poin({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-3">
      <svg viewBox="0 0 20 20" className="mt-0.5 h-4 w-4 shrink-0 text-accent" fill="currentColor">
        <path
          fillRule="evenodd"
          d="M16.7 5.3a1 1 0 0 1 0 1.4l-7.5 7.5a1 1 0 0 1-1.4 0l-3.5-3.5a1 1 0 1 1 1.4-1.4l2.8 2.8 6.8-6.8a1 1 0 0 1 1.4 0Z"
          clipRule="evenodd"
        />
      </svg>
      <span>{children}</span>
    </li>
  );
}
