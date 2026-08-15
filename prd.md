# Product Requirements Document (PRD)
## AgriSense IoT — Web Dashboard Smart Farming

---

## 1. Latar Belakang & Tujuan

AgriSense IoT adalah sistem monitoring agriklimatologi yang mengintegrasikan sensor kelembapan tanah, suhu & kelembapan udara (BME/BMP280), dan kecepatan angin (anemometer), dengan catu daya mandiri panel surya. Perangkat keras (ESP32) mengirim data secara real-time ke cloud melalui MQTT/HTTP.

Saat ini alat IoT sudah berjalan di sisi hardware, namun **belum memiliki web frontend** untuk memvisualisasikan data, mengontrol irigasi, dan memberi peringatan dini kepada petani/peneliti. PRD ini mendefinisikan kebutuhan pembuatan web dashboard tersebut.

**Tujuan produk:**
- Menampilkan data sensor secara real-time dan historis.
- Memberi peringatan dini (early warning) saat kondisi lahan tidak normal (tanah terlalu kering, angin kencang).
- Memungkinkan kontrol irigasi (manual/otomatis) dari dashboard.
- Antarmuka sederhana, ramah pengguna, bisa dipakai petani maupun peneliti pertanian.

---

## 2. Target Pengguna

| Persona | Kebutuhan Utama |
|---|---|
| Petani lapangan | Info cepat: aman/tidak aman, perlu siram atau tidak, notifikasi sederhana |
| Peneliti/PPL pertanian | Data historis, grafik tren, ekspor data, kalibrasi & status perangkat |
| Admin sistem | Manajemen perangkat, threshold alert, akun pengguna |

---

## 3. Ruang Lingkup (Scope)

### In-scope (v1)
- Dashboard monitoring real-time (suhu, kelembapan udara, kelembapan tanah, kecepatan angin)
- Grafik historis kondisi lahan (24 jam / custom range)
- Kontrol irigasi (mode Auto/Manual + status relay)
- Sistem peringatan dini (early warning notifikasi)
- Status sistem (sensor online/offline, koneksi IoT, status baterai/panel surya)
- Halaman statistik/laporan
- Halaman pengaturan (threshold, akun, perangkat)
- Autentikasi login (admin/user)

### Out-of-scope (v1, next phase)
- Aplikasi mobile native
- Multi-lahan/multi-device dalam satu akun (bisa di v2)
- Prediksi cuaca berbasis AI/ML
- Integrasi pembayaran/e-commerce

---

## 4. Referensi Desain (dari mockup existing)

Berdasarkan mockup dashboard yang sudah dibuat, struktur navigasi sidebar:

1. **Beranda** — ringkasan/overview
2. **Monitoring Sensor** — data real-time semua sensor
3. **Irigasi** — kontrol & status irigasi
4. **Kontrol Perangkat** — kontrol relay/aktuator lain
5. **Statistik** — grafik & laporan historis
6. **Pengaturan** — threshold, akun, device

Warna tema: hijau (identik agrikultur), latar terang, gaya card-based dashboard.

---

## 5. Fitur & Requirement Detail

### 5.1 Halaman Login
- Form login (email/username + password)
- Validasi & pesan error
- (Opsional v1) Lupa password via email

### 5.2 Beranda / Overview Dashboard
**Komponen wajib:**
- 4 kartu ringkasan metrik utama:
  - Suhu Udara (°C) + status normal/tidak (badge)
  - Kelembapan Udara (%RH) + status
  - Kelembapan Tanah (%) + status (Basah/Normal/Kering)
  - Kecepatan Angin (m/s) + status
- Grafik kondisi lahan 24 jam (line chart multi-series: suhu, kelembapan tanah, kecepatan angin) dengan pilihan rentang waktu
- Panel **Status Sistem**: Sensor Online/Offline, IoT Connected/Disconnected (indikator warna)
- Panel **Kontrol Irigasi** ringkas: Mode (Auto/Manual), kelembapan tanah saat ini, rekomendasi sistem (misal "Tanah cukup basah, irigasi tidak diperlukan")

**Requirement fungsional:**
- Data auto-refresh (polling tiap 10–15 detik atau via WebSocket)
- Menampilkan timestamp update terakhir
- Jika data tidak update > threshold waktu tertentu → tampilkan status "Sensor Offline"

### 5.3 Monitoring Sensor
- Tabel/list detail seluruh sensor terpasang: nama sensor, nilai terkini, satuan, status, waktu update terakhir
- Grafik per-parameter (bisa expand/detail per sensor)
- Filter berdasarkan rentang waktu (1 jam / 24 jam / 7 hari / custom)
- Export data (CSV) — opsional v1

### 5.4 Irigasi
- Toggle Mode: **Auto** vs **Manual**
- Jika Manual: tombol ON/OFF pompa/relay irigasi
- Jika Auto: tampilkan threshold kelembapan tanah yang memicu irigasi otomatis (dapat diatur di Pengaturan)
- Riwayat aktivitas irigasi (kapan menyala, berapa lama, dipicu apa)
- Indikator status pompa saat ini (aktif/tidak aktif)

