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

## Keputusan pencatatan keuangan
- Laba Rugi: pendapatan penjualan = hanya Penjualan. Pemasukan selain pendanaan = "Pendapatan lain" (tidak ikut laba kotor, ikut laba bersih). Laba kotor = penjualan − HPP.
- Piutang/Utang: laporan menampilkan semua tagihan yang masih terbuka per akhir periode, dari tanggal transaksi berapa pun.
- Belanja aset (`flow: 'capex'`) dicatat sebagai aset tetap di Neraca, bukan beban. Belum ada penyusutan.
- Pendanaan (`flow: 'financing'`) punya `funding`:
  - `loan` (pinjaman): Pemasukan menambah kewajiban, Pengeluaran (bayar pokok) menguranginya. Bunga dicatat sebagai beban operasional.
  - `equity` (setoran modal pemilik): menambah ekuitas. Modal awal = "Saldo kas awal" di konfigurasi.
  - `drawing` (prive): Pengeluaran yang mengurangi ekuitas, bukan beban.
  - Data lama tanpa `funding`: Pemasukan dianggap setoran modal, Pengeluaran dianggap prive.
- Neraca: aset (kas + persediaan + piutang + aset tetap) − kewajiban (utang usaha + sisa pinjaman) = aset bersih (ekuitas).

## Aturan
- Bahasa UI: Bahasa Indonesia, nada ramah dan sederhana. Pengguna adalah pemilik UMKM, bukan akuntan.
- Mobile-first. Uji di lebar 360px dan 412px. Tidak boleh ada overflow horizontal.
- Target sentuh minimal 44px. Teks minimal 12px. Kontras minimal WCAG AA.
- Warna tidak boleh jadi satu-satunya pembeda status. Selalu sertakan teks atau ikon.
- Jangan menambah dependensi baru tanpa persetujuan. Tanyakan dulu.
- Setiap perubahan harus lolos `npm run build` dan typecheck sebelum dianggap selesai.
- Jangan mengubah perilaku perhitungan keuangan tanpa tes yang membuktikannya.
- Buat commit kecil per perubahan logis dengan pesan yang jelas.
- Prototipe ini tidak punya backend. Data hanya ada di state selama halaman terbuka.
