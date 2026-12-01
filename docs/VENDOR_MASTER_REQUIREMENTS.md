# Master Vendor — Product Requirements

Status: **requirements + migration draft; belum runtime diimplementasikan dan belum diterapkan ke Supabase**. Dokumen ini menetapkan arah fitur agar dapat direncanakan dan direview sebelum perubahan schema atau UI. Seluruh keputusan desain di bawah merupakan rancangan awal; belum ada tabel, migration, UI, Server Action, atau policy RLS Vendor yang disetujui/diterapkan.

## Tujuan

Master Vendor adalah direktori vendor/supplier reusable milik grup Owner. Vendor dapat menyediakan barang, jasa, tempat, tenaga profesional, atau kebutuhan pendukung lain untuk event apa pun. Kategori tidak boleh dibatasi pada daftar vendor yang hard-coded; Owner perlu dapat menambah kategori/tag sesuai kebutuhan.

Contoh jenis vendor (contoh saja, bukan daftar kategori yang dibatasi):
- Catering, konsumsi, snack, dan minuman.
- Dekorasi, florist, backdrop, panggung, sound system, lighting, dan multimedia.
- Venue/tempat, tenda, meja-kursi, perlengkapan, dan penyewaan.
- Dokumentasi foto/video, livestream, desain, percetakan, dan merchandise.
- Transportasi, akomodasi, keamanan, kebersihan, talent/MC, hiburan, dan jasa lainnya.

## Cakupan pengelolaan lintas event\n\n- Satu record Master Vendor dimiliki oleh satu grup dan dapat dipakai kembali oleh beberapa event di grup tersebut.\n- Vendor tidak otomatis dibagikan lintas grup/organisasi. Jika kelak dibutuhkan direktori vendor global, itu keputusan produk dan keamanan terpisah.\n- Master Vendor tidak berarti vendor sudah dipesan. Menambahkan vendor ke direktori tidak membuat booking, item pengadaan, komitmen anggaran, atau transaksi keuangan.\n- Pengarsipan vendor tidak boleh menghapus referensi historis dari event yang pernah menggunakannya. Vendor arsip tidak muncul sebagai pilihan baru secara default, tetapi riwayat event tetap dapat dibaca.\n\n## Cakupan pengelolaan lintas event

- Satu record Master Vendor dimiliki oleh satu grup dan dapat dipakai kembali oleh beberapa event di grup tersebut.
- Vendor tidak otomatis dibagikan lintas grup/organisasi. Jika kelak dibutuhkan direktori vendor global, itu keputusan produk dan keamanan terpisah.
- Master Vendor tidak berarti vendor sudah dipesan. Menambahkan vendor ke direktori tidak membuat booking, item pengadaan, komitmen anggaran, atau transaksi keuangan.
- Pengarsipan vendor tidak boleh menghapus referensi historis dari event yang pernah menggunakannya. Vendor arsip tidak muncul sebagai pilihan baru secara default, tetapi riwayat event tetap dapat dibaca.

## Model konsep

Pisahkan **Master Vendor organisasi** dari **penggunaan vendor pada event**.

### Master Vendor

Data reusable yang dikelola Owner pada tingkat grup/organisasi, misalnya:
- Nama vendor/bisnis atau nama kontak.
- Jenis/kategori layanan (fleksibel; dapat berupa kategori pilihan dan/atau tag).
- Kontak: nama PIC, nomor telepon/WhatsApp, email, alamat, dan tautan website/portofolio bila tersedia.
- Deskripsi layanan/barang, area layanan, dan catatan.
- Informasi harga atau rentang harga indikatif (opsional, bukan harga final event).
- Status aktif/arsip agar vendor lama tetap tersimpan tanpa tampil sebagai pilihan default.

Jangan mewajibkan seluruh field kontak/harga untuk semua vendor. Kebutuhan vendor berbeda-beda; field opsional dan kategori fleksibel lebih sesuai daripada form yang kaku.

### Vendor pada event

Ketika vendor digunakan pada event, buat relasi/record event-specific yang merujuk Master Vendor (atau mekanisme vendor ad-hoc yang diputuskan kemudian). Data event-specific dapat mencakup:
- Layanan/barang yang dipesan untuk event tersebut.
- PIC internal.
- Status komunikasi/booking.
- Harga penawaran dan harga final yang disepakati.
- Tanggal, jumlah/kuantitas, kebutuhan khusus, serta catatan event.

Harga Master Vendor adalah referensi; harga penawaran/final per event harus disimpan pada penggunaan vendor event dan tidak menimpa data master secara otomatis.

## Hubungan dengan Pengadaan dan Keuangan

