# FlipPlay! — Full-Stack REST API & Frontend (Modul 6)

**FlipPlay!** adalah platform hiburan terpadu yang menggabungkan layanan **Streaming Video** (anime & serial drama) serta **Digital Reading** (digital manga & light novel). Proyek ini melanjutkan REST API Laravel 12 dari Demo Modul 5 dan mengintegrasikannya dengan **frontend JavaScript murni (Vanilla JS + Vite + Tailwind CSS)**.

---

## Fitur Utama

- **Autentikasi JWT (`tymon/jwt-auth`)**: Register, Login (token disimpan di `localStorage`), verifikasi sesi (`GET /api/auth/me`), dan Logout yang menonaktifkan token di sisi server (blacklist) sekaligus menghapusnya di browser.
- **Role-Based Access Control (RBAC)**:
  - `guest`: hanya dapat mengakses katalog publik & halaman auth; Creator Studio dan Koleksi Saya ditolak (`401`).
  - `user`: dapat melihat katalog & mengelola koleksi pribadi; menu Creator Studio disembunyikan dan akses langsung ditolak (`403`).
  - `creator`: memiliki akses penuh ke **Creator Studio** untuk mengelola konten miliknya sendiri (create, edit, replace cover, delete).
- **Upload File Cover (`FormData`) & URL Publik**:
  - Tambah konten beserta cover gambar (`POST /api/creator/media`).
  - Edit konten dengan cover opsional menggunakan Laravel method spoofing (`POST /api/creator/media/{id}` + `_method=PATCH`).
  - Ganti cover secara langsung (`POST /api/creator/media/{id}/cover`).
  - Gambar disajikan dari `public/storage/covers/...` melalui properti `cover_url` dari API.
- **Quiz Tebak Judul dari Sinopsis (UAP Development Challenge)**:
  - Pengguna terautentikasi dapat mengambil 1 soal acak (sinopsis + 4 pilihan judul acak dari katalog tersedia, tanpa membocorkan jawaban benar), bahkan sebelum soal sebelumnya dijawab.
  - Jawaban dikirim sebagai `media_id`; validasi benar/salah dilakukan sepenuhnya di backend (ID media tidak ada → `422`, ID valid di luar 4 opsi → dianggap salah, soal hanya bisa dijawab 1 kali → `409`, hanya pemilik soal → `403`).
  - Sebelum dijawab, UI hanya menampilkan sinopsis dan 4 pilihan judul (tanpa batas waktu, papan peringkat, tingkat kesulitan, maupun riwayat soal).
  - Creator dapat mengisi/memperbarui kolom `synopsis` pada media melalui Creator Studio.
- **UX & Keamanan Frontend**:
  - Loading state pada seluruh proses `fetch` dan submit form.
  - Penanganan pesan error global (`401`, `403`, `404`, `409`, `500`, CORS/network) serta **error validasi `422` per field**.
  - Base URL API terpusat melalui environment variable (`VITE_API_BASE_URL`).
  - Mitigasi XSS dengan `escapeHtml()`, `textContent`, dan validasi skema URL sebelum merender konten API ke DOM.

---

## Teknologi yang Digunakan

| Layer | Teknologi |
| --- | --- |
| Backend | PHP 8.2+, Laravel 12, `tymon/jwt-auth` |
| Database | MySQL (`flipplay_api`) |
| Storage | Laravel Filesystem `public` disk (`storage/app/public` → `public/storage`) |
| Frontend | Vite 7, Vanilla JavaScript (ES Modules), Tailwind CSS 4 |
| Testing & Docs | PHPUnit (Laravel Feature Test), Postman Collection v2.1, Markdown |

---

## Struktur Folder

