"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";


export default function HalamanLogin({ role = "admin" }: { role?: string }) {
  const router = useRouter();
  const { ready, token, login, notice, clearNotice } = useAuth();

  useEffect(() => {
    if (ready && token) {
      if (role === "admin") router.replace("/dashboard");
      else router.replace("/");
    }
  }, [ready, token, router, role]);

  return (
    <main className="login-page">
      {/* SISI KIRI (DESAIN) */}
      <section className="login-left">
        <div className="flex items-center gap-2">
          <span className="logo-icon">K</span>
          <h1 className="text-xl font-bold tracking-widest text-white">KICKSVAULT</h1>
        </div>

        <div>
          <p className="text-xs font-bold tracking-widest text-[var(--green)] mb-4">
            INTEGRASI SISTEM &middot; FASTAPI + JWT
          </p>
          <h1 className="text-4xl font-black leading-tight mb-6">
            Satu dashboard untuk<br />semua stok sepatu.
          </h1>
          <p className="text-sm text-gray-400 leading-relaxed mb-8">
            Kelola inventaris KicksVault: cek jumlah stok, perbarui harga, dan
            tambah model baru. Setiap aksi dikirim ke API yang dijaga JWT.
          </p>
          <ul className="text-sm text-gray-300 space-y-3">
            <li>✓ Token Bearer dipasang otomatis di setiap request</li>
            <li>✓ Sesi dihitung mundur, logout otomatis saat kedaluwarsa</li>
            <li>✓ GET, POST, PUT, DELETE lengkap di dashboard</li>
          </ul>
        </div>

        <p className="text-xs text-gray-500 font-mono">
          backend &middot; http://127.0.0.1:8000
        </p>
      </section>

      {/* SISI KANAN (FORM LOGIN) */}
      <section className="login-right">
        <div className="login-form-box">
          <h2>Masuk ke Aplikasi</h2>
          <p className="subtitle">
            {role === "admin" 
              ? "Gunakan akun admin FastAPI untuk masuk ke dashboard." 
              : "Gunakan akun Anda untuk masuk."}
          </p>

          {notice && (
            <div className="login-alert flex justify-between items-center">
              <span>{notice}</span>
              <button type="button" onClick={clearNotice} className="font-bold text-xl">&times;</button>
            </div>
          )}

          {!ready ? (
            <div style={{ height: "200px", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <p>Memuat...</p>
            </div>
          ) : (
            <FormLogin
              onSubmit={async (u, p) => {
                await login(u, p);
                if (role === "admin") router.replace("/dashboard");
                else router.replace("/");
              }}
            />
          )}

          <p className="login-footer-text">
            Belum punya akun? Hubungi admin KicksVault.
          </p>
        </div>
      </section>
    </main>
  );
}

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
    <form onSubmit={handleSubmit}>
      <div className="login-input-group">
        <label>Username</label>
        <input
          type="text"
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          disabled={loading}
          className="login-input"
        />
      </div>

      <div className="login-input-group">
        <label>Password</label>
        <div style={{ position: "relative" }}>
          <input
            type={lihat ? "text" : "password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            disabled={loading}
            className="login-input"
            style={{ paddingRight: "4rem" }}
          />
          <button
            type="button"
            onClick={() => setLihat((v) => !v)}
            style={{ position: "absolute", right: "10px", top: "50%", transform: "translateY(-50%)", fontSize: "0.75rem", color: "var(--muted)" }}
          >
            {lihat ? "Sembunyi" : "Lihat"}
          </button>
        </div>
      </div>

      {error && (
        <p className="login-alert">{error}</p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="login-submit-btn"
      >
        {loading ? "Memeriksa kredensial..." : "Masuk"}
      </button>
    </form>
  );
}