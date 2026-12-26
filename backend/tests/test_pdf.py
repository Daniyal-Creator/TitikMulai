"""PDF sungguhan. Dilewati di Windows, karena WeasyPrint butuh Pango."""

import pytest

from app.laporan.pdf import jadi_pdf


def test_pdf_sungguhan() -> None:
    try:
        import weasyprint  # noqa: F401
    except OSError:
        pytest.skip("Pustaka sistem WeasyPrint tidak tersedia")
    assert jadi_pdf("<html lang='id'><title>Uji</title><p>62/100</p></html>").startswith(b"%PDF-")


def test_pdf_tidak_mengambil_berkas_luar(caplog: pytest.LogCaptureFixture) -> None:
    try:
        import weasyprint  # noqa: F401
    except OSError:
        pytest.skip("Pustaka sistem WeasyPrint tidak tersedia")
    jadi_pdf("<img src='file:///etc/passwd'><img src='http://169.254.169.254/'>")
    assert caplog.text.count("Failed to load image") == 2
