# Project Handbook — Mini Event Management System

Dokumen utama untuk memahami produk, arsitektur, fitur, dan cara kerja aplikasi.

- Repository: https://github.com/Abdul-Fikri/mini-event-management
- Last reviewed: 26 November 2026
- Active app root: repository root
- Source directory: \`src/\`

## 1. Tujuan produk

Mini Event Management membantu Owner/organisasi mengelola kebutuhan event skala kecil dalam satu tempat. Data organisasi dan event dipisahkan: seseorang bisa menjadi anggota organisasi, tetapi belum tentu menjadi panitia untuk setiap event.

Prinsip domain terpenting:

- \`groups\` mewakili organisasi/grup Owner.
- \`members\` adalah direktori orang/anggota dalam grup.
- \`events\` adalah event milik grup.
- \`event_members\` adalah daftar anggota yang benar-benar ditugaskan pada event tertentu.
- \`event_divisions\` adalah master divisi khusus per event; penugasan panitia memilih divisi dari daftar tersebut, bukan mengetik nama divisi bebas.
- Hanya anggota dengan relasi \`event_members\` pada event yang sama yang boleh dipilih sebagai PIC/petugas rundown, tugas, dan pengadaan.


### Aturan tanggal event dan histori operasional

Tanggal hari ini untuk aturan event menggunakan zona waktu **Asia/Jakarta (WIB)** agar konsisten dengan tanggal yang dipilih pengguna.

- Saat membuat event, tanggal mulai wajib hari ini atau setelahnya. Tanggal selesai bersifat opsional; jika diisi, tanggalnya wajib hari ini atau setelahnya dan tidak boleh sebelum tanggal mulai.
- Saat mengedit event lama, tanggal lampau yang sudah tersimpan boleh dipertahankan tanpa perubahan. Jika tanggal mulai atau selesai diubah, nilai barunya wajib hari ini atau setelahnya.
- Tanggal rundown (`schedule_items.item_date`) harus berada di dalam rentang tanggal event. Tanggal lampau tetap boleh dicatat jika masih berada dalam rentang event, termasuk untuk histori event yang sudah berjalan/selesai.
- Deadline tugas (`tasks.due_date`) bersifat opsional dan fleksibel: dapat diisi tanggal lampau, hari ini, atau mendatang, serta dapat diubah kapan saja. Tidak ada batas minimum/maksimum tanggal; deadline lampau dapat digunakan untuk mencatat tugas terlambat.
- Tanggal transaksi (`transactions.trx_date`) boleh lampau untuk pencatatan histori keuangan.
- Semua input nominal rupiah (target anggaran event, anggaran kategori, transaksi, dan harga satuan pengadaan) otomatis menampilkan pemisah ribuan titik saat diketik, misalnya `500000` menjadi `500.000`. Validator menerima angka biasa maupun format bertitik, lalu menormalisasikannya menjadi number sebelum disimpan. Anggaran kategori boleh bernilai 0; nominal transaksi harus lebih dari 0.
- Setelah CRUD data panitia, rundown, tugas, pengadaan, atau keuangan berhasil, pengguna dikembalikan ke subhalaman event yang sama tempat aksi dilakukan (bukan selalu ke Overview). Nilai `return_to` divalidasi di Server Action dan hanya menerima rute subhalaman dalam event yang sama.
- Tanggal pembelian pengadaan (procurement_items.purchased_date) boleh lampau untuk mencatat tanggal pembelian sebenarnya. Saat item baru dibuat sebagai Sudah dibeli/Siap digunakan atau status berubah ke salah satu status tersebut, tanggal kosong otomatis memakai hari ini di Asia/Jakarta. Untuk item lama yang sudah berstatus dibeli tetapi belum memiliki tanggal, sistem tidak menebak tanggal; isi tanggal sebenarnya sebelum sinkronisasi manual.

### Integrasi Pengadaan dan Keuangan

Pengadaan dan Keuangan tetap merupakan dua halaman dengan tanggung jawab berbeda, tetapi memakai transaksi yang saling terhubung:

- **Diminta** berarti kebutuhan diajukan, belum menjadi komitmen dan belum menjadi pengeluaran.
- **Dipesan** berarti pesanan sudah dikonfirmasi. Nilai estimasi totalnya masuk ke komitmen anggaran, tetapi belum mengurangi saldo kas dan belum dihitung sebagai pengeluaran aktual.
- Data lama dengan status `requested` tetap dianggap Diminta setelah migration; ubah manual menjadi Dipesan jika pesanan tersebut sebenarnya sudah dikonfirmasi.
- **Sudah dibeli** atau **Siap digunakan** berarti pembelian telah terjadi. Harga aktual satuan wajib lebih dari Rp0; database otomatis membuat atau memperbarui satu transaksi bertipe expense pada tabel transactions.
- Total transaksi pembelian dihitung dari harga aktual satuan dikali jumlah dan dibulatkan ke Rupiah terdekat. Tanggal transaksi mengikuti tanggal pembelian; jika kosong, tanggal hari ini Asia/Jakarta digunakan.
- Pengadaan dapat memilih kategori anggaran. Kategori, deskripsi, tanggal, supplier/referensi, dan nominal transaksi otomatis mengikuti perubahan pada item pengadaan.
- Transaksi yang berasal dari Pengadaan diberi penanda sumber dan dikelola dari halaman Pengadaan. Transaksi manual yang dibuat langsung dari Keuangan tetap dapat diedit/dihapus.
- Constraint unik pada transactions.procurement_item_id mencegah satu item pengadaan membuat transaksi otomatis lebih dari satu kali.
- Jika item Pengadaan dihapus setelah dibeli, transaksi pengeluarannya tetap disimpan sebagai histori; relasi item dilepas dan referensi sumber Pengadaan tetap ada.
- Item berstatus Dipesan ditampilkan di Keuangan sebagai komitmen. Rumus sisa setelah komitmen = total anggaran kategori dikurangi pengeluaran aktual dikurangi komitmen. Saldo kas tetap = pemasukan dikurangi pengeluaran aktual.
- Item lama yang sudah dibeli sebelum integrasi tidak di-backfill otomatis. Item tersebut dapat disinkronkan satu per satu dari halaman Pengadaan setelah pengguna memastikan pembelian belum dicatat manual di Keuangan. Jika tanggal pembelian lama belum tersedia, isi tanggal sebenarnya pada form sebelum sinkronisasi; sistem tidak menebak tanggal histori.

Aturan validasi tanggal mulai/selesai dari PR #18 diterapkan melalui atribut `min` pada form dan validasi Zod di Server Action; aturan itu sendiri tidak memerlukan migration atau rewrite data. Fitur siklus hidup/status otomatis menambahkan kolom timeline dan mode status melalui migration `20261112_event_lifecycle_automation.sql`; lihat bagian siklus hidup di bawah.

## 2. Tech stack aktual

| Area | Teknologi |
|---|---|
| Web framework | Next.js 16.4.5, App Router |
| UI | React 19.3.0 |
| Bahasa | JavaScript |
| Styling | Tailwind CSS 4 |
| Database | Supabase PostgreSQL |
| Authentication | Supabase Auth |
| File storage | Supabase Storage |
| Database access | Supabase JS Client + \`@supabase/ssr\` |
| Validation | Zod 4 |
| Icons | lucide-react |
| Deployment | Vercel |

### ORM dan query

Project saat ini **tidak menggunakan ORM** seperti Prisma, Drizzle, atau Eloquent. Query database dilakukan melalui Supabase JavaScript Client, misalnya:

\`\`\`js
const { data, error } = await supabase
  .from("events")
  .select("id, name, status")
  .eq("group_id", group.id);
\`\`\`

Supabase Client adalah client/query builder untuk Supabase Data API, bukan ORM dengan model dan unit-of-work seperti Eloquent. Migration database dikelola sebagai file SQL.

## 3. Role dan alur pengguna

### Owner

- Login melalui Supabase Auth.
- Memiliki satu grup melalui relasi \`groups.owner_id\`.
- Mengelola anggota grup dan event.
- Mengelola master divisi khusus per event pada tab Panitia, lalu menambahkan anggota grup dan memilih divisinya dari dropdown.
- Mengelola rundown, tugas, pengadaan, dan keuangan event.
- Membuat undangan agar anggota dapat menghubungkan akun Supabase Auth dengan data anggota.

### Panitia

- Diwakili oleh baris \`members\`.
- Akun login dihubungkan melalui \`members.auth_user_id\` setelah undangan diklaim.
- Hanya melihat event tempat anggota tersebut tercatat pada \`event_members\`.
- Workspace Panitia saat ini bersifat read-only: melihat informasi event, rundown, tugas, dan pengadaan. Jangan menjanjikan fitur edit/status tugas dari akun Panitia sebelum source berubah dan diuji.


### Panitia membuat grup Owner sendiri (PR fitur aktif)

- Panitia membuka **Pengaturan profil** dari header workspace Panitia.
- Jika belum memiliki grup Owner, halaman menampilkan form untuk membuat satu grup milik sendiri. Setelah grup dibuat, akun menjadi Owner pada grup baru dan masuk ke dashboard Owner.
- Keanggotaan Panitia pada grup asal tidak berubah; satu akun dapat menjadi Panitia di grup A dan Owner di grup B.
- Login tetap mengarahkan akun yang terhubung sebagai Panitia ke workspace Panitia secara default.
- Untuk akun yang juga memiliki grup Owner, masuk ke workspace Owner harus melalui tombol **Buka dashboard Owner** di Pengaturan profil. Cookie workspace diatur server-side; akses langsung ke `/dashboard` tanpa pilihan Owner akan kembali ke workspace Panitia.
- Route `/onboarding` untuk akun yang sudah terhubung sebagai Panitia mengarahkan ke Pengaturan profil agar alur pembuatan grup tidak muncul sebagai perpindahan role otomatis.
- MVP saat ini tetap membatasi satu grup Owner per akun (unique `groups.owner_id`); belum ada multi-organization switcher atau beberapa grup Owner per akun.
- Tidak ada migration database baru untuk alur ini: memakai tabel `groups` dan Server Action `createGroup` yang sudah ada. Uji login/logout, pembuatan grup, cookie workspace, dan RLS pada Preview/Supabase test sebelum merge.

### Perbedaan anggota grup dan panitia event

Contoh: Seseorang sudah terdaftar di organisasi "Makrab", tetapi belum ditambahkan ke Event 12.

- Dia muncul di direktori Anggota Panitia grup.
- Dia belum menjadi anggota susunan panitia Event 12.
- Dia tidak boleh muncul sebagai PIC rundown, penanggung jawab tugas, atau PIC pengadaan Event 12.
- Setelah Owner menambahkannya ke tab Panitia Event 12, barulah dia tersedia pada pilihan PIC/petugas event itu.

Aturan ini sudah diterapkan pada dropdown dan Server Actions untuk rundown, tugas, serta pengadaan. Perubahan tersebut tercatat pada PR #5 yang sudah merged.

## 4. Modul aplikasi

Status rinci dan checklist pengujian berada di [Implementation Status](IMPLEMENTATION_STATUS.md).

| Modul | Fungsi |
|---|---|
| Authentication | Register/login dan pengelolaan sesi Supabase |
| Onboarding | Membuat/melengkapi grup Owner |
| Dashboard | Ringkasan event, anggota, tugas, keuangan, dan pengadaan |
| Anggota Panitia | CRUD direktori anggota grup |
| Event | CRUD event |
| Susunan Panitia | CRUD master divisi per event; menugaskan anggota grup ke event dan memilih divisi dari dropdown, lalu mengatur jabatan/tanggung jawab |
| Rundown | CRUD agenda/timeline kegiatan dan PIC |
| Tugas | Kanban pekerjaan dengan empat kolom status, drag-and-drop, pilihan status alternatif, serta CRUD pekerjaan, PIC, deadline, dan prioritas |
| Pengadaan | CRUD kebutuhan, kuantitas, estimasi/aktual, supplier, PIC, kategori, tanggal dan status; Dipesan menjadi komitmen dan Sudah dibeli otomatis membuat pengeluaran |
| Master Vendor | **Direncanakan**: direktori vendor reusable milik grup yang dapat digunakan pada berbagai event; requirements di `VENDOR_MASTER_REQUIREMENTS.md` |
| Keuangan | Kategori anggaran, seluruh transaksi pemasukan/pengeluaran, komitmen pembelian dari Pengadaan, dan saldo kas |
| Ekspor | XLSX rundown, susunan panitia, anggota, daftar tugas, pengadaan, dan transaksi keuangan dengan Excel Table berheader biru, baris bergantian, filter, freeze header, serta border sel |
| Workspace Panitia | Melihat event yang ditugaskan dan detail operasional read-only |
| Pengaturan | Profil grup dan logo |

## 5. Arsitektur aplikasi

### App Router

Seluruh route aktif berada di \`src/app/\`.

- \`src/app/layout.js\`: root HTML layout, font, metadata, CSS global.
- \`src/app/(app)/layout.js\`: layout Owner/private app menggunakan \`AppShell\`.
- \`src/app/(auth)/layout.js\`: layout autentikasi.
- \`src/app/(panitia)/panitia/\`: workspace Panitia.
- \`src/app/(public)/contoh-event/\`: katalog publik.
- \`src/app/api/\`: Route Handlers, termasuk ekspor XLSX dan CSV.
- \`src/app/(app)/events/[id]/\`: dynamic route detail event dan nested section.

### Server dan Client Components

Default komponen halaman/layout adalah Server Component. Gunakan Client Component hanya saat perlu interaksi browser/state/hooks. Data privat sebaiknya diambil di server, bukan dikirim melalui fetch client tanpa alasan.

### Rendering yang sudah ditemukan

- \`/contoh-event\`: \`dynamic = "force-static"\` untuk konten publik contoh.
- \`/dashboard\`: \`dynamic = "force-dynamic"\` karena membutuhkan sesi dan data per Owner.
- Halaman event memakai dynamic route \`[id]\` dan data Supabase berdasarkan grup Owner.

### Next.js 16 Proxy

File \`src/proxy.js\` memakai konvensi Proxy Next.js 16 untuk memperbarui sesi Supabase dan redirect berdasarkan status login. Pada Next.js 16, nama konvensi \`middleware.js\` telah diganti menjadi \`proxy.js\`.

Proxy bukan satu-satunya lapisan keamanan. Server Component, Server Actions, Route Handlers, helper otorisasi, dan RLS tetap harus memvalidasi akses.

## 6. Pola Supabase di source

- \`src/lib/supabase/client.js\`: browser client, hanya publishable key.
- \`src/lib/supabase/server.js\`: server client untuk Server Components, Server Actions, dan Route Handlers.
- \`src/lib/supabase/proxy.js\`: refresh sesi dan redirect.
- \`src/lib/supabase/admin.js\`: privileged Supabase client dengan guard \`server-only\`; hanya untuk operasi server yang memang membutuhkan bypass RLS.
- \`src/lib/auth.js\`: helper autentikasi/otorisasi Owner dan Panitia.
- \`src/actions/group-logo.js\`: Server Actions upload dan penghapusan logo grup.
- \`src/lib/validators/\`: schema Zod.
- \`src/actions/\`: Server Actions untuk mutasi data.
- \`src/actions/event-divisions.js\`: CRUD master divisi event dengan validasi Owner dan scope grup/event.

Gunakan server client dari \`src/lib/supabase/server.js\` di server. Jangan membuat Supabase client global yang menyimpan cookie/session lintas request.

Environment variable yang digunakan:

- \`NEXT_PUBLIC_SUPABASE_URL\`
- \`NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY\`
- \`SUPABASE_SECRET_KEY\` **atau** \`SUPABASE_SERVICE_ROLE_KEY\` (server-only; dibutuhkan untuk upload/hapus logo grup)

Jangan menuliskan nilainya ke dokumentasi, source, issue, screenshot, atau chat. Jangan pernah mengekspos secret/service-role key ke browser atau memberi prefix \`NEXT_PUBLIC_\` pada key privileged.

### Alur logo grup

- Form \`GroupLogoForm\` memanggil \`uploadGroupLogo()\` dan \`removeGroupLogo()\`; browser tidak mengunggah langsung ke Storage.
- Server Action memanggil \`requireGroup()\` lebih dahulu untuk memastikan sesi Owner dan grup aktif.
- File dibatasi maksimal 2 MB, MIME JPG/PNG/WebP, dan signature isi file diverifikasi di server.
- \`src/lib/supabase/admin.js\` membuat client privileged yang diberi guard \`server-only\`. Key hanya digunakan di server untuk operasi Storage pada bucket \`group-logos\`.
- Setelah upload, URL disimpan ke \`groups.logo_url\` memakai Supabase server client berbasis sesi Owner, dengan filter \`group.id\` dan \`owner.id\`.
- Bucket public hanya membuat URL gambar dapat dibaca publik; upload/penghapusan tetap melalui Server Action yang memverifikasi Owner.
- Karena privileged key melewati RLS Storage, pemeriksaan Owner di Server Action adalah batas keamanan wajib. Jangan memindahkan admin client ke Client Component atau memakai key tersebut untuk operasi tanpa otorisasi.
- Perubahan final ini masuk melalui PR #16 (merge commit \`a45c594346dcedc4c993a5f0bea17543994aa6da\`). Pemilik kemudian mengonfirmasi upload logo berhasil; pengujian penghapusan setelah perubahan final tetap dicatat terpisah dalam UAT.

## 7. Keamanan dan otorisasi

- Owner harus dibuktikan melalui sesi Supabase Auth dan relasi grup miliknya.
- Panitia harus dibuktikan melalui \`members.auth_user_id\` dan assignment pada event.
- Batasi query dengan \`group_id\` dan/atau \`event_id\` yang telah diverifikasi di server.
- Server Actions wajib memvalidasi input dan otorisasi; validasi UI saja tidak cukup.
- RLS Supabase adalah lapisan pertahanan database. Jangan menonaktifkan RLS untuk memperbaiki error aplikasi.
- Jangan menganggap Proxy sebagai pengganti otorisasi server/RLS.
- Jangan mengirim token invitation mentah atau secret ke log.
- Export data harus tetap melalui autentikasi dan scope grup/event; file rundown, susunan panitia, anggota, tugas, pengadaan, dan transaksi keuangan menggunakan XLSX.


### Export format and relationship safety

- Export pada halaman Ekspor menggunakan XLSX untuk anggota, susunan panitia, rundown, daftar tugas, pengadaan, dan transaksi keuangan.
- XLSX harus berupa workbook valid dengan Excel Table, header biru, row banding, autofilter, freeze header, lebar kolom yang terbaca, dan border tipis pada sel. Jangan hanya memberi ekstensi .xlsx pada CSV.
- Export menggunakan endpoint terautentikasi dan dibatasi pada grup/event Owner yang sedang diakses. Anggota merupakan direktori tingkat grup; susunan panitia, rundown, tugas, pengadaan, dan transaksi keuangan dibatasi pada event aktif.
- Finance XLSX harus mengikuti workbook contoh pengguna `panggung-transaksi-keuangan-rapi.xlsx` sebagai acuan visual dan struktur—jangan membuat desain baru. Sheet `Ringkasan` memakai susunan tetap: judul dan catatan di baris 1–2, tabel indikator mulai baris 4, rincian kategori mulai baris 14, header kategori baris 15, data kategori mulai baris 16, baris Total, dan pesan validasi total. Sheet `Riwayat Transaksi` memakai urutan kolom Jenis, Tanggal, Deskripsi, Nominal, Kategori, Dicatat oleh, Referensi; lebar kolom 14/14/34/18/18/18/22. Gunakan warna header #1F3864, teks header putih, border tipis abu-abu #BFBFBF pada setiap cell, font/row height/column width serta format Rupiah dan tanggal sesuai contoh. Nilai uang dan tanggal harus disimpan sebagai tipe numerik/tanggal Excel, bukan string berformat. Ringkasan menghitung target anggaran event, total anggaran kategori, total pemasukan, pengeluaran aktual, saldo kas (pemasukan − pengeluaran), komitmen pengadaan hanya untuk jenis `purchase` berstatus `ordered` (estimasi harga satuan × jumlah; peminjaman dan inventaris tidak dihitung), sisa anggaran kategori setelah pengeluaran dan komitmen, jumlah transaksi, serta rincian per kategori (anggaran/aktual/komitmen/sisa). Pengeluaran dan komitmen tanpa kategori tetap masuk total keseluruhan dan ditampilkan terpisah bila ada. Jangan menghitung transaksi otomatis dari Pengadaan dua kali.
- **Jangan menebak nama foreign key pada Supabase nested select.** Periksa constraint yang benar pada database (termasuk foreign key komposit yang menyertakan group_id) atau migration/schema yang benar-benar diterapkan. Nama constraint dapat berbeda dari pola sederhana table_column_fkey; contoh relasi PIC rundown: schedule_items_pic_member_id_group_id_fkey; relasi assignee tugas: tasks_assigned_to_group_id_fkey; relasi kategori transaksi: transactions_category_id_event_id_fkey; relasi pencatat transaksi: transactions_recorded_by_group_id_fkey.
- Jika query export gagal, cek log server dengan tipe export dan kode/pesan error Supabase; jangan hanya mengubah UI atau format file. Setelah memperbaiki relasi/query, verifikasi unduhan nyata untuk data berisi PIC dan data tanpa PIC, serta pastikan Excel membuka file tanpa recovery warning.
- Tombol XLSX menggunakan fetch/blob agar halaman tidak berpindah ke API saat file disiapkan. Pertahankan error feedback dan loading state; hindari full-page navigation untuk export XLSX.

## 8. Database dan relasi inti

Schema awal berada di \`supabase/schema.sql\`. Migration incremental berada di \`supabase/migrations/\`.

Tabel utama yang ada di schema awal:

| Tabel | Kegunaan |
|---|---|
| \`groups\` | Organisasi/grup Owner |
| \`members\` | Direktori anggota grup |
| \`events\` | Event milik grup |
| \`event_members\` | Assignment anggota ke event, termasuk referensi divisi yang dipilih |
| \`event_divisions\` | Master divisi yang dikelola Owner untuk masing-masing event |
| \`schedule_items\` | Rundown |
| \`tasks\` | Daftar tugas |
| \`procurement_items\` | Pengadaan |
| \`budget_categories\` | Kategori anggaran |
| \`transactions\` | Pemasukan/pengeluaran |

Migration menambahkan relasi akun Panitia dan invitation, dukungan logo grup/Storage policy, serta integrasi Pengadaan–Keuangan: kategori/tanggal pembelian pada item pengadaan, relasi transaksi ke item, dan trigger sinkronisasi otomatis. Detail dan prosedur operasional ada di [Database & Migrations](DATABASE_AND_MIGRATIONS.md).

**Status penerapan migration ke Supabase production harus diverifikasi melalui migration history/database aktual.** Keberadaan file SQL di GitHub tidak membuktikan bahwa SQL tersebut sudah diterapkan.

## 9. Menjalankan project

\`\`\`bash
npm install
npm run dev
\`\`\`

Environment file \`.env.local\` harus tersedia di root. Jangan commit file tersebut.

Quality checks:

\`\`\`bash
npm run lint
npm run build
\`\`\`

Jalankan keduanya setelah perubahan kode yang relevan. Catat hasil sebenarnya; jangan mengklaim lolos jika belum dieksekusi.

## 10. Deployment

Vercel digunakan untuk production. Pemilik project mengelola deployment dan environment variables. Default branch repository adalah \`main\`; pastikan deployment production mengikuti konfigurasi branch di Vercel sebelum menyimpulkan suatu PR sudah live.

Jangan deploy, mengubah env production, atau mengubah domain tanpa instruksi eksplisit pemilik project.

## 11. Batasan dan keputusan yang diketahui

1. Workspace Panitia read-only pada source yang diperiksa.
2. Export XLSX tipe \`members\` mengambil semua anggota grup, bukan hanya anggota yang terdaftar pada event. Export XLSX \`committee\` hanya mengambil penugasan pada event aktif. Jangan ubah scope tersebut tanpa keputusan produk.
3. Fitur yang ditemukan di source belum otomatis berarti lulus E2E test.
4. Dashboard pernah mencapai Performance 96 dan halaman event/Panitia pernah menunjukkan Performance 91. Pengujian Vercel terbaru dilaporkan mendapat Performance 82; route dan kondisi pengujian terbaru belum dicatat. Angka Lighthouse dapat berubah menurut device, cache, ekstensi browser, dan kondisi jaringan.
5. Lighthouse menunjukkan bfcache tidak tersedia pada halaman privat karena \`Cache-Control: no-store\`; jangan melemahkan kebijakan cache privat hanya demi skor.
6. Pada audit unused JavaScript, mayoritas transfer yang terlihat berasal dari Chrome extensions. Pengukuran harus dilakukan tanpa ekstensi untuk mengukur bundle aplikasi secara lebih representatif.

## 12. Dokumen terkait

- [Database & Migrations](DATABASE_AND_MIGRATIONS.md)
- [Implementation Status](IMPLEMENTATION_STATUS.md)
- [Event Lifecycle Requirements](EVENT_LIFECYCLE_REQUIREMENTS.md)
- [Event Divisions Requirements](EVENT_DIVISIONS_REQUIREMENTS.md)
- [Resources](RESOURCES.md)
- [Role Owner dan Panitia](ROLE-OWNER-PANITIA.md)
- [Master Vendor Requirements](VENDOR_MASTER_REQUIREMENTS.md) — konsep direktori vendor reusable untuk organisasi/event
- [Clean Code Standards](CLEAN_CODE_STANDARDS.md) — batas ukuran file dan prinsip pemecahan modul
- [Undangan Panitia](UNDANGAN-PANITIA.md)
- [Implementasi Rubrik UAS](IMPLEMENTASI-RUBRIK-UAS.md)

## 13. Siklus hidup dan mode status event

Status event memiliki dua mode yang dapat dipilih Owner:

- **Otomatis**: status efektif dihitung dari tanggal timeline dalam zona waktu Asia/Jakarta. Event baru menggunakan mode ini secara default.
- **Manual**: status yang dipilih Owner tetap digunakan dan tidak berubah hanya karena tanggal berganti. Event yang sudah ada sebelum migration tetap berada pada mode ini agar status historisnya tidak berubah.

Timeline mendukung tanggal mulai perencanaan (opsional), mulai persiapan (opsional), mulai event (wajib), selesai event (opsional), dan akhir evaluasi (opsional). Tanggal perencanaan dan persiapan harus diisi bersama dan berurutan sebelum event dimulai. Jika tanggal selesai event kosong, event dianggap berlangsung satu hari. Jika akhir evaluasi diisi, status Evaluasi berlaku sampai tanggal tersebut; setelahnya status menjadi Selesai.

Urutan status otomatis: Direncanakan → Perencanaan → Persiapan → Berlangsung → Evaluasi (jika digunakan) → Selesai. Status Dibatalkan dipilih secara manual dengan mengubah mode ke Manual. Mengubah kembali ke Otomatis akan melanjutkan perhitungan berdasarkan timeline.

Status otomatis dihitung saat data dibaca oleh resolver bersama; tidak memerlukan cron atau perubahan status berkala di database. Dashboard, daftar event, ruang kerja Owner, dan tampilan event Panitia harus memakai resolver yang sama. Rincian aturan dan acceptance criteria ada di `docs/EVENT_LIFECYCLE_REQUIREMENTS.md`.


## 14. Master divisi per event

Divisi dikelola sebagai master data khusus untuk satu event, bukan daftar global grup. Dengan begitu, satu grup dapat memakai susunan divisi yang berbeda pada event yang berbeda.

- Tab Panitia menampilkan tombol Tambah divisi untuk membuka form pembuatan cepat tanpa meninggalkan halaman, serta tombol Kelola divisi yang membuka halaman khusus `/events/[id]/panitia/divisions`.
- Seluruh daftar dan pengelolaan divisi (lihat, cari, tambah, ubah nama/deskripsi, dan hapus) tersedia pada halaman khusus Kelola divisi agar halaman Panitia tetap ringkas. Setelah quick-add berhasil, pengguna kembali ke tab Panitia.
- Form penugasan anggota memilih divisi dari dropdown master data. Nama divisi tidak lagi diketik bebas pada form penugasan.
- Nama divisi harus unik tanpa membedakan huruf besar/kecil dalam event yang sama.
- Saat divisi diubah namanya, label pada penugasan, workspace Panitia, dan ekspor CSV ikut diperbarui.
- Saat divisi dihapus, referensi master pada penugasan dilepas, tetapi teks nama lama tetap disimpan sebagai label historis agar tampilan Panitia dan CSV tidak kehilangan informasi.
- Migration 20261112_event_divisions.sql membuat tabel event_divisions, menambahkan event_members.division_id, dan mengonversi nilai divisi lama menjadi master data tanpa menghilangkan labelnya.
- CRUD divisi hanya tersedia bagi Owner. Panitia tetap read-only dan hanya dapat membaca metadata divisi untuk event yang memang ditugaskan.
- Halaman khusus Kelola divisi menyediakan pencarian berdasarkan nama dan deskripsi divisi serta pagination lima data per halaman.
- Susunan panitia menyediakan filter berdasarkan divisi (semua divisi, divisi tertentu, atau tanpa divisi aktif) dan pencarian berdasarkan nama anggota, kontak, divisi, jabatan, serta tanggung jawab.
- Pencarian dan filter dapat digunakan bersamaan; jumlah hasil ditampilkan dan tersedia pesan ketika tidak ada data yang cocok.
- Daftar divisi dan susunan panitia menampilkan maksimal lima data per halaman dengan navigasi Sebelumnya/Berikutnya. Perubahan pencarian/filter mengembalikan daftar ke halaman pertama.
- Tombol Kelola divisi pada tab Panitia membuka halaman khusus yang hanya berisi pengelolaan divisi. Daftar susunan panitia tetap memiliki tombol Lihat semua untuk membuka halaman khusus panitia.
- Filter dan kata kunci susunan panitia dibawa ke halaman khusus saat Lihat semua dipilih. Tersedia tautan kembali ke tab Panitia, dan aksi simpan/hapus kembali ke halaman tempat aksi dilakukan.
- Tampilan Owner pada tab Panitia menggunakan bahasa visual Polar Bear/Stitch yang lembut: permukaan putih, panel biru pucat, aksen biru secukupnya, teks slate, dan border netral tipis. Area Divisi event dan Susunan panitia dipisahkan sebagai panel yang jelas; setiap anggota tampil pada kartu tersendiri dengan identitas, divisi/jabatan, kontak, dan tanggung jawab yang mudah dipindai. Form dan pagination memakai aksen yang sama.
- PR #30 memperluas fondasi visual ke shell Owner (topbar, sidebar/mobile navigation), event header/subnavigation, palette global, shared controls, dan kartu Anggota Panitia.
- Follow-up PR #31 (`feat/stitch-management-ui-polish`, masih open dan belum merged) menyamakan Dashboard, Event/Member, Rundown, Tugas, Pengadaan, Keuangan, Ekspor, form CRUD, event overview, dan Pengaturan Grup dengan permukaan putih, panel netral lembut, border tipis, serta aksen biru yang terkendali. Bagian Divisi event tidak memakai tile ordinal dekoratif seperti `01`.
- Penyegaran ini bersifat presentasi saja. Alur CRUD, data, authorization, route, search/filter, pagination, dan database tetap dipertahankan.


## 15. Pagination daftar pengelolaan event

Agar halaman pengelolaan tetap ringkas saat jumlah data bertambah, daftar operasional event menggunakan batas tampilan lima data per halaman. Pengecualian untuk Tugas: halaman utamanya menampilkan seluruh tugas yang dimuat dalam kolom Kanban sesuai status.

- Rundown menampilkan maksimal lima kegiatan per halaman. Tombol **Lihat semua rundown** membuka `/events/[id]/rundown/all`.
- Halaman Tugas utama (`/events/[id]/tugas`) menampilkan Kanban dengan empat kolom status: Belum dikerjakan, Sedang dikerjakan, Selesai, dan Terhambat. Setiap kolom memiliki warna dan ikon pembeda; kartu dapat dipindahkan dengan drag-and-drop untuk memperbarui status.
- Setiap kartu Kanban menyediakan aksi edit dan hapus, serta tombol **Tambah tugas** tersedia di bagian atas papan. Pilihan status pada kartu juga tersedia sebagai alternatif drag-and-drop untuk perangkat sentuh atau navigasi keyboard.
- Tombol **Detail seluruh tugas** membuka `/events/[id]/tugas/all`, yaitu halaman daftar lengkap dengan ringkasan jumlah per status, deskripsi/catatan, CRUD tugas, dan pagination maksimal lima data per halaman.
- Pengadaan menampilkan maksimal lima kebutuhan per halaman. Tombol **Lihat semua pengadaan** membuka `/events/[id]/pengadaan/all`.
- Keuangan menerapkan pagination secara terpisah untuk kategori anggaran, riwayat transaksi, dan rincian komitmen pengadaan. Masing-masing memiliki halaman khusus: `/events/[id]/keuangan/categories`, `/events/[id]/keuangan/transactions`, dan `/events/[id]/keuangan/commitments`.
- Setiap halaman khusus hanya menampilkan jenis data yang dipilih dan tetap membatasi tampilan lima data per halaman.
- Halaman khusus menyediakan tautan kembali ke halaman pengelolaan induk. Form edit dan aksi hapus/sinkronisasi mempertahankan halaman asal melalui `return_to` yang divalidasi di Server Action.
- Untuk Rundown, Pengadaan, dan Keuangan, form tambah tetap berada di halaman pengelolaan utama; halaman khusus berfokus pada daftar yang dipilih. Tugas menyediakan form tambah serta aksi edit/hapus baik pada Kanban maupun halaman Detail seluruh tugas.
- Pagination ini hanya mengubah tampilan data yang telah dimuat dan diotorisasi di server. Tidak ada perubahan schema, migration, RLS, atau aturan otorisasi.


## 16. Pagination daftar manajemen Owner

Agar daftar tetap mudah dipindai, halaman daftar Event dan Anggota grup juga menggunakan pola pagination yang sama dengan modul operasional event.

- Halaman `/events` menampilkan maksimal lima event per halaman. Tombol **Lihat semua event** membuka `/events/all`, yang hanya menampilkan daftar event dan tetap memakai lima data per halaman.
- Halaman `/members` menampilkan maksimal lima anggota grup per halaman. Tombol **Lihat semua anggota** membuka `/members/all`, yang hanya menampilkan direktori anggota dan tetap memakai lima data per halaman.
- Halaman khusus menyediakan tautan kembali ke daftar induk. Jika anggota diedit atau dihapus dari `/members/all`, pengguna dikembalikan ke daftar khusus tersebut; halaman daftar biasa tetap kembali ke `/members`.
- Label status pada daftar Event tetap dihitung menggunakan resolver status efektif yang sama dengan halaman Event lainnya.
- Pagination adalah perilaku tampilan di atas data yang telah dimuat dan dibatasi berdasarkan grup Owner di server. Ini tidak mengubah otorisasi, RLS, schema, atau data.


## 17. Responsivitas perpindahan status Kanban

Perubahan status tugas di Kanban menggunakan pola optimistic UI agar kartu tidak menunggu round-trip Server Action untuk berpindah secara visual.

- Saat kartu di-drag ke kolom lain atau status dipilih melalui dropdown, state lokal langsung diperbarui dan kartu langsung tampil di kolom tujuan.
- Penyimpanan ke Supabase berjalan di belakang layar. Kartu yang sedang disimpan menampilkan spinner kecil dan status "Menyimpan status…".
- Status pending berlaku per kartu, sehingga tugas lain tetap dapat dipindahkan tanpa menunggu penyimpanan kartu sebelumnya.
- Jika penyimpanan gagal atau request melempar error, kartu dikembalikan ke status sebelumnya dan pesan error ditampilkan.
- Interaksi ini tidak menjalankan `router.refresh()` dan tidak me-revalidate route Kanban yang sedang dibuka. Server Action tetap menginvalidasi halaman ringkasan event dan daftar seluruh tugas agar tampilan server-rendered lain mengambil data terbaru.
- Optimistic UI tidak menggantikan validasi server. Server Action tetap memeriksa status allowlist, identitas Owner, group, event, dan task.

UAT: uji drag-and-drop serta dropdown status; pastikan perpindahan langsung terlihat, spinner muncul hanya pada kartu yang sedang disimpan, tugas lain tetap interaktif, kegagalan mengembalikan status lama, dan status tersimpan terlihat setelah membuka ulang halaman atau daftar seluruh tugas.


## Pedoman visual Owner — Stitch-inspired soft UI

Mini Event Management menggunakan satu bahasa visual yang konsisten pada seluruh workspace Owner. Referensi utamanya adalah layout Stitch yang menampilkan topbar putih, sidebar sederhana, event header dengan subnavigasi horizontal, dan konten berbasis kartu.

Prinsip desain:
- **Simple dan clean:** prioritaskan informasi, jarak yang cukup, dan hierarki yang mudah dipindai.
- **Soft tanpa berlebihan:** gunakan canvas abu-abu kebiruan yang sangat pucat, permukaan putih, dan border tipis. Hindari glow, gradient dekoratif, shadow biru, serta efek hover yang terlalu kuat.
- **Biru sebagai aksen:** gunakan biru lembut untuk navigasi aktif, tautan penting, focus state, dan tombol utama. Jangan menjadikan setiap panel berwarna biru.
- **Shadow netral dan minimal:** gunakan hanya bila membantu membedakan permukaan; jangan gunakan colored shadow.
- **Status tetap bermakna:** warna sukses, peringatan, dan bahaya dipertahankan untuk status semantik, bukan dekorasi.

Token visual dasar:
| Token | Nilai |
|---|---|
| Canvas workspace | `#F5F8FC` |
| Surface utama | `#FFFFFF` |
| Surface sekunder | `#F8FAFC` |
| Active / soft blue | `#EDF4FA` |
| Border | `#E3ECF5` |
| Border kuat | `#D7E3EF` |
| Primary text | `#1E293B` |
| Secondary text | `#64748B` |
| Primary accent | `#407BB0` |
| Accent hover | `#32628E` |

