# Catatan Sehat

Aplikasi jurnal perjalanan penyakit harian dengan catatan teks dan dokumentasi foto.

## Menjalankan aplikasi

```bash
npm install
npm run dev
```

## Sinkron API

Tambahkan variabel lingkungan `VITE_API_URL` pada `.env`:

```text
VITE_API_URL=https://api.example.com
```

Tanpa variabel tersebut, catatan teks tetap disimpan pada `localStorage` browser.

### Format teks

`POST /notes` mengirim `application/json`:

```json
{
  "id": "uuid",
  "title": "Judul",
  "feeling": "Perasaan",
  "symptoms": "Gejala",
  "recordedAt": "2027-01-01T12:30:00.000Z"
}
```

### Format foto

`POST /photos` mengirim `multipart/form-data` dengan field:

- `noteId`
- `recordedAt`
- `photo`

## Penyimpanan lokal

Teks disimpan dalam `localStorage`. Foto disimpan sebagai `Blob` dalam IndexedDB pada database
`health-journal.photos`. Data foto tetap tersedia setelah halaman atau aplikasi dibuka kembali.

## Konversi Android

Proyek telah disiapkan untuk Capacitor:

```bash
npm install
npm run android:add
npm run android:sync
npm run android:open
```

Android Studio dibutuhkan untuk membangun APK atau menjalankan aplikasi pada emulator/perangkat.
