# Gradsun Platform Roadmap & Improvement Backlog (TODO)

Dokumen ini merangkum roadmap teknis dan operasional untuk platform reservasi fotografi wisuda on-call **Gradsun** menuju **v1.0.0 (Production Release)**.

## Prinsip Utama Arsitektur: 100% Free-Tier & Zero Storage Bloat

1. **Infrastruktur Gratis (Zero-Cost Bootstrap):**
   - Web Hosting: Vercel (Hobby Tier).
   - Database: Supabase PostgreSQL (Free Tier Serverless).
   - Penyimpanan Foto Sesi Klien: **Google Drive Eksternal** (kapasitas besar gratis/workspace studio, tanpa membebani storage Supabase).
2. **Komunikasi & Notifikasi Efisien:**
   - **Notifikasi Admin Booking Baru:** **Telegram Bot API** (100% gratis, tanpa biaya langganan, tanpa risiko suspend/banned).
   - **Komunikasi Klien & Konfirmasi Pembayaran:** **WhatsApp Direct URL** (`wa.me/...`) manual (tanpa gateway berbayar pihak ketiga).
   - **Zero Upload Form di Web:** Tidak ada form upload bukti transfer di web (klien mengirim bukti transfer langsung ke chat WhatsApp admin; admin cukup klik verifikasi di dashboard).

---

## Ringkasan Status & Rencana Rilis Menuju v1.0.0

| Milestone  | Target Fitur Utama                                   | Strategi Teknis                                                                                                                                           | Status     |
| :--------- | :--------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------- |
| **v0.6.0** | **Core Booking, Slot Availability, CMS & Editorial** | Dynamic slot locks, Terms consent dialog, `/contact`, `/terms`, CMS toggles, real Prisma data                                                             | ✅ Selesai |
| **v0.7.0** | **Payment Verification & Telegram Proof Relay**      | Upload bukti transfer di web di-relay langsung ke Telegram admin (Zero Storage & Zero CPU bloat), tombol `[Confirm Payment]` di Admin, polish invoice PDF | ⏳ Next    |
| **v0.8.0** | **Google Drive Integration & Penyerahan Foto**       | Input link GDrive di admin pesanan, tombol GDrive di `/track-order`, 1-klik share link ke WA klien                                                        | ⏳ Planned |
| **v0.9.0** | **Telegram Bot Alert & Blackout Dates UI**           | Bot Telegram kirim notifikasi instan ke HP admin saat ada booking baru; Kalender hari libur di CMS                                                        | ⏳ Planned |
| **v1.0.0** | **Official Production Launch**                       | Custom domain, zero mock, verifikasi alur operasional live                                                                                                | 🎯 Target  |

---

## Rincian Spesifikasi Teknis

### Milestone v0.7.0 — Payment Verification & Zero-Storage Telegram Proof Relay

- **Konteks & Keputusan Desain:**
  - **Zero-Storage Cloud Architecture:** Bukti transfer klien **TIDAK DISIMPAN** ke Supabase database maupun Supabase Storage agar hemat kuota 0 Rupiah (0 MB server storage bloat).
  - **Telegram Relay Mechanism:** Server Action Next.js menerima file gambar (dibatasi max 4 MB di frontend), menampung buffer di RAM sementara (< 1 detik, I/O-bound murni dengan dampak CPU Vercel mendekati 0%), lalu langsung mem-forward via `POST https://api.telegram.org/bot<TOKEN>/sendPhoto` ke Grup Telegram Admin Gradsun.
  - **Instant Visual Alert di HP Admin:** Grup Telegram admin langsung menerima foto struk fisik/m-banking lengkap dengan caption Nama Klien, Kode Booking, Paket, Tanggal Sesi, Nominal DP, dan tautan langsung ke dashboard admin.
  - **Dual Action (Web Upload + Fallback WhatsApp):** Klien bisa upload langsung di web atau memilih kirim manual via tombol chat WhatsApp.
- **Daftar Pekerjaan:**
  - [ ] Sediakan form upload foto struk bukti bayar di `/invoice/[code]` dan modal konfirmasi pemesanan (dengan validasi frontend maksimal 4 MB).
  - [ ] Implementasikan utilitas Server Action `sendPaymentProofToTelegramAction` menggunakan native `fetch` (zero library bloat) yang mem-forward foto langsung ke Bot Telegram Admin.
  - [ ] Sediakan tombol alternatif terstruktur **[Kirim Bukti Pembayaran via WhatsApp]**.
  - [ ] Tombol tindakan cepat di `/admin/bookings` (Tabel 1): Admin klik `[Verifikasi Pembayaran]` / `[Terima DP]` yang langsung mengubah status transaksi ke `CONFIRMED`.
  - [ ] Polish tampilan cetak/download Invoice digital agar rapi dalam format PDF standar saat dicetak klien/admin.