Penerapan layout:
- **Topbar:** putih, tipis, identitas grup di kiri, informasi Owner dan tombol Keluar di kanan.
- **Sidebar:** panel putih dengan menu vertikal, ikon ringan, active state soft blue, dan layout horizontal/scrollable saat layar sempit.
- **Event header:** satu kartu putih yang memuat tautan kembali, nama event, lokasi/status, aksi edit, dan subbar.
- **Subbar event:** tab horizontal yang dapat digeser pada layar kecil; tab aktif menggunakan latar soft blue dan teks biru gelap.
- **Content:** kelompokkan data dalam panel/kartu putih dengan border tipis, spacing konsisten, dan record yang jelas terpisah.
- **Forms and controls:** input putih, border netral, label jelas, focus ring lembut, dan feedback pending/success/error yang tetap terlihat.
- **Responsive:** jangan memotong navigasi atau aksi utama pada mobile; gunakan wrapping atau horizontal scrolling yang terkontrol.

Pedoman ini berlaku untuk Dashboard, Event dan seluruh subhalaman, Anggota Panitia, Pengaturan Grup, serta komponen navigasi dan UI bersama. Perubahan visual tidak boleh mengubah CRUD, Server Actions, query, authorization, role boundary, routing, cache policy, atau perilaku database.


