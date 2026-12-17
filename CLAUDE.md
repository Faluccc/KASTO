@AGENTS.md

# KASTO (Kas dan Stok)

Aplikasi Android (web app mobile-first, lebar maks 480px) untuk UMKM Indonesia: pencatatan kas, stok, produksi, HPP, dan laporan keuangan. Dibuat awalnya di Figma Make.

## Stack
React + TypeScript + Vite + Tailwind CSS v4 (token di `@theme` pada `src/index.css`).
Struktur:
- `src/App.tsx`: kerangka saja (top bar, layar aktif, navigasi bawah, modal, toast).
- `src/state/AppContext.tsx`: semua state, aksi `go`/`open`/`done`, dan `finance` (hasil `computeFinance`). Ambil lewat `useApp()`.
- `src/lib/finance.ts`: semua perhitungan keuangan sebagai fungsi murni. `src/lib/stock.ts`: pergerakan stok dan biaya rata-rata. `src/lib/format.ts`: format tanggal/angka.
- `src/screens/`: satu file per layar; `src/screens/reports/`: satu file per laporan (`ReportPage` memilihnya).
- `src/modals/`: modal per kelompok; `modals/index.tsx` memilih berdasarkan `modal.kind`.
- `src/components/`: `Icon`, komponen dasar (`ui.tsx`), dan blok daftar (`lists.tsx`). `src/charts/`, `src/forms/`, `src/navigation.ts` (menu dan nama laporan).
- `src/data.ts`: tipe, data demo, `rupiah()`, `today()`. `src/index.css`: token `@theme` dan komponen `@layer components`.

Perintah: `pnpm build`, `pnpm typecheck`, `pnpm test` (Node 22 dan pnpm 10 via corepack). Tes keuangan: `src/lib/finance.test.ts` dengan data uji tetap di `finance.fixture.ts` (node:test bawaan, tanpa dependensi).

## Sistem desain
- Semua warna dan ukuran teks hanya di `@theme` pada `src/index.css`. Di TSX pakai utilitas token (`bg-primary`, `text-primary-text`, `text-danger`, `text-caption`) atau `var(--color-*)` untuk SVG. Jangan menulis heks atau `text-[..px]` baru.
- Warna: `primary` (+ `-hover`, `-active`, `-text`, `-soft`, `-subtle`, `-border`, `-glow`), `success`, `warning`, `danger`, `info` (masing-masing punya `-soft` untuk latar), netral `ink`, `ink-soft`, `muted`, `line`, `surface`, `shell`, `canvas`. Grafik: `chart-1`, `chart-2`.
- Teks: `display` 32, `page` 30 (h1), `dialog` 20, `section` 18 (h2), `metric` 16, `body` 14, `caption` 13 (keterangan, badge), `label` 12 (batas minimum: sumbu grafik, eyebrow).
- Tombol: `Btn` = satu aksi utama, `secondary` = aksi biasa, `danger` = aksi berisiko dengan garis merah, ditaruh di `DangerZone` di bawah, terpisah dari aksi biasa.
- Ikon jenis persediaan: `itemIcon(type)` (daun = Bahan Baku, kotak = Produk Jadi, label harga = Barang Dagang).

