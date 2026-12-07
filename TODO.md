# Gradsun Platform Roadmap & Improvement Backlog (TODO)

Dokumen ini merangkum roadmap teknis dan operasional untuk platform reservasi fotografi wisuda on-call **Gradsun** menuju **v1.0.0 (Production Release)**.

## Prinsip Utama Arsitektur: 100% Free-Tier & Zero Storage Bloat

1. **Infrastruktur Gratis (Zero-Cost Bootstrap):**
   - Web Hosting: Vercel (Hobby Tier).
   - Database: Supabase PostgreSQL (Free Tier Serverless).
   - Penyimpanan Foto Sesi Klien: **Google Drive Eksternal** (kapasitas besar gratis/workspace studio, tanpa membebani storage Supabase).
2. **Komunikasi & Notifikasi Efisien:**
   - **Notifikasi Admin Booking Baru:** **Telegram Bot API** (100% gratis, tanpa biaya langganan, tanpa risiko suspend/banned).
   - **Komunikasi Klien & Konfirmasi Pembayaran:** **WhatsApp Direct URL** (`wa.me/...`) manual sebagai alternatif fallback (tanpa gateway berbayar pihak ketiga).
   - **Zero-Storage Proof Relay di Web:** Bukti transfer yang diunggah klien di web ditampung sementara di RAM lalu langsung di-forward ke Bot Telegram Admin tanpa disimpan ke database maupun storage Supabase.

---

## Ringkasan Status & Rencana Rilis Menuju v1.0.0

| Milestone  | Target Fitur Utama                                    | Strategi Teknis                                                                                                                                           | Status        |
| :--------- | :---------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------- | :------------ |
| **v0.6.0** | **Core Booking, Slot Availability, CMS & Editorial**  | Dynamic slot locks, Terms consent dialog, `/contact`, `/terms`, CMS toggles, real Prisma data                                                             | ✅ Selesai    |
| **v0.7.0** | **Payment Verification & Telegram Proof Relay**       | Upload bukti transfer di web di-relay langsung ke Telegram admin (Zero Storage & Zero CPU bloat), tombol `[Confirm Payment]` di Admin, polish invoice PDF | ✅ Selesai    |
| **v0.8.0** | **Google Drive Integration & Penyerahan Foto**        | Input link GDrive di admin pesanan, tombol GDrive di `/track-order`, 1-klik share link ke WA klien                                                        | ✅ Selesai    |
| **v0.9.0** | **Telegram Bot Alert, CMS Packages & Admin Calendar** | Bot Telegram notif booking baru, sinkronisasi 1:1 `/admin/content/packages`, Kalender Monitoring (`/admin/calendar`), blackout dates & booking manual     | ✅ Selesai    |
| **v1.0.0** | **Official Production Launch**                        | Testimonials CMS, mesin PDF Invoice/Balance/Settlement, bahasa default `id-ID`, aktivasi sesi Better Auth + RBAC Superadmin/Admin (`/admin/password`)     | ✅ Siap Rilis |

---

## Rincian Spesifikasi Teknis

### Milestone v0.7.0 — Payment Verification & Zero-Storage Telegram Proof Relay

- **Konteks & Keputusan Desain:**
  - **Zero-Storage Cloud Architecture:** Bukti transfer klien **TIDAK DISIMPAN** ke Supabase database maupun Supabase Storage agar hemat kuota 0 Rupiah (0 MB server storage bloat).
  - **Telegram Relay Mechanism:** Server Action Next.js menerima file gambar (dibatasi max 4 MB di frontend), menampung buffer di RAM sementara (< 1 detik, I/O-bound murni dengan dampak CPU Vercel mendekati 0%), lalu langsung mem-forward via `POST https://api.telegram.org/bot<TOKEN>/sendPhoto` ke Grup Telegram Admin Gradsun.
  - **Instant Visual Alert di HP Admin:** Grup Telegram admin langsung menerima foto struk fisik/m-banking lengkap dengan caption Nama Klien, Kode Booking, Paket, Tanggal Sesi, Nominal DP, dan tautan langsung ke dashboard admin.
  - **Dual Action (Web Upload + Fallback WhatsApp):** Klien bisa upload langsung di web atau memilih kirim manual via tombol chat WhatsApp.
- **Daftar Pekerjaan:**
  - [x] Sediakan form upload foto struk bukti bayar di `/invoice/[code]` dan modal konfirmasi pemesanan (dengan validasi frontend maksimal 4 MB).
  - [x] Implementasikan utilitas Server Action `sendPaymentProofToTelegramAction` menggunakan native `fetch` (zero library bloat) yang mem-forward foto langsung ke Bot Telegram Admin.
  - [x] Sediakan tombol alternatif terstruktur **[Kirim Bukti Pembayaran via WhatsApp]**.
  - [x] Tombol tindakan cepat di `/admin/bookings` (Tabel 1): Admin klik `[Terima DP]` / `[Confirm DP]` yang langsung mengubah status transaksi ke `CONFIRMED`.
  - [x] Polish tampilan cetak/download Invoice digital agar rapi dalam format PDF standar saat dicetak klien/admin.

---

### Milestone v0.8.0 — Google Drive Delivery via Track Order & WhatsApp

