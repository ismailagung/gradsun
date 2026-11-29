# SPESIFIKASI DAN RENCANA EKSEKUSI: JAM PENERIMAAN SESI & POPUP S&K CMS

Dokumen ini adalah hasil diskusi dan persetujuan langsung dengan user untuk memperbaiki alur booking di Gradsun (`/packages`).

---

## 1. LATAR BELAKANG & KELUHAN USER

1. **Mock Data Masih Muncul:**
   Di halaman `/packages` dan `time-picker-control.tsx`, masih ada data palsu yang di-hardcode:
   - Sesi terpesan palsu atas nama _Adinda Prameswari (08:30 - 10:00)_ dan _Rayhan Dimas (13:30 - 14:30)_.
   - Jam 08, 09, 13, 14 dicoret (_line-through_) dan muncul warning merah _conflict_ palsu.
   - Card _"Sesi Terpesan pada Tanggal Ini"_ selalu menampilkan Adinda & Rayhan di tanggal apa pun.
     User meminta: **HAPUS SEMUA MOCK DATA INI TOTAL**.

2. **Jam Penerimaan Sesi Potret (Bukan Jam Buka Studio):**
   Gradsun adalah jasa fotografi _on-call_. Jadi konsep jamnya adalah **"Jam Layanan / Penerimaan Sesi Potret"** (rentang waktu fotografer menerima jadwal pemotretan).
   - Klien harus **bebas memilih jam dan menit** di dalam rentang jam penerimaan sesi tersebut tanpa dicoret-coret dummy.
   - Rentang waktu ini diambil dinamis dari `GeneralSettings.orders.operatingHoursStart` dan `operatingHoursEnd`.

3. **Alur Tombol "Book Session Now" + Popup Syarat & Ketentuan (S&K) CMS:**
   Ketika klien klik tombol _"Pesan Sesi Sekarang"_ (_Book Session Now_):
   - **JANGAN LANGSUNG KIRIM DATA KE DATABASE / BACKEND**.
   - Validasi dulu input form kontak (Nama & WhatsApp).
   - Tampilkan **Popup Modal Syarat & Ketentuan (S&K)** terlebih dahulu.
   - Teks S&K **TIDAK BOLEH STATIS**, melainkan dikelola lewat **CMS di General Settings / Orders Policy** (`termsAndConditions`).
   - Di dalam popup S&K:
     - Tampilkan klausul aturan pembatalan (DP tidak kembali/non-refundable setelah pembayaran, aturan reschedule, dll.).
     - Ada checkbox: _"Saya telah membaca dan menyetujui syarat & ketentuan di atas"_.
     - Tombol _"Setuju & Buat Pesanan"_ (baru aktif jika checkbox dicentang).
   - Setelah klien setuju & klik tombol tersebut, barulah panggil `createReservationAction` ke backend, lalu buka dialog invoice/booking code (`BookingConfirmationDialog`).

---

## 2. DETAIL PERUBAHAN TEKNIS (PER FILE)

### A. General Settings Schema (`src/modules/settings/schemas/general-settings.schema.ts`)

Tambahkan field baru pada `orderSettingsSchema`:

```typescript
termsAndConditions: z
  .string()
  .default(
    "1. Pembayaran Uang Muka (DP) bersifat non-refundable (tidak dapat dikembalikan) jika pemesanan dibatalkan sepihak oleh klien.\n2. Jadwal sesi foto dapat di-reschedule maksimal 1 kali dengan pemberitahuan paling lambat H-3 sebelum sesi.\n3. Keterlambatan kedatangan di lokasi sesi dapat mengurangi durasi pemotretan tanpa kompensasi perpanjangan waktu.\n4. Pelunasan sisa pembayaran dilakukan setelah sesi foto selesai sebelum proses kurasi & editing."
  ),
```
Sertakan juga default-nya di `DEFAULT_GENERAL_SETTINGS`.

### B. Admin General Settings Manager (`src/modules/settings/components/general-settings-manager.tsx`)

Di Tab **Orders** (sebelah / di bawah Down Payment & Operating Hours):

- Tambahkan card / input `Textarea` untuk **Kebijakan & Syarat Ketentuan Pemesanan (Terms & Conditions)**.
- Hubungkan `value={settings.orders.termsAndConditions}` dan `onChange`.

### C. Komponen Dialog S&K Baru (`src/modules/reservations/components/booking-terms-dialog.tsx`)

Buat komponen modal:

- Menerima props:
  - `open: boolean`
  - `onOpenChange: (open: boolean) => void`
  - `termsText: string`
  - `onConfirm: () => void`
  - `isSubmitting: boolean`
  - `labels: { title, subtitle, checkboxLabel, cancelCta, confirmCta }`
- State `agreed: boolean` (default false).
- Render klausul S&K dengan rapi (`whitespace-pre-line`).
- Checkbox persetujuan.
- Tombol konfirmasi memicu `onConfirm()`.

### D. Bersihkan Mock di `time-picker-control.tsx` & Ubah Wording

- Hapus mock conflict `isTimeConflict` dan `isHourConflict` yang menghardcode Adinda & Rayhan.
- Biarkan jam & menit dipilih bebas oleh klien. Jam hanya dibatasi oleh rentang penerimaan sesi (`operatingHoursStart` s/d `operatingHoursEnd`).
- Hapus coretan `line-through` sembarangan pada `HOURS_24`.
- Perbarui wording: Dari "Jam Operasional" menjadi **"Jam Penerimaan Sesi Potret"**.

### E. Integrasi di `packages-booking-flow.tsx`

- Hapus card mock _"Sesi Terpesan pada Tanggal Ini"_ (Adinda & Rayhan).
- Pada klik tombol _"Book Now"_:
  1. Validasi form nama & no HP.
  2. Buka `BookingTermsDialog` (bukan langsung panggil `createReservationAction`).
- Di dalam `onConfirm` milik `BookingTermsDialog`:
  - Jalankan `createReservationAction`.
  - Jika sukses, tutup `BookingTermsDialog` dan buka `BookingConfirmationDialog`.

### F. Translations (`messages/id-ID.json` & `messages/en-US.json`)

- Tambahkan translation keys untuk dialog S&K dan penamaan "Jam Penerimaan Sesi Potret".

---

## 3. VERIFIKASI SEBELUM SELESAI

Jalankan verifikasi lengkap:

```bash
npm run typecheck && npm run lint && npm run check:spell && npm run check:guardrails && npm run test
```
Pastikan seluruh test lulus dan tidak ada regression.