### Pola interaksi form Panitia — modal

Pada modul Panitia, formulir tambah dan edit tidak boleh melebar di antara kartu data atau terbuka melalui accordion di dalam record. Gunakan modal terpisah agar daftar anggota/divisi tetap menjadi fokus halaman.

Cakupan:
- Tambah anggota ke susunan panitia.
- Edit penugasan anggota.
- Tambah divisi dari halaman utama Panitia.
- Tambah/edit divisi dari halaman Kelola divisi.

Modal harus responsif, memiliki judul dan deskripsi yang jelas, tombol tutup, dukungan Escape dan klik backdrop, penguncian scroll halaman saat terbuka, fokus keyboard yang terjaga dan dikembalikan setelah modal ditutup, serta area konten yang dapat di-scroll pada layar kecil. Gunakan kembali form, Server Actions, validasi, dan return path yang sudah ada. Jangan mengubah aturan bisnis atau database.


### Pola interaksi form pada modul management — modal

Setelah pola modal diterapkan pada Panitia, gunakan pola interaksi yang sama pada modul management lain ketika formulir tambah/edit sebelumnya muncul menyatu dengan daftar atau kartu data.

Cakupan implementasi lanjutan pada PR #32:
- **Rundown:** tambah kegiatan dan edit kegiatan melalui modal.
- **Tugas:** tambah/edit dari papan Kanban dan daftar seluruh tugas melalui modal. Perpindahan status Kanban, drag-and-drop, dan penyimpanan status tetap berjalan seperti sebelumnya.
- **Pengadaan:** tambah kebutuhan dan edit kebutuhan/perbarui status melalui modal.
- **Keuangan:** tambah/edit kategori anggaran dan transaksi manual melalui modal. Transaksi yang berasal dari Pengadaan tetap dikelola dari Pengadaan.
- **Anggota Panitia:** tambah/edit anggota dan pembuatan tautan undangan melalui modal.

