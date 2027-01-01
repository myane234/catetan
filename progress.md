# Progress Pengembangan Catatan Sehat

Dokumen ini mencatat kondisi aplikasi, fitur yang sudah dibuat, penyimpanan data, integrasi Android, dan langkah pengembangan selanjutnya.

## Ringkasan

Catatan Sehat adalah aplikasi web responsif untuk mencatat perjalanan penyakit harian. Aplikasi dapat menyimpan teks dan foto secara lokal, mengunggah data ke API, menampilkan riwayat berdasarkan tanggal dan waktu, serta telah disiapkan sebagai aplikasi Android menggunakan Capacitor.

## Teknologi

- React 19
- Vite 8
- JavaScript
- CSS responsif
- localStorage untuk teks
- IndexedDB untuk foto
- Fetch API untuk sinkronisasi server
- Capacitor 8
- Android Gradle project
- PWA manifest
- ESLint

## Fitur yang Sudah Dibuat

### Catatan kesehatan

- Judul catatan
- Perasaan atau kondisi yang dirasakan
- Gejala atau perubahan pada tubuh
- Pemilihan tanggal
- Pemilihan waktu
- Penyimpanan catatan pada perangkat
- Penghapusan catatan

### Foto dokumentasi

- Pemilihan lebih dari satu foto
- Maksimal enam foto untuk satu catatan
- Pratinjau foto sebelum disimpan
- Penghapusan foto dari formulir sebelum disimpan
- Penyimpanan Blob foto pada IndexedDB
- Tampilan foto pada riwayat catatan
- Penghapusan foto lokal saat catatan dihapus
- Upload foto ke API jika `VITE_API_URL` dikonfigurasi

### Riwayat

- Pengelompokan catatan berdasarkan tanggal
- Pengurutan tanggal terbaru terlebih dahulu
- Pengurutan catatan berdasarkan waktu terbaru
- Pencarian berdasarkan judul, perasaan, dan gejala
- Informasi waktu pada setiap catatan
- Status `Teks Lokal`, `Teks API`, `Foto Lokal`, atau `Foto API`
- Tampilan riwayat kosong saat belum ada catatan

### Tampilan

- Desain berwarna hijau, putih, dan krem
- Tampilan desktop
- Tampilan responsif untuk perangkat mobile
- Formulir tanggal dan waktu
- Tampilan riwayat, pencarian, pratinjau foto, dan status sinkron

## Penyimpanan Lokal

### Teks

Catatan teks disimpan dalam `localStorage` menggunakan key:

```text
health-journal.notes.v1
```

Data yang tersimpan meliputi:

- ID unik catatan
- Judul
- Perasaan
- Gejala
- Waktu pencatatan dalam format ISO
- Status sinkron teks
- Informasi ID dan status sinkron foto

### Foto

Foto disimpan pada IndexedDB.

Nama database:

```text
health-journal.photos
```

Nama object store:

```text
photos
```

Setiap foto menyimpan:

- ID foto
- ID catatan
- Nama file
- Blob foto
- Waktu pencatatan
- Status sinkron API

IndexedDB dipakai karena lebih sesuai untuk penyimpanan file dibanding `localStorage`.

## Sinkron API

Konfigurasi API menggunakan environment variable:

```text
VITE_API_URL=https://api.example.com
```

Tambahkan pada file `.env` pada root proyek.

### POST catatan teks

Endpoint:

```text
POST /notes
```

Format body:

```json
{
  "id": "uuid",
  "title": "Judul",
  "feeling": "Perasaan",
  "symptoms": "Gejala",
  "recordedAt": "2027-01-01T12:30:00.000Z"
}
```

Content-Type:

```text
application/json
```

### POST foto

Endpoint:

```text
POST /photos
```

Format:

```text
multipart/form-data
```

Field:

- `noteId`: ID catatan
- `recordedAt`: waktu pencatatan dalam format ISO
- `photo`: file gambar

Jika API tidak dikonfigurasi atau server tidak dapat dijangkau, teks dan foto tetap tersimpan secara lokal.

## PWA

Aplikasi web dilengkapi metadata PWA melalui:

- `public/manifest.webmanifest`
- `<meta name="theme-color">`
- Link manifest pada `index.html`

Manifest berisi nama aplikasi, nama pendek, warna latar, warna tema, URL awal, dan mode tampilan `standalone`.

## Android dengan Capacitor

Capacitor sudah ditambahkan ke proyek dan folder Android telah dibuat.

Konfigurasi aplikasi:

```text
App ID: id.catatansehat.app
Nama aplikasi: Catatan Sehat
Web directory: dist
```

Perintah tersedia:

```bash
npm run android:add
npm run android:sync
npm run android:open
```

Alur manual:

```bash
npm run build
npx cap sync android
npx cap open android
```

Folder proyek Android:

```text
android/
```

## Build Tanpa Android Studio

Android Studio tidak wajib jika JDK dan Android SDK tersedia langsung pada sistem.

Menghasilkan APK debug melalui Gradle:

```bash
npm run android:sync
cd android
.\gradlew assembleDebug
```

Lokasi APK debug:

```text
android\app\build\outputs\apk\debug\app-debug.apk
```

Persyaratan pembangunan:

- JDK 21
- Android SDK
- `ANDROID_HOME` atau `ANDROID_SDK_ROOT`
- Platform dan build tools Android yang sesuai

APK yang sudah ditandatangani untuk distribusi membutuhkan keystore, konfigurasi signing, dan build type release.

Alternatif build Android:

- PWA Builder
- GitHub Actions
- Codemagic
- Appcircle

## Perintah Verifikasi

Build produksi:

```bash
npm run build
```

Pemeriksaan lint:

```bash
npm run lint
```

Menjalankan aplikasi web:

```bash
npm run dev
```

Sinkron ke Android:

```bash
npm run android:sync
```

## Status Saat Ini

- Implementasi React utama selesai
- Penyimpanan teks lokal selesai
- Penyimpanan foto lokal selesai
- Integrasi API teks dan foto tersedia
- Riwayat berbasis tanggal dan waktu selesai
- Pencarian catatan selesai
- Tampilan responsif selesai
- PWA manifest selesai
- Proyek Android Capacitor selesai dibuat
- Build produksi berhasil
- ESLint berhasil tanpa error
- Sinkronasi aset ke Android berhasil

## Pekerjaan Berikutnya

- Menambahkan backend nyata untuk API teks dan foto
- Menyediakan autentikasi pengguna
- Menyediakan sinkronisasi ulang untuk data lokal yang gagal dikirim
- Menambahkan indikator progress upload
- Menambahkan kompresi foto
- Menambahkan pengunggahan latar belakang
- Menambahkan pencadangan dan pemulihan data
- Menambahkan tanggal perawatan atau obat jika diperlukan
- Menambahkan konfigurasi APK release dan signing
- Menyediakan ikon aplikasi Android dengan resolusi lengkap
