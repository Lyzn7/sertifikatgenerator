# Certificate Generator

Aplikasi web untuk membuat sertifikat secara massal dengan mudah dan cepat. Upload template, atur posisi nama, import daftar nama dari Excel, dan export semua sertifikat sekaligus.

![React](https://img.shields.io/badge/React-18.3-61DAFB?logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?logo=typescript&logoColor=white)
![Vite](https://img.shields.io/badge/Vite-6.0-646CFF?logo=vite&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4-06B6D4?logo=tailwindcss&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green)

---

## Fitur Utama

| Fitur | Deskripsi |
|-------|-----------|
| **Upload Template** | Upload template sertifikat dalam format JPG atau PNG |
| **Drag & Drop Text Box** | Atur posisi nama pada sertifikat dengan drag & drop |
| **Resize Text Box** | Ubah ukuran kotak teks dari 4 sisi (atas, bawah, kiri, kanan) |
| **Font Settings** | Pilih font family, ukuran, weight (bold/light), style (italic), warna, dan alignment |
| **Custom Font Import** | Import font kustom (.ttf, .otf, .woff) |
| **Overflow Warning** | Peringatan otomatis jika nama terlalu panjang untuk kotak teks |
| **Import Excel** | Import daftar nama dari file Excel (.xlsx, .xls, .csv) |
| **Export Satu-satu** | Download sertifikat individual sebagai file PNG |
| **Export Semua** | Export semua sertifikat sekaligus sebagai PNG |
| **Download ZIP** | Download semua sertifikat dalam satu file ZIP |
| **Google Drive Upload** | Upload sertifikat langsung ke Google Drive dengan konfigurasi folder |
| **Live Preview** | Preview sertifikat secara real-time dengan navigasi antar nama |

---

## Cara Penggunaan

### 1. Upload Template
Upload gambar template sertifikat (JPG/PNG). Template akan ditampilkan di canvas editor.

### 2. Atur Posisi Nama
- **Drag** kotak teks biru untuk memindahkan posisi nama
- **Resize** dari handle di setiap sisi untuk mengubah ukuran area teks
- Atau input manual posisi X, Y, Width, dan Height

### 3. Konfigurasi Font
- Pilih dari 15 font built-in atau import font kustom
- Atur font size dengan slider (8px - 120px)
- Pilih weight (Normal / Bold / Light)
- Pilih style (Normal / Italic)
- Atur warna dan alignment (Left / Center / Right)

### 4. Tambah Nama
- **Import Excel**: Upload file .xlsx, .xls, atau .csv (nama dibaca dari kolom pertama)
- **Manual**: Ketik nama satu-satu dan klik tombol tambah

### 5. Export Sertifikat
- **Export satu-satu**: Klik ikon download di samping setiap nama
- **Export All**: Download semua sertifikat sebagai file PNG terpisah
- **Download ZIP**: Download semua sertifikat dalam satu file ZIP
- **Google Drive**: Upload langsung ke folder Google Drive pilihan Anda

---

## Instalasi & Menjalankan Lokal

### Prasyarat
- [Node.js](https://nodejs.org/) versi 18 atau lebih baru
- npm atau yarn

### Langkah Instalasi

```bash
# Clone repository
git clone https://github.com/Lyzn7/sertifikatgenerator.git
cd sertifikatgenerator

# Install dependencies
npm install

# Jalankan development server
npm run dev
```

Aplikasi akan berjalan di `http://localhost:5173`

### Build untuk Production

```bash
npm run build
```

Hasil build ada di folder `dist/`.

---

## Konfigurasi Google Drive (Opsional)

Untuk menggunakan fitur upload ke Google Drive:

1. Buka [Google Cloud Console](https://console.cloud.google.com/)
2. Buat project baru atau pilih project yang sudah ada
3. Aktifkan **Google Drive API**
4. Buat **OAuth 2.0 Client ID** (tipe: Web application)
5. Tambahkan redirect URI (URL website Anda)
6. Buat file `.env` di root project:

```env
VITE_GOOGLE_CLIENT_ID=your_client_id_here
```

7. Restart development server

---

## Tech Stack

| Teknologi | Kegunaan |
|-----------|----------|
| **React 18** | UI framework |
| **TypeScript** | Type safety |
| **Vite** | Build tool & dev server |
| **Tailwind CSS** | Styling |
| **Canvas API** | Rendering sertifikat |
| **XLSX** | Parsing file Excel |
| **JSZip** | Membuat file ZIP |
| **FileSaver.js** | Download file dari browser |
| **Lucide React** | Ikon UI |

---

## Struktur Project

```
certificate-generator/
├── src/
│   ├── App.tsx          # Komponen utama aplikasi
│   ├── App.css          # Styling tambahan
│   ├── main.tsx         # Entry point
│   └── components/ui/   # Komponen UI (shadcn/ui)
├── public/              # Asset statis
├── index.html           # HTML template
├── package.json         # Dependencies
├── tailwind.config.js   # Konfigurasi Tailwind
├── tsconfig.json        # Konfigurasi TypeScript
└── vite.config.ts       # Konfigurasi Vite
```

---

## Kontribusi

Kontribusi sangat diterima! Silakan:

1. Fork repository ini
2. Buat branch fitur baru (`git checkout -b fitur/fitur-baru`)
3. Commit perubahan (`git commit -m 'Menambahkan fitur baru'`)
4. Push ke branch (`git push origin fitur/fitur-baru`)
5. Buat Pull Request

---

## Lisensi

Project ini dilisensikan di bawah [MIT License](LICENSE).

---

<p align="center">
  Dibuat dengan React + TypeScript + Vite
</p>