Jangan mengubah form yang memang merupakan halaman khusus yang berdiri sendiri (misalnya onboarding pembuatan grup atau halaman form event) hanya untuk memaksakan modal. Fokus perubahan ini adalah menghilangkan form inline yang mengganggu pemindaian daftar/kartu. Gunakan kembali form, Server Actions, validasi, authorization, dan return path yang sudah ada.


Penyempurnaan kartu susunan panitia: aksi **Edit** ditempatkan sejajar dengan aksi **Keluarkan** di area aksi kanan atas kartu. Hindari tombol edit full-width di bawah konten kartu karena menambah tinggi visual dan membuat aksi terasa terpisah dari record yang diedit.


## 26 November 2026 — Rundown card action consistency

- Owner requested one consistent record-action pattern, starting with Rundown: place **Edit** beside **Hapus** in the card's action row, rather than a separate full-width edit strip below the record.
- Updated `src/components/events/ScheduleSection.js` so Edit and Hapus share a compact right-side action group. Edit continues to open the existing schedule-item modal.
- Preserved delete confirmation, `deleteScheduleItem`, create/edit modal, `ScheduleItemForm`, pagination, and validated return destination for `/rundown` and `/rundown/all`.
- This is a presentation-only change. No data, Server Action, validation, authorization, schema, migration, RLS, or production behavior was intentionally changed.
- PR #32 modal rollout was merged by Owner on 25 November 2026 at `905677f977233e7b7784a20081ff50419e681423`. This follow-up is on a new branch from that current `main`.
- Local lint/build and browser E2E have not been run in this environment; verify the exact PR Preview and complete Owner UAT before merge.
- Follow-up PR #33: https://github.com/Abdul-Fikri/mini-event-management/pull/33 (branch `fix/rundown-card-action-consistency`, open/unmerged). Owner review and exact-head Preview/UAT are pending.