## Pola navigasi dan layar
- Menu mengikuti jenis bisnis lewat `navFor(business.type)` di `navigation.ts` (dipakai sebagai `app.nav`): `main` (menu bawah), `more` (Menu KASTO), `record` (lembar Catat), `reports`. Perdagangan tidak punya Produksi, HPP, Laporan HPP.
- Mencatat dari Beranda lewat tombol **Catat** (FAB) yang membuka lembar `add`. Layar lain tetap punya tombol "Catat …" di kepala halaman.
- Pengguna baru: kartu **Mulai dari sini** di Beranda (tambah produk → catat penjualan pertama → buat cadangan) tampil sampai ketiganya selesai.
- Form panjang: isian utama di atas, isian jarang dipakai dilipat dalam `<details className="more-details">` **Detail lainnya** dengan ringkasan pilihan saat ini (contoh: Catat Penjualan).
- Kolom uang: beri label yang memuat "Rp" agar `Field` otomatis menampilkan nominal berformat di bawahnya saat diketik.
- Angka di kartu ringkasan memakai `compactRupiah()` ("Rp 3,8 jt") dengan nilai lengkap untuk pembaca layar. Tabel dan laporan tetap `rupiah()` lengkap.
- Periode: satu komponen `PeriodButton` (chip). Filter cepat: `FilterChips`; filter tambahan di lembar lewat `FilterButton` (menampilkan jumlah filter aktif). Jangan pakai `<select>` untuk filter daftar.
- Aksi berisiko yang bisa dibalik memakai `doneUndoable(teks, revert)` agar toast menampilkan **Urungkan**.
- Hapus: efek ke stok dihitung di `src/lib/records.ts` (teruji di `records.test.ts`). Pembelian yang barangnya sudah terpakai, produksi yang hasilnya sudah terjual, dan item yang sudah tercatat di transaksi/produksi tidak bisa dihapus; layar menjelaskan alasannya.
- Produk baru (jenis makanan baru) dibuat bersama resepnya lewat pilihan **+ Produk baru…** di form Resep atau Catat Produksi, atau tombol **Produk Baru** di layar Produksi. SKU otomatis (`nextSku`), stok awal 0.
- Layar Stok: tombol **Tambah Stok** dan **Stok Keluar** (`forms/StockForm.tsx`). Satu kolom Barang dengan filter jenis (FilterChips, default Semua): ketik untuk mencari lalu pilih barang yang ada, atau jadikan ketikan itu barang baru (jenis lewat kartu, satuan/alasan/kategori lewat chip yang tetap bisa diketik; `newStockItem`, `findItems` di records.ts). Produk Jadi baru untuk usaha produksi bisa langsung lanjut ke form resep. Form Ubah Item lama tetap dipakai untuk mengubah barang.
- Bahan baku baru dibuat sendiri dari form resep lewat **+ Bahan baru…** (nama, satuan, harga per satuan, stok yang sudah ada), tanpa daftar bawaan (`newMaterial`). Satuan selalu isian bebas (`UnitInput`) dengan saran dari preferensi dan item yang ada (`knownUnits`), bukan `<select>` tetap. Di Tambah Item, SKU dan kategori opsional.
- Jumlah stok tampil dibulatkan 2 desimal. Jumlah keluar yang diketik dari angka tampilan dianggap mengambil semua sisa (`fitStock`), dan penyesuaian ke angka yang sama tidak mengubah apa pun (`sameQty`), di `lib/stock.ts`.
- Tombol kembali Android: lembar ditutup dulu, lalu kembali ke Beranda (sudah ditangani di `AppContext`).
- Istilah keuangan dijelaskan lewat `Term` (ikon i) dengan teks di `src/glossary.ts`.

## Glosarium (penamaan UI)
| Kata | Dipakai untuk | Contoh |
|---|---|---|
| **Catat** | Mencatat kejadian/transaksi. Dipakai sama di menu, tombol, dan judul modal. | Catat Transaksi, Catat Penjualan, Catat Pembelian, Catat Pengeluaran, Catat Pembayaran, Catat Produksi, Catat Hasil Produksi, Catat Stok Masuk |
| **Tambah** | Menambah data master (bukan kejadian). | Tambah Item, Tambah Mitra, Tambah Resep |
| **Ubah** | Mengubah data master. Jangan pakai "Edit". | Ubah Item, Ubah Resep |
| **Simpan** | Tombol kirim di form. | Simpan, Simpan Penjualan, Simpan Rencana Produksi |
| **Hapus** | Aksi berisiko yang menghapus data dan membalik efeknya ke stok. Selalu gaya `danger`, di `DangerZone`, lewat modal konfirmasi `delete` (`modals/remove.tsx`), dengan Urungkan. | Hapus Transaksi, Hapus Produksi, Hapus Item, Hapus Resep, Hapus Mitra |
| **Batal / Kembali** | Menutup form tanpa menyimpan (Kembali dipakai di konfirmasi aksi berisiko). | |
| Pemasukan / Pengeluaran | Jenis transaksi kas (bukan "kas masuk/keluar" kecuali di Arus Kas). | |
| Pendanaan | Pinjaman, setoran modal, prive. | |
| Prive | Uang usaha yang diambil untuk pribadi. | |
| HPP | Harga pokok penjualan/produksi. | |

