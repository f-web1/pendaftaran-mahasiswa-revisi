# Pendaftaran Mahasiswa Baru

> Platform berbasis web untuk mengelola proses pendaftaran mahasiswa baru secara digital, mulai dari registrasi akun, pengisian formulir, unggah dokumen, pemantauan status, hingga verifikasi oleh admin.

![PHP](https://img.shields.io/badge/PHP-8.0%2B-777BB4?logo=php&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0%2B-4479A1?logo=mysql&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-ES6-F7DF1E?logo=javascript&logoColor=black)

## Identitas Proyek

| Keterangan | Detail |
|---|---|
| Nama Proyek | Pendaftaran Mahasiswa Baru |
| Jenis Aplikasi | Sistem Informasi Berbasis Web |
| Arsitektur | Monorepo frontend dan backend |
| Frontend | HTML, CSS, JavaScript |
| Backend | PHP REST API |
| Database | MySQL / MariaDB |
| Tahun | 2026 |

## Tim Pengembang

| No. | Nama | NIM | Peran |
|---:|---|---|---|
| 1 | Fanzhi Sukma | 2303010134 | Ketua / UI-UX Designer |
| 2 | Fahri Ahmad Subhakti | 2303010138 | Frontend Developer |
| 3 | Tajul Fazarie | 2303010140 | Backend Developer |

## Fitur Utama

### Pendaftar

- Registrasi dan login akun.
- Pengisian formulir pendaftaran.
- Pemilihan program studi.
- Unggah dokumen persyaratan.
- Pengiriman formulir pendaftaran.
- Pemantauan status pendaftaran.
- Dashboard, tagihan, KRS, dan akademik demonstrasi.

### Admin

- Dashboard statistik pendaftaran.
- Daftar dan detail data pendaftar.
- Filter data berdasarkan status atau program studi.
- Verifikasi dan perubahan status pendaftaran.
- Pengelolaan data program studi melalui API.

## Struktur Repository

```text
Pendaftaran-Mahasiswa-Baru/
├── backend/
│   ├── api/
│   │   ├── routes/
│   │   ├── config.php
│   │   ├── index.php
│   │   ├── jwt.php
│   │   └── utils.php
│   ├── uploads/
│   │   └── .gitkeep
│   └── .env.example
├── database/
│   └── pendaftaran_mahasiswa.sql
├── docs/
│   ├── API.md
│   ├── SETUP.md
│   └── TROUBLESHOOTING.md
├── frontend/
│   ├── admin/
│   ├── mahasiswa/
│   ├── css/
│   ├── js/
│   ├── index.html
│   ├── login.html
│   └── register.html
├── .env.example
├── .gitignore
├── README.md
└── router.php
```

## Arsitektur Sistem

```text
Browser
   │
   ├── Frontend HTML, CSS, JavaScript
   │
   └── PHP Router
          │
          ├── REST API + JWT Authentication
          │
          └── MySQL / MariaDB
```

## Prasyarat

- PHP 8.0 atau lebih baru.
- Ekstensi PHP `pdo_mysql`.
- MySQL atau MariaDB.
- Laragon, XAMPP, atau PHP CLI.

## Cara Menjalankan

### 1. Clone repository

```bash
git clone https://github.com/USERNAME/Pendaftaran-Mahasiswa-Baru.git
cd Pendaftaran-Mahasiswa-Baru
```

### 2. Impor database

```powershell
mysql -u root < database\pendaftaran_mahasiswa.sql
```

Atau impor file `database/pendaftaran_mahasiswa.sql` lewat phpMyAdmin.

### 3. Buat konfigurasi environment

```powershell
Copy-Item backend\.env.example backend\.env
```

Sesuaikan `DATABASE_URL` pada file `backend/.env` dengan kredensial MySQL lokal.

### 4. Jalankan server

```powershell
php -S 127.0.0.1:8000 router.php
```

Buka aplikasi pada:

```text
http://127.0.0.1:8000
```

## Akun Demonstrasi

| Peran | Email | Password |
|---|---|---|
| Admin | `admin@example.com` | `admin123` |

> Ganti kredensial demonstrasi sebelum proyek digunakan di lingkungan selain lokal.

## Endpoint API Ringkas

| Metode | Endpoint | Keterangan |
|---|---|---|
| `GET` | `/api/health` | Status API |
| `POST` | `/api/auth/register` | Registrasi pendaftar |
| `POST` | `/api/auth/login` | Login pengguna |
| `GET` | `/api/programs` | Daftar program studi |
| `GET` | `/api/applications/me` | Data pendaftaran pengguna |
| `POST` | `/api/applications/me/submit` | Mengirim pendaftaran |
| `GET` | `/api/admin/stats` | Statistik admin |
| `GET` | `/api/admin/applications` | Data pendaftar |
| `PATCH` | `/api/admin/applications/{id}/status` | Update status pendaftaran |

Dokumentasi endpoint lengkap tersedia di [docs/API.md](docs/API.md).

## Dokumentasi

- [Panduan instalasi](docs/SETUP.md)
- [Dokumentasi API](docs/API.md)
- [Troubleshooting](docs/TROUBLESHOOTING.md)
- [Publikasi ke GitHub](docs/GITHUB.md)

## Catatan Keamanan

- File `backend/.env` tidak diunggah ke repository.
- Berkas pribadi pendaftar pada `backend/uploads/` tidak diunggah ke GitHub.
- Ganti `SECRET_KEY`, kredensial database, serta akun demonstrasi sebelum deployment.
- Gunakan HTTPS dan pembatasan akses folder upload pada server produksi.
