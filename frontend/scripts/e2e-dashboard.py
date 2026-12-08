"""E2E dashboard KicksVault (Playwright) -> laporan PASS/FAIL.

Prasyarat: backend :8000 dan frontend :3000 sudah jalan.
"""

import json
import time
import urllib.request

from playwright.sync_api import sync_playwright

FE = "http://localhost:3000"
BE = "http://127.0.0.1:8000"

results: list[tuple[str, bool, str]] = []


def check(label, cond, info=""):
    results.append((label, bool(cond), info))
    print(("PASS  " if cond else "FAIL  ") + label + (f"   [{info}]" if info and not cond else ""))


def toast(pg, kata, timeout=20000):
    """Tunggu toast [role=status] berisi kata tertentu."""
    deadline = time.time() + timeout / 1000
    while time.time() < deadline:
        el = pg.query_selector("[role='status']")
        if el and kata in el.inner_text():
            return
        pg.wait_for_timeout(200)
    raise AssertionError(f"toast '{kata}' tidak muncul. Isi sekarang: {[e.inner_text() for e in pg.query_selector_all('[role=status]')]}")


def api(path, token):
    req = urllib.request.Request(BE + path, headers={"Authorization": "Bearer " + token})
    return json.loads(urllib.request.urlopen(req).read())


