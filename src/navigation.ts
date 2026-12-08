// Daftar menu, aksi Catat, dan nama laporan. Menu mengikuti jenis bisnis (Produksi, Perdagangan, Hybrid).

/** [label, ikon] */
type NavEntry = [string, string]
/** [label, ikon, jenis modal] */
type RecordEntry = [string, string, string]

/** Semua laporan, dipakai untuk routing. Tampilan memakai `navFor(type).reports`. */
export const reportNames = ['Laba Rugi', 'Arus Kas', 'Laba per Produk', 'Piutang', 'Utang', 'Pengeluaran per Kategori', 'Laporan Penjualan', 'Persediaan', 'Laporan HPP', 'Neraca', 'Perubahan Modal', 'Titik Impas', 'Anggaran vs Realisasi', 'Ringkasan Pajak']
export const reportIcons: Record<string, string> = { 'Laba Rugi': 'chart', 'Laba per Produk': 'tag', 'Pengeluaran per Kategori': 'receipt', 'Arus Kas': 'arrows', Neraca: 'wallet', 'Laporan Penjualan': 'cart', Persediaan: 'box', 'Laporan HPP': 'calc', Piutang: 'incoming', Utang: 'outgoing', 'Perubahan Modal': 'users', 'Titik Impas': 'trend', 'Anggaran vs Realisasi': 'calc', 'Ringkasan Pajak': 'receipt' }
/** Keterangan singkat tiap laporan dan apakah termasuk mode Sederhana. Mode Lengkap menampilkan semuanya. */
export const reportInfo: Record<string, { text: string; simple: boolean }> = {
  'Laba Rugi': { text: 'Untung atau rugi, dan dari mana asalnya.', simple: true },
  'Arus Kas': { text: 'Uang yang benar-benar masuk dan keluar.', simple: true },
  'Laba per Produk': { text: 'Produk mana yang paling menguntungkan.', simple: true },
  Piutang: { text: 'Uang pelanggan yang belum diterima.', simple: true },
  Utang: { text: 'Tagihan yang belum kamu bayar.', simple: true },
  'Pengeluaran per Kategori': { text: 'Ke mana saja uang usaha dibelanjakan.', simple: false },
  'Laporan Penjualan': { text: 'Penjualan per pelanggan, saluran, dan produk.', simple: false },
  Persediaan: { text: 'Nilai dan pergerakan stok.', simple: false },
  'Laporan HPP': { text: 'Biaya produksi per unit dan marginnya.', simple: false },
  Neraca: { text: 'Harta, utang, dan bagian milik pemilik.', simple: false },
  'Perubahan Modal': { text: 'Bagaimana modal pemilik bertambah atau berkurang.', simple: false },
  'Titik Impas': { text: 'Penjualan minimum agar usaha tidak rugi.', simple: false },
  'Anggaran vs Realisasi': { text: 'Target dan batas belanja dibanding kenyataan.', simple: false },
  'Ringkasan Pajak': { text: 'Perkiraan pajak UMKM 0,5% per bulan dan per tahun.', simple: false },
}

export const txIcon: Record<string, string> = { Penjualan: 'cart', Pembelian: 'bag', Pemasukan: 'incoming', Pengeluaran: 'receipt', Transfer: 'arrows' }

/** Halaman yang hanya ada untuk bisnis yang memproduksi sendiri. */
const productionPages = ['Produksi', 'HPP', 'Laporan HPP']

/** Apakah jenis bisnis ini memproduksi sendiri (Produksi atau Hybrid). */
export const producesGoods = (type: string) => type !== 'Perdagangan'

/** Menu bawah, menu lainnya, aksi Catat, dan laporan untuk satu jenis bisnis. */
export function navFor(type: string) {
  const produces = producesGoods(type)
  const main: NavEntry[] = [['Beranda', 'home'], ['Penjualan', 'cart'], ['Stok', 'box'], produces ? ['Produksi', 'factory'] : ['Pembelian', 'bag'], ['Laporan', 'chart']]
  const more: NavEntry[] = [['Transaksi', 'arrows'], ...(produces ? [['Pembelian', 'bag'], ['HPP', 'calc']] as NavEntry[] : []), ['Mitra', 'users'], ['Piutang', 'incoming'], ['Pengaturan', 'settings']]
  const record: RecordEntry[] = [['Penjualan', 'cart', 'sale'], ['Pengeluaran', 'receipt', 'expense'], ['Pembelian', 'bag', 'purchase'], ...(produces ? [['Produksi', 'factory', 'production']] as RecordEntry[] : []), ['Pemasukan', 'incoming', 'income'], ['Transfer', 'arrows', 'transfer']]
  const reports = reportNames.filter(name => produces || !productionPages.includes(name))
  return { main, more, record, reports, hidden: produces ? [] : productionPages }
}
