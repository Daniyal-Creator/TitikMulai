"""Masuk dengan akun demo. Semua fitur tetap bisa dipakai tanpa masuk."""

import secrets

from fastapi import APIRouter
from pydantic import BaseModel, Field

from app.api.galat import Tolak
from app.config import pengaturan
from app.keamanan import buat_token_akun

router = APIRouter(tags=["akun"])


class Masuk(BaseModel):
    email: str = Field(max_length=200)
    kata_sandi: str = Field(max_length=200)


class AkunMasuk(BaseModel):
    token: str
    nama: str


@router.post("/masuk")
def masuk(isian: Masuk) -> AkunMasuk:
    p = pengaturan()
    cocok = secrets.compare_digest(
        isian.email.strip().lower().encode(), p.demo_user.lower().encode()
    ) & secrets.compare_digest(isian.kata_sandi.encode(), p.demo_password.encode())
    if not (p.demo_user and p.demo_password and cocok):
        raise Tolak(401, "MASUK_SALAH", "Email atau kata sandi salah.")
    return AkunMasuk(token=buat_token_akun("demo"), nama="Akun demo")