---

### Milestone v0.8.0 — Google Drive Delivery via Track Order & WhatsApp

- **Konteks & Keputusan Desain:**
  - File foto mentah (_RAW/High-Res_) berukuran gigabytes per sesi, tidak memungkinkan disimpan di serverless storage.
  - Alur penyerahan: Fotografer/admin mengunggah hasil jepretan ke Google Drive studio Gradsun.
  - Menempelkan (_paste_) tautan folder Google Drive tersebut ke dalam pesanan di dashboard admin.
  - Klien dapat mengakses tautan GDrive langsung melalui halaman pelacakan pesanan (`/track-order`) atau menerima link via WhatsApp.
- **Daftar Pekerjaan:**
  - [ ] Tambahkan kolom `gdriveUrl` (opsional) pada model `Reservation` di `schema.prisma`.
  - [ ] Sediakan form input/edit link Google Drive di `/admin/bookings` (Tabel 2: Pesanan Aktif / Selesai Sesi).
  - [ ] Pada `/track-order`: Ketika status pesanan mencapai `SHOOTING_COMPLETED`, `IN_EDITING`, atau `COMPLETED` dan `gdriveUrl` telah diisi, tampilkan kartu aksi utama:
    - Tombol CTA: **[Buka Folder Google Drive (Hasil Foto)]** (membuka tab baru).
  - [ ] Sediakan tombol 1-klik di admin untuk mengirimkan pesan WhatsApp ke klien berisi tautan Google Drive tersebut.

---

### Milestone v0.9.0 — Telegram Bot Alert & Blackout Dates Management

- **Konteks & Keputusan Desain:**
  - Owner dan admin membutuhkan notifikasi instan begitu ada klien yang memesan di website agar bisa segera merespons via WhatsApp.
  - Menggunakan **Telegram Bot API**: 100% gratis, reliabilitas tinggi, tanpa risiko nomor terblokir seperti WhatsApp gateway tidak resmi.
- **Daftar Pekerjaan:**
  - [ ] Buat utilitas webhook/servis `sendTelegramBookingAlert(reservation)` menggunakan bot Telegram Gradsun.
  - [ ] Trigger notifikasi otomatis saat klien berhasil membuat pesanan di web:
    - Isi pesan Telegram: Kode Booking, Nama Klien, Paket Foto, Kampus/Lokasi, Tanggal & Jam, Nilai DP, dan link langsung ke Admin Dashboard.
  - [ ] UI Manajemen Jadwal & Hari Libur (Blackout Dates) di CMS Settings:
    - Kalender admin untuk menandai tanggal libur/cuti fotografer sehingga slot otomatis terkunci di web.

---

### Milestone v1.0.0 — Production Readiness & Launch

- [ ] Pemasangan domain resmi (`gradsun.studio` / `gradsun.com`).
- [ ] Konfigurasi environment produksi Supabase PostgreSQL.
- [ ] Gladi resik alur lengkap dari pemesanan klien, notifikasi bot Telegram ke admin, konfirmasi WA, hingga penyerahan link Google Drive di `/track-order`.
- [ ] Rilis resmi v1.0.0.

---

## Log Fitur yang Sudah Selesai (Completed Features)

### 1. Booking Engine & Slot Availability (v0.6.0)

- [x] Pemblokiran slot waktu bentrok real-time pada picker jam dan backend (`get-occupied-slots`).
- [x] Dialog persetujuan kebijakan layanan (_Terms of Service consent dialog_) sebelum pesanan dibuat.
- [x] Batasan operasional pemesanan jam buka/tutup dinamis dari General Settings.

### 2. Pelacakan Pesanan & Status 6-Tahap (v0.6.0)

- [x] Alur 6-tahap transisi status pesanan (`PENDING_APPROVAL`, `CONFIRMED`, `IN_SESSION`, `SHOOTING_COMPLETED`, `IN_EDITING`, `COMPLETED`).
- [x] Pencarian pesanan riil via Kode Booking + Nomor WhatsApp / Email pada `/track-order` tanpa mock data.

### 3. CMS & Halaman Editorial Publik (v0.6.0)

- [x] General Settings CMS: Branding logo, nama studio, rekening bank transfer, jam operasional, dan terms of service.
- [x] Toggle on/off media sosial (WhatsApp, Instagram, TikTok, YouTube, Email, Basecamp) di CMS dan sinkron ke halaman publik.
- [x] Halaman editorial `/contact` dan `/terms` dinamis.
- [x] Admin Galleries Manager terhubung langsung ke basis data Prisma riil.
- [x] Callsheet harian fotografer (`/admin/callsheet`) terhubung ke data reservasi riil.

---

_Terakhir diperbarui: 29 November 2026_
