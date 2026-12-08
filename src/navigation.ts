// Daftar menu, aksi cepat, dan nama laporan.

export const mainNav = [['Beranda', 'home'], ['Transaksi', 'arrows'], ['Stok', 'box'], ['Produksi', 'factory'], ['Laporan', 'chart']]
export const businessNav = [['Penjualan', 'cart'], ['Pembelian', 'bag'], ['HPP', 'calc'], ['Mitra', 'users']]
/** [label, ikon, warna, jenis modal] */
export const quick = [['Catat Penjualan', 'cart', 'violet', 'sale'], ['Catat Pengeluaran', 'receipt', 'rose', 'expense'], ['Catat Pembelian', 'bag', 'blue', 'purchase'], ['Catat Produksi', 'factory', 'mint', 'production']]
export const reportNames = ['Laba Rugi', 'Arus Kas', 'Neraca', 'Laporan Penjualan', 'Persediaan', 'Laporan HPP', 'Piutang', 'Utang']
export const reportIcons = ['chart', 'arrows', 'wallet', 'cart', 'box', 'calc', 'incoming', 'outgoing']
export const txIcon: Record<string, string> = { Penjualan: 'cart', Pembelian: 'bag', Pemasukan: 'incoming', Pengeluaran: 'receipt', Transfer: 'arrows' }
