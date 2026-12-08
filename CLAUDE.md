@AGENTS.md

# KASTO (Kas dan Stok)

Aplikasi Android (web app mobile-first, lebar maks 480px) untuk UMKM Indonesia: pencatatan kas, stok, produksi, HPP, dan laporan keuangan. Dibuat awalnya di Figma Make.

## Stack
React + TypeScript + Vite + Tailwind CSS v4 (token di `@theme` pada `src/index.css`).
File utama: `src/App.tsx` (hampir seluruh UI dan logika), `src/data.ts` (tipe, data demo, `rupiah()`, `today()`), `src/index.css` (komponen berbasis `@layer components`).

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