- **Konteks & Keputusan Desain:**
  - File foto mentah (_RAW/High-Res_) berukuran gigabytes per sesi, tidak memungkinkan disimpan di serverless storage.
  - Alur penyerahan: Fotografer/admin mengunggah hasil jepretan ke Google Drive studio Gradsun.
  - Menempelkan (_paste_) tautan folder Google Drive tersebut ke dalam pesanan di dashboard admin.
  - Klien dapat mengakses tautan GDrive langsung melalui halaman pelacakan pesanan (`/track-order`) atau menerima link via WhatsApp.
- **Daftar Pekerjaan:**
  - [x] Tambahkan kolom `gdriveUrl` (opsional) pada model `Reservation` di `schema.prisma`.
  - [x] Sediakan form input/edit link Google Drive di `/admin/bookings` (dialog saat klik `Mark Completed` + menu `Edit Link Google Drive`).
  - [x] Pada `/track-order`: Ketika status pesanan mencapai `SHOOTING_COMPLETED`, `IN_EDITING`, atau `COMPLETED` dan `gdriveUrl` telah diisi, tampilkan kartu aksi utama:
    - Tombol CTA: **[Buka Folder Google Drive (Hasil Foto)]** (membuka tab baru).
  - [x] Sediakan tombol 1-klik di admin untuk mengirimkan pesan WhatsApp ke klien berisi tautan Google Drive tersebut.

---

### Milestone v0.9.0 — Telegram Bot Alert, CMS Packages Sync & Blackout Dates Management

- **Konteks & Keputusan Desain:**
  - Owner dan admin membutuhkan notifikasi instan begitu ada klien yang memesan di website agar bisa segera merespons via WhatsApp.
  - Menggunakan **Telegram Bot API**: 100% gratis, reliabilitas tinggi, tanpa risiko nomor terblokir seperti WhatsApp gateway tidak resmi.
  - Halaman `/admin/content/packages` perlu disinkronkan penuh dengan halaman Home (`/`) dan `/packages`, serta dirapikan UX simpan/reset-nya.
- **Daftar Pekerjaan:**
  - [x] Buat utilitas servis `sendTelegramBookingAlert` menggunakan bot Telegram Gradsun.
  - [x] Trigger notifikasi otomatis saat klien berhasil membuat pesanan di web (`CreateReservationUseCase`):
    - Isi pesan Telegram: Kode Booking, Nama Klien, Paket Foto, Kampus/Lokasi, Tanggal & Jam, Nilai DP, link ke Admin Dashboard, dan himbauan cek WhatsApp terbaru.
  - [x] Halaman khusus Kalender Monitoring & Manajemen Hari Libur (`/admin/calendar` + menu sidebar):
    - Kalender bulanan admin untuk memantau jadwal pesanan klien, melihat detail klien per tanggal, memblokir/membuka tanggal libur (single & multi-select), serta membuat _manual booking_ di luar web agar slot otomatis terkunci.
  - [x] Perbaikan `/admin/content/packages` & Sinkronisasi Storefront:
    - [x] Hubungkan 4 kartu _arched_ di Home (`src/app/page.tsx`) dengan `content.packages.cards` + Master `Package` (foto `thumbnailUrl`, `badge`, harga, durasi, kuota, fitur dinamis — hilangkan data _hardcoded_).
    - [x] Tampilkan `badge` kartu CMS pada wizard pemilihan paket di `/packages` (`PackagesBookingFlow`), serta selaraskan _Live Preview_ di `CmsPackagesEditor` dengan tampilan asli storefront.
    - [x] Pisahkan payload `Save Intro` dan `Save Cards` di `CmsPackagesEditor` agar draft section lain tidak ikut tersimpan diam-diam, plus indikator _unsaved changes_.
    - [x] Tandai atau filter paket nonaktif (`isActive = false`) di dropdown `CmsPackagesEditor` dan normalisasi ulang `order` kartu otomatis saat tambah/hapus.
    - [x] Perbaiki jarak tombol `DialogFooter` modal hapus/reset di `CmsPackagesEditor` (`sm:gap-2`) dan bersihkan field usang (`seasonTag`, `vowTitle`, `vowSubtitle`) di `packagesCmsSchema`.

---

### Milestone v1.0.0 — Production Readiness & Launch

- [x] Kode pemesanan hierarkis per paket (`GS-<PREFIX>-<TAHUN>-<RAND>`), Google Drive image CDN & lightbox zoom/pan, drag-and-drop CMS, dan footer copyright dinamis.
- [x] Modul Testimoni klien publik & halaman moderasi admin (`/admin/content/testimonials`).
- [x] Mesin PDF A4 murni: Invoice DP, Invoice Sisa Tagihan, dan Struk Pelunasan Penuh (Admin Bookings & Track Order).
- [x] Bahasa default `id-ID` untuk klien dengan label navigasi sidebar admin tetap berbahasa Inggris.
- [x] Aktivasi sesi Better Auth (`superadmin@gradsun.studio` terkunci pemulihan + `admin@gradsun.studio`) dan halaman `/admin/password`.
- [x] Rilis resmi v1.0.0 (pasang `NEXT_PUBLIC_APP_URL` & `BETTER_AUTH_URL` ke domain produksi saat deploy Vercel).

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

_Terakhir diperbarui: 8 Desember 2026_