## 26 November 2026 — Consistent management record actions

- Use the same compact card action pattern across management pages: **Edit** beside **Hapus** in the card's upper action row (or **Keluarkan** for committee assignment). Do not place a separate full-width Edit strip below record content.
- PR #33 extends the pattern to detailed Tasks, Procurement, Finance budget categories and manual transactions, and the dedicated Event Division manager. Panitia, Group Members, and Kanban task cards already use the adjacent-action pattern.
- Edit opens the existing modal. Preserve delete confirmation, Server Actions, CRUD, validation, route/query/return-path behavior, pagination, and authorization/scoping.
- Finance entries generated from Procurement remain managed through Procurement and must not gain independent edit/delete controls.
- On the main Finance page, place **+ Tambah transaksi manual** in the Riwayat transaksi header, before the transaction records (including Procurement-linked entries), rather than after the list. The action opens the existing modal; it does not change transaction handling.
- This is presentation-only; no database/schema/migration/RLS or production-data changes. Check exact-head Preview and complete local verification/UAT before merge.

## Procurement finance-sync loading feedback

When an Owner submits **Catat ke Keuangan** for a purchased/ready procurement item that is not yet linked to a finance transaction, the button shows a small Lottie animation using the existing /animations/loading.json asset and the label **Mencatat ke Keuangan...** while the Server Action is pending. The button is disabled during submission.

