# Gradsun Platform Roadmap & Improvement Backlog (TODO)

Dokumen ini merangkum backlog peningkatan teknis dan operasional untuk platform reservasi fotografi wisuda on-call **Gradsun**. Disusun berdasarkan analisis alur bisnis nyata antara klien, fotografer lapangan, dan admin studio.

---

## Ringkasan Prioritas

| No  | Modul / Fitur                                                          | Prioritas | Dampak Operasional                                                                    | Status  |
| --- | ---------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------- | ------- |
| 1   | **Alur Konfirmasi DP via WhatsApp (Zero-Storage Architecture)**        | 🔴 Tinggi | Klien unduh invoice DP & konfirmasi murni via WA, menghemat kuota serverless/database | Selesai |
| 2   | **Manajemen Siklus Hidup Pesanan (6-Tahap Timeline & Admin Controls)** | 🔴 Tinggi | 2 transisi otomatis berbasis jam hari-H + kendali penuh manual admin di Tabel 2       | Selesai |
| 3   | **Integrasi Data Riil Admin Galleries (`/admin/galleries`)**           | 🟡 Sedang | Mengganti mock data statis dengan relasi database sesungguhnya                        | Pending |
| 4   | **UI Manajemen Jadwal & Hari Libur (Blackout Dates)**                  | 🟡 Sedang | Fotografer/admin bisa menutup tanggal merah/cuti via CMS                              | Pending |
| 5   | **Smart WhatsApp Dispatch Automation**                                 | 🟡 Sedang | Generator pesan WhatsApp otomatis 1-klik per tahapan status pesanan                   | Pending |
| 6   | **Daily Call Sheet / Runsheet Lapangan Fotografer**                    | 🟢 Rendah | Jadwal pemotretan harian ramah cetak/mobile untuk fotografer di lapangan              | Pending |

---

## Rincian Spesifikasi & Rencana Eksekusi

### 1. Alur Konfirmasi DP via WhatsApp (Zero-Storage Architecture) (Priority: HIGH)

- **Konteks & Keputusan Desain:**
  - Penyimpanan bukti transfer di database/storage web ditiadakan untuk menjaga kuota free-tier serverless tetap hemat dan ramping (_zero server storage bloat_).
  - Web berperan sebagai **Booking Engine, Kalkulator DP, & Generator Invoice**.
  - WhatsApp berperan sebagai **Kanal Komunikasi & Penerimaan Bukti Transfer**.
- **Solusi Teknis:**
  - [x] Di `/invoice/[code]`, sediakan tombol cetak/unduh invoice DP dengan rincian DP (20%/30%) dan info rekening bank/QRIS.
  - [x] Tombol CTA utama: **[Konfirmasi via WhatsApp]** yang otomatis membuka chat WA admin dengan pesan terstruktur (Kode Booking, Nama, Tanggal, Jam, dan Nominal DP).
  - [x] Pada modal konfirmasi pemesanan (popup _Reservation Sent to Admin_), sediakan tombol langsung **[Konfirmasi via WhatsApp]** dengan template pesan terstruktur dan **[Unduh Invoice (PDF)]** yang membuka `/invoice/[code]`, sehingga klien dapat langsung konfirmasi DP dan mengunduh invoice tanpa perlu navigasi ke halaman track order terlebih dahulu.
  - [x] Di Tabel 1 Admin (`/admin/bookings`), admin mengecek mutasi rekening $\rightarrow$ klik `[✓ Terima]` $\rightarrow$ pesanan langsung berstatus disetujui (`CONFIRMED`).

---

### 2. Manajemen Siklus Hidup Pesanan (6-Tahap Timeline & Admin Controls) (Priority: HIGH)

- **Konteks & Keputusan Desain:**
  - Alur pelacakan pesanan klien (`/track-order`) aktif sejak pertama kali pesanan dibuat hingga selesai.
  - Memadukan transisi otomatis berbasis waktu riil hari-H dengan kendali manual admin.