### 5.5 Kontrol Perangkat
- Daftar aktuator/relay lain yang terhubung ke sistem (jika ada, selain irigasi)
- Kontrol ON/OFF per perangkat
- Status koneksi tiap perangkat

### 5.6 Statistik
- Grafik tren historis (harian/mingguan/bulanan) untuk semua parameter
- Ringkasan statistik: rata-rata, minimum, maksimum per periode
- Perbandingan antar periode (opsional)
- Export laporan (PDF/CSV) — opsional v1

### 5.7 Pengaturan
- **Threshold Alert**: batas kekeringan tanah, batas kecepatan angin ekstrem, batas suhu
- **Notifikasi**: channel notifikasi (in-app / email / Telegram — sesuai spesifikasi produk yang pakai Telegram/Web)
- **Manajemen Perangkat**: nama device, lokasi, status kalibrasi
- **Manajemen Akun**: ubah profil, ubah password
- **Info Sistem**: status baterai, status panel surya, kekuatan sinyal (Wi-Fi/GSM)

### 5.8 Sistem Peringatan Dini (Early Warning)
- Notifikasi otomatis saat:
  - Kelembapan tanah di bawah ambang batas (terlalu kering)
  - Kecepatan angin melebihi ambang aman
  - Suhu ekstrem
  - Sensor/device offline terlalu lama
- Tampil sebagai: badge/alert di dashboard + (opsional) push notification/Telegram bot
- Log riwayat notifikasi/alert

---

## 6. Data & Integrasi

### Sumber data
- Data sensor dikirim dari ESP32 via **MQTT/HTTP** ke cloud/backend
- Frontend mengambil data dari backend API (REST) dan/atau WebSocket untuk real-time update

### Contoh struktur data yang dibutuhkan frontend (per reading)
```json
{
  "device_id": "AGS-001",
  "timestamp": "2026-08-15T10:30:00Z",
  "suhu_udara": 32.9,
  "kelembapan_udara": 53,
  "kelembapan_tanah": 83,
  "kecepatan_angin": 6.4,
  "status_pompa": "off",
  "mode_irigasi": "auto",
  "battery_status": "normal",
  "sensor_online": true
}
```

### Kebutuhan API (asumsi backend sudah/akan tersedia)
| Endpoint | Fungsi |
|---|---|
| `GET /api/sensor/latest` | Data terkini semua parameter |
| `GET /api/sensor/history?range=` | Data historis untuk grafik |
| `POST /api/irigasi/mode` | Ubah mode Auto/Manual |
| `POST /api/irigasi/control` | ON/OFF pompa manual |
| `GET /api/status` | Status sistem (online/offline, baterai) |
| `GET/POST /api/settings/threshold` | Baca/ubah threshold alert |
| `GET /api/alerts` | Riwayat notifikasi/alert |

> Catatan: Jika backend belum ada, frontend v1 bisa dibangun dengan **mock data / dummy API** dulu agar UI bisa langsung dikembangkan di Antigravity, lalu diintegrasikan ke backend asli belakangan.

---

## 7. Non-Functional Requirements

- **Responsive**: layak dibuka di desktop & mobile (petani sering akses via HP)
- **Real-time feel**: update data tanpa perlu refresh manual (polling/WebSocket)
- **Performance**: loading dashboard < 2 detik pada koneksi normal
- **Reliability**: tetap menampilkan data terakhir yang diketahui saat device offline, dengan indikator jelas "data lama / stale"
- **Aksesibilitas**: kontras warna cukup, ukuran font terbaca jelas untuk pengguna lapangan
- **Keamanan**: autentikasi wajib untuk kontrol perangkat (irigasi/relay)

---

## 8. Tech Notes (untuk dikembangkan di Antigravity)

- **Frontend framework**: bebas (React/Next.js direkomendasikan untuk dashboard real-time dengan banyak komponen chart)
- **Chart library**: Recharts / Chart.js untuk grafik garis multi-parameter
- **Styling**: tema hijau agrikultur, card-based layout, mirip mockup existing
- **State/data fetching**: gunakan polling interval atau WebSocket untuk data real-time
- **Struktur halaman/route**:
  - `/login`
  - `/` (Beranda)
  - `/monitoring`
  - `/irigasi`
  - `/kontrol-perangkat`
  - `/statistik`
  - `/pengaturan`

---

## 9. Metrik Keberhasilan

- Dashboard menampilkan data real-time dengan latensi < 20 detik (selaras dengan spesifikasi hardware: update tiap 10 detik)
- Notifikasi early warning terkirim otomatis saat threshold terlampaui
- Petani/pengguna dapat mengontrol irigasi dari web tanpa perlu ke lokasi fisik alat

---

## 10. Roadmap Singkat

| Fase | Fokus |
|---|---|
| v1 (MVP) | Login, Beranda, Monitoring, Irigasi manual/auto, Alert dasar |
| v2 | Statistik lanjutan, export data, multi-device, notifikasi Telegram |
| v3 | Prediksi/analitik lanjutan, multi-lahan, role-based access |