This feedback is scoped to the form via React useFormStatus. Keep the existing syncProcurementItemToFinance Server Action and hidden event/item/return fields intact. This does not alter transaction synchronization, duplicate safeguards, authorization, or data/schema/migration/RLS.

## Procurement types: purchase, borrowing, and inventory

When adding or editing a procurement need, choose one of three types:

- **Pembelian** — supports estimated/actual unit prices, budget category, purchase date, budget commitment, and purchase-linked expense. Actual price greater than Rp0 is required when the item is marked purchased/ready.
- **Peminjaman** — records an item borrowed from another person or organization. Price and budget category fields are not used, and no finance transaction is created. An optional planned return date can be recorded. When the item is in use, Owner can select **Tandai dikembalikan**; the card then shows **Sudah dikembalikan**.
- **Inventaris tersedia** — records equipment already available to the group/event. No price or finance transaction is required.

The source/owner field is interpreted as supplier for purchases, lender/owner for borrowing, and inventory source for existing stock. Finance totals and the Catat ke Keuangan action include only purchase-type items. Existing procurement rows default to Pembelian after the migration, preserving their existing finance linkage. An item already linked to a finance transaction cannot be changed to borrowing or inventory.

## Pengadaan — mempertahankan draft saat jenis berubah

Pada form tambah/edit Pengadaan, berpindah jenis Pembelian, Peminjaman, atau Inventaris tidak menghapus nilai yang sudah diketik. Field khusus Pembelian dan tanggal rencana pengembalian tetap dipertahankan di form saat disembunyikan, lalu ditampilkan kembali jika jenis dipilih lagi. Jika validasi atau aturan bisnis menolak penyimpanan, form memulihkan nilai yang disubmit agar Owner dapat memperbaiki pilihan tanpa mengisi ulang. Data yang disimpan tetap mengikuti aturan jenis pengadaan; field harga/keuangan hanya berlaku untuk Pembelian dan tanggal pengembalian hanya berlaku untuk Peminjaman.


