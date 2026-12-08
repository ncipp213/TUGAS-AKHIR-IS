"""Uji end-to-end API Stock Barang KicksVault (semua endpoint + JWT).

Jalankan server dulu:  uvicorn main:app --port 8000
Lalu:                  python test_api.py
Exit code 0 = semua lulus.
"""

import sys
import httpx

BASE = "http://127.0.0.1:8000"
results: list[tuple[str, bool, str]] = []


def check(label: str, cond: bool, info: str = "") -> None:
    results.append((label, cond, info))
    print(f"{'PASS' if cond else 'FAIL'}  {label}" + (f"   [{info}]" if info and not cond else ""))


def main() -> int:
    c = httpx.Client(base_url=BASE, timeout=10)

    # --- root & docs ---
    r = c.get("/")
    check("GET / 200", r.status_code == 200, str(r.status_code))
    check("GET /docs 200", c.get("/docs").status_code == 200)

    # --- proteksi tanpa token ---
    check("GET /items tanpa token 401", c.get("/items").status_code == 401)
    check("GET /items token palsu 401", c.get("/items", headers={"Authorization": "Bearer palsu"}).status_code == 401)
    check("POST /items tanpa token 401", c.post("/items", json={}).status_code == 401)

    # --- login ---
    check("login password salah 401", c.post("/login", json={"username": "admin", "password": "x"}).status_code == 401)
    check("login user tak dikenal 401", c.post("/login", json={"username": "ghost", "password": "adm123"}).status_code == 401)
    r = c.post("/login", json={"username": "admin", "password": "adm123"})
    check("login admin/adm123 200", r.status_code == 200, r.text)
    token = r.json()["access_token"]
    H = {"Authorization": f"Bearer {token}"}

    r = c.get("/me", headers=H)
    check("GET /me 200 + username admin", r.status_code == 200 and r.json().get("username") == "admin", r.text)

    # --- READ semua ---
    r = c.get("/items", headers=H)
    check("GET /items 200", r.status_code == 200, r.text)
    total_awal = r.json()["total"]
    check("data seed ada", total_awal >= 3, str(total_awal))

    # --- READ by ID ---
    r = c.get("/items/1", headers=H)
    check("GET /items/1 200", r.status_code == 200, r.text)
    check("GET /items/999 404", c.get("/items/999", headers=H).status_code == 404)

    # --- CREATE ---
    baru = {
        "nama": "Dunk Low Retro",
        "merk": "Nike",
        "kategori": "Sneakers",
        "ukuran": "40",
        "harga": 1399000,
        "stok": 7,
        "deskripsi": "Panda colorway.",
    }
    r = c.post("/items", json=baru, headers=H)
    check("POST /items 201", r.status_code == 201, r.text)
    item_id = r.json()["id"]
    check("POST mengembalikan id", isinstance(item_id, int))
    check("POST harga negatif 422", c.post("/items", json={**baru, "harga": -1}, headers=H).status_code == 422)
    check("POST field wajib kurang 422", c.post("/items", json={"nama": "x"}, headers=H).status_code == 422)

    # cek total bertambah
    r = c.get("/items", headers=H)
    check("total bertambah jadi 4", r.json()["total"] == total_awal + 1, str(r.json()["total"]))

    # --- UPDATE partial ---
    r = c.put(f"/items/{item_id}", json={"stok": 3, "harga": 1299000}, headers=H)
    check("PUT partial 200", r.status_code == 200, r.text)
    d = r.json()["item"]
    check("stok jadi 3", d["stok"] == 3, str(d["stok"]))
    check("field lain tidak hilang", d["nama"] == "Dunk Low Retro", str(d["nama"]))
    check("PUT id tak ada 404", c.put("/items/999", json={"stok": 1}, headers=H).status_code == 404)
    check("PUT body kosong 400", c.put(f"/items/{item_id}", json={}, headers=H).status_code == 400)

    # --- DELETE ---
    check("DELETE 200", c.delete(f"/items/{item_id}", headers=H).status_code == 200)
    check("GET setelah delete 404", c.get(f"/items/{item_id}", headers=H).status_code == 404)
    check("DELETE ulang 404", c.delete(f"/items/{item_id}", headers=H).status_code == 404)

    # --- CORS preflight dari frontend ---
    r = c.options(
        "/items",
        headers={
            "Origin": "http://localhost:3000",
            "Access-Control-Request-Method": "GET",
            "Access-Control-Request-Headers": "authorization",
        },
    )
    check("preflight CORS localhost:3000 200", r.status_code == 200, str(r.status_code))
    check(
        "header allow-origin benar",
        r.headers.get("access-control-allow-origin") in ("http://localhost:3000", "*"),
        str(r.headers.get("access-control-allow-origin")),
    )

    lulus = sum(1 for _, ok, _ in results if ok)
    print(f"\n{lulus}/{len(results)} PASS")
    return 0 if lulus == len(results) else 1


if __name__ == "__main__":
    try:
        sys.exit(main())
    except httpx.ConnectError:
        print("Server belum jalan. Jalankan: uvicorn main:app --port 8000")
        sys.exit(2)
