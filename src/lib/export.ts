import { agingLabels, type computeFinance } from './finance.ts'
import { monthLabel, monthName, percentText, units } from './format.ts'
import { rupiah } from '../data.ts'

// Tabel ekspor tiap laporan (untuk PDF dan CSV) dan teks ringkas untuk dibagikan.
// Tidak menghitung ulang: semua angka diambil dari computeFinance() di finance.ts.

export type Finance = ReturnType<typeof computeFinance>
export type Cell = string | number
/**
 * Satu laporan siap ekspor. `money` = indeks kolom berisi Rupiah (angka mentah di CSV, "Rp…" di PDF).
 * Kolom angka lain ditulis apa adanya.
 */
export type ExportTable = { report: string; title: string; period: string; summary: string[]; head: string[]; rows: Cell[][]; money: number[] }

/** Laporan yang bisa diekspor (semua laporan). */
export const exportableReports = ['Laba Rugi', 'Arus Kas', 'Laba per Produk', 'Piutang', 'Utang', 'Pengeluaran per Kategori', 'Laporan Penjualan', 'Persediaan', 'Laporan HPP', 'Neraca', 'Perubahan Modal', 'Titik Impas', 'Anggaran vs Realisasi', 'Ringkasan Pajak']

const range = (start: string, end: string) => `${monthLabel(start, true)} – ${monthLabel(end, true)}`

