# Dokumentasi Endpoint API — FlipPlay!

Base URL lokal: **`http://127.0.0.1:8000/api`**

Seluruh request dan response menggunakan format **JSON**, kecuali endpoint yang mengirim file cover wajib menggunakan **`multipart/form-data`**. Sertakan header berikut pada setiap request:

```http
Accept: application/json
```

Untuk endpoint yang membutuhkan autentikasi, lampirkan token JWT pada header:

```http
Authorization: Bearer <jwt_token>
```

---

## Tabel Master Endpoint

| Method | Endpoint | Auth | Role | Deskripsi |
| --- | --- | --- | --- | --- |
| `POST` | `/api/register` | Tidak | Public | Alias registrasi akun baru (default role: `user`) |
| `POST` | `/api/login` | Tidak | Public | Alias login & menghasilkan JWT Bearer token |
| `POST` | `/api/auth/register` | Tidak | Public | Registrasi akun baru (`user` atau `creator`) |
| `POST` | `/api/auth/login` | Tidak | Public | Login & mengembalikan `token` JWT beserta objek `user` |
| `GET` | `/api/media` | Tidak | Public | Menampilkan daftar seluruh katalog media (mendukung filter query) |
| `GET` | `/api/media/{media}` | Tidak | Public | Menampilkan detail satu media beserta creator & kolektor |
| `GET` | `/api/me` | Ya (Bearer) | All Authenticated | Alias profil pengguna aktif |
| `POST` | `/api/logout` | Ya (Bearer) | All Authenticated | Alias logout & blacklist JWT aktif |
| `GET` | `/api/auth/me` | Ya (Bearer) | All Authenticated | Menampilkan profil pengguna yang sedang login |
| `POST` | `/api/auth/logout` | Ya (Bearer) | All Authenticated | Menonaktifkan (blacklist) token JWT pengguna aktif |
| `GET` | `/api/users` | Ya (Bearer) | All Authenticated | Menampilkan daftar seluruh pengguna FlipPlay |
| `GET` | `/api/users/{user}/collection` | Ya (Bearer) | Owner (`user`/`creator`) | Menampilkan koleksi media pribadi milik sendiri |
| `POST` | `/api/users/{user}/collection` | Ya (Bearer) | Owner (`user`/`creator`) | Menambahkan media ke dalam koleksi pribadi sendiri |
| `DELETE` | `/api/users/{user}/collection/{media}` | Ya (Bearer) | Owner (`user`/`creator`) | Menghapus media dari koleksi pribadi sendiri |
| `GET` | `/api/quiz/score` | Ya (Bearer) | Owner (All Authenticated) | Menampilkan skor quiz milik pengguna aktif |
| `POST` | `/api/quiz/questions` | Ya (Bearer) | All Authenticated | Membuat 1 soal quiz baru (sinopsis + 4 pilihan acak tanpa menandai jawaban benar) |
| `POST` | `/api/quiz/questions/{quizQuestion}/answer` | Ya (Bearer) | Owner (All Authenticated) | Menjawab 1 soal quiz (1x jawab, `media_id` wajib ada di katalog) |
| `GET` | `/api/creator/media` | Ya (Bearer) | `creator` | Menampilkan daftar media milik creator yang sedang login |
| `POST` | `/api/creator/media` | Ya (Bearer) | `creator` | Menambahkan media baru di Creator Studio (mendukung upload `cover`) |
| `GET` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` (Owner) | Menampilkan detail satu media milik creator |
| `PUT` / `PATCH` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` (Owner) | Memperbarui media milik creator (gunakan `POST` + `_method=PATCH` saat upload file) |
| `POST` | `/api/creator/media/{media}/cover` | Ya (Bearer) | `creator` (Owner) | Mengunggah atau mengganti gambar cover media |
| `DELETE` | `/api/creator/media/{media}` | Ya (Bearer) | `creator` (Owner) | Menghapus media milik creator beserta file cover-nya |
| `POST` | `/api/media` | Ya (Bearer) | `creator` | Menambahkan media baru (kompatibilitas Modul 4/5) |
| `PUT` / `PATCH` | `/api/media/{media}` | Ya (Bearer) | `creator` (Owner) | Memperbarui media (kompatibilitas Modul 4/5) |
| `DELETE` | `/api/media/{media}` | Ya (Bearer) | `creator` (Owner) | Menghapus media (kompatibilitas Modul 4/5) |