```text
flipplay-api/
├── app/
│   ├── Http/
│   │   ├── Controllers/Api/
│   │   │   ├── AuthController.php
│   │   │   ├── CreatorStudioController.php
│   │   │   ├── MediaController.php
│   │   │   ├── UserCollectionController.php
│   │   │   └── Concerns/ManagesMedia.php
│   │   ├── Middleware/RoleMiddleware.php
│   │   ├── Requests/
│   │   └── Resources/
│   └── Models/
├── bootstrap/app.php              # Middleware alias `role` & trustProxies
├── config/
│   ├── auth.php                   # Guard `api` driver `jwt`
│   ├── cors.php                   # Konfigurasi CORS via CORS_ALLOWED_ORIGINS
│   ├── filesystems.php
│   └── jwt.php
├── database/
│   ├── migrations/
│   └── seeders/DatabaseSeeder.php
├── frontend/                      # Frontend Vanilla JS + Vite + Tailwind CSS
│   ├── src/
│   │   ├── components/navbar.js   # Navbar dinamis berbasis role
│   │   ├── config/api.js          # Base URL terpusat (VITE_API_BASE_URL)
│   │   ├── pages/                 # Logic per halaman
│   │   ├── services/              # Layer fetch (http, auth, media, collection, creator)
│   │   ├── styles/main.css
│   │   └── utils/                 # storage, sanitize (anti-XSS), ui helpers
│   ├── index.html                 # Katalog publik
│   ├── login.html                 # Login + Uji Akses Protected
│   ├── register.html              # Registrasi akun baru
│   ├── creator-studio.html        # Workspace Creator Studio (role guard)
│   ├── collection.html            # Koleksi pribadi user (protected)
│   ├── .env.example
│   ├── package.json
│   └── vite.config.js
├── postman/
│   ├── FlipPlay_Modul5_Postman_Collection.json
│   └── FlipPlay_Modul6_Postman_Collection.json
├── routes/api.php
├── tests/Feature/
├── .env.example
├── API.md                         # Dokumentasi lengkap endpoint API
└── README.md
```

---

## Cara Instalasi

### 1. Backend (Laravel API)

1. Masuk ke folder backend:
   ```bash
   cd flipplay-api
   ```
2. Install dependency PHP:
   ```bash
   composer install
   ```
3. Salin file environment:
   ```bash
   cp .env.example .env
   ```
4. Sesuaikan kredensial database MySQL di `.env` (pastikan database `flipplay_api` sudah dibuat).
5. Generate application key & JWT secret:
   ```bash
   php artisan key:generate
   php artisan jwt:secret
   ```
6. Jalankan migration dan seeder:
   ```bash
   php artisan migrate --seed
   ```
7. Buat symlink storage publik agar file cover dapat diakses via URL API:
   ```bash
   php artisan storage:link
   ```

### 2. Frontend (Vite + Vanilla JS)

1. Masuk ke folder frontend:
   ```bash
   cd frontend
   ```
2. Install dependency Node.js:
   ```bash
   npm install
   ```
3. Salin file environment frontend:
   ```bash
   cp .env.example .env
   ```
4. Pastikan isi `frontend/.env` mengarah ke backend lokal:
   ```env
   VITE_API_BASE_URL=http://127.0.0.1:8000/api
   ```

---

## Cara Menjalankan

Jalankan kedua server pada terminal terpisah:

1. **Terminal 1 — Backend Laravel** (di `flipplay-api/`):
   ```bash
   php artisan serve
   ```
   API aktif di: `http://127.0.0.1:8000/api`

2. **Terminal 2 — Frontend Vite** (di `flipplay-api/frontend/`):
   ```bash
   npm run dev
   ```
   Frontend aktif di: `http://localhost:5173`

> **Build Production Frontend** (opsional):
> ```bash
> cd frontend
> npm run build
> ```
> Output statis tersimpan di `frontend/dist/`.

---

## Akun Demo (Seeder)

`DatabaseSeeder` **tidak menyertakan data media dummy maupun foto placeholder** — seluruh konten katalog dan cover gambar diambil murni dari API / hasil upload melalui Creator Studio. Seeder hanya membuat 2 akun demo berikut:

| Role | Email | Password | Hak Akses |
| --- | --- | --- | --- |
| `creator` | `shofwan@flipplay.test` | `password` | Katalog, Koleksi Pribadi, **Creator Studio** (CRUD + Upload Cover) |
| `user` | `budi@flipplay.test` | `password` | Katalog, Koleksi Pribadi (**tanpa** Creator Studio) |

---

## Dokumentasi Endpoint API & Postman

Dokumentasi lengkap (parameter, header, contoh JSON/`FormData`, format respons & error) tersedia di **[API.md](./API.md)**.

### Ringkasan Endpoint

