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

Perintah: `pnpm build`, `pnpm typecheck` (Node 22 dan pnpm 10 via corepack).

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
