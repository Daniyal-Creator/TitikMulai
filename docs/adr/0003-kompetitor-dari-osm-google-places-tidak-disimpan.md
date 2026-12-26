---
status: superseded by ADR-0005
---

# Basis kompetitor dari OSM, Google Places tidak disimpan

Kompetitor disimpan di database dari OpenStreetMap (boleh disimpan dengan atribusi ODbL). Google Places hanya dipanggil langsung saat analisis untuk melengkapi data dan tidak disimpan permanen, karena ketentuan Google Maps Platform pada umumnya hanya mengizinkan `place_id` disimpan jangka panjang. Data ulasan untuk uji validasi diambil sekali, lalu yang dicatat di proposal hanya hasil agregatnya. Akibatnya, analisis tetap jalan dengan data OSM saja kalau kuota Google habis.
