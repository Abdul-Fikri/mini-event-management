# Mini Event Management System

Aplikasi web untuk membantu organisasi dan kepanitiaan mengelola event skala kecil: anggota, susunan panitia, rundown, tugas, pengadaan, keuangan, dan ekspor data.

> Status: aplikasi telah dipublikasikan melalui Vercel. Fitur yang tercatat di dokumentasi tetap perlu diuji pada environment aktual sebelum dianggap terverifikasi.

## Tech stack

- Next.js 16.4.5 App Router, React 19.3.0, JavaScript.
- Tailwind CSS 4.
- Supabase Auth, PostgreSQL, dan Storage.
- Supabase JavaScript Client dan `@supabase/ssr` untuk akses data (tanpa ORM saat ini).
- Zod 4 untuk validasi; lucide-react untuk ikon.

## Getting started

Prasyarat: Node.js yang kompatibel dengan Next.js 16, npm, dan project Supabase.

```bash
npm install
```

Buat `.env.local` di root project:

```env
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=

# Dibutuhkan untuk upload/hapus logo grup (server-only; gunakan salah satu)
SUPABASE_SECRET_KEY=
# Alternatif legacy:
# SUPABASE_SERVICE_ROLE_KEY=
```

Isi sendiri dari Supabase Dashboard. Variabel `SUPABASE_SECRET_KEY` atau `SUPABASE_SERVICE_ROLE_KEY` diperlukan untuk operasi privileged server seperti pengelolaan akun Panitia dan logo grup. Simpan key tersebut sebagai environment variable server-only di Vercel dan lokal; **jangan** memakai prefix `NEXT_PUBLIC_`, commit nilainya, atau membagikannya di chat. Jangan gunakan kedua key privileged di browser.

```bash
npm run dev
```

Buka http://localhost:3000.

### Supabase Storage untuk logo grup

Upload dan penghapusan logo dijalankan melalui Server Actions setelah server memverifikasi Owner. Operasi Storage memakai privileged key server-side karena jalur upload browser sebelumnya ditolak oleh RLS; pembaruan `groups.logo_url` tetap memakai client session Owner. Bucket `group-logos` bersifat public untuk pengiriman gambar, bukan untuk upload publik. Detail alurnya ada di [Project Handbook](docs/PROJECT_HANDBOOK.md) dan [Database & Migrations](docs/DATABASE_AND_MIGRATIONS.md).

## Scripts

| Command | Fungsi |
|---|---|
| `npm run dev` | Development server |
| `npm run lint` | ESLint |
| `npm run build` | Production build |
| `npm run start` | Menjalankan hasil build |

## Documentation

1. [Project Handbook](docs/PROJECT_HANDBOOK.md) — tujuan produk, fitur, arsitektur, role, dan alur.
2. [Database & Migrations](docs/DATABASE_AND_MIGRATIONS.md) — schema, migration, dan prosedur Supabase.
3. [Implementation Status](docs/IMPLEMENTATION_STATUS.md) — status implementasi, batasan, dan checklist pengujian.
4. [Master Vendor Requirements](docs/VENDOR_MASTER_REQUIREMENTS.md) — konsep vendor reusable lintas event (belum diimplementasikan).
5. [Clean Code Standards](docs/CLEAN_CODE_STANDARDS.md) — standar pemecahan file dan batas maksimal 600 baris.
6. [Pemetaan Rubrik UAS](docs/IMPLEMENTASI-RUBRIK-UAS.md) — bukti implementasi terhadap empat kriteria penilaian.
7. [Resources](docs/RESOURCES.md) — tautan project dan referensi resmi.

## Repository structure

```text
src/
  actions/       # Server Actions
  app/           # App Router pages, layouts, route handlers
  components/    # UI components
  lib/           # auth, Supabase clients, validators, helpers
  proxy.js       # Next.js 16 Proxy convention
supabase/
  schema.sql     # Initial schema; bukan migration incremental
  migrations/    # Perubahan database bertahap
docs/            # Dokumentasi resmi produk dan engineering
```

## Deployment

Production application: https://mini-event-management-gules.vercel.app

Vercel digunakan untuk deployment. Pemilik project mengelola deployment dan environment variables. Jangan melakukan deployment atau mengubah konfigurasi production tanpa instruksi eksplisit.

## Engineering notes

- Root aplikasi adalah repository root; source berada di `src/`.
- Jangan membuat ulang folder legacy `event-management/`.
- Jangan menjalankan ulang `supabase/schema.sql` pada database yang sudah berisi tabel.
- Jangan mengubah RLS, migration, atau data production tanpa review dan persetujuan.
- Dokumentasi di `docs/` ditujukan untuk developer dan pemelihara project. Instruksi kerja lokal untuk coding assistant, bila digunakan, dikelola terpisah dan tidak menjadi bagian dari dokumentasi produk.


## Code size standard

Source-code files must stay within 300–600 lines; 600 is a strict maximum, not a target. Prefer focused smaller files and review decomposition around 300–500 lines. See [Clean Code Standards](docs/CLEAN_CODE_STANDARDS.md).


### Master Vendor
Master Vendor kini sedang diimplementasikan pada PR #40: halaman Owner untuk CRUD/archive Vendor dan pilihan Vendor pada Pengadaan. Fitur memerlukan migration `20261201_vendor_master_and_procurement_reference.sql`, yang masih draft dan belum diterapkan ke Supabase. Lihat [Vendor Requirements](docs/VENDOR_MASTER_REQUIREMENTS.md) dan [Vendor Flow/Data Design](docs/VENDOR_MANAGEMENT_FLOW_AND_DATA_DESIGN.md).