def main():
    with sync_playwright() as p:
        br = p.chromium.launch(channel="chrome", headless=True)
        pg = br.new_page(viewport={"width": 1440, "height": 1000})
        errs = []
        pg.on("console", lambda m: errs.append(m.text) if m.type == "error" else None)
        pg.on("pageerror", lambda e: errs.append(str(e)))

        # 1. halaman login
        pg.goto(FE + "/")
        pg.wait_for_selector("text=Masuk ke dashboard", timeout=30000)
        check("halaman login tampil", pg.query_selector("input[autocomplete='username']") is not None)

        # 2. password salah
        pg.fill("input[autocomplete='current-password']", "salah")
        pg.click("form button[type='submit']")
        pg.wait_for_selector("form [role='alert']", timeout=15000)
        txt = pg.inner_text("form [role='alert']")
        check("password salah -> pesan error jelas", "salah" in txt.lower(), txt)

        # 3. login benar
        pg.fill("input[autocomplete='current-password']", "adm123")
        pg.click("form button[type='submit']")
        pg.wait_for_url("**/dashboard", timeout=20000)
        pg.wait_for_selector("text=Stok Barang", timeout=20000)
        check("redirect ke /dashboard setelah login", pg.url.endswith("/dashboard"))

        tok = pg.evaluate("localStorage.getItem('kicksvault_token')")
        check("token JWT tersimpan di localStorage", bool(tok) and tok.count(".") == 2, str(tok)[:20])
        check("waktu kedaluwarsa tersimpan", pg.evaluate("!!localStorage.getItem('kicksvault_expires_at')"))

        pg.wait_for_selector("text=API terhubung", timeout=20000)
        pg.wait_for_selector("aside form button[type='submit']", timeout=20000)
        # form harus dalam mode tambah: tabel kadang belum selesai dirender,
        # jadi tunggu tombol "+ Barang baru" tidak ada / tombol submit berlabel POST
        pg.wait_for_function(
            "() => { const b = document.querySelector(\"aside form button[type='submit']\");"
            " return b && b.innerText.includes('POST'); }",
            timeout=20000,
        )
        rows = pg.query_selector_all("table tbody tr")
        check("tabel memuat data dari server", len(rows) >= 3, str(len(rows)))

        # 4. GET by id via klik baris
        rows[0].click()
        pg.wait_for_timeout(500)
        pre = pg.query_selector("pre")
        body = pre.inner_text() if pre else ""
        check("preview JSON item terpilih (GET by ID)", '"id"' in body and '"nama"' in body, body[:80])

        # 5. POST (kembali ke mode tambah dulu)
        pg.click("aside form button:has-text('+ Barang baru')")
        nama = f"E2E-{int(time.time()) % 100000}"
        pg.fill("input[placeholder=\"Nike Air Force 1 '07\"]", nama)
        pg.fill("input[placeholder='Nike']", "Nike")
        pg.fill("input[placeholder='42']", "44")
        pg.fill("input[placeholder='Sneakers']", "Sneakers")
        pg.fill("input[placeholder='1500000']", "2500000")
        pg.fill("input[placeholder='10']", "6")
        pg.click("aside form button[type='submit']")
        toast(pg, "berhasil ditambahkan")
        pg.wait_for_timeout(500)
        ada = any(nama in r.inner_text() for r in pg.query_selector_all("table tbody tr"))
        check("POST: barang baru muncul di tabel", ada)
        data = api("/items", tok)
        it = [x for x in data["items"] if x["nama"] == nama]
        check("POST: tersimpan di backend", len(it) == 1)
        new_id = it[0]["id"] if it else None

        # 6. PUT
        baris = [r for r in pg.query_selector_all("table tbody tr") if nama in r.inner_text()][0]
        baris.click()
        pg.wait_for_timeout(500)
        pg.fill("input[placeholder='1500000']", "1999000")
        pg.fill("input[placeholder='10']", "2")
        pg.click("aside form button[type='submit']")
        toast(pg, "berhasil diperbarui")
        pg.wait_for_timeout(500)
        tgt = [r for r in pg.query_selector_all("table tbody tr") if nama in r.inner_text()][0].inner_text()
        check("PUT: tabel menampilkan harga baru", "1.999.000" in tgt, tgt.replace("\n", " | ")[:120])
        after = [x for x in api("/items", tok)["items"] if x["id"] == new_id]
        check(
            "PUT: backend menyimpan harga & stok baru",
            bool(after) and after[0]["harga"] == 1999000 and after[0]["stok"] == 2,
            str(after)[:120],
        )

        # 7. validasi klien
        pg.fill("input[placeholder=\"Nike Air Force 1 '07\"]", "")
        pg.click("aside form button[type='submit']")
        pg.wait_for_timeout(400)
        t = pg.inner_text("[role='status']")
        check("validasi: nama kosong ditolak di klien", "wajib" in t.lower(), t)
        pg.click("aside form button:has-text('+ Barang baru')")

        # 8. DELETE
        baris = [r for r in pg.query_selector_all("table tbody tr") if nama in r.inner_text()][0]
        baris.query_selector("button:has-text('Hapus')").click()
        pg.wait_for_selector("[role='alertdialog']", timeout=10000)
        pg.click("[role='alertdialog'] button:has-text('Ya, hapus')")
        toast(pg, "berhasil dihapus")
        pg.wait_for_timeout(500)
        check(
            "DELETE: barang hilang dari tabel",
            not any(nama in r.inner_text() for r in pg.query_selector_all("table tbody tr")),
        )
        check(
            "DELETE: hilang dari backend",
            all(x["id"] != new_id for x in api("/items", tok)["items"]),
        )

        # 9. logout
        pg.click("header button:has-text('Keluar')")
        pg.wait_for_url(FE + "/", timeout=15000)
        check("logout kembali ke halaman login", pg.url.rstrip("/") == FE)
        check("token dibersihkan setelah logout", pg.evaluate("localStorage.getItem('kicksvault_token')") is None)

        # 10. token palsu -> auto logout
        pg.evaluate(
            "localStorage.setItem('kicksvault_token','abc.def.ghi');"
            "localStorage.setItem('kicksvault_user','{\"username\":\"admin\",\"role\":\"admin\"}');"
            "localStorage.setItem('kicksvault_expires_at', String(Date.now()+3600000));"
        )
        pg.goto(FE + "/dashboard")
        pg.wait_for_url(FE + "/", timeout=20000)
        check("token tidak valid -> auto balik ke login", pg.url.rstrip("/") == FE)

        # 401 memang diharapkan di skenario password salah & token palsu
        fatal = [e for e in errs if "favicon" not in e and "401" not in e]
        check("tidak ada error console fatal", len(fatal) == 0, str(fatal[:2]))

        # screenshot bukti
        pg.goto(FE + "/")
        pg.wait_for_selector("text=Masuk ke dashboard")
        pg.screenshot(path=r"C:/Users/Mada/Documents/kicksvault-login.png")

        # login lagi buat screenshot dashboard
        pg.fill("input[autocomplete='current-password']", "adm123")
        pg.click("form button[type='submit']")
        pg.wait_for_selector("text=API terhubung", timeout=20000)
        pg.wait_for_timeout(800)
        pg.screenshot(path=r"C:/Users/Mada/Documents/kicksvault-dashboard.png")

        br.close()

    ok = sum(1 for _, c, _ in results if c)
    print(f"\n{ok}/{len(results)} PASS")
    return 0 if ok == len(results) else 1


if __name__ == "__main__":
    raise SystemExit(main())
