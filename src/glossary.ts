// Penjelasan istilah keuangan dalam bahasa sehari-hari. Dibuka lewat ikon (i) di sebelah judul.

export const glossary: Record<string, string> = {
  HPP: 'Harga Pokok: total biaya untuk membuat atau membeli barang yang kamu jual. Harga jual dikurangi HPP adalah untung kotor per barang.',
  'Laba Rugi': 'Ringkasan apakah usaha untung atau rugi pada periode ini: penjualan dikurangi HPP, lalu dikurangi biaya operasional.',
  'Arus Kas': 'Catatan uang yang benar-benar masuk dan keluar. Usaha bisa untung tetapi kasnya tipis, misalnya kalau banyak penjualan belum dibayar.',
  Neraca: 'Gambaran posisi usaha hari ini: Aset (kas, stok, piutang, aset tetap) = Kewajiban (utang dan pinjaman) + Ekuitas (bagian milik kamu sebagai pemilik).',
  Piutang: 'Uang dari pelanggan yang belum dibayarkan ke kamu, misalnya penjualan dengan pembayaran nanti.',
  Utang: 'Tagihan yang belum kamu bayar, misalnya pembelian dari supplier dengan pembayaran nanti.',
  'Laba per Produk': 'Penjualan tiap produk dikurangi HPP-nya. Membantu melihat produk mana yang paling menguntungkan dan mana yang perlu dinaikkan harganya.',
  'Pengeluaran per Kategori': 'Semua uang yang dibelanjakan usaha, dikelompokkan menurut kategori: biaya operasional, pembelian stok, dan belanja aset.',
  Persediaan: 'Barang yang masih ada: bahan baku, produk jadi, dan barang dagang, beserta nilainya.',
  'Kas Siap Pakai': 'Uang yang aman dipakai: saldo kas dikurangi tagihan yang jatuh tempo dalam 30 hari dan dana cadangan.',
  Pendanaan: 'Uang dari pinjaman atau setoran modal, serta pengembaliannya. Tidak dihitung sebagai pendapatan atau biaya usaha.',
  'Perubahan Modal': 'Modal awal periode ditambah setoran modal dan laba bersih, dikurangi prive, sama dengan modal akhir periode. Modal akhir menjadi Ekuitas di Neraca.',
  Ekuitas: 'Bagian usaha yang menjadi milik pemilik: aset dikurangi kewajiban. Disebut juga modal atau aset bersih.',
  'Titik Impas': 'Penjualan yang pas menutup HPP dan semua beban operasional, sehingga tidak untung dan tidak rugi. Di atas titik ini usaha mulai untung.',
  'Anggaran vs Realisasi': 'Membandingkan rencana (target penjualan dan batas pengeluaran per bulan) dengan yang benar-benar terjadi pada periode terpilih.',
  Prive: 'Uang usaha yang diambil untuk keperluan pribadi. Bukan biaya usaha, jadi tidak mengurangi laba, tetapi mengurangi modal pemilik.',
}
glossary['Laporan HPP'] = glossary.HPP