## Pengelolaan akun Panitia (fitur baru)

- Form tambah anggota sekarang membuat data direktori Panitia dan akun Supabase Auth sekaligus menggunakan email dan password awal yang ditentukan Owner.
- Edit anggota dapat mengubah email akun; password lama tidak pernah ditampilkan. Password baru bersifat opsional untuk akun yang sudah terhubung.
- Anggota lama yang belum memiliki akun dapat membuka Edit, mengisi email dan password awal, lalu menyimpan untuk membuat akun.
- Akun dibuat server-side melalui Supabase Admin API setelah Owner diverifikasi. Password tidak disimpan ke tabel aplikasi.
- Perubahan database memerlukan migration `20261128_member_account_management.sql` yang menambahkan `members.account_email` dan backfill email akun yang sudah terhubung.
- Environment server harus memiliki `SUPABASE_SECRET_KEY` atau `SUPABASE_SERVICE_ROLE_KEY`; jangan pernah memakai key privileged di browser atau commit ke repository.
- Penghapusan anggota dan akun terkait harus diperlakukan sebagai operasi sensitif dan diverifikasi saat pengujian.


## Master Vendor — arah fitur

Master Vendor direncanakan sebagai direktori vendor reusable tingkat grup/organisasi untuk berbagai jenis kebutuhan event, bukan daftar yang terikat pada satu event atau kategori vendor tertentu. Data kontak/layanan/harga indikatif disimpan sebagai master; detail penawaran, booking, PIC internal, dan harga final disimpan pada penggunaan vendor di event. Integrasi dengan Pengadaan harus menjaga alur Pengadaan → Keuangan yang sudah ada. Fitur ini belum diimplementasikan dan belum memiliki schema/migration. Lihat [Master Vendor Requirements](VENDOR_MASTER_REQUIREMENTS.md).

