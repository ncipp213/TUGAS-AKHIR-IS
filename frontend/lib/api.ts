/**
 * Client API Stock Barang KicksVault.
 *
 * Semua request ke backend FastAPI lewat sini supaya header
 * "Authorization: Bearer <token>" otomatis terpasang.
 */

const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000").replace(/\/$/, "");

export const TOKEN_KEY = "kicksvault_token";
export const USER_KEY = "kicksvault_user";
export const EXPIRES_KEY = "kicksvault_expires_at";

/** Error dari API: punya status HTTP + pesan siap tampil. */
export class ApiError extends Error {
  status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }

  /** true kalau token hilang / ditolak / kedaluwarsa. */
  get isUnauthorized() {
    return this.status === 401;
  }
}

export type Barang = {
  id: number;
  nama: string;
  merk: string;
  kategori: string;
  ukuran: string;
  harga: number;
  stok: number;
  deskripsi?: string | null;
  dibuat?: string;
  diubah?: string;
};

export type BarangInput = {
  nama: string;
  merk: string;
  kategori: string;
  ukuran: string;
  harga: number;
  stok: number;
  deskripsi?: string;
};

export type LoginResult = {
  access_token: string;
  token_type: string;
  expires_in: number;
  user: { username: string; role: string };
};

/* ------------------------------------------------------------------ */
/* Penyimpanan token                                                   */
/* ------------------------------------------------------------------ */

/** Token disimpan di localStorage + expiry supaya bisa auto-logout. */
export function getToken(): string | null {
  if (typeof window === "undefined") return null;
  return window.localStorage.getItem(TOKEN_KEY);
}

export function getStoredUser(): { username: string; role: string } | null {
  if (typeof window === "undefined") return null;
  const raw = window.localStorage.getItem(USER_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as { username: string; role: string };
  } catch {
    return null;
  }
}

/** Sisa waktu token dalam detik, atau 0 kalau sudah habis/tidak ada. */
export function tokenSecondsLeft(): number {
  if (typeof window === "undefined") return 0;
  const raw = window.localStorage.getItem(EXPIRES_KEY);
  if (!raw) return 0;
  const left = Math.floor((Number(raw) - Date.now()) / 1000);
  return Number.isFinite(left) && left > 0 ? left : 0;
}

export function saveSession(result: LoginResult) {
  window.localStorage.setItem(TOKEN_KEY, result.access_token);
  window.localStorage.setItem(USER_KEY, JSON.stringify(result.user));
  window.localStorage.setItem(EXPIRES_KEY, String(Date.now() + result.expires_in * 1000));
}

export function clearSession() {
  window.localStorage.removeItem(TOKEN_KEY);
  window.localStorage.removeItem(USER_KEY);
  window.localStorage.removeItem(EXPIRES_KEY);
}

/* ------------------------------------------------------------------ */
/* Request helper                                                      */
/* ------------------------------------------------------------------ */

/** Kode error khusus: kredensial salah saat login (bukan sesi habis). */
const LOGIN_GAGAL = 401;

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  /** default true: pasang header Authorization kalau token ada */
  auth?: boolean;
};

/** Inti semua request: fetch + header + parsing error yang rapi. */
async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, auth = true } = options;
  const headers: Record<string, string> = { Accept: "application/json" };

  if (body !== undefined) headers["Content-Type"] = "application/json";

  if (auth) {
    const token = getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
  }

  let res: Response;
  try {
    res = await fetch(`${API_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      cache: "no-store",
    });
  } catch {
    throw new ApiError(
      `Tidak bisa terhubung ke API ${API_URL}. Pastikan backend FastAPI sudah jalan (uvicorn main:app --port 8000).`,
      0,
    );
  }

  const text = await res.text();
  const data = text ? safeJson(text) : null;

  if (!res.ok) {
    throw new ApiError(
      describeError(data, res.status, auth && res.status === LOGIN_GAGAL),
      res.status,
    );
  }

  return data as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return text;
  }
}

/**
 * Ubah body error FastAPI jadi satu kalimat yang bisa dibaca user.
 * `sudahLogin` = request membawa token, jadi 401 berarti sesi habis
 * (kalau tanpa token, 401 berarti kredensial salah).
 */
function describeError(data: unknown, status: number, sudahLogin: boolean): string {
  if (status === 401 && sudahLogin) return "Sesi habis atau token tidak valid. Silakan login ulang.";

  if (data && typeof data === "object" && "detail" in data) {
    const detail = (data as { detail: unknown }).detail;

    if (typeof detail === "string") return detail;

    // FastAPI 422: array of { loc, msg }
    if (Array.isArray(detail)) {
      return detail
        .map((item) => {
          const field = Array.isArray(item?.loc) ? item.loc[item.loc.length - 1] : "";
          return field ? `${field}: ${item.msg}` : String(item?.msg ?? item);
        })
        .join(", ");
    }
  }

  if (typeof data === "string" && data.trim()) return data.slice(0, 300);
  return `Permintaan gagal (HTTP ${status}).`;
}

/* ------------------------------------------------------------------ */
/* Auth                                                                */
/* ------------------------------------------------------------------ */

/** Login, lalu simpan token + user + waktu kedaluwarsa. */
export async function login(username: string, password: string): Promise<LoginResult> {
  const result = await request<LoginResult>("/login", {
    method: "POST",
    body: { username, password },
    auth: false,
  });
  saveSession(result);
  return result;
}

export function logout() {
  clearSession();
}

/** Cek token masih diterima server (GET /me). */
export function me() {
  return request<{ username: string; role: string }>("/me");
}

/* ------------------------------------------------------------------ */
/* CRUD Stock Barang                                                   */
/* ------------------------------------------------------------------ */

export async function getItems(): Promise<Barang[]> {
  const data = await request<{ total: number; items: Barang[] }>("/items");
  return data.items;
}

export function getItem(id: number): Promise<Barang> {
  return request<Barang>(`/items/${id}`);
}

export async function createItem(input: BarangInput): Promise<Barang> {
  const data = await request<{ id: number; item: Barang }>("/items", {
    method: "POST",
    body: input,
  });
  return { ...data.item, id: data.id };
}

export async function updateItem(id: number, input: Partial<BarangInput>): Promise<Barang> {
  const data = await request<{ id: number; item: Barang }>(`/items/${id}`, {
    method: "PUT",
    body: input,
  });
  return { ...data.item, id: data.id };
}

export function deleteItem(id: number): Promise<{ message: string }> {
  return request<{ message: string }>(`/items/${id}`, { method: "DELETE" });
}

/* ------------------------------------------------------------------ */
/* Util                                                                */
/* ------------------------------------------------------------------ */

export function formatRupiah(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(value);
}

/** Format detik jadi "59:12" untuk hitung mundur sesi. */
export function formatCountdown(totalSeconds: number): string {
  const s = Math.max(0, totalSeconds);
  const m = Math.floor(s / 60);
  const rest = s % 60;
  return `${String(m).padStart(2, "0")}:${String(rest).padStart(2, "0")}`;
}

export { API_URL };