## Keputusan pencatatan keuangan
- Laba Rugi: pendapatan penjualan = hanya Penjualan. Pemasukan selain pendanaan = "Pendapatan lain" (tidak ikut laba kotor, ikut laba bersih). Laba kotor = penjualan − HPP.
- Piutang/Utang: laporan menampilkan semua tagihan yang masih terbuka per akhir periode, dari tanggal transaksi berapa pun.
- Belanja aset (`flow: 'capex'`) dicatat sebagai aset tetap di Neraca, bukan beban. Belum ada penyusutan.
- Catatan otomatis (`Transaction.auto`, `ref` = id item/produksi asalnya; tes di `stockAccounting.test.ts`):
  - `auto: 'stock'` = nilai barang tanpa uang (`isNonCash`): tidak masuk kas, piutang/utang, Pengeluaran per Kategori, atau omzet pajak. Dibuat `stockAdjustment` dari alasan Stok: Stok awal → setoran modal (Modal persediaan); Dipakai sendiri → prive; Rusak/Kedaluwarsa/Hilang/lainnya → beban Kerugian persediaan; Koreksi hitung → Selisih stok opname (beban atau pendapatan lain); Bonus atau hadiah → pendapatan lain. Nilai = jumlah × biaya per satuan item.
  - `auto: 'production'` = upah + biaya tambahan saat Catat Hasil Produksi (`productionCostRecord`): uang keluar sungguhan, tetapi bukan beban operasional karena sudah masuk HPP produk.
  - Produksi dengan 0 unit bagus: seluruh biaya batch (bahan + upah) dicatat sebagai beban "Kerugian produksi" (`productionLossRecord`, `auto: 'stock'`, ref = produksi).
  - Tidak bisa dihapus sendiri; ikut terhapus (dan diurungkan) bersama item atau produksinya. Retur pelanggan = hapus penjualannya.
  - "Selisih catatan stok" di Neraca kini hanya untuk data tanpa catatan (data contoh lama, ubah biaya di Ubah Item).
- Pendanaan (`flow: 'financing'`) punya `funding`:
  - `loan` (pinjaman): Pemasukan menambah kewajiban, Pengeluaran (bayar pokok) menguranginya. Bunga dicatat sebagai beban operasional.
  - `equity` (setoran modal pemilik): menambah ekuitas. Modal awal = "Saldo kas awal" di konfigurasi.
  - `drawing` (prive): Pengeluaran yang mengurangi ekuitas, bukan beban.
  - Data lama tanpa `funding`: Pemasukan dianggap setoran modal, Pengeluaran dianggap prive.
- Neraca: aset (kas + persediaan + piutang + aset tetap) − kewajiban (utang usaha + sisa pinjaman) = aset bersih (ekuitas).
- Ringkasan Pajak UMKM (`umkmTaxReport` di finance.ts, layar `screens/reports/RingkasanPajak.tsx`): perkiraan PPh final untuk wajib pajak orang pribadi. Acuan dari pemilik proyek (Des 2026): PP 55/2022 sebagaimana diubah PP 20/2026 (Ps 56–59), PMK 164/2023 (Ps 6–7), SP-3/2024 DJP.
  - Tarif 0,5% dari peredaran bruto; berlaku bila bruto tahun sebelumnya ≤ Rp4,8 miliar. Batas waktu untuk orang pribadi dihapus PP 20/2026.
  - Rp500 juta pertama per tahun pajak tidak kena pajak, dihitung kumulatif sejak Januari; pajak bulan = 0,5% × bagian yang melewati batas pada bulan itu.
  - Peredaran bruto = Penjualan sebelum diskon (pakai total rincian bila lebih besar) + Pemasukan non-pendanaan, menurut tanggal transaksi (termasuk penjualan belum dibayar).
  - Batas setor tanggal 15 bulan berikutnya. SPT Tahunan tetap wajib walau di bawah Rp500 juta.
  - Keputusan pemilik: usaha belum punya NPWP dan bukan PKP, jadi layar menyebut "perkiraan, bukan tagihan resmi" dan tidak menghitung PPN. Omzet suami-istri digabung dengan satu batas Rp500 juta. Tampilan per bulan dan per tahun.
  - Jangan mengubah tarif atau batas tanpa acuan aturan baru dari pemilik proyek.

