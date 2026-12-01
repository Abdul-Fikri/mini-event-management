# Clean Code & File Size Standard

Standar ini berlaku untuk seluruh file source code dan file engineering yang dipelihara dalam project Mini Event Management. Tujuannya menjaga file mudah dibaca, diuji, direview, dan diubah tanpa menumpuk terlalu banyak tanggung jawab dalam satu modul.

## Batas jumlah baris

- **Rentang yang diperbolehkan:** 300–600 baris per file.
- **Target praktis:** usahakan file berada pada rentang 300–500 baris bila tanggung jawabnya memang membutuhkan ukuran tersebut. File yang lebih kecil dari 300 baris tetap benar dan tidak perlu ditambah kode hanya untuk memenuhi angka minimum.
- **Mulai evaluasi pemecahan:** sekitar 300–500 baris, atau lebih awal ketika satu file mulai memiliki beberapa tanggung jawab berbeda.
- **Batas absolut:** maksimal 600 baris. Tidak boleh ada file yang melewati 600 baris.
- Hitung baris fisik file, termasuk kode, komentar, dan baris kosong. Jangan memanipulasi line count dengan menggabungkan banyak statement dalam satu baris.
- File lama yang sudah melebihi 600 baris harus menjadi kandidat refactor bertahap. Jangan memperbesar atau menambah tanggung jawab pada file tersebut sebelum dipecah.
- File dokumentasi, lockfile, hasil generate, dan aset vendor tidak perlu dipaksa mengikuti batas source-code ini; jangan mengubah file generated/lockfile secara manual demi line count.

## Prinsip pemecahan file

- Satu file sebaiknya memiliki satu tanggung jawab utama dan alasan perubahan yang jelas.
- Pisahkan UI, data access, validasi, dan business logic ketika masing-masing mulai kompleks.
- Gunakan komponen/helper/schema kecil yang memiliki nama bermakna dan dapat digunakan kembali bila memang ada kebutuhan.
- Hindari abstraksi berlebihan atau file satu fungsi tanpa alasan; tujuan pemecahan adalah cohesion dan readability, bukan mengejar jumlah file.
- Jangan membuat circular import. Pertahankan arah dependency yang sederhana.
- File barrel/index hanya digunakan jika memperjelas API modul dan tidak menyamarkan dependency.
- Refactor harus menjaga perilaku, authorization, validasi, dan data flow yang sudah ada.

## Review checklist

Sebelum PR siap direview:

1. Periksa line count file source code yang ditambah atau diubah.
2. Pastikan tidak ada file source code yang melewati 600 baris.
3. Untuk file sekitar 300–500 baris, evaluasi apakah tanggung jawabnya perlu dipisah.
4. Pastikan nama file, fungsi, komponen, dan schema menjelaskan tujuan.
5. Jalankan lint/build yang tersedia dan catat hasil sebenarnya.
6. Update dokumentasi/AI project docs apabila struktur, pola, atau keputusan engineering berubah.

Standar ini bukan target untuk membuat semua file menjadi panjang. File kecil yang fokus tetap lebih baik daripada memaksakan rentang baris. Angka 600 adalah hard limit, bukan target ukuran normal.
