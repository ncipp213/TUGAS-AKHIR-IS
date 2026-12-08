"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ApiError,
  API_URL,
  type Barang,
  type BarangInput,
  createItem,
  deleteItem,
  formatRupiah,
  getItems,
  updateItem,
} from "@/lib/api";
import { SessionBadge, useAuth } from "@/lib/auth";

const FORM_KOSONG: BarangInput = {
  nama: "", merk: "", kategori: "", ukuran: "", harga: 0, stok: 0, deskripsi: "",
};

type Status = "idle" | "loading" | "siap" | "error";

export default function DashboardStock() {
  const router = useRouter();
  const { expire } = useAuth();

  const [items, setItems] = useState<Barang[]>([]);
  const [status, setStatus] = useState<Status>("loading");
  const [errorList, setErrorList] = useState<string | null>(null);

  const [dipilihId, setDipilihId] = useState<number | null>(null);
  const [mode, setMode] = useState<"tambah" | "edit">("tambah");
  const [form, setForm] = useState<BarangInput>(FORM_KOSONG);

  const [isian, setIsian] = useState({
    nama: "", merk: "", kategori: "", ukuran: "", harga: "", stok: "", deskripsi: "",
  });
  const [simpanLoading, setSimpanLoading] = useState(false);
  const [pesan, setPesan] = useState<{ jenis: "sukses" | "gagal"; teks: string } | null>(null);
  const [hapusId, setHapusId] = useState<number | null>(null);

  const dipilih = useMemo(
    () => items.find((b) => b.id === dipilihId) ?? null,
    [items, dipilihId],
  );

  const adaIsian = Object.values(isian).some((v) => v !== "");

  const tanganiError = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.isUnauthorized) {
        expire();
        router.replace("/");
        return;
      }
      setPesan({
        jenis: "gagal",
        teks: err instanceof Error ? err.message : "Terjadi kesalahan.",
      });
    },
    [expire, router],
  );

  const muatData = useCallback(async () => {
    setErrorList(null);
    try {
      const data = await getItems();
      setItems(data);
      setStatus("siap");
    } catch (err) {
      if (err instanceof ApiError && err.isUnauthorized) {
        expire();
        router.replace("/");
        return;
      }
      setErrorList(err instanceof Error ? err.message : "Gagal memuat data.");
      setStatus("error");
    }
  }, [expire, router]);

  useEffect(() => {
    let aktif = true;
    (async () => {
      await muatData();
      if (aktif) setStatus((s) => (s === "loading" ? "siap" : s));
    })();
    return () => { aktif = false; };
  }, [muatData]);

  const stat = useMemo(() => {
    const totalStok = items.reduce((s, b) => s + b.stok, 0);
    const nilai = items.reduce((s, b) => s + b.harga * b.stok, 0);
    const menipis = items.filter((b) => b.stok <= 3).length;
    return { totalStok, nilai, menipis };
  }, [items]);

  function pilihBarang(b: Barang) {
    setDipilihId(b.id);
    setMode("edit");
    setForm({
      nama: b.nama, merk: b.merk, kategori: b.kategori, ukuran: b.ukuran,
      harga: b.harga, stok: b.stok, deskripsi: b.deskripsi ?? "",
    });
    setIsian({
      nama: b.nama, merk: b.merk, kategori: b.kategori, ukuran: b.ukuran,
      harga: String(b.harga), stok: String(b.stok), deskripsi: b.deskripsi ?? "",
    });
    setPesan(null);
  }

  function resetForm() {
    setMode("tambah");
    setDipilihId(null);
    setForm(FORM_KOSONG);
    setIsian({ nama: "", merk: "", kategori: "", ukuran: "", harga: "", stok: "", deskripsi: "" });
    setPesan(null);
  }

  function ubahIsian<K extends keyof typeof isian>(key: K, raw: string) {
    setIsian((prev) => ({ ...prev, [key]: raw }));
    setForm((prev) => {
      if (key === "harga") return { ...prev, harga: raw === "" ? 0 : Number(raw) };
      if (key === "stok") return { ...prev, stok: raw === "" ? 0 : Number(raw) };
      return { ...prev, [key]: raw } as BarangInput;
    });
  }

  async function simpan(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (simpanLoading) return;
    setPesan(null);

    const validasi = cekForm(form);
    if (validasi) {
      setPesan({ jenis: "gagal", teks: validasi });
      return;
    }

    const payload: BarangInput = {
      nama: form.nama.trim(), merk: form.merk.trim(), kategori: form.kategori.trim(),
      ukuran: form.ukuran.trim(), harga: Number(form.harga), stok: Number(form.stok),
      deskripsi: form.deskripsi?.trim() || undefined,
    };

    setSimpanLoading(true);
    try {
      if (mode === "tambah") {
        const baru = await createItem(payload);
        setItems((prev) => [...prev, baru]);
        resetForm();
        setPesan({ jenis: "sukses", teks: `"${baru.nama}" berhasil ditambahkan.` });
      } else if (dipilihId !== null) {
        const ubah = await updateItem(dipilihId, payload);
        setItems((prev) => prev.map((b) => (b.id === dipilihId ? ubah : b)));
        setPesan({ jenis: "sukses", teks: `"${ubah.nama}" berhasil diperbarui.` });
      }
    } catch (err) {
      tanganiError(err);
    } finally {
      setSimpanLoading(false);
    }
  }

  async function hapus(id: number) {
    if (hapusId === null) return;
    try {
      await deleteItem(id);
      setItems((prev) => prev.filter((b) => b.id !== id));
      if (dipilihId === id) resetForm();
      setPesan({ jenis: "sukses", teks: "Barang berhasil dihapus." });
    } catch (err) {
      tanganiError(err);
    } finally {
      setHapusId(null);
    }
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 md:p-6 bg-[var(--bg)] min-h-screen">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[var(--white)]">Stok Barang</h1>
          <p className="mt-1 text-sm text-[var(--muted)]">
            Data langsung dari backend FastAPI — setiap aksi memakai header{" "}
            <code className="rounded bg-[var(--card)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--green)]">
              Authorization: Bearer
            </code>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] ${
              status === "siap"
                ? "border-[var(--green)]/30 bg-[var(--green)]/10 text-[var(--green)]"
                : status === "error"
                  ? "border-red-500/30 bg-red-500/10 text-red-400"
                  : "border-[var(--border)] bg-[var(--card)] text-[var(--muted)]"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                status === "siap" ? "bg-[var(--green)]"
                  : status === "error" ? "bg-red-500" : "animate-pulse bg-amber-500"
              }`}
            />
            {status === "siap" ? "API terhubung" : status === "error" ? "API terputus" : "Menghubungkan"}
          </span>
          <button
            type="button"
            onClick={() => { setStatus("loading"); void muatData(); }}
            disabled={status === "loading"}
            className="rounded-lg border border-[var(--border)] bg-[var(--card)] px-3 py-1.5 text-[13px] font-medium text-[var(--white)] transition hover:border-[var(--green)] hover:text-[var(--green)] disabled:opacity-60"
          >
            Muat ulang
          </button>
        </div>
      </header>

      <SessionBadge />

      {pesan && (
        <div
          role="status"
          className={`flex items-start justify-between gap-3 rounded-lg border px-4 py-3 text-sm ${
            pesan.jenis === "sukses"
              ? "border-[var(--green)]/30 bg-[var(--green)]/10 text-[var(--green)]"
              : "border-red-500/30 bg-red-500/10 text-red-400"
          }`}
        >
          <p className="flex-1">{pesan.teks}</p>
          <button type="button" onClick={() => setPesan(null)} className="opacity-60 hover:opacity-100">×</button>
        </div>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kartu label="Jumlah model" nilai={String(items.length)} catatan="barang unik" />
        <Kartu label="Total stok" nilai={String(stat.totalStok)} catatan="pasang tersedia" />
        <Kartu label="Nilai inventaris" nilai={formatRupiah(stat.nilai)} catatan="harga × stok" />
        <Kartu label="Stok menipis" nilai={String(stat.menipis)} catatan="≤ 3 pasang" peringatan={stat.menipis > 0} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1.65fr_1fr] gap-6">
        {/* Tabel */}
        <section className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--card)] lg:self-start">
          <div className="flex items-center justify-between border-b border-[var(--border)] px-4 py-3">
            <h2 className="text-[13px] font-semibold uppercase tracking-wider text-[var(--muted)]">Daftar barang</h2>
            <p className="text-[12px] text-[var(--muted)]">{items.length} baris</p>
          </div>

          {status === "loading" && items.length === 0 ? (
            <div className="space-y-2 p-4">
              {[0, 1, 2].map((i) => <div key={i} className="h-12 animate-pulse rounded-lg bg-[var(--card-hover)]" />)}
            </div>
          ) : errorList ? (
            <div className="p-6 text-center">
              <p className="text-sm font-medium text-red-400">Gagal memuat data</p>
              <p className="mx-auto mt-1.5 max-w-md text-[13px] text-[var(--muted)]">{errorList}</p>
            </div>
          ) : items.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium text-[var(--white)]">Belum ada barang.</p>
              <p className="mt-1 text-[13px] text-[var(--muted)]">Tambah lewat form di samping.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-[var(--border)] bg-[var(--bg)] text-[11px] uppercase tracking-wider text-[var(--muted)]">
                    <th className="px-3 py-3 font-medium sm:px-4">Barang</th>
                    <th className="hidden px-3 py-3 font-medium sm:table-cell sm:px-4">Kategori</th>
                    <th className="hidden px-3 py-3 font-medium sm:table-cell sm:px-4">Ukuran</th>
                    <th className="px-2 py-3 text-right font-medium sm:px-4">Harga</th>
                    <th className="px-2 py-3 text-right font-medium sm:px-4">Stok</th>
                    <th className="w-12 px-2 py-3 text-right font-medium sm:w-auto sm:px-4">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((b) => {
                    const aktif = b.id === dipilihId;
                    return (
                      <tr
                        key={b.id} onClick={() => pilihBarang(b)}
                        className={`cursor-pointer border-b border-[var(--border)]/50 transition last:border-0 ${
                          aktif ? "bg-[var(--green)]/10" : "hover:bg-[var(--card-hover)]"
                        }`}
                      >
                        <td className="px-3 py-3 sm:px-4">
                          <p className="font-medium text-[var(--white)]">{b.nama}</p>
                          <p className="text-[11px] text-[var(--muted)]">#{b.id} &middot; {b.merk}</p>
                        </td>
                        <td className="hidden px-3 py-3 text-[var(--muted)] sm:table-cell sm:px-4">{b.kategori}</td>
                        <td className="hidden px-3 py-3 text-[var(--muted)] sm:table-cell sm:px-4">{b.ukuran}</td>
                        <td className="whitespace-nowrap px-2 py-3 text-right font-mono text-[12px] text-[var(--white)] tabular-nums sm:px-4">
                          {formatRupiah(b.harga)}
                        </td>
                        <td className="px-2 py-3 text-right sm:px-4">
                          <span className={`inline-flex min-w-8 justify-center rounded-md px-1.5 py-0.5 font-mono text-[12px] tabular-nums ${
                            b.stok === 0 ? "bg-red-500/20 text-red-400"
                              : b.stok <= 3 ? "bg-amber-500/20 text-amber-400"
                              : "bg-[var(--green)]/20 text-[var(--green)]"
                          }`}>
                            {b.stok}
                          </span>
                        </td>
                        <td className="w-12 px-2 py-3 text-right sm:w-auto sm:px-4">
                          <button
                            type="button" onClick={(e) => { e.stopPropagation(); setHapusId(b.id); }}
                            className="rounded-md p-1.5 text-[var(--muted)] transition hover:bg-red-500/20 hover:text-red-400 sm:px-2"
                          >
                            <span className="hidden text-[12px] font-medium sm:inline">Hapus</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </section>

        {/* Form */}
        <aside className="space-y-4">
          <form onSubmit={simpan} className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[13px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                {mode === "tambah" ? "Tambah barang" : `Edit #${dipilihId}`}
              </h2>
              {(mode === "edit" || adaIsian) && (
                <button type="button" onClick={resetForm} className="text-[12px] font-medium text-[var(--green)] transition hover:underline">
                  {mode === "edit" ? "+ Barang baru" : "Kosongkan"}
                </button>
              )}
            </div>

            <div className="space-y-3">
              <Field label="Nama model" wajib>
                <input value={isian.nama} onChange={(e) => ubahIsian("nama", e.target.value)} placeholder="Nike Air Force 1 '07" className={inputCls} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Merk" wajib>
                  <input value={isian.merk} onChange={(e) => ubahIsian("merk", e.target.value)} placeholder="Nike" className={inputCls} />
                </Field>
                <Field label="Ukuran" wajib>
                  <input value={isian.ukuran} onChange={(e) => ubahIsian("ukuran", e.target.value)} placeholder="42" className={inputCls} />
                </Field>
              </div>
              <Field label="Kategori" wajib>
                <input value={isian.kategori} onChange={(e) => ubahIsian("kategori", e.target.value)} placeholder="Sneakers" className={inputCls} />
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Harga (Rp)" wajib>
                  <input type="number" min={0} step={1000} value={isian.harga} onChange={(e) => ubahIsian("harga", e.target.value)} placeholder="1500000" className={`${inputCls} font-mono`} />
                </Field>
                <Field label="Stok" wajib>
                  <input type="number" min={0} value={isian.stok} onChange={(e) => ubahIsian("stok", e.target.value)} placeholder="10" className={`${inputCls} font-mono`} />
                </Field>
              </div>
              <Field label="Deskripsi">
                <textarea value={isian.deskripsi} onChange={(e) => ubahIsian("deskripsi", e.target.value)} rows={2} placeholder="Catatan tambahan (opsional)" className={`${inputCls} resize-none`} />
              </Field>
            </div>

            <button
              type="submit" disabled={simpanLoading}
              className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-[var(--green)] text-[13px] font-bold text-[var(--bg)] transition hover:bg-[var(--green-hover)] disabled:opacity-70"
            >
              {simpanLoading ? "Menyimpan…" : mode === "tambah" ? "Tambah barang (POST)" : "Simpan perubahan (PUT)"}
            </button>
          </form>

          <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-[13px] font-semibold uppercase tracking-wider text-[var(--muted)]">
                Preview item {dipilih ? `#${dipilih.id}` : ""}
              </h2>
              <span className="font-mono text-[11px] text-[var(--muted)]">GET /items/{dipilih?.id ?? "id"}</span>
            </div>
            {dipilih ? (
              <pre className="max-h-56 overflow-auto rounded-lg border border-[var(--border)] bg-[var(--bg)] p-3 font-mono text-[11px] leading-relaxed text-[var(--green)]">
                {JSON.stringify(dipilih, null, 2)}
              </pre>
            ) : (
              <p className="rounded-lg bg-[var(--bg)] px-3 py-6 text-center text-[12px] text-[var(--muted)]">
                Pilih baris di tabel untuk melihat data mentah.
              </p>
            )}
            <p className="mt-2 truncate font-mono text-[10px] text-[var(--muted)]">{API_URL}</p>
          </div>
        </aside>
      </div>

      {hapusId !== null && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/80 px-5 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 shadow-xl">
            <h3 className="text-[15px] font-semibold text-[var(--white)]">Hapus barang ini?</h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-[var(--muted)]">
              {items.find((b) => b.id === hapusId)?.nama ?? `Barang #${hapusId}`} akan dihapus permanen.
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setHapusId(null)} className="rounded-lg border border-[var(--border)] px-3.5 py-2 text-[13px] font-medium text-[var(--white)] transition hover:bg-[var(--card-hover)]">
                Batal
              </button>
              <button type="button" onClick={() => void hapus(hapusId)} className="rounded-lg bg-red-500 px-3.5 py-2 text-[13px] font-medium text-white transition hover:bg-red-600">
                Ya, hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

