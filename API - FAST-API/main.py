"""
Stock Barang KicksVault - API
FastAPI + JWT Authentication + CRUD

Jalankan: uvicorn main:app --reload --port 8000
Dokumentasi interaktif: http://127.0.0.1:8000/docs
"""

import os
import secrets
from datetime import datetime, timedelta, timezone
from typing import Optional

import bcrypt
from fastapi import Depends, FastAPI, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from pydantic import BaseModel, Field

try:
    from dotenv import load_dotenv

    load_dotenv()
except ImportError:  # python-dotenv opsional
    pass


# Konfigurasi

# Diambil dari .env. Kalau kosong, pakai key acak (token lama hangus tiap restart).
SECRET_KEY = os.getenv("SECRET_KEY") or secrets.token_urlsafe(48)
if not os.getenv("SECRET_KEY"):
    print("[PERINGATAN] SECRET_KEY belum di-set di .env, memakai key acak sementara.")

ALGORITHM = os.getenv("JWT_ALGORITHM", "HS256")
ACCESS_TOKEN_EXPIRE_MINUTES = int(os.getenv("ACCESS_TOKEN_EXPIRE_MINUTES", "60"))

# Origin frontend yang diizinkan, bisa diganti lewat .env (pisah koma)
# contoh: CORS_ALLOWED_ORIGINS=http://localhost:3000,http://127.0.0.1:3000
_default_origins = ["http://localhost:3000", "http://127.0.0.1:3000"]
_env_origins = os.getenv("CORS_ALLOWED_ORIGINS", "")
ALLOWED_ORIGINS = [o.strip() for o in _env_origins.split(",") if o.strip()] or _default_origins


# App

app = FastAPI(
    title="Stock Barang KicksVault API",
    description="API manajemen stok barang KicksVault. Semua endpoint /items wajib JWT Bearer token.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# auto_error=False agar request tanpa token dibalas 401, bukan 403 bawaan HTTPBearer
security = HTTPBearer(auto_error=False)


# Model


class Barang(BaseModel):
    """Satu barang di inventaris KicksVault."""

    nama: str = Field(..., min_length=1, max_length=120, description="Nama / model, misal 'Nike Air Force 1'")
    merk: str = Field(..., min_length=1, max_length=80, description="Merk, misal 'Nike'")
    kategori: str = Field(..., min_length=1, max_length=80, description="Kategori, misal 'Sneakers'")
    ukuran: str = Field(..., min_length=1, max_length=20, description="Ukuran, misal '42' atau 'All Size'")
    harga: float = Field(..., ge=0, description="Harga satuan (Rupiah)")
    stok: int = Field(..., ge=0, description="Jumlah stok tersedia")
    deskripsi: Optional[str] = Field(None, max_length=500, description="Deskripsi tambahan (opsional)")


class BarangUpdate(BaseModel):
    """Update parsial: kirim field yang mau diubah saja."""

    nama: Optional[str] = Field(None, min_length=1, max_length=120)
    merk: Optional[str] = Field(None, min_length=1, max_length=80)
    kategori: Optional[str] = Field(None, min_length=1, max_length=80)
    ukuran: Optional[str] = Field(None, min_length=1, max_length=20)
    harga: Optional[float] = Field(None, ge=0)
    stok: Optional[int] = Field(None, ge=0)
    deskripsi: Optional[str] = Field(None, max_length=500)


class LoginRequest(BaseModel):
    username: str
    password: str

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: dict


# Database sementara (disimpan di memori)

# Password admin: adm123 (bcrypt cost 12)
users_db: dict[str, dict] = {
    "admin": {
        "username": "admin",
        "hashed_password": "$2b$12$2byd4DFr4dAgQ7IyJAC7Kug2iivbptg0ZoAaGd27CdyrBNCsicY6u",
        "role": "admin",
    }
}

items_db: dict[int, dict] = {}
_id_counter = {"next": 1}

# Data awal supaya dashboard tidak kosong
_now = datetime.now(timezone.utc).isoformat()
for _seed in [
    {"nama": "Air Force 1 '07", "merk": "Nike", "kategori": "Sneakers", "ukuran": "42",
     "harga": 1549000, "stok": 12, "deskripsi": "Sepatu putih klasik, full leather upper."},
    {"nama": "Samba OG", "merk": "Adidas", "kategori": "Sneakers", "ukuran": "41",
     "harga": 2199000, "stok": 5, "deskripsi": "Silhouette ikonik dari arsip Adidas 1950-an."},
    {"nama": "Gel-Kayano 14", "merk": "Asics", "kategori": "Running", "ukuran": "43",
     "harga": 1799000, "stok": 8, "deskripsi": "Running shoe retro dengan GEL cushioning."},
]:
    items_db[_id_counter["next"]] = {**_seed, "dibuat": _now, "diubah": _now}
    _id_counter["next"] += 1


# Helper JWT


def verify_password(plain_password: str, hashed_password: str) -> bool:
    try:
        return bcrypt.checkpw(plain_password.encode("utf-8"), hashed_password.encode("utf-8"))
    except Exception:
        return False


def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    now = datetime.now(timezone.utc)
    to_encode.update({
        "exp": now + (expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)),
        "iat": now,
    })
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def _credentials_exception(detail: str = "Token tidak valid atau telah kedaluwarsa.") -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_401_UNAUTHORIZED,
        detail=detail,
        headers={"WWW-Authenticate": "Bearer"},
    )