/** Tabel ekspor satu laporan, atau null bila laporan itu tidak bisa diekspor. */
export function reportExport(report: string, f: Finance, ctx: { business: string; start: string; end: string }): ExportTable | null {
  const period = range(ctx.start, ctx.end), previous = range(f.prevRange.start, f.prevRange.end)
  const title = `${report} · ${ctx.business}`
  const base = { report, title, period }
  const vsPrevious = ['Baris', 'Periode ini', `Periode lalu (${previous})`]
  switch (report) {
    case 'Laba Rugi': {
      const r = f.pnlReport, p = r.pnl, q = r.previous
      return { ...base, head: vsPrevious, money: [1, 2], summary: [`Laba bersih ${rupiah(p.netProfit)}`, `Margin kotor ${percentText(r.grossMarginPct)}, margin bersih ${percentText(r.netMarginPct)}`], rows: [
        ['Pendapatan penjualan', p.salesRevenue, q.salesRevenue], ['HPP', p.cogs, q.cogs], ['Laba kotor', p.grossProfit, q.grossProfit],
        ['Pendapatan lain', p.otherIncome, q.otherIncome], ['Beban operasional', p.operatingExpenses, q.operatingExpenses],
        ...r.categories.map(c => [`  Beban: ${c.category}`, c.amount, c.previous]), ['Laba bersih', p.netProfit, q.netProfit],
      ] }
    }
    case 'Arus Kas': {
      const c = f.cashFlow
      return { ...base, head: ['Baris', 'Masuk', 'Keluar', 'Bersih'], money: [1, 2, 3], summary: [`Saldo awal ${rupiah(c.openingCash)}, saldo akhir ${rupiah(c.closingCash)}`, `Kas bersih ${rupiah(c.net)} (periode lalu ${rupiah(c.previousNet)})`], rows: [
        ['Saldo awal', '', '', c.openingCash],
        ...c.groups.map(g => [g.label, g.cashIn, g.cashOut, g.net]),
        ['Total', c.cashIn, c.cashOut, c.net],
        ...c.accounts.map(a => [`Akun: ${a.account}`, a.cashIn, a.cashOut, a.net]),
        ['Saldo akhir', '', '', c.closingCash],
      ] }
    }
    case 'Laba per Produk':
      return { ...base, head: ['Produk', 'Terjual', 'Penjualan', 'HPP', 'Laba', 'Margin'], money: [2, 3, 4], summary: [`Total laba kotor ${rupiah(f.productProfit.totalProfit)}`, ...(f.productProfit.top ? [`Paling menguntungkan: ${f.productProfit.top.name}`] : [])],
        rows: f.productProfit.rows.map(r => [r.name, r.qty, r.revenue, r.cogs, r.profit, percentText(r.marginPct)]) }
    case 'Piutang': case 'Utang': {
      const a = report === 'Piutang' ? f.aging.receivable : f.aging.payable
      return { ...base, period: `Per ${monthLabel(a.asOf, true)}`, head: [report === 'Piutang' ? 'Pelanggan' : 'Supplier', 'Transaksi', 'Jatuh tempo', 'Umur', 'Sisa'], money: [4],
        summary: [`Total ${report.toLowerCase()} ${rupiah(a.total)}, lewat jatuh tempo ${rupiah(a.overdue)} (${percentText(a.overduePct)})`, ...a.buckets.filter(b => b.amount).map(b => `${b.label}: ${rupiah(b.amount)}`)],
        rows: a.items.map(i => [i.t.party || '-', i.t.title, monthLabel(i.due, true), i.days > 0 ? `Lewat ${i.days} hari` : agingLabels.current, i.amount]) }
    }
    case 'Pengeluaran per Kategori':
      return { ...base, head: ['Kategori', 'Jumlah', 'Transaksi', 'Porsi', `Periode lalu (${previous})`], money: [1, 4], summary: [`Total pengeluaran ${rupiah(f.spending.total)} (periode lalu ${rupiah(f.spending.previousTotal)})`],
        rows: f.spending.rows.map(r => [r.category, r.amount, r.count, percentText(r.sharePct), r.previous]) }
    case 'Laporan Penjualan':
      return { ...base, head: ['Tanggal', 'No.', 'Pelanggan', 'Saluran', 'Total', 'Terbayar'], money: [4, 5],
        summary: [`${f.salesSummary.count} penjualan, total ${rupiah(f.salesSummary.total)} (periode lalu ${rupiah(f.salesSummary.previous.total)})`, `Belum dibayar ${rupiah(f.salesSummary.unpaid)}`, ...(f.salesSummary.topCustomer ? [`Pelanggan terbesar: ${f.salesSummary.topCustomer.key}`] : [])],
        rows: [...f.sales].sort((a, b) => a.date.localeCompare(b.date)).map(t => [monthLabel(t.date, true), t.id, t.party || '-', t.channel || '-', t.amount, t.paid ?? t.amount]) }
    case 'Persediaan': {
      const v = f.inventory
      return { ...base, period: `Per hari ini, perputaran ${period}`, head: ['Item', 'Jenis', 'Stok', 'Satuan', 'Nilai', 'Keluar', 'Cukup (hari)', 'Status'], money: [4],
        summary: [`Nilai persediaan ${rupiah(v.stockValue)}`, `Perputaran ${v.turnover === null ? '-' : units(Math.round(v.turnover * 10) / 10)} kali, ${v.slow.length} item lambat`],
        rows: v.rows.map(r => [r.item.name, r.item.type, r.item.qty, r.item.unit, r.value, r.out, r.daysCover === null ? '-' : Math.round(r.daysCover), [r.slow && 'Lambat', r.low && 'Stok rendah'].filter(Boolean).join(', ') || 'Normal']) }
    }
    case 'Neraca': {
      const { assets: a, liabilities: l, equity: e, asOf } = f.balance
      return { ...base, period: `Per ${monthLabel(asOf, true)}`, head: ['Pos', 'Nilai'], money: [1], summary: [`Aset ${rupiah(a.total)} = Kewajiban ${rupiah(l.total)} + Ekuitas ${rupiah(e.total)}`], rows: [
        ['Kas', a.cash], ['Persediaan', a.stock], ['Piutang', a.receivables], ['Aset tetap', a.fixedAssets], ['Total aset', a.total],
        ['Utang usaha', l.payables], ['Sisa pinjaman', l.loans], ['Total kewajiban', l.total],
        ['Modal pemilik', e.capital], ...(e.stockDifference ? [['Selisih catatan stok', e.stockDifference]] : []), ['Total ekuitas', e.total],
      ] }
    }
    case 'Perubahan Modal': {
      const c = f.capitalChange, p = f.previousCapitalChange
      return { ...base, head: vsPrevious, money: [1, 2], summary: [`Modal akhir ${rupiah(c.ending)}`], rows: [
        ['Modal awal', c.beginning, p.beginning], ['+ Setoran modal', c.contributions, p.contributions], ['+ Laba bersih', c.profit, p.profit], ['− Prive', c.drawings, p.drawings], ['= Modal akhir', c.ending, p.ending],
      ] }
    }
    case 'Titik Impas': {
      const { current: b, previous: p } = f.breakEven
      const money = (n: number | null) => n === null ? '-' : Math.round(n)
      return { ...base, head: vsPrevious, money: [1, 2], summary: b.breakEven === null ? ['Titik impas belum bisa dihitung'] : [`Penjualan titik impas ${rupiah(Math.round(b.breakEven))}`, `Penjualan ${rupiah(b.sales)}, batas aman ${percentText(b.safetyPct)}`], rows: [
        ['Penjualan', b.sales, p.sales], ['Laba kotor', b.grossProfit, p.grossProfit], ['Beban operasional', b.operatingExpenses, p.operatingExpenses], ['Pendapatan lain', b.otherIncome, p.otherIncome],
        ['Biaya yang harus ditutup', b.fixedCosts, p.fixedCosts], ['Penjualan titik impas', money(b.breakEven), money(p.breakEven)], ['Per hari', money(b.dailyBreakEven), money(p.dailyBreakEven)],
      ] }
    }
    case 'Anggaran vs Realisasi': {
      const r = f.budgetVsActual
      const status = (x: { over: boolean; unbudgeted: boolean }) => x.unbudgeted ? 'Tanpa anggaran' : x.over ? 'Lewat anggaran' : 'Dalam anggaran'
      return { ...base, head: ['Baris', 'Anggaran', 'Realisasi', 'Terpakai', 'Status'], money: [1, 2], summary: [`Pengeluaran ${rupiah(r.spending.actual)} dari anggaran ${rupiah(Math.round(r.spending.budget))}`, ...(r.over.length ? [`Lewat anggaran: ${r.over.map(x => x.category).join(', ')}`] : [])], rows: [
        ...(r.sales.budget > 0 ? [['Target penjualan', Math.round(r.sales.budget), r.sales.actual, percentText(r.sales.usedPct), r.sales.actual >= r.sales.budget ? 'Tercapai' : 'Belum tercapai']] : []),
        ...r.rows.map(x => [x.category, Math.round(x.budget), x.actual, percentText(x.usedPct), status(x)]),
        ['Total pengeluaran', Math.round(r.spending.budget), r.spending.actual, percentText(r.spending.usedPct), ''],
      ] }
    }
    case 'Laporan HPP': {
      const h = f.hpp
      const cost = (n: number | null) => n === null ? '-' : Math.round(n)
      return { ...base, head: ['Batch', 'Produk', 'Selesai', 'Unit bagus', 'Total biaya', 'HPP per unit', 'Harga jual', 'Margin'], money: [4, 5, 6],
        summary: [`Total biaya produksi ${rupiah(h.total)}, ${h.good} unit bagus dari ${h.batches.length} batch`, ...(h.belowCost.length ? [`Di bawah HPP: ${h.belowCost.map(p => p.name).join(', ')}`] : [])],
        rows: h.batches.map(b => [b.order.id, b.name, monthLabel(b.order.date, true), b.good, b.total, cost(b.unitCost), b.price, percentText(b.marginPct)]) }
    }
    case 'Ringkasan Pajak': {
      const t = f.tax
      return { ...base, period: `Januari – ${monthName(t.thisMonth.month)}`, head: ['Bulan', 'Omzet', 'Omzet sejak Januari', 'Kena pajak', 'Perkiraan PPh final', 'Batas setor'], money: [1, 2, 3, 4],
        summary: [`Perkiraan PPh final ${rupiah(t.yearToDate.tax)} dari omzet ${rupiah(t.yearToDate.gross)}`, `Sisa batas bebas pajak ${rupiah(t.freeLeft)}`, 'Perkiraan saja, bukan tagihan resmi (PP 55/2022 jo. PP 20/2026, PMK 164/2023)'],
        rows: [...t.months.map(m => [monthName(m.month), m.gross, m.cumulative, m.taxable, m.tax, m.tax > 0 ? monthLabel(m.dueDate, true) : '-']), ['Total', t.yearToDate.gross, '', t.yearToDate.taxable, t.yearToDate.tax, '']] }
    }
    default: return null
  }
}

