# Stock Barang KicksVault — Backend API

Backend FastAPI + JWT untuk aplikasi stok barang KicksVault.

## Struktur

```
API - FAST-API/
├── main.py              # aplikasi FastAPI (auth JWT + CRUD)
├── requirements.txt     # daftar library
├── .env.example         # contoh konfigurasi, copy jadi .env
├── test_api.py          # uji otomatis seluruh endpoint
└── jalankan-api.bat     # double-click untuk menjalankan di Windows
```

## Cara menjalankan

**Windows (paling gampang):** double-click `jalankan-api.bat`.

**Manual:**

```bash
pip install -r requirements.txt
cp .env.example .env          # lalu ganti SECRET_KEY
uvicorn main:app --reload --port 8000
```

Server jalan di `http://127.0.0.1:8000`.
Dokumentasi interaktif: `http://127.0.0.1:8000/docs`.

## Konfigurasi (.env)

| Variabel | Default | Keterangan |
|---|---|---|
| `SECRET_KEY` | acak per-proses | kunci penandatangan JWT |
| `JWT_ALGORITHM` | `HS256` | algoritma JWT |
| `ACCESS_TOKEN_EXPIRE_MINUTES` | `60` | masa berlaku token |
| `CORS_ALLOWED_ORIGINS` | localhost:3000 | origin frontend yang diizinkan |

## Akun

`admin` / `adm123`

## Endpoint

| Method | Path | Akses | Keterangan |
|---|---|---|---|
| POST | `/login` | publik | dapat `access_token`, `token_type`, `expires_in`, `user` |
| GET | `/me` | JWT | data user pemilik token |
| GET | `/items` | JWT | semua barang → `{ total, items }` |
| GET | `/items/{id}` | JWT | satu barang (404 kalau tidak ada) |
| POST | `/items` | JWT | tambah barang, 201, id otomatis |
| PUT | `/items/{id}` | JWT | ubah sebagian field |
| DELETE | `/items/{id}` | JWT | hapus barang |
| GET | `/` | publik | info API |

Contoh request:

```bash
curl -X POST http://127.0.0.1:8000/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"adm123"}'

curl http://127.0.0.1:8000/items \
  -H "Authorization: Bearer <access_token>"
```

## Model data

Field satu barang: `nama`, `merk`, `kategori`, `ukuran`, `harga`, `stok`,
`deskripsi` (opsional). Server menambahkan `id`, `dibuat`, `diubah`.

## Uji otomatis

Jalankan server dulu, lalu:

```bash
python test_api.py
```

Menguji 28 skenario: proteksi token, login benar/salah, CRUD lengkap,
validasi input, dan CORS preflight.

## Catatan

- Data disimpan di memori (`items_db`), jadi hilang saat server restart.
- Belum memakai database, belum ada registrasi user.
