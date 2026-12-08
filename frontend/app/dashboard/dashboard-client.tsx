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
  nama: "",
  merk: "",
  kategori: "",
  ukuran: "",
  harga: 0,
  stok: 0,
  deskripsi: "",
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

  /**
   * Teks mentah yang diketik user. Dipisah dari `form` supaya menghapus semua
   * isi kolom harga/stok tidak "nyangkut" ke 0, dan "10" tidak jadi "010".
   */
  const [isian, setIsian] = useState({
    nama: "",
    merk: "",
    kategori: "",
    ukuran: "",
    harga: "",
    stok: "",
    deskripsi: "",
  });
  const [simpanLoading, setSimpanLoading] = useState(false);
  const [pesan, setPesan] = useState<{ jenis: "sukses" | "gagal"; teks: string } | null>(null);
  const [hapusId, setHapusId] = useState<number | null>(null);

  const dipilih = useMemo(
    () => items.find((b) => b.id === dipilihId) ?? null,
    [items, dipilihId],
  );

  const adaIsian = Object.values(isian).some((v) => v !== "");

  /** Semua error 401 → sesi mati, lempar ke halaman login. */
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

  /* GET semua barang */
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
      // status awal "loading" sudah dipasang lewat useState
      if (aktif) setStatus((s) => (s === "loading" ? "siap" : s));
    })();
    return () => {
      aktif = false;
    };
  }, [muatData]);

  /* statistik ringkas */
  const stat = useMemo(() => {
    const totalStok = items.reduce((s, b) => s + b.stok, 0);
    const nilai = items.reduce((s, b) => s + b.harga * b.stok, 0);
    const menipis = items.filter((b) => b.stok <= 3).length;
    return { totalStok, nilai, menipis };
  }, [items]);

  /* pilih baris tabel */
  function pilihBarang(b: Barang) {
    setDipilihId(b.id);
    setMode("edit");
    setForm({
      nama: b.nama,
      merk: b.merk,
      kategori: b.kategori,
      ukuran: b.ukuran,
      harga: b.harga,
      stok: b.stok,
      deskripsi: b.deskripsi ?? "",
    });
    setIsian({
      nama: b.nama,
      merk: b.merk,
      kategori: b.kategori,
      ukuran: b.ukuran,
      harga: String(b.harga),
      stok: String(b.stok),
      deskripsi: b.deskripsi ?? "",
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

  /** Semua perubahan form lewat sini: teks mentah + nilai turunan. */
  function ubahIsian<K extends keyof typeof isian>(key: K, raw: string) {
    setIsian((prev) => ({ ...prev, [key]: raw }));
    setForm((prev) => {
      if (key === "harga") return { ...prev, harga: raw === "" ? 0 : Number(raw) };
      if (key === "stok") return { ...prev, stok: raw === "" ? 0 : Number(raw) };
      return { ...prev, [key]: raw } as BarangInput;
    });
  }

  /* POST (mode tambah) atau PUT (mode edit) */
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
      nama: form.nama.trim(),
      merk: form.merk.trim(),
      kategori: form.kategori.trim(),
      ukuran: form.ukuran.trim(),
      harga: Number(form.harga),
      stok: Number(form.stok),
      deskripsi: form.deskripsi?.trim() || undefined,
    };

    setSimpanLoading(true);
    try {
      if (mode === "tambah") {
        const baru = await createItem(payload);
        setItems((prev) => [...prev, baru]);
        resetForm();
        // set pesan SETELAH resetForm (yang juga mengosongkan pesan)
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

  /* DELETE */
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
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Stok Barang</h1>
          <p className="mt-1 text-sm text-muted">
            Data langsung dari backend FastAPI — setiap aksi memakai header{" "}
            <code className="rounded bg-line/40 px-1.5 py-0.5 font-mono text-[11px]">
              Authorization: Bearer
            </code>
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1.5 text-[12px] ${
              status === "siap"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : status === "error"
                  ? "border-rose-200 bg-rose-50 text-rose-800"
                  : "border-line bg-surface text-muted"
            }`}
          >
            <span
              className={`h-1.5 w-1.5 rounded-full ${
                status === "siap"
                  ? "bg-emerald-500"
                  : status === "error"
                    ? "bg-rose-500"
                    : "animate-pulse bg-amber-500"
              }`}
            />
            {status === "siap" ? "API terhubung" : status === "error" ? "API terputus" : "Menghubungkan"}
          </span>
          <button
            type="button"
            onClick={() => {
              setStatus("loading");
              void muatData();
            }}
            disabled={status === "loading"}
            className="rounded-lg border border-line bg-surface px-3 py-1.5 text-[13px] font-medium transition hover:border-accent hover:text-accent disabled:opacity-60"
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
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          }`}
        >
          <p className="flex-1">{pesan.teks}</p>
          <button
            type="button"
            onClick={() => setPesan(null)}
            aria-label="Tutup"
            className="opacity-60 transition hover:opacity-100"
          >
            ×
          </button>
        </div>
      )}

      {/* kartu ringkasan */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kartu label="Jumlah model" nilai={String(items.length)} catatan="barang unik" />
        <Kartu label="Total stok" nilai={String(stat.totalStok)} catatan="pasang tersedia" />
        <Kartu label="Nilai inventaris" nilai={formatRupiah(stat.nilai)} catatan="harga × stok" />
        <Kartu
          label="Stok menipis"
          nilai={String(stat.menipis)}
          catatan="≤ 3 pasang"
          peringatan={stat.menipis > 0}
        />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.65fr_1fr]">
        {/* tabel */}
        <section className="overflow-hidden rounded-xl border border-line bg-surface lg:self-start">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="text-[13px] font-semibold uppercase tracking-wider text-muted">
              Daftar barang
            </h2>
            <p className="text-[12px] text-muted">{items.length} baris</p>
          </div>

          {status === "loading" && items.length === 0 ? (
            <div className="space-y-2 p-4">
              {[0, 1, 2].map((i) => (
                <div key={i} className="h-12 animate-pulse rounded-lg bg-line/40" />
              ))}
            </div>
          ) : errorList ? (
            <div className="p-6 text-center">
              <p className="text-sm font-medium text-rose-800">Gagal memuat data</p>
              <p className="mx-auto mt-1.5 max-w-md text-[13px] leading-relaxed text-muted">{errorList}</p>
              <button
                type="button"
                onClick={() => {
                  setStatus("loading");
                  void muatData();
                }}
                className="mt-4 rounded-lg bg-accent px-4 py-2 text-[13px] font-medium text-on-accent transition hover:bg-accent-strong"
              >
                Coba lagi
              </button>
            </div>
          ) : items.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm font-medium">Belum ada barang.</p>
              <p className="mt-1 text-[13px] text-muted">Tambah lewat form di samping.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-[13px]">
                <thead>
                  <tr className="border-b border-line bg-background/60 text-[11px] uppercase tracking-wider text-muted">
                    <th className="px-3 py-2.5 font-medium sm:px-4">Barang</th>
                    <th className="hidden px-3 py-2.5 font-medium sm:table-cell sm:px-4">Kategori</th>
                    <th className="hidden px-3 py-2.5 font-medium sm:table-cell sm:px-4">Ukuran</th>
                    <th className="px-2 py-2.5 text-right font-medium sm:px-4">Harga</th>
                    <th className="px-2 py-2.5 text-right font-medium sm:px-4">Stok</th>
                    <th className="w-12 px-2 py-2.5 text-right font-medium sm:w-auto sm:px-4">Aksi</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((b) => {
                    const aktif = b.id === dipilihId;
                    return (
                      <tr
                        key={b.id}
                        onClick={() => pilihBarang(b)}
                        className={`cursor-pointer border-b border-line/70 transition last:border-0 ${
                          aktif ? "bg-accent-soft/70" : "hover:bg-background/70"
                        }`}
                      >
                        <td className="px-3 py-3 sm:px-4">
                          <p className="font-medium">{b.nama}</p>
                          <p className="text-[11px] text-muted">
                            #{b.id} &middot; {b.merk}
                          </p>
                        </td>
                        <td className="hidden px-3 py-3 text-muted sm:table-cell sm:px-4">{b.kategori}</td>
                        <td className="hidden px-3 py-3 text-muted sm:table-cell sm:px-4">{b.ukuran}</td>
                        <td className="whitespace-nowrap px-2 py-3 text-right font-mono text-[12px] tabular-nums sm:px-4 sm:text-[13px]">
                          {formatRupiah(b.harga)}
                        </td>
                        <td className="px-2 py-3 text-right sm:px-4">
                          <span
                            className={`inline-flex min-w-8 justify-center rounded-md px-1.5 py-0.5 font-mono text-[12px] tabular-nums ${
                              b.stok === 0
                                ? "bg-rose-100 text-rose-800"
                                : b.stok <= 3
                                  ? "bg-amber-100 text-amber-900"
                                  : "bg-emerald-50 text-emerald-800"
                            }`}
                          >
                            {b.stok}
                          </span>
                        </td>
                        <td className="w-12 px-2 py-3 text-right sm:w-auto sm:px-4">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setHapusId(b.id);
                            }}
                            aria-label={`Hapus ${b.nama}`}
                            className="rounded-md p-1.5 text-muted transition hover:bg-rose-50 hover:text-rose-700 sm:px-2"
                          >
                            <svg viewBox="0 0 20 20" className="h-4 w-4 sm:hidden" fill="currentColor">
                              <path d="M7 2h6l.5 1H17v1.5H3V3h3.5L7 2Zm-2.5 4h11l-.8 11a1.5 1.5 0 0 1-1.5 1.4H6.8A1.5 1.5 0 0 1 5.3 17l-.8-11Z" />
                            </svg>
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

        {/* form + preview */}
        <aside className="space-y-4">
          <form onSubmit={simpan} className="rounded-xl border border-line bg-surface p-4">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[13px] font-semibold uppercase tracking-wider text-muted">
                {mode === "tambah" ? "Tambah barang" : `Edit #${dipilihId}`}
              </h2>
              {(mode === "edit" || adaIsian) && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="text-[12px] font-medium text-accent transition hover:underline"
                >
                  {mode === "edit" ? "+ Barang baru" : "Kosongkan"}
                </button>
              )}
            </div>

            <div className="space-y-3">
              <Field label="Nama model" wajib>
                <input
                  value={isian.nama}
                  onChange={(e) => ubahIsian("nama", e.target.value)}
                  placeholder="Nike Air Force 1 '07"
                  className={inputCls}
                />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Merk" wajib>
                  <input
                    value={isian.merk}
                    onChange={(e) => ubahIsian("merk", e.target.value)}
                    placeholder="Nike"
                    className={inputCls}
                  />
                </Field>
                <Field label="Ukuran" wajib>
                  <input
                    value={isian.ukuran}
                    onChange={(e) => ubahIsian("ukuran", e.target.value)}
                    placeholder="42"
                    className={inputCls}
                  />
                </Field>
              </div>

              <Field label="Kategori" wajib>
                <input
                  value={isian.kategori}
                  onChange={(e) => ubahIsian("kategori", e.target.value)}
                  placeholder="Sneakers"
                  className={inputCls}
                />
              </Field>

              <div className="grid grid-cols-2 gap-3">
                <Field label="Harga (Rp)" wajib>
                  <input
                    type="number"
                    min={0}
                    step={1000}
                    value={isian.harga}
                    onChange={(e) => ubahIsian("harga", e.target.value)}
                    placeholder="1500000"
                    className={`${inputCls} font-mono tabular-nums`}
                  />
                </Field>
                <Field label="Stok" wajib>
                  <input
                    type="number"
                    min={0}
                    value={isian.stok}
                    onChange={(e) => ubahIsian("stok", e.target.value)}
                    placeholder="10"
                    className={`${inputCls} font-mono tabular-nums`}
                  />
                </Field>
              </div>

              <Field label="Deskripsi">
                <textarea
                  value={isian.deskripsi}
                  onChange={(e) => ubahIsian("deskripsi", e.target.value)}
                  rows={2}
                  placeholder="Catatan tambahan (opsional)"
                  className={`${inputCls} resize-none`}
                />
              </Field>
            </div>

            <button
              type="submit"
              disabled={simpanLoading}
              className="mt-4 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-accent text-[13px] font-medium text-on-accent transition hover:bg-accent-strong disabled:cursor-not-allowed disabled:opacity-70"
            >
              {simpanLoading && (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-on-accent/30 border-t-on-accent" />
              )}
              {simpanLoading
                ? "Menyimpan…"
                : mode === "tambah"
                  ? "Tambah barang (POST)"
                  : "Simpan perubahan (PUT)"}
            </button>
          </form>

          {/* preview item terpilih − bukti GET by ID */}
          <div className="rounded-xl border border-line bg-surface p-4">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="text-[13px] font-semibold uppercase tracking-wider text-muted">
                Preview item {dipilih ? `#${dipilih.id}` : ""}
              </h2>
              <span className="font-mono text-[11px] text-muted">GET /items/{dipilih?.id ?? "id"}</span>
            </div>
            {dipilih ? (
              <pre className="max-h-56 overflow-auto rounded-lg border border-line bg-background p-3 font-mono text-[11px] leading-relaxed text-foreground/80">
                {JSON.stringify(dipilih, null, 2)}
              </pre>
            ) : (
              <p className="rounded-lg bg-background px-3 py-6 text-center text-[12px] text-muted">
                Pilih baris di tabel untuk melihat data mentah.
              </p>
            )}
            <p className="mt-2 truncate font-mono text-[10px] text-muted">{API_URL}</p>
          </div>
        </aside>
      </div>

      {/* konfirmasi hapus */}
      {hapusId !== null && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-black/60 px-5 backdrop-blur-sm">
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="judul-hapus"
            className="w-full max-w-sm rounded-xl border border-line bg-surface p-5 shadow-xl"
          >
            <h3 id="judul-hapus" className="text-[15px] font-semibold">
              Hapus barang ini?
            </h3>
            <p className="mt-1.5 text-[13px] leading-relaxed text-muted">
              {items.find((b) => b.id === hapusId)?.nama ?? `Barang #${hapusId}`} akan dihapus permanen
              dari server (DELETE /items/{hapusId}).
            </p>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setHapusId(null)}
                className="rounded-lg border border-line px-3.5 py-2 text-[13px] font-medium transition hover:bg-background"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={() => void hapus(hapusId)}
                className="rounded-lg bg-danger px-3.5 py-2 text-[13px] font-medium text-on-accent transition hover:opacity-85"
              >
                Ya, hapus
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */

const inputCls =
  "w-full rounded-lg border border-line bg-surface px-3 py-2 text-[13px] outline-none transition placeholder:text-muted/60 focus:border-accent focus:ring-2 focus:ring-accent/15";

function Field({
  label,
  wajib = false,
  children,
}: {
  label: string;
  wajib?: boolean;
  children: React.ReactNode;
}) {
  return (
    <label className="block">
      <span className="mb-1 block text-[12px] font-medium text-foreground">
        {label}
        {wajib && <span className="ml-0.5 text-accent">*</span>}
      </span>
      {children}
    </label>
  );
}

function Kartu({
  label,
  nilai,
  catatan,
  peringatan = false,
}: {
  label: string;
  nilai: string;
  catatan: string;
  peringatan?: boolean;
}) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <p className="text-[11px] font-medium uppercase tracking-wider text-muted">{label}</p>
      <p
        className={`mt-2 font-mono text-xl font-semibold tabular-nums ${
          peringatan ? "text-amber-700" : ""
        }`}
      >
        {nilai}
      </p>
      <p className="mt-0.5 text-[11px] text-muted">{catatan}</p>
    </div>
  );
}

/** Validasi sisi klien sebelum kirim; backend tetap memvalidasi ulang. */
function cekForm(f: BarangInput): string | null {
  if (!f.nama.trim()) return "Nama model wajib diisi.";
  if (!f.merk.trim()) return "Merk wajib diisi.";
  if (!f.kategori.trim()) return "Kategori wajib diisi.";
  if (!f.ukuran.trim()) return "Ukuran wajib diisi.";
  if (!Number.isFinite(f.harga) || f.harga < 0) return "Harga tidak boleh negatif.";
  if (!Number.isFinite(f.stok) || f.stok < 0) return "Stok tidak boleh negatif.";
  return null;
}