/** Satu sel CSV: dikutip bila perlu, dan teks yang diawali = + - @ diberi tanda kutip satu agar tidak dijalankan sebagai rumus. */
const csvCell = (cell: Cell) => {
  if (typeof cell === 'number') return String(cell)
  const text = /^[=+\-@\t\r]/.test(cell) ? `'${cell}` : cell
  return /[;"\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

/**
 * CSV untuk Excel/Google Sheets: pemisah titik koma (bawaan Excel berbahasa Indonesia), angka Rupiah mentah
 * tanpa titik ribuan agar bisa dijumlah. BOM ditambahkan saat menjadi file (lihat csvBlob) agar huruf terbaca benar.
 */
export function toCsv(table: ExportTable) {
  const lines: Cell[][] = [[table.title], [table.period], ...table.summary.map(s => [s]), [], table.head, ...table.rows]
  return lines.map(line => line.map(csvCell).join(';')).join('\r\n')
}

/** Teks ringkas untuk WhatsApp: judul, periode, dan ringkasan. */
export const shareText = (table: ExportTable) => [`*${table.title}*`, table.period, '', ...table.summary.map(s => `• ${s}`), '', 'Dibuat dengan KASTO'].join('\n')

/** Nama file aman, misalnya "KASTO-Laba-Rugi-2026-06-30.pdf". */
export const exportFileName = (report: string, date: string, ext: 'pdf' | 'csv' | 'xlsx') => `KASTO-${report.replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '')}-${date}.${ext}`
