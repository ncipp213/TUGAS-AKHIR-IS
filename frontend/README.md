# Stock Barang KicksVault — Frontend

Dashboard stok barang KicksVault (Next.js) yang terhubung ke backend FastAPI
dengan autentikasi JWT.

## Struktur

```
frontend/
├── app/
│   ├── page.tsx                 # halaman login (server component)
│   ├── login-client.tsx         # form login
│   ├── layout.tsx               # root layout + AuthProvider
│   ├── globals.css              # tema warna & style dasar
│   └── dashboard/
│       ├── page.tsx             # halaman dashboard
│       ├── layout.tsx           # shell dashboard + penjaga sesi
│       ├── dashboard-client.tsx # tabel stok + form CRUD
│       └── layout-client.tsx    # header, info user, tombol keluar
├── lib/
│   ├── api.ts                   # pemanggil API + header Bearer
│   └── auth.tsx                 # context login, sesi, hitung mundur token
├── scripts/
│   └── e2e-dashboard.py         # uji otomatis alur login + CRUD
├── .env.local.example
└── jalankan-web.bat             # double-click untuk menjalankan di Windows
```

## Cara menjalankan

**Penting:** backend harus jalan dulu di `http://127.0.0.1:8000`.

**Windows (paling gampang):** double-click `jalankan-web.bat`.

**Manual:**

```bash
npm install
cp .env.local.example .env.local
npm run dev
```

Buka `http://localhost:3000`, login `admin` / `adm123`.

## Konfigurasi

`.env.local`:

```
NEXT_PUBLIC_API_URL=http://127.0.0.1:8000
```

## Fitur

- Login JWT: token disimpan di localStorage beserta waktu kedaluwarsanya.
- Setiap request otomatis memakai header `Authorization: Bearer <token>`.
- Sesi dipulihkan saat halaman dibuka ulang dan divalidasi ke `GET /me`.
- Hitung mundur masa berlaku token ditampilkan di dashboard; habis → logout.
- Token ditolak server (401) → sesi dibersihkan dan kembali ke halaman login.
- Tabel stok dengan ringkasan jumlah model, total stok, nilai inventaris,
  dan jumlah stok menipis.
- Tambah barang (POST), ubah barang (PUT), hapus barang (DELETE) dengan
  konfirmasi, serta preview JSON barang yang dipilih.
- Tampilan responsif untuk layar kecil.

## Uji otomatis

Backend dan frontend harus jalan, lalu:

```bash
pip install playwright
playwright install chrome
python scripts/e2e-dashboard.py
```

Menguji 18 skenario: login salah/benar, penyimpanan token, tampil data,
tambah, ubah, hapus, logout, dan token tidak valid.

## Catatan teknis

Proyek ini memakai Next.js 16 dengan `cacheComponents: true`. Halaman yang
membaca `localStorage` adalah Client Component, sehingga file `page.tsx`
memakai `export const instant = false` dan merender komponen `*-client.tsx`.
