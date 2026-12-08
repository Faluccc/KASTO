// Daftar menu, aksi Catat, dan nama laporan. Menu mengikuti jenis bisnis (Produksi, Perdagangan, Hybrid).

/** [label, ikon] */
type NavEntry = [string, string]
/** [label, ikon, jenis modal] */
type RecordEntry = [string, string, string]

/** Semua laporan, dipakai untuk routing. Tampilan memakai `navFor(type).reports`. */
export const reportNames = ['Laba Rugi', 'Arus Kas', 'Neraca', 'Laporan Penjualan', 'Persediaan', 'Laporan HPP', 'Piutang', 'Utang']
export const reportIcons: Record<string, string> = { 'Laba Rugi': 'chart', 'Arus Kas': 'arrows', Neraca: 'wallet', 'Laporan Penjualan': 'cart', Persediaan: 'box', 'Laporan HPP': 'calc', Piutang: 'incoming', Utang: 'outgoing' }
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
