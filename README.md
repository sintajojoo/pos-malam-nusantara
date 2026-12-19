# ✉ POS MALAM NUSANTARA

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261219-1200.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![rank](https://make.fun/badge/best-flight-game-20261219-1200/sintajojoo/pos-malam-nusantara/rank.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)
[![reward](https://make.fun/badge/best-flight-game-20261219-1200/sintajojoo/pos-malam-nusantara/reward.svg)](https://make.fun/bounty/best-flight-game-20261219-1200)

Pesawat pos kecil terbang malam antar pulau Indonesia. Antar paket ke **Lombok** dan **Flores** — jatuhkan ke ring emas di atas pulaunya — lalu **mendarat di Timor sebelum fajar**. Satu frame chase-view padat: pesawat besar miring di tengah, laut berkilau, gunung berapi, lampu kota pesisir, sel badai berkilat, runway bercahaya di depan, dan instrumen kokpit raksasa (altitude, speed, heading, fuel, hull, kargo, skor, hitung mundur fajar, peta rute).

## Cara main

| Kontrol | Aksi |
|---|---|
| ↑ / ↓ atau W / S | Naik / turun (pitch) |
| ← / → atau A / D | Bank & belok (heading berubah) |
| Shift | Boost (boros fuel) |
| Mouse | Kemudi halus |
| Klik / Spasi | Jatuhkan paket saat di atas ring emas |
| M / P | Suara on-off / jeda |
| Enter | Mulai / terbang lagi |

- ⛈ Sel badai menghantam hull di bawah 1.950 m — naik atau menghindar. Puncak gunung berapi juga solid.
- ⛽ Ambil fuel canister melayang (+34 fuel, +150 skor). Tiap paket terkirim: +1.000 skor, +16 fuel.
- 🛬 Leg terakhir: mendarat di Timor dengan altitude < 340 m dan speed < 240 km/h.
- Kalah bila hull habis, fuel habis, atau fajar tiba (90 detik). Menang dapat bonus waktu, fuel, dan hull tersisa.

## Teknis

Canvas 2D murni, tanpa aset eksternal dan tanpa network — semua digambar kode, suara WebAudio oscillator. Struktur: `game/src/main.js` (state & misi), `world.js` (kepulauan, badai, proyeksi chase-view), `plane.js` (fisika & gambar pesawat), `hud.js` (instrumen), `audio.js`, `shots.js` (mode screenshot deterministik `?shot=cover|title|win|lose`).

Jalankan lokal: `python3 -m http.server -d game 8000` lalu buka `http://localhost:8000`.
