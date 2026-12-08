import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { computeFinance } from './finance.ts'
import { exportableReports, exportFileName, reportExport, shareText, toCsv } from './export.ts'
import { END, fixtureInput, START } from './finance.fixture.ts'

const orders = [{ id: 'PRD-1', date: '2026-06-15', status: 'Selesai' as const, product: 'P01', recipe: 'R', target: 100, materials: [], total: 150_000, good: 100 }]
const f = computeFinance({ ...fixtureInput, orders, budget: { sales: 1_200_000, spending: { 'Pembelian stok': 600_000 } } })
const ctx = { business: 'Toko Uji', start: START, end: END }
const table = (report: string) => reportExport(report, f, ctx)!
const valueOf = (report: string, label: string, col = 1) => table(report).rows.find(r => r[0] === label)![col]

describe('Ekspor laporan', () => {
  it('semua laporan yang bisa diekspor punya tabel dengan jumlah kolom yang konsisten', () => {
    for (const report of exportableReports) {
      const t = table(report)
      assert.ok(t.rows.length > 0, report)
      for (const row of t.rows) assert.equal(row.length, t.head.length, `${report}: ${row[0]}`)
      for (const i of t.money) assert.ok(i < t.head.length, report)
    }
    assert.equal(reportExport('Laporan lain', f, ctx), null)
  })
  it('angka ekspor sama dengan angka laporan (tidak dihitung ulang)', () => {
    assert.equal(valueOf('Laba Rugi', 'Laba bersih'), f.pnl.netProfit)
    assert.equal(valueOf('Laba Rugi', 'Laba bersih', 2), f.previousPnl.netProfit)
    assert.equal(valueOf('Arus Kas', 'Saldo akhir', 3), f.cashFlow.closingCash)
    assert.equal(valueOf('Neraca', 'Total aset'), f.balance.assets.total)
    assert.equal(valueOf('Neraca', 'Total ekuitas'), f.balance.equity.total)
    assert.equal(valueOf('Perubahan Modal', '= Modal akhir'), f.capitalChange.ending)
    assert.equal(valueOf('Titik Impas', 'Penjualan titik impas'), 250_000)
    assert.equal(valueOf('Anggaran vs Realisasi', 'Total pengeluaran', 2), f.spending.total)
    assert.equal(valueOf('Laporan HPP', 'PRD-1', 5), 1_500)
    assert.equal(valueOf('Laporan HPP', 'PRD-1', 4), f.hpp.total)
    assert.equal(table('Laporan Penjualan').rows.reduce((a, r) => a + (r[4] as number), 0), f.salesSummary.total)
    assert.equal(valueOf('Ringkasan Pajak', 'Total'), f.tax.yearToDate.gross)
    assert.equal(valueOf('Ringkasan Pajak', 'Total', 4), f.tax.yearToDate.tax)
    assert.equal(table('Ringkasan Pajak').rows.length, f.tax.months.length + 1)
    const utang = table('Utang')
    assert.equal(utang.rows.reduce((a, r) => a + (r[4] as number), 0), f.aging.payable.total)
    assert.equal(table('Pengeluaran per Kategori').rows.reduce((a, r) => a + (r[1] as number), 0), f.spending.total)
  })
  it('CSV: pemisah titik koma, angka mentah, kutip bila perlu, dan aman dari rumus', () => {
    const csv = toCsv({ report: 'X', title: 'Judul', period: 'Juni', summary: [], head: ['A', 'B'], money: [1], rows: [['Teks; dengan "kutip"', 1_500_000], ['=SUM(A1)', -200], ['-pinjaman', 0]] })
    const lines = csv.split('\r\n')
    assert.deepEqual(lines.slice(3), ['A;B', '"Teks; dengan ""kutip""";1500000', "'=SUM(A1);-200", "'-pinjaman;0"])
    assert.equal(lines[0], 'Judul')
  })
  it('CSV laporan memuat judul, periode, ringkasan, lalu tabel', () => {
    const lines = toCsv(table('Laba Rugi')).split('\r\n')
    assert.equal(lines[0], 'Laba Rugi · Toko Uji')
    assert.ok(lines.includes('Laba bersih;300000;200000'))
  })
  it('teks bagikan memuat judul tebal dan ringkasan', () => {
    const text = shareText(table('Laba Rugi'))
    assert.ok(text.startsWith('*Laba Rugi · Toko Uji*'))
    assert.ok(text.includes('• Laba bersih Rp'))
  })
  it('nama file tanpa spasi atau tanda baca', () => {
    assert.equal(exportFileName('Anggaran vs Realisasi', '2026-06-30', 'pdf'), 'KASTO-Anggaran-vs-Realisasi-2026-06-30.pdf')
    assert.equal(exportFileName('Laba per Produk', '2026-06-30', 'csv'), 'KASTO-Laba-per-Produk-2026-06-30.csv')
  })
})
