"""Penyamaran identitas, token akun demo, dan alamat pengunjung."""

import base64
import hashlib
import hmac
import ipaddress
import json
import time

from app.config import pengaturan

MASA_AKUN_DETIK = 30 * 24 * 3600


def samarkan(jenis: str, nilai: str) -> str:
    """HMAC, supaya IP dan id pengunjung tidak bisa dibaca kembali dari database."""
    kunci = pengaturan().secret_key.encode()
    return hmac.new(kunci, f"{jenis}:{nilai}".encode(), hashlib.sha256).hexdigest()


def jaringan(alamat: str) -> str:
    """Alamat untuk batas per IP. Satu pelanggan IPv6 biasanya memegang satu blok /64."""
    try:
        ip = ipaddress.ip_address(alamat)
    except ValueError:
        return alamat
    if ip.version == 6:
        return str(ipaddress.ip_network((ip, 64), strict=False))
    return str(ip)


def buat_token_akun(akun: str) -> str:
    isi = json.dumps({"akun": akun, "sampai": int(time.time()) + MASA_AKUN_DETIK})
    badan = base64.urlsafe_b64encode(isi.encode()).decode()
    return f"{badan}.{samarkan('akun', badan)}"


def baca_token_akun(token: str) -> str | None:
    """Nama akun, atau None bila tokennya tidak sah atau sudah kedaluwarsa."""
    badan, _, tanda = token.partition(".")
    if not hmac.compare_digest(tanda.encode(), samarkan("akun", badan).encode()):
        return None
    isi = json.loads(base64.urlsafe_b64decode(badan))
    return isi["akun"] if isi["sampai"] > time.time() else None