- **6 Tahapan Status Pesanan:**
  1. **Menunggu Persetujuan Admin (`PENDING_APPROVAL`)**: Klien selesai memesan di web, transfer DP & konfirmasi via WA.
  2. **Jadwal Terkonfirmasi (`CONFIRMED`)**: Admin menekan `[✓ Terima]` di Tabel 1, pesanan pindah ke Tabel 2.
  3. **Sesi Pemotretan Berlangsung (`IN_SESSION`)**: Otomatis aktif saat jam sesi foto dimulai di hari-H.
  4. **Sesi Pemotretan Selesai (`SHOOTING_COMPLETED`)**: Otomatis aktif saat jam durasi sesi pemotretan berakhir.
  5. **Dalam Tahap Pengeditan (`IN_EDITING`)**: Diaktifkan secara manual oleh admin di Tabel 2 saat tim retoucher mulai mengedit foto.
  6. **Pesanan Selesai (`COMPLETED`)**: Diaktifkan secara manual oleh admin di Tabel 2 saat hasil foto sudah diserahkan ke klien.
- **Implementasi Terverifikasi:**
  - [x] Penghapusan total preset mock data (`PRESET_ORDERS`, dummy chips, dummy photos) pada `/track-order`.
  - [x] Pencarian langsung ke basis data riil via `ReservationRepository.findByCodeOrPhone` (bisa cari dengan kode booking `GS-...` maupun nomor WA klien).
  - [x] Antarmuka 3 status pencarian: Status Awal Bersih (panduan pencarian), Status Tidak Ditemukan (dengan query), dan Status Rincian Pesanan Aktif (dengan 6-tahap timeline & kalkulasi DP/pelunasan riil).
  - [x] **Verifikasi Keamanan Dua Langkah (Dual-Key Auth)**: Pelacakan pesanan mewajibkan kombinasi **Kode Booking** dan **Email Terdaftar**. Mencegah enumerasi ID pesanan publik secara tidak sah.
  - [x] **Pemblokiran Waktu Riil Real-Time (Active & Pending Booking Locks)**: Seluruh pesanan aktif termasuk `PENDING_CONFIRMATION` langsung mengunci slot waktu secara real-time pada UI pemilih jam (`time-picker-control.tsx`) dan backend. Jam yang bentrok otomatis dinonaktifkan (disabled, line-through, merah) dengan badge _"Terpesan / Menunggu DP"_, dan tombol pesan dinonaktifkan saat terjadi konflik jadwal.
  - [x] **Batas Jam Operasional Pemilihan Waktu (Opsi B)**: Ketika jam tutup operasional diatur ke pukul `18:00`, jam mulai pemesanan terakhir yang dapat dipilih di UI adalah pukul `17` (memungkinkan pemilihan `17:00` hingga `17:55`). Pemilihan jam `18:00` atau menit setelah jam tutup studio otomatis ditiadakan di picker dan divalidasi ketat pada backend.
  - [x] Sinkronisasi kendali admin di `/admin/bookings` (Tabel 1: Persetujuan DP $\rightarrow$ Tabel 2: Opsi Mulai Pengeditan & Selesai).

---

### 3. Integrasi Data Riil Admin Galleries (`/admin/galleries`) (Priority: MEDIUM)

- Ganti data mock `GALLERIES_DATA` dengan database `Reservation` & `Gallery` asli.
- Sediakan alur untuk fotografer mengunggah foto mentah ber-watermark untuk pesanan spesifik.

---

### 4. UI Manajemen Jadwal & Hari Libur (Blackout Dates) (Priority: MEDIUM)

- Sediakan antarmuka kalender cuti/libur nasional di menu admin settings.
- Integrasikan dengan `createBlackoutDateAction` dan sistem kalkulator slot.

---

### 5. Smart WhatsApp Dispatch Automation (Priority: MEDIUM)

- Template pesan otomatis berdasarkan status pesanan (Konfirmasi DP, H-1 Sesi, Info Pengeditan, Penyerahan Link Drive).

---

### 6. Daily Call Sheet / Runsheet Lapangan (Priority: LOW)

- Tampilan jadwal harian pemotretan ramah mobile/cetak untuk fotografer di lapangan.

---

_Terakhir diperbarui: 29 November 2026_
