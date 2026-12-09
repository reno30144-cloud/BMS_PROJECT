# BEMS Polresta Bandar Lampung — Flutter Mobile

Versi mobile Flutter dari **Bank Emergency Monitoring System (BEMS) Polresta Bandar Lampung** dengan tampilan dan fungsi yang sama persis dengan versi web Next.js.

## Fitur Utama
- **System Boot Splash** (`SystemBootSplash`): Animasi radar sweep & progres inisialisasi 4 tahap.
- **Login & RBAC** (`LoginPage`): Otentikasi Supabase Auth + fallback akun seed (`Admin SPKT` & 8 `Polsek`), transisi *Otorisasi Komando* dengan progress bar.
- **Ruang Pantau**:
  - Perimeter strobe merah fullscreen & audio sirine Polisi (`Wail` / `Yelp`) saat ada status `TRIGGERED`.
  - Tactical Callout HUD (Jarak tempuh, ETA, tombol telepon darurat, GPS Google Maps, SOP, Tangani & Reset).
  - 4 Kartu Statistik (`Total Bank`, `Standby`, `Bahaya`, `Offline`) + Pencarian + Filter chips + Tombol `+ Bank`.
  - Kartu Bank (`BankCard`) lengkap dengan Edit, Hapus (khusus `admin`), `Tes Tombol`, telemetry `Ping`, `RSSI`, `Battery`.
- **Peta GIS Radar**:
  - Peta interaktif Google Maps (`Standar`, `Satelit`, `Medan`, `Lalu Lintas`) & `Dark` (Esri Dark Canvas).
  - Layer GeoJSON batas kecamatan Kota Bandar Lampung (`assets/data/bandarlampung.json`).
  - Marker Mako Polresta HQ, Simpul Server Polsek, dan Bank Mitra (berdenyut merah saat bahaya).
  - Garis rute darurat otomatis + Panel Floating Rute Respon Cepat Polisi.
- **Direktori Bank Mitra**, **Server Polsek** (CRUD lengkap + RBAC), dan **Log Insiden & Audit** (dengan bersihkan log khusus `admin`).
- **Simulator IoT (ESP32)**, **Modal Peringatan Darurat (SOP)**, **Modal Reset Insiden**, **Modal Profil & Tentang Sistem**.

## Menjalankan Aplikasi

1. Pastikan Flutter SDK sudah terpasang (`flutter --version`).
2. Masuk ke direktori proyek Flutter:
   ```bash
   cd bems_mobile
   flutter create . --platforms=android,ios
   flutter pub get
   flutter run
   ```

## Konfigurasi Server API (Opsional)
Secara default aplikasi terhubung langsung ke **Supabase** (`https://ilzxhtuuvofrwsnzvfhp.supabase.co`) menggunakan WebSocket Realtime + polling 1.5 detik + fallback demo lokal. Jika ingin mengarahkan ke backend Next.js API (`/api/v1/*`), atur `apiBaseUrl` pada `lib/core/config/app_config.dart` (misalnya `http://10.0.2.2:3000` untuk emulator Android).
