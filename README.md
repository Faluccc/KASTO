# KASTO — Kas dan Stok untuk UMKM

KASTO adalah aplikasi Android untuk usaha kecil di Indonesia. Pemilik usaha bisa mencatat kas, stok, produksi, dan HPP, lalu melihat laporan keuangan yang mudah dipahami tanpa harus jadi akuntan.

Aplikasi ini berjalan **sepenuhnya offline**. Data tersimpan di HP, dan pengguna bisa mencadangkannya ke file lalu memulihkannya di HP lain.

## Tampilan

Screenshot berikut memakai data contoh dari edisi demo.

<p>
  <img src="docs/screenshots/1-beranda.png" width="220" alt="Beranda: panduan Mulai dari sini, saldo kas, dan kas siap pakai">
  <img src="docs/screenshots/2-catat-penjualan.png" width="220" alt="Catat Penjualan: pilih produk, jumlah, dan pembayaran; isian lain di Detail lainnya">
  <img src="docs/screenshots/3-stok.png" width="220" alt="Stok: ringkasan persediaan dan status stok per item">
</p>
<p>
  <img src="docs/screenshots/4-laporan.png" width="220" alt="Daftar laporan dengan kartu Kesehatan Bisnis">
  <img src="docs/screenshots/5-laba-rugi.png" width="220" alt="Laporan Laba Rugi dengan margin dan perbandingan periode">
  <img src="docs/screenshots/6-pajak.png" width="220" alt="Ringkasan Pajak UMKM: perkiraan PPh final 0,5%">
</p>

**Coba langsung:** unduh APK dari halaman [Releases](../../releases/latest). Pilih `KASTO-Demo.apk` untuk versi dengan data contoh, atau `KASTO.apk` untuk versi kosong.

## Fitur

**Pencatatan**
- Catat penjualan, pembelian, pengeluaran, pemasukan, transfer, dan pendanaan (pinjaman, setoran modal, prive) lewat satu tombol **Catat**.
- Penjualan cepat: cukup pilih produk, jumlah, dan cara bayar; pelanggan, tanggal, dan diskon dilipat di **Detail lainnya**.
- Panduan **Mulai dari sini** untuk pengguna baru, dan nominal Rupiah berformat saat diketik.
- Stok otomatis: biaya rata-rata tertimbang, stok masuk dan keluar, serta peringatan stok rendah.
- Produksi: resep dengan bahan baku bebas, rencana produksi, dan hasil produksi yang menambah stok produk jadi beserta HPP-nya.
- Hapus data dengan aman. Efeknya ke stok dibalik, data yang sudah terpakai dicegah, dan ada **Urungkan**.

**Laporan**
- Laba Rugi
- Arus Kas
- Neraca
- Perubahan Modal
- Laba per Produk
- Pengeluaran per Kategori
- Piutang & Utang (aging)
- Persediaan
- Titik Impas
- Anggaran vs Realisasi
- Laporan Penjualan
- Laporan HPP
- **Ringkasan Pajak UMKM**: perkiraan PPh final 0,5% (PP 55/2022 jo. PP 20/2026), dengan batas peredaran bruto Rp500 juta yang tidak kena pajak dihitung kumulatif per bulan.

**Ekspor dan data**
- Ekspor ke PDF dan Excel (.xlsx asli, ditulis tanpa library), serta ringkasan teks untuk WhatsApp.
- Penyimpanan di perangkat (IndexedDB) dengan format berversi dan migrasi.
- Cadangan & Pulihkan lewat file `.json`, dengan pengingat mingguan.

**Pengalaman pengguna**
- Mobile-first: diuji di lebar 360px dan 412px.
- Target sentuh minimal 44px dan kontras WCAG AA.
- Istilah keuangan dijelaskan dengan bahasa sehari-hari.
- Menu menyesuaikan jenis usaha: Produksi, Perdagangan, atau Hybrid.

## Teknologi

| Bagian | Pilihan |
|---|---|
| Antarmuka | React 19, TypeScript, Tailwind CSS v4 (token desain di `@theme`) |
| Build | Vite |
| Tes | `node:test` bawaan Node, tanpa dependensi |
| Android | WebView pembungkus (Java, tanpa AndroidX), AGP 9, target SDK 36 |
| Dependensi runtime | Hanya `react`, `react-dom`, dan `jspdf` |

## Arsitektur singkat

```
src/
  lib/finance.ts     semua perhitungan keuangan sebagai fungsi murni (teruji)
  lib/stock.ts       pergerakan stok dan biaya rata-rata
  lib/records.ts     tambah/hapus data beserta efeknya ke stok (teruji)
  lib/persist.ts     simpan/muat data berversi + cadangan (teruji)
  lib/xlsx.ts        penulis file Excel (Office Open XML + ZIP) tanpa library
  state/AppContext   state aplikasi dan aksi
  screens/           satu file per layar; screens/reports/ satu file per laporan
  modals/            form dan lembar per kelompok
android/             proyek Android: edisi "usaha" (kosong) dan "demo" (data contoh)
```

Perhitungan keuangan dipisahkan dari tampilan supaya bisa diuji. Ada **156 tes** untuk laba rugi, neraca, arus kas, pajak, stok, penghapusan data, ekspor, dan penyimpanan.

## Perjalanan pengembangan

Riwayat commit menunjukkan prosesnya tahap demi tahap:

1. **Impor awal.** Prototipe dari Figma Make, satu file `App.tsx` yang besar.
2. **Restrukturisasi.** Perhitungan dipindah ke fungsi murni, lalu aplikasi dipecah menjadi state, layar, laporan, dan modal.
3. **Kebenaran keuangan.** Perbaikan Laba Rugi, Neraca, Piutang/Utang, dan pendanaan, dengan tes.
4. **Sistem desain.** Token warna dan teks, penamaan UI yang konsisten, dan navigasi per jenis usaha.
5. **Laporan lengkap.** Sebelas laporan baru, ekspor PDF, dan Ringkasan Pajak UMKM.
6. **Data fleksibel.** Produk dan bahan baku buatan sendiri, serta hapus dengan Urungkan.
7. **Aplikasi Android.** APK WebView offline, tombol kembali Android 13+, dan ekspor Excel asli.
8. **Siap dipakai.** Penyimpanan permanen, edisi kosong untuk usaha sungguhan, serta cadangan dan pemulihan.

## Menjalankan

Butuh Node 22 dan pnpm 10.

```bash
pnpm install
pnpm dev          # edisi demo dengan data contoh
pnpm test         # tes keuangan, stok, ekspor, penyimpanan
pnpm build
```

Untuk membuat APK, butuh Android Studio (JDK dan Android SDK):

```bash
pnpm apk
# hasil: android/app/build/outputs/apk/{usaha,demo}/debug/
```

## Catatan

- Ringkasan Pajak adalah **perkiraan**, bukan tagihan resmi, dan tidak menghitung PPN.
- APK yang dibuat masih ditandatangani kunci debug. Untuk rilis ke Play Store, perlu keystore rilis.
- Dikembangkan dengan bantuan Claude (Anthropic) sebagai asisten pemrograman. Lihat baris `Co-Authored-By` di riwayat commit.
