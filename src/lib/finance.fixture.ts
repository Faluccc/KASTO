import type { Item, Transaction } from '../data.ts'

// Data uji tetap untuk tes keuangan. "Hari ini" = 30 Juni 2026, periode = Juni 2026.
export const NOW = '2026-06-30'
export const START = '2026-06-01'
export const END = '2026-06-30'
export const OPENING = 1_000_000
export const RESERVE = 500_000

export const fixtureItems: Item[] = [
  { id: 'P01', name: 'Produk uji', type: 'Produk Jadi', category: 'Uji', unit: 'pcs', qty: 10, min: 2, cost: 1_000, price: 2_000, moves: [] },
]

export const fixtureTransactions: Transaction[] = [
  // Penjualan tunai bulan ini
  { id: 'S1', type: 'Penjualan', title: 'Penjualan tunai', amount: 1_000_000, cost: 600_000, date: '2026-06-10' },
  // Penjualan kredit bulan lalu: bayar 200 rb saat transaksi, cicilan 100 rb tanggal 5 Juni. Sisa 200 rb.
  { id: 'S2', type: 'Penjualan', title: 'Penjualan kredit', amount: 500_000, cost: 300_000, date: '2026-05-20', paid: 300_000, payments: [{ date: '2026-06-05', amount: 100_000 }] },
  // Pemasukan non-penjualan (misalnya jasa kemas) bulan ini
  { id: 'I1', type: 'Pemasukan', title: 'Jasa kemas', amount: 300_000, date: '2026-06-12', flow: 'operation' },
  // Pendanaan: pinjaman masuk
  { id: 'F1', type: 'Pemasukan', title: 'Pinjaman bank', amount: 2_000_000, date: '2026-06-01', flow: 'financing', funding: 'loan' },
  // Beban operasional
  { id: 'E1', type: 'Pengeluaran', title: 'Listrik', amount: 400_000, date: '2026-06-15', flow: 'operation' },
  // Belanja aset (mesin)
  { id: 'C1', type: 'Pengeluaran', title: 'Mesin pengemas', amount: 1_500_000, date: '2026-06-20', flow: 'capex' },
  // Pembelian kredit bulan ini: bayar 500 rb, sisa 300 rb jatuh tempo 15 Juli
  { id: 'P1', type: 'Pembelian', title: 'Bahan baku', amount: 800_000, date: '2026-06-08', paid: 500_000, dueDate: '2026-07-15' },
  // Pembelian kredit bulan lalu, belum dibayar sama sekali, tanpa jatuh tempo
  { id: 'P2', type: 'Pembelian', title: 'Kemasan', amount: 600_000, date: '2026-05-10', paid: 0 },
  // Transfer antar akun: tidak memengaruhi saldo
  { id: 'T1', type: 'Transfer', title: 'Setor ke bank', amount: 250_000, date: '2026-06-11' },
]

export const fixtureInput = { transactions: fixtureTransactions, items: fixtureItems, opening: OPENING, reserve: RESERVE, start: START, end: END, now: NOW }