---

## 1. Autentikasi (JWT)

### `POST /api/auth/register` (atau `/api/register`)
- **Auth**: Tidak
- **Role**: Public
- **Request Body (JSON)**:
  ```json
  {
    "name": "User Demo",
    "username": "user_demo",
    "email": "user.demo@flipplay.test",
    "password": "password123",
    "subscription_plan": "Premium Vibe",
    "role": "user"
  }
  ```
  - `username` dan `subscription_plan` opsional.
  - `role` opsional (`user` atau `creator`), default: `user`.
- **Response `201 Created`**:
  ```json
  {
    "message": "User registered successfully.",
    "user": {
      "id": 3,
      "name": "User Demo",
      "username": "user_demo",
      "email": "user.demo@flipplay.test",
      "subscription_plan": "Premium Vibe",
      "role": "user"
    }
  }
  ```

### `POST /api/auth/login` (atau `/api/login`)
- **Auth**: Tidak
- **Role**: Public
- **Request Body (JSON)**:
  ```json
  {
    "email": "shofwan@flipplay.test",
    "password": "password"
  }
  ```
- **Response `200 OK`**:
  ```json
  {
    "message": "Login berhasil.",
    "token_type": "bearer",
    "expires_in": 3600,
    "token": "<jwt_token>",
    "user": {
      "id": 1,
      "name": "Shofwan Alif",
      "username": "shofwan_alif",
      "email": "shofwan@flipplay.test",
      "subscription_plan": "FlipPlay! All-In-One Pass",
      "role": "creator"
    }
  }
  ```
- **Error `401 Unauthorized`**: kredensial salah.

### `GET /api/auth/me` (atau `/api/me`)
- **Auth**: Ya (`Authorization: Bearer <token>`)
- **Role**: All Authenticated (`user`, `creator`)
- **Response `200 OK`**: `{ "user": { ... } }`
- **Error `401 Unauthorized`**: token kosong, tidak valid, kedaluwarsa, atau sudah di-logout.

### `POST /api/auth/logout` (atau `/api/logout`)
- **Auth**: Ya (`Authorization: Bearer <token>`)
- **Role**: All Authenticated (`user`, `creator`)
- **Response `200 OK`**: `{ "message": "Berhasil logout." }`
- Setelah logout, token langsung masuk blacklist sehingga request berikutnya menggunakan token tersebut akan ditolak `401 Unauthorized`.

---

## 2. Katalog Media Publik

### `GET /api/media`
- **Auth**: Tidak
- **Role**: Public
- **Query Parameters (opsional)**:
  - `search` atau `title` — pencarian substring judul
  - `media_type` — `video` atau `reading`
  - `genre` — filter substring genre
  - `available` — `true` atau `false`
- **Response `200 OK`**:
  ```json
  {
    "data": [
      {
        "id": 1,
        "creator_id": 1,
        "creator": {
          "id": 1,
          "name": "Shofwan Alif",
          "username": "shofwan_alif",
          "role": "creator"
        },
        "code": "VID-001",
        "title": "Attack on Titan: Final Season",
        "media_type": "video",
        "media_type_label": "Streaming Video",
        "category": "Streaming Anime",
        "genre": "Action Fantasy",
        "release_year": 2023,
        "rating": 9.1,
        "available": true,
        "cover_path": "covers/contoh.png",
        "cover_url": "http://127.0.0.1:8000/storage/covers/contoh.png",
        "details": {
          "studio": "MAPPA Studio",
          "total_episodes": 28,
          "duration_per_episode": 24
        }
      }
    ]
  }
  ```

### `GET /api/media/{media}`
- **Auth**: Tidak
- **Role**: Public
- Mengembalikan objek `data` detail media beserta daftar `users` yang menyimpannya.

---

## 3. Koleksi Pribadi Pengguna (Protected)