| Method | Endpoint | Auth | Role | Deskripsi |
| --- | --- | --- | --- | --- |
| `GET` | `/api/media` | Tidak | Public | Daftar seluruh katalog media (mendukung filter `search`, `media_type`, `genre`, `available`) |
| `GET` | `/api/media/{media}` | Tidak | Public | Detail satu media |
| `POST` | `/api/auth/register` | Tidak | Public | Registrasi akun baru (alias: `POST /api/register`) |
| `POST` | `/api/auth/login` | Tidak | Public | Login & mendapatkan token JWT (alias: `POST /api/login`) |
| `GET` | `/api/auth/me` | Ya (Bearer) | All Authenticated | Profil pengguna yang sedang login (alias: `GET /api/me`) |
| `POST` | `/api/auth/logout` | Ya (Bearer) | All Authenticated | Logout & blacklist token JWT di server (alias: `POST /api/logout`) |
| `GET` | `/api/users` | Ya (Bearer) | All Authenticated | Daftar pengguna FlipPlay |
| `GET` | `/api/users/{user}/collection` | Ya (Bearer) | Owner (`user`/`creator`) | Melihat koleksi pribadi sendiri |
| `POST` | `/api/users/{user}/collection` | Ya (Bearer) | Owner (`user`/`creator`) | Menambahkan media ke koleksi pribadi |
| `DELETE` | `/api/users/{user}/collection/{media}` | Ya (Bearer) | Owner (`user`/`creator`) | Menghapus media dari koleksi pribadi |
| `GET` | `/api/quiz/score` | Ya (Bearer) | Owner (All Authenticated) | Melihat skor quiz milik sendiri |
| `POST` | `/api/quiz/questions` | Ya (Bearer) | All Authenticated | Mengambil 1 soal quiz baru (sinopsis + 4 pilihan acak tanpa jawaban benar) |
| `POST` | `/api/quiz/questions/{quizQuestion}/answer` | Ya (Bearer) | Owner (All Authenticated) | Menjawab soal quiz 1 kali berdasarkan `media_id` |
| `GET` | `/api/creator/media` | Ya (Bearer) | `creator` | Daftar media milik creator aktif |
| `POST` | `/api/creator/media` | Ya (Bearer) | `creator` | Menambah konten baru (mendukung upload `cover` via `form-data`) |
| `GET` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` (Owner) | Detail media milik creator aktif |
| `PUT`/`PATCH` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` (Owner) | Memperbarui konten (gunakan `POST` + `_method=PATCH` untuk upload file) |
| `POST` | `/api/creator/media/{media}/cover` | Ya (Bearer) | `creator` (Owner) | Mengunggah atau mengganti gambar cover media |
| `DELETE` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` (Owner) | Menghapus konten milik creator beserta file cover-nya |

### Pengujian dengan Postman

Import file **`postman/FlipPlay_Modul6_Postman_Collection.json`** ke Postman. Koleksi sudah mencakup variabel otomatis (`base_url`, `creator_token`, `user_token`, `media_id`) serta assertion untuk seluruh alur:
1. Registrasi & Login `user`
2. Akses publik & koleksi pribadi `user`
3. Verifikasi penolakan `401` (tanpa token) & `403` (`user` mengakses Creator Studio)
4. Login `creator`, CRUD Creator Studio, upload cover (`form-data`), update dengan `_method=PATCH`, dan hapus konten
5. **Logout & verifikasi request protected pasca-logout ditolak `401`**

---

## Deploy Readiness Checklist (Production)

Panduan singkat apabila ingin men-deploy ke **Railway** (backend) & **Vercel** (frontend):

- [ ] Set `APP_ENV=production` dan `APP_DEBUG=false` di backend.
- [ ] Generate `APP_KEY` dan `JWT_SECRET` baru khusus production (jangan gunakan kunci lokal).
- [ ] Hubungkan database MySQL production (`DB_CONNECTION`, `DB_HOST`, `DB_PORT`, `DB_DATABASE`, `DB_USERNAME`, `DB_PASSWORD`).
- [ ] Set `FILESYSTEM_DISK=public`, pasang **Volume** di `/app/storage/app/public`, lalu jalankan:
  ```bash
  php artisan migrate --force
  php artisan storage:link
  ```
- [ ] Set logging stream untuk Railway:
  ```env
  LOG_CHANNEL=stderr
  LOG_STDERR_FORMATTER=\Monolog\Formatter\JsonFormatter
  ```
- [ ] Set `Root Directory` frontend di Vercel ke `frontend`, isi env `VITE_API_BASE_URL=https://<domain-railway>.up.railway.app/api`.
- [ ] Update `CORS_ALLOWED_ORIGINS` di backend Railway agar mencakup `https://<domain-vercel>.vercel.app`.
- [ ] Pastikan file `.env` tidak pernah ter-commit ke repository publik.
