"""Mengubah HTML menjadi PDF."""


def jadi_pdf(html: str) -> bytes:
    # Diimpor di sini karena pustaka sistemnya tidak tersedia di Windows.
    from weasyprint import HTML
    from weasyprint.urls import URLFetcher

    # Laporan tidak memakai berkas luar, jadi semua protokol ditutup.
    hasil: bytes = HTML(string=html, url_fetcher=URLFetcher(allowed_protocols=())).write_pdf()
    return hasil
