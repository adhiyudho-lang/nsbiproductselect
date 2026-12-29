# Steel Solutions CS

Dashboard panduan produk NS BlueScope Indonesia untuk customer service. Buka index.html di browser atau gunakan GitHub Pages.

## Publikasi

GitHub Actions menerbitkan index.html, en.html dan aset melalui .github/workflows/static.yml saat main diperbarui. Semua aset menggunakan jalur relatif.

## Pemeliharaan

Edit index.html (ID) dan en.html (EN) untuk memperbarui panduan, nama PIC dan aturan rekomendasi. Perubahan yang dikirim ke main akan diterbitkan ulang oleh GitHub Pages setelah fitur tersebut diaktifkan. Salinan di ChatGPT Sites dikelola terpisah.

Informasi garansi tunduk pada ketentuan BlueScope. Warna layar hanya untuk referensi. Pencatatan di Barantum CRM dilakukan oleh CS secara terpisah. Jangan menyimpan data pelanggan atau kredensial di repositori publik.

## Katalog dan estimasi

GitHub Actions menjalankan scripts/catalog.py pada menit ke-17 setiap jam (UTC), pada push ke main dan secara manual. GitHub dapat menunda jadwal. Katalog yang diterbitkan tersimpan di artefak Pages. catalog.json di repositori adalah salinan awal. Periksa waktu pengambilan di halaman. Bila pengambilan terjadwal gagal, versi yang terakhir berhasil tetap aktif.

Katalog mencakup kategori atap berwarna, atap pasiran dan baja ringan di BlueScope Store SSBB. Kalkulator memakai harga publik IDR satuan barang tersedia, tanpa diskon kuantitas. Ketebalan TCT tidak digunakan sebagai BMT. Periksa data dan kelayakan setiap profil sebelum transaksi.

Rumus anggaran menggunakan denah persegi panjang ditambah overstek di setiap sisi dan sudut seragam. Koefisien panjang total kanal C awal 4 m per m² adalah asumsi tetap untuk estimasi anggaran, bukan standar desain. Untuk reng gunakan jarak produk atau informasi dari teknisi. Periksa hasil terhadap gambar kerja, khususnya potongan diagonal atap limas. Persetujuan struktur, garansi, stok, dan harga final tetap terpisah.