const inputCls = "w-full rounded-lg border border-[var(--border)] bg-[var(--card-hover)] px-3 py-2 text-[13px] text-[var(--white)] outline-none transition placeholder:text-[var(--muted)] focus:border-[var(--green)] focus:ring-1 focus:ring-[var(--green)]";

function Field({ label, wajib = false, children }: { label: string; wajib?: boolean; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[12px] font-medium text-[var(--white)]">
        {label}{wajib && <span className="ml-0.5 text-[var(--green)]">*</span>}
      </span>
      {children}
    </label>
  );
}

function Kartu({ label, nilai, catatan, peringatan = false }: { label: string; nilai: string; catatan: string; peringatan?: boolean }) {
  return (
    <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] p-4">
      <p className="text-[11px] font-medium uppercase tracking-wider text-[var(--muted)]">{label}</p>
      <p className={`mt-2 font-mono text-xl font-semibold tabular-nums ${peringatan ? "text-amber-400" : "text-[var(--white)]"}`}>
        {nilai}
      </p>
      <p className="mt-0.5 text-[11px] text-[var(--muted)]">{catatan}</p>
    </div>
  );
}

function cekForm(f: BarangInput): string | null {
  if (!f.nama.trim()) return "Nama model wajib diisi.";
  if (!f.merk.trim()) return "Merk wajib diisi.";
  if (!f.kategori.trim()) return "Kategori wajib diisi.";
  if (!f.ukuran.trim()) return "Ukuran wajib diisi.";
  if (!Number.isFinite(f.harga) || f.harga < 0) return "Harga tidak boleh negatif.";
  if (!Number.isFinite(f.stok) || f.stok < 0) return "Stok tidak boleh negatif.";
  return null;
}