### `GET /api/users/{user}/collection`
- **Auth**: Ya (Bearer)
- **Role**: Owner (`auth()->id() === $user->id`, mengembalikan `403` jika mencoba akses koleksi pengguna lain).
- **Response `200 OK`**: objek `data` user lengkap dengan `collection_count` dan array `collection`.

### `POST /api/users/{user}/collection`
- **Auth**: Ya (Bearer)
- **Role**: Owner
- **Request Body (JSON)**: `{ "media_id": 1 }`
- **Response `201 Created`**: koleksi terbaru user.
- **Error `409 Conflict`**: media sudah ada di koleksi.
- **Error `422 Unprocessable Content`**: media tidak tersedia (`available: false`) atau `media_id` tidak valid.

### `DELETE /api/users/{user}/collection/{media}`
- **Auth**: Ya (Bearer)
- **Role**: Owner
- **Response `200 OK`**: `{ "message": "Media berhasil dihapus dari koleksi pengguna." }`

---

## 4. Creator Studio & File Upload (Protected + Role `creator`)

Seluruh endpoint `/api/creator/*` dilindungi middleware **`auth:api`** dan **`role:creator`**. Pengguna tanpa token menerima **`401`**, dan pengguna dengan role `user` menerima **`403`**.

### `POST /api/creator/media`
- **Auth**: Ya (Bearer)
- **Role**: `creator`
- **Content-Type**: `multipart/form-data` (jangan set header `Content-Type` manual dari `fetch` ketika memakai `FormData`).
- **Form Fields**:
  - `code` *(nullable, string, max 20, unique)*
  - `title` *(required, string, max 255, unique)*
  - `media_type` *(required, `video` | `reading`)*
  - `category` *(required, string, max 100)*
  - `genre` *(required, string, max 100)*
  - `release_year` *(required, integer, 1900–2100)*
  - `rating` *(required, numeric, 0–10)*
  - `available` *(sometimes, boolean / `"true"` / `"false"`)*
  - `cover` *(nullable, file image: `jpg`, `jpeg`, `png`, `webp`, maks **2048 KB**)*
  - Field Video: `studio`, `total_episodes`, `duration_per_episode`
  - Field Reading: `author`, `total_chapters`, `total_volumes`
- **Response `201 Created`**: `data` media baru (beserta `cover_path` & `cover_url`) + `message`.

### `POST /api/creator/media/{media}` dengan `_method=PATCH` (Method Spoofing)
- **Auth**: Ya (Bearer)
- **Role**: `creator` (Owner — `403` jika milik creator lain)
- **Content-Type**: `multipart/form-data`
- Sertakan field `_method = PATCH` bersama field yang ingin diubah. Jika field `cover` tidak dikirim, cover lama tetap dipertahankan.

### `POST /api/creator/media/{media}/cover`
- **Auth**: Ya (Bearer)
- **Role**: `creator` (Owner)
- **Content-Type**: `multipart/form-data`
- **Field wajib**: `cover` *(file image `jpg`/`jpeg`/`png`/`webp`, maks 2048 KB)*.
- Menghapus file cover lama dari disk `public` lalu menyimpan file baru.

### `DELETE /api/creator/media/{media}`
- **Auth**: Ya (Bearer)
- **Role**: `creator` (Owner)
- Menghapus data media sekaligus menghapus file cover di `storage/app/public/covers/`.

---

## Format Error Umum

| Status | Arti | Contoh Response |
| --- | --- | --- |
| `401` | Belum login / token tidak valid / sudah logout | `{ "message": "Unauthenticated." }` |
| `403` | Role tidak sesuai atau bukan pemilik data | `{ "message": "Akses ditolak. Fitur ini hanya dapat diakses oleh role: creator." }` |
| `404` | Resource tidak ditemukan | `{ "message": "No query results for model ..." }` |
| `409` | Duplikat media di koleksi user | `{ "message": "Media sudah ada di dalam koleksi pengguna." }` |
| `422` | Error validasi Form Request | `{ "message": "...", "errors": { "title": ["Judul media wajib diisi."] } }` |
