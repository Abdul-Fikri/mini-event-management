# Clean Code & File Size Standard

Standar ini berlaku untuk seluruh source code dan file engineering yang dipelihara dalam project Mini Event Management. Tujuannya menjaga file mudah dibaca, diuji, direview, dan diubah tanpa menumpuk terlalu banyak tanggung jawab dalam satu modul.

## Batas jumlah baris

- **Target ideal:** 300–500 baris per file.
- **Mulai evaluasi pemecahan:** ketika file mendekati 300 baris atau satu file mulai memiliki beberapa tanggung jawab yang berbeda.
- **Batas absolut:** maksimal 600 baris per file. File tidak boleh melewati 600 baris.
- Hitung baris fisik file, termasuk kode, komentar, dan baris kosong. Jangan memanipulasi line count dengan menggabungkan banyak statement dalam satu baris.
- File yang sudah besar tidak perlu dipecah secara mekanis jika perubahan berisiko merusak perilaku; lakukan refactor bertahap sebelum menambah tanggung jawab baru. Namun, jangan menambahkan perubahan yang membuat file melewati batas 600 baris.
- Jika file mendekati batas, pisahkan berdasarkan tanggung jawab/domain yang jelas, bukan sekadar memindahkan potongan kode secara acak.

## Prinsip pemecahan file

- Satu file sebaiknya memiliki satu tanggung jawab utama dan alasan perubahan yang jelas.
- Pisahkan UI, data access, validasi, dan business logic ketika masing-masing mulai kompleks.
- Gunakan komponen/helper/schema kecil yang memiliki nama bermakna dan dapat digunakan kembali bila memang ada kebutuhan.
- Hindari membuat abstraksi berlebihan atau file satu fungsi tanpa alasan; tujuan pemecahan adalah cohesion dan readability, bukan mengejar jumlah file.
- Jangan membuat circular import. Pertahankan arah dependency yang sederhana.
- File barrel/index hanya digunakan jika memperjelas API modul dan tidak menyamarkan dependency.

## Review checklist

Sebelum PR siap direview:

1. Periksa line count file yang ditambah atau diubah.
2. Pastikan tidak ada file melewati 600 baris.
3. File yang mencapai sekitar 300 baris ditinjau apakah tanggung jawabnya perlu dipisah.
4. Pastikan nama file, fungsi, komponen, dan schema menjelaskan tujuan.
5. Jalankan lint/build yang tersedia dan catat hasil sebenarnya.
6. Update dokumentasi/AI project docs apabila struktur, pola, atau keputusan engineering berubah.

Standar ini adalah batas engineering, bukan izin untuk membuat file mendekati 600 baris secara default. Utamakan file kecil yang fokus dan mudah dipahami.