## Clean Code — batas ukuran file

Source code mengikuti [Clean Code Standards](CLEAN_CODE_STANDARDS.md): rentang yang diperbolehkan 300–600 baris, dengan **batas absolut 600 baris per file**. File kecil di bawah 300 baris tetap diperbolehkan; evaluasi pemecahan sekitar 300–500 baris jika tanggung jawab mulai bercampur. Jangan menambah tanggung jawab baru pada file yang mendekati/melewati batas; pecah berdasarkan domain/tanggung jawab yang jelas.


### Master Vendor — status implementasi
Owner dapat membuka menu Master Vendor untuk membuat, mengedit, mengarsipkan, dan mengaktifkan kembali Vendor grup. Pada form Pengadaan, Vendor aktif dapat dipilih sebagai referensi; nama Vendor tetap disimpan pada supplier snapshot untuk kompatibilitas Finance. Fitur aplikasi sudah ditambahkan pada PR #40, tetapi migration Vendor masih draft dan belum diterapkan ke Supabase. Jangan menganggap fitur siap digunakan pada database sampai migration ditinjau dan diuji.


## Format export Excel Pengadaan

Export Pengadaan menggunakan file referensi pengguna `panggung-pengadaan_rapi.xlsx` sebagai acuan tampilan, bukan desain baru. Pertahankan satu sheet bernama `Pengadaan`, urutan 10 kolom: Nama kebutuhan, Spesifikasi, Jumlah, Satuan, Estimasi harga satuan, Harga aktual satuan, PIC, Status, Supplier, Catatan. Lebar kolom berturut-turut 24, 30, 10, 10, 18, 18, 20, 16, 18, 32; header Arial 10 bold putih dengan fill navy #1F3864; body Arial 10 dengan border hitam tipis di semua sisi; tinggi header 30 dan baris data 22; freeze header di A2; sembunyikan gridlines; gunakan Excel Table `ProcurementData` dengan `TableStyleMedium2` dan autofilter. Jumlah harus berupa angka Excel, estimasi/harga aktual harus berupa angka Excel dengan format Rupiah (bukan string yang diawali Rp), dan kolom lainnya mengikuti tipe teks. Saat mengubah export ini, cocokkan kembali hasil dengan file referensi tersebut dan jangan mengubah layout/urutan kolom tanpa persetujuan pengguna.