- Master Vendor menjadi sumber vendor reusable yang dapat dipilih pada Pengadaan.
- Item Pengadaan tetap menjadi kebutuhan/pesanan event, bukan record Master Vendor.
- Vendor dapat dipilih untuk beberapa event milik grup yang sama.
- Jangan otomatis membuat transaksi Keuangan hanya karena vendor ditambahkan atau booking dibuat. Pengeluaran mengikuti alur Pengadaan → Keuangan yang sudah berlaku dan hanya saat kondisi pembelian memenuhi aturan existing.
- Vendor ad-hoc yang belum ada di master dapat dipertimbangkan, tetapi jika didukung harus ada pilihan eksplisit untuk menyimpan ke Master Vendor. Jangan membuat duplikat vendor secara diam-diam.

## Batas akses

- Owner mengelola Master Vendor untuk grup miliknya.
- Panitia hanya dapat melihat informasi vendor yang memang tersedia untuk event yang ditugaskan, sesuai permission dan scope event yang dirancang nanti.
- Semua query/mutasi harus divalidasi di server dengan group/event scope dan RLS; menyembunyikan tombol di UI saja tidak cukup.

## UX yang disarankan

- Modul **Vendor** atau **Master Vendor** di area pengelolaan organisasi/Owner, terpisah dari detail vendor yang dipakai pada event.
- Daftar vendor dengan pencarian nama, filter kategori/status, dan aksi tambah/edit/arsip.
- Di halaman Pengadaan/event, pilih vendor dari Master Vendor dan tampilkan ringkasan kontak/layanan yang relevan.
- Berikan label yang jelas untuk vendor master vs vendor yang sudah dipakai pada event.
- Hindari membuat Owner memasukkan ulang kontak vendor untuk setiap event.

## Acceptance criteria untuk fase implementasi\n\n1. Owner dapat menambah, melihat, mengubah, mencari, memfilter, dan mengarsipkan vendor pada grup miliknya.\n2. Vendor yang sama dapat dipilih pada lebih dari satu event dalam grup yang sama tanpa memasukkan ulang data master.\n3. Detail penggunaan vendor dan harga final pada event tidak menimpa informasi master.\n4. Vendor dari grup lain tidak dapat dibaca, dipilih, atau direferensikan dengan memanipulasi ID.\n5. Mengarsipkan vendor tidak menghapus data historis atau memutus data event yang sudah tersimpan.\n6. Memilih vendor tidak otomatis membuat pengeluaran. Integrasi tetap mengikuti aturan Pengadaan → Keuangan yang sudah berlaku.\n7. Validasi server dan RLS menegakkan seluruh batas group/event; UI bukan lapisan otorisasi tunggal.\n\n## Acceptance criteria untuk fase implementasi

1. Owner dapat menambah, melihat, mengubah, mencari, memfilter, dan mengarsipkan vendor pada grup miliknya.
2. Vendor yang sama dapat dipilih pada lebih dari satu event dalam grup yang sama tanpa memasukkan ulang data master.
3. Detail penggunaan vendor dan harga final pada event tidak menimpa informasi master.
4. Vendor dari grup lain tidak dapat dibaca, dipilih, atau direferensikan dengan memanipulasi ID.
5. Mengarsipkan vendor tidak menghapus data historis atau memutus data event yang sudah tersimpan.
6. Memilih vendor tidak otomatis membuat pengeluaran. Integrasi tetap mengikuti aturan Pengadaan → Keuangan yang sudah berlaku.
7. Validasi server dan RLS menegakkan seluruh batas group/event; UI bukan lapisan otorisasi tunggal.

## Keputusan yang belum ditetapkan

Sebelum implementasi, tentukan:
1. Apakah vendor hanya dapat dimiliki grup atau juga dapat disimpan secara personal oleh akun.
2. Apakah kategori memakai tabel master, tag bebas, atau kombinasi.
3. Apakah event dapat memakai vendor ad-hoc tanpa menambah ke Master Vendor.
4. Field wajib minimum dan aturan deduplikasi.
5. Apakah Panitia hanya melihat vendor atau juga dapat mengubah status/komunikasi.
6. Apakah booking vendor akan menjadi modul event terpisah atau cukup relasi dengan Pengadaan pada fase pertama.

Tidak ada perubahan database atau implementasi fitur Vendor dalam PR ini; ini adalah dokumentasi arah produk untuk fase berikutnya.


## Implementation status update (1 December 2026)
A draft schema migration has been added at `supabase/migrations/20261201_vendor_master_and_procurement_reference.sql` on branch `feat/vendor-master-migration`. It introduces the group-scoped master and nullable Procurement reference with RLS. It is not applied to Supabase and does not implement the Vendor UI or Server Actions. Review `docs/VENDOR_MANAGEMENT_FLOW_AND_DATA_DESIGN.md` for the schema audit and current draft details.


## Status update — 1 December 2026
Owner CRUD/archive UI and the Procurement vendor selector are now present on the stacked PR #40. The implementation keeps the legacy supplier snapshot and existing Finance linkage. The Vendor SQL migration remains a draft and is not applied to Supabase; lint/build, database integration, and RLS tests remain pending.