def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security),
) -> dict:
    """Dependency: wajib header 'Authorization: Bearer <token>'."""
    if credentials is None:
        raise _credentials_exception("Header Authorization Bearer tidak ditemukan.")

    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        username = payload.get("sub")
        role = payload.get("role")
        if not username or not role:
            raise _credentials_exception()
    except JWTError:
        raise _credentials_exception()

    user = users_db.get(username)
    if user is None:
        raise _credentials_exception()
    return user


# Endpoint auth


@app.post("/login", summary="Login JWT", response_model=TokenResponse, tags=["Auth"])
async def login(request: LoginRequest):
    """Login dengan kredensial FastAPI, dapat JWT bearer token."""
    user = users_db.get(request.username)
    if user is None or not verify_password(request.password, user["hashed_password"]):
        raise HTTPException(status_code=401, detail="Username atau password salah")

    access_token = create_access_token({"sub": user["username"], "role": user["role"]})
    return {
        "access_token": access_token,
        "token_type": "bearer",
        "expires_in": ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        "user": {"username": user["username"], "role": user["role"]},
    }


@app.get("/me", summary="User yang sedang login", tags=["Auth"])
async def get_me(current_user: dict = Depends(get_current_user)):
    """Cek user yang sedang login dari token."""
    return {"username": current_user["username"], "role": current_user["role"]}


# Endpoint CRUD stok barang (semua wajib JWT)


@app.get("/items", summary="GET semua barang", tags=["Stock Barang"])
async def list_items(current_user: dict = Depends(get_current_user)):
    """GET semua barang."""
    result = [{"id": _id, **data} for _id, data in items_db.items()]
    return {"total": len(result), "items": result}


@app.get("/items/{item_id}", summary="GET barang by ID", tags=["Stock Barang"])
async def read_item(item_id: int, current_user: dict = Depends(get_current_user)):
    """GET satu barang berdasarkan ID."""
    if item_id not in items_db:
        raise HTTPException(status_code=404, detail=f"Barang dengan id {item_id} tidak ditemukan")
    return {"id": item_id, **items_db[item_id]}


@app.post("/items", summary="POST tambah barang", status_code=status.HTTP_201_CREATED, tags=["Stock Barang"])
async def create_item(item: Barang, current_user: dict = Depends(get_current_user)):
    """POST tambah barang baru."""
    item_id = _id_counter["next"]
    now = datetime.now(timezone.utc).isoformat()
    data = {**item.model_dump(), "dibuat": now, "diubah": now}
    items_db[item_id] = data
    _id_counter["next"] += 1
    return {
        "message": f"Barang berhasil ditambahkan oleh {current_user['username']}",
        "id": item_id,
        "item": data,
    }


@app.put("/items/{item_id}", summary="PUT perbarui barang", tags=["Stock Barang"])
async def update_item(
    item_id: int,
    item: BarangUpdate,
    current_user: dict = Depends(get_current_user),
):
    """PUT perbarui barang (partial update, kirim field yang berubah saja)."""
    if item_id not in items_db:
        raise HTTPException(status_code=404, detail=f"Barang dengan id {item_id} tidak ditemukan")

    changes = item.model_dump(exclude_unset=True, exclude_none=True)
    if not changes:
        raise HTTPException(status_code=400, detail="Tidak ada field yang diubah")

    items_db[item_id].update(changes)
    items_db[item_id]["diubah"] = datetime.now(timezone.utc).isoformat()
    return {
        "message": f"Barang berhasil diperbarui oleh {current_user['username']}",
        "id": item_id,
        "item": items_db[item_id],
    }


@app.delete("/items/{item_id}", summary="DELETE hapus barang", tags=["Stock Barang"])
async def delete_item(item_id: int, current_user: dict = Depends(get_current_user)):
    """DELETE hapus barang berdasarkan ID."""
    if item_id not in items_db:
        raise HTTPException(status_code=404, detail=f"Barang dengan id {item_id} tidak ditemukan")
    deleted = items_db.pop(item_id)
    return {"message": f"Barang berhasil dihapus oleh {current_user['username']}", "deleted_item": deleted}


# Root


@app.get("/", summary="Info API", tags=["Info"])
async def root():
    return {
        "message": "Stock Barang KicksVault API is running",
        "authentication": "JWT Bearer",
        "docs": "/docs",
    }