## Aturan
- Bahasa UI: Bahasa Indonesia, nada ramah dan sederhana. Pengguna adalah pemilik UMKM, bukan akuntan.
- Mobile-first. Uji di lebar 360px dan 412px. Tidak boleh ada overflow horizontal.
- Target sentuh minimal 44px. Teks minimal 12px. Kontras minimal WCAG AA.
- Warna tidak boleh jadi satu-satunya pembeda status. Selalu sertakan teks atau ikon.
- Jangan menambah dependensi baru tanpa persetujuan. Tanyakan dulu.
- Setiap perubahan harus lolos `npm run build` dan typecheck sebelum dianggap selesai.
- Jangan mengubah perilaku perhitungan keuangan tanpa tes yang membuktikannya.
- Buat commit kecil per perubahan logis dengan pesan yang jelas.
- SAVE_VERSION 2: data versi 1 dilengkapi catatan modal untuk riwayat "Stok awal" (`withOpeningStock`), juga untuk data contoh.
- Belum ada backend. Data usaha disimpan di perangkat (IndexedDB) lewat `src/lib/persist.ts` dan tetap ada setelah aplikasi ditutup; hilang bila aplikasi di-uninstall atau datanya dihapus. Ubah bentuk `SavedData` hanya dengan menaikkan `SAVE_VERSION` dan menambah migrasi di `parseSaved` (teruji di `persist.test.ts`).

## Aplikasi Android (APK)
- `android/`: proyek Android pembungkus WebView (Java, tanpa AndroidX/Kotlin, tanpa dependensi npm). `MainActivity` menyajikan hasil build web dari `assets/www` lewat `https://appassets.androidplatform.net/` (berjalan offline), meneruskan tombol kembali ke riwayat halaman, dan membuka tautan luar (WhatsApp) di aplikasi lain.
- Jembatan JS `KastoAndroid` (tipe di `src/lib/native.ts`): simpan file laporan ke Download/KASTO dan buka lembar Bagikan Android. Di browser biasa jembatan ini tidak ada dan aplikasi memakai cara web.
- Dua edisi (`src/edition.ts`, Gradle `productFlavors`), bisa dipasang berdampingan:
  - **usaha** (`id.kasto.usaha`, nama "KASTO"): benar-benar kosong; pertama kali dibuka langsung ke isian Profil Bisnis lalu saldo kas awal. Isian ini muncul lagi selama belum selesai (`needsSetup` di persist.ts). Alamat dan telepon opsional. Data contoh dan alur awal disembunyikan agar data asli tidak tertimpa.
  - **demo** (`id.kasto.app`, nama "KASTO Demo"): berisi data contoh. Tidak ada akun: Mulai dari Awal langsung ke Profil Bisnis. `pnpm dev` juga edisi demo; `vite --mode usaha` untuk mencoba edisi usaha.
- Build: `pnpm apk` (build web kedua edisi ke `android/app/src/<edisi>/assets/www`, lalu `gradlew assembleDebug`). Hasil: `android/app/build/outputs/apk/<edisi>/debug/app-<edisi>-debug.apk`. Butuh JDK dari Android Studio (`JAVA_HOME` = `C:\Program Files\Android\Android Studio\jbr`) dan Android SDK dengan lisensi yang sudah disetujui pemilik.
- Versi: AGP 9.5.3, Gradle 9.9.4, compileSdk/targetSdk 36, minSdk 26 (Android 8). Naikkan `versionCode` di `android/app/build.gradle` setiap rilis.
- APK debug ditandatangani kunci debug (untuk dipasang langsung). Rilis ke Play Store butuh keystore rilis milik pemilik; belum dibuat.
