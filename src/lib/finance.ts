import { today, type Budget, type Funding, type Item, type Order, type Transaction } from '../data.ts'
import { subDate, sum } from './format.ts'

// Fungsi murni untuk semua angka keuangan KASTO. Tidak ada React di sini.
// Tes: src/lib/finance.test.ts (jalankan `pnpm test`).

export const isIn = (t: Transaction) => ['Penjualan', 'Pemasukan'].includes(t.type)
export const isOut = (t: Transaction) => ['Pembelian', 'Pengeluaran'].includes(t.type)
/** Jumlah yang sudah dibayar. Tanpa field `paid`, transaksi dianggap lunas. */
export const paid = (t: Transaction) => t.paid ?? t.amount
/** Catatan nilai barang dari Stok: mengubah laba atau modal, tetapi tidak menggerakkan kas dan tidak menjadi tagihan. */
export const isNonCash = (t: Transaction) => t.auto === 'stock'
/** Sisa tagihan (piutang atau utang) satu transaksi hari ini, dengan semua pembayaran tercatat. */
export const outstanding = (t: Transaction) => t.amount - paid(t)

/**
 * Pecah satu transaksi menjadi pergerakan kas per tanggal pembayaran.
 * Pembayaran pertama = total terbayar dikurangi cicilan yang tercatat di `payments`.
 * Setiap pergerakan adalah salinan transaksi dengan `date` dan `paid` milik pembayaran itu.
 */
export const cashMovements = (t: Transaction): Transaction[] => {
  if ((!isIn(t) && !isOut(t)) || isNonCash(t)) return []
  const payments = t.payments ?? []
  const first = paid(t) - sum(payments.map(p => p.amount))
  return [{ date: t.date, amount: first }, ...payments].filter(p => p.amount > 0).map(p => ({ ...t, date: p.date, paid: p.amount }))
}

/** Pengaruh satu pergerakan terhadap saldo kas: masuk positif, keluar negatif, transfer nol. */
export const cashEffect = (t: Transaction) => (isIn(t) ? paid(t) : isOut(t) ? -paid(t) : 0)

const isOperation = (t: Transaction) => !t.flow || t.flow === 'operation'

// ---------- Laba Rugi ----------

/** HPP: dari biaya pokok yang tersimpan di transaksi Penjualan. */
export const cogsOf = (list: Transaction[]) => sum(list.filter(t => t.type === 'Penjualan').map(t => t.cost || 0))
/** Beban operasional: Pengeluaran dengan kelompok arus kas operasi. */
export const operatingExpensesOf = (list: Transaction[]) => sum(list.filter(t => isOperatingExpense(t)).map(t => t.amount))

/**
 * Laba Rugi dari daftar transaksi (basis transaksi, bukan basis kas).
 * - Pendapatan penjualan: hanya Penjualan. HPP hanya punya pasangan di sini, jadi laba kotor = penjualan − HPP.
 * - Pendapatan lain: Pemasukan selain pendanaan (misalnya jasa). Tidak ikut laba kotor, tapi ikut laba bersih.
 * - Pendanaan (modal/pinjaman) bukan pendapatan. Belanja aset bukan beban.
 */
export function profitAndLoss(list: Transaction[]) {
  const salesRevenue = sum(list.filter(t => t.type === 'Penjualan').map(t => t.amount))
  const otherIncome = sum(list.filter(t => t.type === 'Pemasukan' && t.flow !== 'financing').map(t => t.amount))
  const cogs = cogsOf(list)
  const grossProfit = salesRevenue - cogs
  const operatingExpenses = operatingExpensesOf(list)
  const netProfit = grossProfit + otherIncome - operatingExpenses
  return { salesRevenue, otherIncome, totalRevenue: salesRevenue + otherIncome, cogs, grossProfit, operatingExpenses, netProfit }
}
export type ProfitAndLoss = ReturnType<typeof profitAndLoss>

/** Margin dalam persen, atau null jika pembagi nol. */
export const marginPct = (value: number, base: number) => (base ? (value / base) * 100 : null)

/** Kategori untuk transaksi tanpa kategori. */
export const UNCATEGORIZED = 'Tanpa kategori'
const categoryOf = (t: Transaction) => t.category?.trim() || UNCATEGORIZED
/** Beban operasional. Upah/biaya produksi (auto 'production') tidak termasuk karena sudah masuk HPP saat produknya terjual. */
function isOperatingExpense(t: Transaction) { return t.type === 'Pengeluaran' && isOperation(t) && t.auto !== 'production' }

/** Beban operasional per kategori, urut dari terbesar. Jumlahnya sama dengan `operatingExpensesOf`. */
export function expensesByCategory(list: Transaction[]) {
  const totals = new Map<string, number>()
  list.filter(isOperatingExpense).forEach(t => totals.set(categoryOf(t), (totals.get(categoryOf(t)) || 0) + t.amount))
  return [...totals.entries()].map(([category, amount]) => ({ category, amount })).sort((a, b) => b.amount - a.amount)
}

/** Baris Laba Rugi yang bisa diketuk untuk melihat transaksi penyusunnya. `expense:<kategori>` untuk satu kategori beban. */
export type PnlLine = 'salesRevenue' | 'cogs' | 'otherIncome' | 'operatingExpenses' | `expense:${string}`

/** Transaksi penyusun satu baris Laba Rugi (drill-down). Jumlahnya sama dengan angka baris itu. */
export function pnlLineTransactions(list: Transaction[], line: PnlLine): Transaction[] {
  if (line === 'salesRevenue' || line === 'cogs') return list.filter(t => t.type === 'Penjualan')
  if (line === 'otherIncome') return list.filter(t => t.type === 'Pemasukan' && t.flow !== 'financing')
  if (line === 'operatingExpenses') return list.filter(isOperatingExpense)
  const category = line.slice('expense:'.length)
  return list.filter(t => isOperatingExpense(t) && categoryOf(t) === category)
}

/**
 * Laba Rugi lengkap untuk laporan: setiap baris dibandingkan dengan periode lalu,
 * margin kotor/bersih (dari pendapatan penjualan), dan beban per kategori.
 */
export function profitAndLossReport(current: Transaction[], previous: Transaction[]) {
  const pnl = profitAndLoss(current), prev = profitAndLoss(previous)
  const prevCategories = new Map(expensesByCategory(previous).map(c => [c.category, c.amount]))
  const categories = expensesByCategory(current).map(c => ({ ...c, previous: prevCategories.get(c.category) ?? 0 }))
  // Kategori yang hanya ada di periode lalu tetap ditampilkan agar penurunannya terlihat.
  for (const [category, amount] of prevCategories) if (!categories.some(c => c.category === category)) categories.push({ category, amount: 0, previous: amount })
  return {
    pnl, previous: prev, change: compareValues(pnl, prev), categories,
    grossMarginPct: marginPct(pnl.grossProfit, pnl.salesRevenue), previousGrossMarginPct: marginPct(prev.grossProfit, prev.salesRevenue),
    netMarginPct: marginPct(pnl.netProfit, pnl.salesRevenue), previousNetMarginPct: marginPct(prev.netProfit, prev.salesRevenue),
  }
}

const pct = (n: number) => `${Math.round(Math.abs(n))}%`

/**
 * Satu kalimat otomatis tentang kesehatan usaha, berdasarkan laba bersih dibanding periode lalu
 * dan kas siap pakai. Dipakai di kartu Kesehatan Bisnis.
 */
export function healthSentence(netProfit: number, previousNetProfit: number, availableCash: number, salesRevenue: number) {
  const cashNote = availableCash < 0 ? ' Kas siap pakai sedang kurang, tunda belanja yang belum mendesak.' : ''
  if (!salesRevenue && !netProfit) return `Belum ada penjualan pada periode ini.${cashNote}`
  if (netProfit < 0) return `Usaha rugi pada periode ini: biaya lebih besar dari laba kotor.${cashNote}`
  if (previousNetProfit <= 0) return `Usaha untung pada periode ini${previousNetProfit < 0 ? ', setelah rugi pada periode lalu' : ''}.${cashNote}`
  const change = ((netProfit - previousNetProfit) / previousNetProfit) * 100
  if (Math.abs(change) < 1) return `Laba stabil dibanding periode lalu.${cashNote}`
  return `Laba ${change > 0 ? 'naik' : 'turun'} ${pct(change)} dibanding periode lalu.${cashNote}`
}

// ---------- Perbandingan periode ----------

/** Periode sebelumnya dengan panjang hari yang sama, berakhir sehari sebelum `start`. */
export function previousPeriod(start: string, end: string) {
  const days = Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1
  return { start: subDate(days, start), end: subDate(1, start), days }
}

export type Change = { current: number; previous: number; change: number; changePct: number | null }
/** Bandingkan setiap angka di `current` dengan `previous`. changePct relatif terhadap |previous|, null jika previous nol. */
export function compareValues<K extends string>(current: Record<K, number>, previous: Record<K, number>) {
  const result = {} as Record<K, Change>
  for (const key of Object.keys(current) as K[]) {
    const cur = current[key], prev = previous[key]
    result[key] = { current: cur, previous: prev, change: cur - prev, changePct: prev ? ((cur - prev) / Math.abs(prev)) * 100 : null }
  }
  return result
}

/** Persentase perubahan terhadap periode lalu, misalnya "+12%" atau "−5%". */
export const periodChange = (amount: number, base: number, fmt: (n: number) => string) =>
  base ? `${amount >= base ? '+' : '−'}${fmt(Math.abs((amount - base) / base) * 100)}%` : '—'

// ---------- Arus Kas per kelompok dan per akun ----------

/** Akun kas yang dikenal. Nilai `method` lama dipetakan ke sini lewat `accountOf`. */
export const ACCOUNTS = ['Kas Tunai', 'Rekening Bank', 'QRIS'] as const
/** Untuk pergerakan yang akunnya tidak tercatat (data lama, atau cicilan transaksi Kredit). */
export const UNRECORDED_ACCOUNT = 'Akun belum dicatat'

/**
 * Akun kas satu transaksi dari field `method`.
 * Form penjualan/pembelian memakai Tunai/Transfer Bank/QRIS/Kredit, form kas memakai Kas Tunai/Rekening Bank/QRIS.
 * Kredit tidak menyebut akun pembayarannya, jadi tidak ditebak.
 */
export const accountOf = (t: Transaction): string => {
  const m = t.method?.trim().toLowerCase()
  if (m === 'tunai' || m === 'kas tunai') return 'Kas Tunai'
  if (m === 'transfer bank' || m === 'rekening bank') return 'Rekening Bank'
  if (m === 'qris') return 'QRIS'
  return UNRECORDED_ACCOUNT
}

export type CashGroup = 'operation' | 'capex' | 'financing'
export const cashGroupLabels: Record<CashGroup, string> = { operation: 'Operasi', capex: 'Belanja aset', financing: 'Pendanaan' }
export const cashGroupOf = (t: Transaction): CashGroup => (t.flow === 'capex' ? 'capex' : t.flow === 'financing' ? 'financing' : 'operation')

const flowTotals = (list: Transaction[]) => {
  const cashIn = sum(list.filter(isIn).map(paid)), cashOut = sum(list.filter(isOut).map(paid))
  return { cashIn, cashOut, net: cashIn - cashOut }
}

/** Kunci drill-down Arus Kas: `group:<kelompok>` atau `account:<akun>`. */
export type CashLine = `group:${CashGroup}` | `account:${string}`

/** Pergerakan kas penyusun satu baris Arus Kas (drill-down). Transfer tidak termasuk karena tidak mengubah total kas. */
export function cashLineMovements(movements: Transaction[], line: CashLine): Transaction[] {
  const moving = movements.filter(t => isIn(t) || isOut(t))
  if (line.startsWith('group:')) return moving.filter(t => cashGroupOf(t) === line.slice(6))
  return moving.filter(t => accountOf(t) === line.slice(8))
}

/**
 * Arus Kas rinci untuk laporan, dari pergerakan kas (basis kas, per tanggal pembayaran).
 * - groups: operasi, belanja aset, pendanaan, masing-masing dengan periode lalu. Jumlah net = perubahan kas.
 * - financing: rincian pendanaan (pinjaman, setoran modal, prive).
 * - accounts: per akun kas (Kas Tunai, Rekening Bank, QRIS, lalu "Akun belum dicatat" bila ada).
 *   Hanya arus pada periode; saldo per akun belum bisa dihitung karena saldo awal per akun tidak dicatat.
 */
export function cashFlowReport(current: Transaction[], previous: Transaction[], openingCash: number) {
  const total = flowTotals(current), previousTotal = flowTotals(previous)
  const groups = (Object.keys(cashGroupLabels) as CashGroup[]).map(key => ({
    key, label: cashGroupLabels[key], ...flowTotals(current.filter(t => cashGroupOf(t) === key)),
    previousNet: flowTotals(previous.filter(t => cashGroupOf(t) === key)).net,
  }))
  const financing = (['loan', 'equity', 'drawing'] as Funding[]).map(kind => ({ kind, ...flowTotals(current.filter(t => fundingKind(t) === kind)) })).filter(f => f.cashIn || f.cashOut)
  const accountNames = [...ACCOUNTS, ...(current.some(t => (isIn(t) || isOut(t)) && accountOf(t) === UNRECORDED_ACCOUNT) ? [UNRECORDED_ACCOUNT] : [])]
  const accounts = accountNames.map(account => ({ account, ...flowTotals(current.filter(t => accountOf(t) === account)) }))
  const operating = groups[0].net, capexOut = groups[1].cashOut
  return {
    openingCash, closingCash: openingCash + total.net, ...total, previousNet: previousTotal.net,
    previousIn: previousTotal.cashIn, previousOut: previousTotal.cashOut,
    groups, financing, accounts, freeCashFlow: operating - capexOut,
  }
}

// ---------- Laba per Produk ----------

/** Untuk penjualan lama yang tidak menyebut produk. */
export const NO_PRODUCT = 'Tanpa produk'

/**
 * Pecah satu penjualan menjadi bagian per produk.
 * - Pendapatan: nilai transaksi (sudah termasuk diskon) dibagi menurut harga × jumlah tiap baris.
 * - HPP: `cost` transaksi dibagi menurut biaya pokok item saat ini × jumlah (persis sama bila hanya satu produk).
 * Jumlah semua bagian selalu sama dengan nilai dan HPP transaksi.
 */
export function saleShares(t: Transaction, items: Item[]) {
  const lines = t.lines?.length ? t.lines : t.item ? [{ item: t.item, qty: t.qty || 0, price: t.qty ? t.amount / t.qty : t.amount }] : []
  if (!lines.length) return [{ item: NO_PRODUCT, qty: 0, revenue: t.amount, cogs: t.cost || 0 }]
  const share = (weights: number[], total: number) => {
    const all = sum(weights)
    return weights.map(w => (all ? (total * w) / all : total / weights.length))
  }
  const revenue = share(lines.map(l => l.price * l.qty), t.amount)
  const cogs = share(lines.map(l => l.qty * (items.find(i => i.id === l.item)?.cost || 0)), t.cost || 0)
  return lines.map((l, i) => ({ item: l.item, qty: l.qty, revenue: revenue[i], cogs: cogs[i] }))
}

const productTotals = (sales: Transaction[], items: Item[]) => {
  const totals = new Map<string, { qty: number; revenue: number; cogs: number }>()
  sales.filter(t => t.type === 'Penjualan').flatMap(t => saleShares(t, items)).forEach(s => {
    const row = totals.get(s.item) || { qty: 0, revenue: 0, cogs: 0 }
    totals.set(s.item, { qty: row.qty + s.qty, revenue: row.revenue + s.revenue, cogs: row.cogs + s.cogs })
  })
  return totals
}

/**
 * Laba per produk: pendapatan, HPP, laba (kotor), margin %, dan jumlah terjual, urut dari laba terbesar.
 * Produk yang hanya terjual pada periode lalu tetap muncul agar penurunannya terlihat.
 * Jumlah pendapatan dan HPP semua produk = pendapatan penjualan dan HPP di Laba Rugi.
 */
export function productProfitReport(current: Transaction[], previous: Transaction[], items: Item[]) {
  const cur = productTotals(current, items), prev = productTotals(previous, items)
  const ids = new Set([...cur.keys(), ...prev.keys()])
  const rows = [...ids].map(id => {
    const c = cur.get(id) || { qty: 0, revenue: 0, cogs: 0 }
    const p = prev.get(id) || { qty: 0, revenue: 0, cogs: 0 }
    const profit = c.revenue - c.cogs
    return {
      item: id, name: items.find(i => i.id === id)?.name || (id === NO_PRODUCT ? NO_PRODUCT : id),
      qty: c.qty, revenue: Math.round(c.revenue), cogs: Math.round(c.cogs), profit: Math.round(profit),
      marginPct: marginPct(profit, c.revenue), previousProfit: Math.round(p.revenue - p.cogs), previousQty: p.qty,
    }
  }).sort((a, b) => b.profit - a.profit || b.revenue - a.revenue)
  const totalProfit = sum(rows.map(r => r.profit))
  const top = rows[0] && rows[0].profit > 0 ? rows[0] : null
  return { rows, totalProfit, top, topSharePct: top && totalProfit > 0 ? (top.profit / totalProfit) * 100 : null, losing: rows.filter(r => r.profit < 0) }
}

/** Penjualan yang memuat satu produk (drill-down Laba per Produk). */
export const salesOfProduct = (sales: Transaction[], item: string) =>
  sales.filter(t => t.type === 'Penjualan' && (item === NO_PRODUCT ? !t.lines?.length && !t.item : t.item === item || t.lines?.some(l => l.item === item)))

// ---------- Pengeluaran per Kategori ----------

/**
 * Semua uang yang dibelanjakan usaha: Pengeluaran operasional, belanja aset, dan Pembelian stok.
 * Pendanaan (prive, bayar pokok pinjaman) tidak termasuk karena bukan belanja usaha.
 */
const isSpending = (t: Transaction) => !isNonCash(t) && ((t.type === 'Pengeluaran' && t.flow !== 'financing') || t.type === 'Pembelian')
/** Kategori belanja: kategori yang dicatat, atau kelompok bawaan bila kosong. */
export const spendingCategoryOf = (t: Transaction) =>
  t.category?.trim() || (t.type === 'Pembelian' ? 'Pembelian stok' : t.flow === 'capex' ? 'Belanja aset' : UNCATEGORIZED)

/** Transaksi penyusun satu kategori belanja (drill-down). */
export const spendingOfCategory = (list: Transaction[], category: string) => list.filter(t => isSpending(t) && spendingCategoryOf(t) === category)

/** Semua kategori belanja yang pernah dipakai, untuk mengisi anggaran. */
export const spendingCategories = (list: Transaction[]) => [...new Set(list.filter(isSpending).map(spendingCategoryOf))].sort((a, b) => a.localeCompare(b, 'id'))

/**
 * Pengeluaran per kategori (basis transaksi), dibanding periode lalu, urut dari terbesar, dengan porsi %.
 * Total di sini lebih besar dari beban operasional Laba Rugi karena Pembelian stok dan belanja aset ikut dihitung.
 */
export function spendingReport(current: Transaction[], previous: Transaction[]) {
  const totals = (list: Transaction[]) => {
    const map = new Map<string, { amount: number; count: number }>()
    list.filter(isSpending).forEach(t => { const c = spendingCategoryOf(t), row = map.get(c) || { amount: 0, count: 0 }; map.set(c, { amount: row.amount + t.amount, count: row.count + 1 }) })
    return map
  }
  const cur = totals(current), prev = totals(previous)
  const total = sum([...cur.values()].map(r => r.amount)), previousTotal = sum([...prev.values()].map(r => r.amount))
  const rows = [...new Set([...cur.keys(), ...prev.keys()])].map(category => ({
    category, amount: cur.get(category)?.amount || 0, count: cur.get(category)?.count || 0,
    previous: prev.get(category)?.amount || 0, sharePct: marginPct(cur.get(category)?.amount || 0, total),
  })).sort((a, b) => b.amount - a.amount || b.previous - a.previous)
  return { rows, total, previousTotal, largest: rows[0]?.amount ? rows[0] : null }
}

// ---------- Piutang dan Utang (posisi per tanggal) ----------

/** Total yang sudah dibayar sampai tanggal `asOf` (termasuk). */
export const paidAsOf = (t: Transaction, asOf: string) => sum(cashMovements(t).filter(m => m.date <= asOf).map(paid))
/** Sisa tagihan per tanggal `asOf`. Transaksi setelah `asOf` belum ada, jadi nol. */
export const outstandingAsOf = (t: Transaction, asOf: string) => (t.date > asOf || isNonCash(t) ? 0 : t.amount - paidAsOf(t, asOf))
/**
 * Semua tagihan yang masih terbuka per tanggal `asOf`, dari tanggal transaksi berapa pun.
 * 'receivable' = piutang (uang masuk yang belum diterima), 'payable' = utang.
 */
export const openItemsAsOf = (transactions: Transaction[], asOf: string, side: 'receivable' | 'payable') =>
  transactions.filter(t => (side === 'receivable' ? isIn(t) : isOut(t)) && outstandingAsOf(t, asOf) > 0)
export const totalOutstandingAsOf = (list: Transaction[], asOf: string) => sum(list.map(t => outstandingAsOf(t, asOf)))

// ---------- Aging Piutang dan Utang ----------

export type AgingBucket = 'current' | '1-30' | '31-60' | '60+'
export const agingLabels: Record<AgingBucket, string> = { current: 'Belum jatuh tempo', '1-30': 'Lewat 1–30 hari', '31-60': 'Lewat 31–60 hari', '60+': 'Lewat lebih dari 60 hari' }
export const NO_PARTY = 'Tanpa nama'

const daysBetween = (from: string, to: string) => Math.round((Date.parse(`${to}T12:00:00`) - Date.parse(`${from}T12:00:00`)) / 86400000)

/**
 * Umur satu tagihan per `asOf`: hari lewat jatuh tempo (negatif = belum jatuh tempo).
 * Tanpa `dueDate`, jatuh tempo dianggap tanggal transaksi (tagihan langsung jatuh tempo), dan `fromDate` = true.
 */
export function ageOf(t: Transaction, asOf: string) {
  const due = t.dueDate || t.date
  const days = daysBetween(due, asOf)
  const bucket: AgingBucket = days <= 0 ? 'current' : days <= 30 ? '1-30' : days <= 60 ? '31-60' : '60+'
  return { due, days, bucket, fromDate: !t.dueDate }
}

/**
 * Aging piutang (side 'receivable') atau utang ('payable') per tanggal `asOf`.
 * - buckets: belum jatuh tempo, 1–30, 31–60, >60 hari, dengan jumlah tagihan.
 * - parties: total per pelanggan/supplier, urut terbesar, dengan tagihan tertua.
 * - items: semua tagihan terbuka, urut dari yang paling lama lewat jatuh tempo.
 * Jumlah bucket = jumlah pihak = total sisa tagihan.
 */
export function agingReport(transactions: Transaction[], asOf: string, side: 'receivable' | 'payable') {
  const items = openItemsAsOf(transactions, asOf, side)
    .map(t => ({ t, amount: outstandingAsOf(t, asOf), ...ageOf(t, asOf) }))
    .sort((a, b) => b.days - a.days)
  const total = sum(items.map(i => i.amount))
  const buckets = (Object.keys(agingLabels) as AgingBucket[]).map(key => {
    const inBucket = items.filter(i => i.bucket === key)
    return { key, label: agingLabels[key], amount: sum(inBucket.map(i => i.amount)), count: inBucket.length }
  })
  const partyMap = new Map<string, { amount: number; count: number; oldestDays: number }>()
  items.forEach(i => {
    const name = i.t.party?.trim() || NO_PARTY, row = partyMap.get(name) || { amount: 0, count: 0, oldestDays: -Infinity }
    partyMap.set(name, { amount: row.amount + i.amount, count: row.count + 1, oldestDays: Math.max(row.oldestDays, i.days) })
  })
  const parties = [...partyMap.entries()].map(([party, r]) => ({ party, ...r })).sort((a, b) => b.amount - a.amount)
  const overdue = total - buckets[0].amount
  return { asOf, total, overdue, overduePct: marginPct(overdue, total), buckets, parties, items }
}
export type AgingReport = ReturnType<typeof agingReport>

/** Tagihan terbuka untuk drill-down aging: per kelompok umur atau per pihak. */
export const agingItems = (report: AgingReport, filter: { bucket?: AgingBucket; party?: string }) =>
  report.items.filter(i => (!filter.bucket || i.bucket === filter.bucket) && (!filter.party || (i.t.party?.trim() || NO_PARTY) === filter.party))

// ---------- Neraca ----------

/** Aset tetap tercatat: nilai belanja aset (capex) sampai `asOf`. Belum ada penyusutan. */
export const fixedAssetsAsOf = (transactions: Transaction[], asOf: string) =>
  sum(transactions.filter(t => t.flow === 'capex' && isOut(t) && t.date <= asOf).map(t => t.amount))

// ---------- Pendanaan: pinjaman, modal, prive ----------

/**
 * Jenis pendanaan satu transaksi, atau null bila bukan pendanaan.
 * Data lama tanpa `funding`: Pemasukan dianggap setoran modal, Pengeluaran dianggap prive.
 */
export const fundingKind = (t: Transaction): Funding | null => {
  if (t.flow !== 'financing' || (!isIn(t) && !isOut(t))) return null
  return t.funding ?? (isIn(t) ? 'equity' : 'drawing')
}

/**
 * Posisi pendanaan sampai `asOf`:
 * - loanBalance: pinjaman masuk − pembayaran pokok pinjaman (kewajiban). Bunga dicatat sebagai beban operasional.
 * - contributions: setoran modal pemilik (menambah ekuitas).
 * - drawings: prive, uang usaha yang diambil untuk pribadi (mengurangi ekuitas, bukan beban).
 */
export function fundingAsOf(transactions: Transaction[], asOf: string) {
  const list = transactions.filter(t => t.date <= asOf)
  const total = (kind: Funding, dir: (t: Transaction) => boolean) => sum(list.filter(t => fundingKind(t) === kind && dir(t)).map(t => t.amount))
  return {
    loanBalance: total('loan', isIn) - total('loan', isOut),
    contributions: total('equity', isIn) - total('equity', isOut),
    drawings: total('drawing', isOut) - total('drawing', isIn),
  }
}

// ---------- Persediaan: perputaran dan stok lambat ----------

/** Stok dianggap lambat bila, dengan laju keluar periode ini, baru habis setelah lebih dari sekian hari. */
export const SLOW_DAYS = 60

/** Jumlah stok item pada akhir hari `asOf`, dihitung mundur dari jumlah sekarang lewat riwayat pergerakan. */
export const qtyAsOf = (item: Item, asOf: string) => item.qty - sum(item.moves.filter(m => m.date > asOf).map(m => m.delta))

/**
 * Unit keluar pada rentang `from`–`to`: semua pengurangan (terjual, dipakai produksi, rusak),
 * dikurangi stok yang kembali karena transaksi/produksi dihapus (pergerakan "Hapus …", atau "Koreksi …" di data lama).
 * Penarikan stok karena pembelian/produksi dihapus bukan barang keluar.
 */
const isUndo = (note: string) => note.startsWith('Hapus ') || (note.startsWith('Koreksi') && !note.startsWith('Koreksi hitung'))
export function unitsOut(item: Item, from: string, to: string) {
  const moves = item.moves.filter(m => m.date >= from && m.date <= to)
  const out = sum(moves.filter(m => m.delta < 0 && !m.note.startsWith('Hapus ')).map(m => -m.delta))
  const returned = sum(moves.filter(m => m.delta > 0 && isUndo(m.note)).map(m => m.delta))
  return Math.max(0, out - returned)
}

/** Perputaran stok pada satu rentang: nilai keluar ÷ rata-rata nilai stok (awal dan akhir rentang), dengan biaya per satuan saat ini. */
function turnoverOf(items: Item[], from: string, to: string) {
  const days = daysBetween(from, to) + 1
  const rows = items.map(item => {
    const opening = qtyAsOf(item, subDate(1, from)), closing = qtyAsOf(item, to)
    const out = unitsOut(item, from, to)
    return { item, out, outValue: out * item.cost, averageValue: ((opening + closing) / 2) * item.cost }
  })
  const outValue = sum(rows.map(r => r.outValue)), averageValue = sum(rows.map(r => r.averageValue))
  return { days, rows, outValue, averageValue, turnover: averageValue > 0 ? outValue / averageValue : null }
}

/**
 * Laporan Persediaan untuk periode `start`–`end`, dibanding periode `previous`.
 * - turnover: berapa kali stok berputar pada periode (nilai keluar ÷ rata-rata nilai stok). null bila tidak ada stok.
 * - daysCover: perkiraan hari sampai stok saat ini habis, dengan laju keluar periode ini. null bila tidak ada yang keluar.
 * - slow: item yang masih ada stoknya tetapi tidak keluar pada periode ini, atau baru habis lebih dari SLOW_DAYS hari lagi.
 */
export function inventoryReport(items: Item[], start: string, end: string, previous: { start: string; end: string }) {
  const cur = turnoverOf(items, start, end), prev = turnoverOf(items, previous.start, previous.end)
  const stockValue = sum(items.map(i => i.qty * i.cost))
  const coverOf = (qtyOrValue: number, outPerPeriod: number) => outPerPeriod > 0 ? qtyOrValue / (outPerPeriod / cur.days) : null
  const rows = cur.rows.map((r, n) => {
    const daysCover = coverOf(r.item.qty, r.out)
    const lastOut = r.item.moves.filter(m => m.delta < 0 && m.date <= end).reduce<string | null>((a, m) => (!a || m.date > a ? m.date : a), null)
    return {
      item: r.item, value: r.item.qty * r.item.cost, out: r.out, outValue: r.outValue, previousOutValue: prev.rows[n].outValue,
      daysCover, lastOut, slow: r.item.qty > 0 && (daysCover === null || daysCover > SLOW_DAYS), low: r.item.qty <= r.item.min,
    }
  }).sort((a, b) => b.value - a.value)
  const slow = rows.filter(r => r.slow)
  const typeNames = [...new Set(items.map(i => i.type))]
  const types = typeNames.map(type => {
    const list = rows.filter(r => r.item.type === type)
    return { type, value: sum(list.map(r => r.value)), outValue: sum(list.map(r => r.outValue)), previousOutValue: sum(list.map(r => r.previousOutValue)) }
  })
  return {
    stockValue, turnover: cur.turnover, previousTurnover: prev.turnover, outValue: cur.outValue, previousOutValue: prev.outValue,
    daysCover: coverOf(stockValue, cur.outValue), rows, slow, slowValue: sum(slow.map(r => r.value)), types,
  }
}
export type InventoryReport = ReturnType<typeof inventoryReport>

/** Riwayat pergerakan stok pada rentang, terbaru di atas. */
export const stockMovesIn = (items: Item[], from: string, to: string) =>
  items.flatMap(i => i.moves.map(m => ({ ...m, item: i }))).filter(m => m.date >= from && m.date <= to).sort((a, b) => b.date.localeCompare(a.date))

// ---------- Titik Impas (BEP) ----------

/**
 * Titik impas untuk satu daftar transaksi periode.
 * - Rasio margin = laba kotor ÷ penjualan (bagian tiap Rp1 penjualan yang tersisa setelah HPP).
 * - Biaya tetap bersih = beban operasional − pendapatan lain (semua beban operasional dianggap tetap).
 * - Penjualan titik impas = biaya tetap bersih ÷ rasio margin. Pada penjualan ini laba bersih = 0.
 * - reachedOn: tanggal pertama laba kotor kumulatif periode menutup biaya tetap bersih.
 * Null bila belum ada penjualan atau margin tidak positif (titik impas tidak bisa dicapai).
 */
export function breakEvenOf(list: Transaction[], days: number) {
  const pnl = profitAndLoss(list)
  const fixedCosts = Math.max(0, pnl.operatingExpenses - pnl.otherIncome)
  const ratio = pnl.salesRevenue > 0 ? pnl.grossProfit / pnl.salesRevenue : null
  const breakEven = ratio !== null && ratio > 0 ? fixedCosts / ratio : null
  const safety = breakEven === null ? null : pnl.salesRevenue - breakEven
  let reachedOn: string | null = null, cumulative = 0
  if (breakEven !== null) for (const t of list.filter(x => x.type === 'Penjualan').sort((a, b) => a.date.localeCompare(b.date))) {
    cumulative += t.amount - (t.cost || 0)
    if (cumulative >= fixedCosts) { reachedOn = t.date; break }
  }
  return {
    sales: pnl.salesRevenue, grossProfit: pnl.grossProfit, operatingExpenses: pnl.operatingExpenses, otherIncome: pnl.otherIncome,
    fixedCosts, ratioPct: ratio === null ? null : ratio * 100, breakEven, dailyBreakEven: breakEven === null ? null : breakEven / days,
    safety, safetyPct: safety === null ? null : marginPct(safety, pnl.salesRevenue),
    progressPct: breakEven ? (pnl.salesRevenue / breakEven) * 100 : breakEven === 0 ? 100 : null, reachedOn,
  }
}

/** Titik impas periode ini dan periode lalu. */
export function breakEvenReport(current: Transaction[], previous: Transaction[], range: { start: string; end: string }, prevRange: { start: string; end: string }) {
  return { current: breakEvenOf(current, daysBetween(range.start, range.end) + 1), previous: breakEvenOf(previous, daysBetween(prevRange.start, prevRange.end) + 1) }
}

// ---------- Anggaran vs Realisasi ----------

const daysInMonth = (date: string) => new Date(Number(date.slice(0, 4)), Number(date.slice(5, 7)), 0).getDate()

/**
 * Pengali anggaran bulanan untuk rentang `start`–`end`: tiap hari mendapat 1/(jumlah hari di bulannya).
 * Satu bulan kalender penuh = 1, setengah Juni = 0,5.
 */
export function budgetFactor(start: string, end: string) {
  let factor = 0
  for (let d = start; d <= end; d = subDate(-1, d)) factor += 1 / daysInMonth(d)
  return factor
}

/**
 * Anggaran vs Realisasi. Anggaran diisi per bulan, lalu disesuaikan dengan panjang periode (budgetFactor).
 * - Penjualan: target vs pendapatan penjualan Laba Rugi (lebih tinggi lebih baik).
 * - Pengeluaran: anggaran per kategori vs Pengeluaran per Kategori (lebih rendah lebih baik).
 *   Kategori yang punya realisasi tetapi tanpa anggaran tetap ditampilkan.
 */
export function budgetReport(budget: Budget, current: Transaction[], previous: Transaction[], range: { start: string; end: string }) {
  const factor = budgetFactor(range.start, range.end)
  const spend = spendingReport(current, previous)
  const usedPct = (actual: number, planned: number) => planned > 0 ? (actual / planned) * 100 : null
  const salesBudget = budget.sales * factor, salesActual = profitAndLoss(current).salesRevenue
  const names = [...new Set([...Object.keys(budget.spending).filter(k => budget.spending[k] > 0), ...spend.rows.map(r => r.category)])]
  const rows = names.map(category => {
    const row = spend.rows.find(r => r.category === category)
    const planned = (budget.spending[category] || 0) * factor, actual = row?.amount || 0
    return { category, budget: planned, actual, previous: row?.previous || 0, diff: planned - actual, usedPct: usedPct(actual, planned), over: planned > 0 && actual > planned, unbudgeted: planned === 0 }
  }).sort((a, b) => b.budget - a.budget || b.actual - a.actual)
  const spendingBudget = sum(rows.map(r => r.budget))
  return {
    factor, hasBudget: budget.sales > 0 || spendingBudget > 0,
    sales: { budget: salesBudget, actual: salesActual, previous: profitAndLoss(previous).salesRevenue, usedPct: usedPct(salesActual, salesBudget) },
    spending: { budget: spendingBudget, actual: spend.total, previous: spend.previousTotal, usedPct: usedPct(spend.total, spendingBudget) },
    rows, over: rows.filter(r => r.over),
  }
}
export type BudgetReport = ReturnType<typeof budgetReport>

// ---------- Modal pemilik dan Neraca ----------

/**
 * Modal pemilik menurut catatan sampai `asOf`:
 * modal awal (saldo kas awal) + setoran modal + laba bersih sejak awal − prive.
 */
export function equityAsOf(transactions: Transaction[], opening: number, asOf: string) {
  const { contributions, drawings } = fundingAsOf(transactions, asOf)
  const profit = profitAndLoss(transactions.filter(t => t.date <= asOf)).netProfit
  return { opening, contributions, profit, drawings, equity: opening + contributions + profit - drawings }
}

/**
 * Laporan Perubahan Modal untuk periode `start`–`end`:
 * modal awal periode + setoran modal + laba bersih − prive = modal akhir periode.
 * Modal awal periode = modal sampai sehari sebelum `start` (untuk usaha baru = saldo kas awal).
 */
export function capitalChangeReport(transactions: Transaction[], opening: number, start: string, end: string) {
  const before = equityAsOf(transactions, opening, subDate(1, start))
  const after = equityAsOf(transactions, opening, end)
  return {
    beginning: before.equity,
    contributions: after.contributions - before.contributions,
    profit: after.profit - before.profit,
    drawings: after.drawings - before.drawings,
    ending: after.equity,
  }
}
export type CapitalChange = ReturnType<typeof capitalChangeReport>

/**
 * Neraca per `asOf`: Aset = Kewajiban + Ekuitas.
 * - Aset: kas + persediaan (nilai stok saat ini) + piutang + aset tetap (belanja aset, belum disusutkan).
 * - Kewajiban: utang usaha + sisa pinjaman.
 * - Ekuitas: modal pemilik dari equityAsOf(), ditambah `stockDifference`.
 * `stockDifference` = selisih antara nilai stok di daftar Stok dan stok menurut catatan (pembelian − HPP),
 * misalnya stok awal yang belum dicatat sebagai modal, stok opname, atau barang rusak.
 * Selisih ini ditampilkan terpisah, tidak disembunyikan di dalam modal.
 */
export function balanceSheet(input: { transactions: Transaction[]; opening: number; asOf: string; cash: number; stockValue: number }) {
  const { transactions, opening, asOf, cash, stockValue } = input
  const receivables = totalOutstandingAsOf(openItemsAsOf(transactions, asOf, 'receivable'), asOf)
  const payables = totalOutstandingAsOf(openItemsAsOf(transactions, asOf, 'payable'), asOf)
  const fixedAssets = fixedAssetsAsOf(transactions, asOf)
  const { loanBalance } = fundingAsOf(transactions, asOf)
  const assets = { cash, stock: stockValue, receivables, fixedAssets, total: cash + stockValue + receivables + fixedAssets }
  const liabilities = { payables, loans: loanBalance, total: payables + loanBalance }
  const capital = equityAsOf(transactions, opening, asOf)
  const stockDifference = assets.total - liabilities.total - capital.equity
  const equity = { capital: capital.equity, stockDifference, total: capital.equity + stockDifference }
  return { asOf, assets, liabilities, equity, capital }
}
export type BalanceSheet = ReturnType<typeof balanceSheet>

// ---------- Ringkasan Pajak UMKM (perkiraan PPh final) ----------
// Acuan (dicatat juga di CLAUDE.md): PP 55/2022 sebagaimana diubah PP 20/2026 Pasal 56–58,
// PMK 164/2023 Pasal 6–7, dan SP-3/2024 DJP. Hanya untuk wajib pajak orang pribadi.

/** Tarif PPh final UMKM: 0,5% dari peredaran bruto (PP 55/2022 jo. PP 20/2026 Ps 56 ayat 2). */
export const UMKM_TAX_RATE = 0.005
/** Peredaran bruto orang pribadi yang tidak dikenai pajak, per tahun pajak (PMK 164/2023 Ps 6 ayat 3–4). */
export const UMKM_TAX_FREE = 500_000_000
/** Batas peredaran bruto setahun untuk memakai tarif 0,5%, dinilai dari tahun sebelumnya (PP 20/2026 Ps 56 ayat 1, Ps 58 ayat 1a). */
export const UMKM_GROSS_LIMIT = 4_800_000_000

/**
 * Peredaran bruto satu transaksi. Penjualan dihitung sebelum potongan harga (Ps 58 ayat 1b),
 * jadi bila rincian barang lebih besar dari total, rinciannya yang dipakai. Pemasukan usaha
 * lain ikut dihitung. Pendanaan (pinjaman, setoran modal) dan pengeluaran tidak.
 * Dasar waktunya tanggal transaksi, termasuk penjualan yang belum dibayar.
 */
export function taxGrossOf(t: Transaction) {
  if (isNonCash(t)) return 0
  if (t.type === 'Penjualan') return Math.max(t.amount, sum((t.lines ?? []).map(l => l.qty * l.price)))
  if (t.type === 'Pemasukan' && t.flow !== 'financing') return t.amount
  return 0
}

/** Transaksi yang menyusun peredaran bruto pada bulan 'YYYY-MM'. */
export const taxGrossTransactions = (transactions: Transaction[], month: string) =>
  transactions.filter(t => t.date.startsWith(month) && taxGrossOf(t) > 0)

/** Batas setor PPh final bulan 'YYYY-MM': tanggal 15 bulan berikutnya (PMK 164/2023 Ps 7 ayat 2). */
export const taxDueDate = (month: string) => {
  const [y, m] = month.split('-').map(Number)
  return m === 12 ? `${y + 1}-01-15` : `${y}-${String(m + 1).padStart(2, '0')}-15`
}

/**
 * Perkiraan PPh final per bulan dalam satu tahun pajak. Peredaran bruto dijumlahkan sejak Januari;
 * Rp500 juta pertama tidak dikenai pajak, dan pajak hanya untuk bagian yang melewatinya
 * (PMK 164/2023 Ps 6 ayat 6). Pajak tiap bulan dibulatkan ke rupiah.
 */
export function umkmTaxYear(transactions: Transaction[], year: number) {
  let cumulative = 0, taxedBefore = 0
  const months = Array.from({ length: 12 }, (_, i) => {
    const month = `${year}-${String(i + 1).padStart(2, '0')}`
    const gross = sum(taxGrossTransactions(transactions, month).map(taxGrossOf))
    cumulative += gross
    const taxedSoFar = Math.max(0, cumulative - UMKM_TAX_FREE)
    const taxable = taxedSoFar - taxedBefore
    taxedBefore = taxedSoFar
    return { month, gross, cumulative, freeLeft: Math.max(0, UMKM_TAX_FREE - cumulative), taxable, tax: Math.round(taxable * UMKM_TAX_RATE), dueDate: taxDueDate(month) }
  })
  return { year, months, gross: cumulative }
}
export type TaxMonth = ReturnType<typeof umkmTaxYear>['months'][number]

/**
 * Ringkasan Pajak UMKM per bulan `asOf` (akhir periode) dan per tahun berjalan (Januari s.d. bulan itu).
 * Pembanding: bulan sebelumnya, dan rentang bulan yang sama tahun lalu.
 * `eligible` = peredaran bruto tahun lalu tidak lebih dari Rp4,8 miliar.
 */
export function umkmTaxReport(transactions: Transaction[], asOf: string) {
  const year = Number(asOf.slice(0, 4)), index = Number(asOf.slice(5, 7)) - 1
  const current = umkmTaxYear(transactions, year), previousYear = umkmTaxYear(transactions, year - 1)
  const months = current.months.slice(0, index + 1)
  const thisMonth = months[index]
  const previousMonth = index ? current.months[index - 1] : previousYear.months[11]
  const total = (list: TaxMonth[]) => ({ gross: sum(list.map(m => m.gross)), taxable: sum(list.map(m => m.taxable)), tax: sum(list.map(m => m.tax)) })
  const yearToDate = total(months), previousYearToDate = total(previousYear.months.slice(0, index + 1))
  return {
    year, thisMonth, previousMonth, months, yearToDate, previousYearToDate,
    /** Omzet tahun lalu per bulan, sejajar dengan `months` (untuk grafik). */
    previousYearMonths: previousYear.months.slice(0, index + 1).map(x => x.gross),
    freeLeft: thisMonth.freeLeft,
    freeUsedPct: (yearToDate.gross / UMKM_TAX_FREE) * 100,
    crossedIn: months.find(m => m.taxable > 0)?.month ?? null,
    previousYearGross: previousYear.gross,
    eligible: previousYear.gross <= UMKM_GROSS_LIMIT,
    overLimit: yearToDate.gross > UMKM_GROSS_LIMIT,
  }
}
export type UmkmTaxReport = ReturnType<typeof umkmTaxReport>

// ---------- Ringkasan untuk aplikasi ----------

export type FinanceInput = {
  transactions: Transaction[]
  items: Item[]
  opening: number
  reserve: number
  start: string
  end: string
  /** Tanggal "hari ini" (YYYY-MM-DD). Bisa diisi untuk tes. */
  now?: string
  /** Anggaran bulanan. Kosong = belum diatur. */
  budget?: Budget
  /** Produksi, untuk Laporan HPP. */
  orders?: Order[]
}

export function computeFinance({ transactions, items, opening, reserve, start, end, now = today(), budget = { sales: 0, spending: {} }, orders = [] }: FinanceInput) {
  const inPeriod = (t: Transaction) => t.date >= start && t.date <= end
  const current = transactions.filter(inPeriod)
  const movements = transactions.flatMap(cashMovements)
  const periodMovements = movements.filter(inPeriod)

  // Kas masuk/keluar pada periode (basis kas)
  const income = sum(periodMovements.filter(isIn).map(paid))
  const expenses = sum(periodMovements.filter(isOut).map(paid))

  // Laba Rugi (basis transaksi) dan pembandingnya
  const sales = current.filter(t => t.type === 'Penjualan')
  const pnl = profitAndLoss(current)
  const prevRange = previousPeriod(start, end)
  const previous = transactions.filter(t => t.date >= prevRange.start && t.date < start)
  const previousPnl = profitAndLoss(previous)
  const pnlChange = compareValues(pnl, previousPnl)
  const pnlReport = profitAndLossReport(current, previous)
  const productProfit = productProfitReport(current, previous, items)
  const spending = spendingReport(current, previous)
  const breakEven = breakEvenReport(current, previous, { start, end }, prevRange)
  const budgetVsActual = budgetReport(budget, current, previous, { start, end })
  const tax = umkmTaxReport(transactions, end)
  const salesSummary = salesReport(current, previous, items)
  const hpp = hppReport(orders, items, { start, end }, prevRange)

  // Saldo dan arus kas
  const cash = opening + sum(movements.filter(t => t.date <= now).map(cashEffect))
  const priorCash = opening + sum(movements.filter(t => t.date < start).map(cashEffect))
  const operatingCash = sum(periodMovements.filter(isOperation).map(cashEffect))
  const capex = sum(periodMovements.filter(t => t.flow === 'capex' && isOut(t)).map(paid))
  const fcf = operatingCash - capex
  const previousMovements = movements.filter(t => t.date >= prevRange.start && t.date < start)
  const cashFlow = cashFlowReport(periodMovements, previousMovements, priorCash)

  // Piutang dan utang: hari ini (Neraca, Kas Siap Pakai) dan per akhir periode (laporan Piutang/Utang)
  const receivables = openItemsAsOf(transactions, now, 'receivable')
  const payables = openItemsAsOf(transactions, now, 'payable')
  const receivablesAtEnd = openItemsAsOf(transactions, end, 'receivable')
  const payablesAtEnd = openItemsAsOf(transactions, end, 'payable')
  // Aging per akhir periode, dan pembanding per akhir periode lalu
  const aging = {
    receivable: agingReport(transactions, end, 'receivable'), payable: agingReport(transactions, end, 'payable'),
    previousReceivable: agingReport(transactions, prevRange.end, 'receivable'), previousPayable: agingReport(transactions, prevRange.end, 'payable'),
  }

  // Kas Siap Pakai = saldo kas − tagihan (≤ 30 hari ke depan atau tanpa jatuh tempo) − cadangan
  const dueSoon = payables.filter(t => !t.dueDate || t.dueDate <= subDate(-30, now))
  const dueTotal = totalOutstandingAsOf(dueSoon, now)
  const availableCash = cash - dueTotal - reserve

  // Persediaan
  const low = items.filter(i => i.qty <= i.min)
  const stockValue = sum(items.map(i => i.qty * i.cost))
  const inventory = inventoryReport(items, start, end, prevRange)
  const stockMoves = stockMovesIn(items, start, end)

  // Neraca hari ini: aset − kewajiban = aset bersih (ekuitas)
  const receivableTotal = totalOutstandingAsOf(receivables, now)
  const payableTotal = totalOutstandingAsOf(payables, now)
  const fixedAssets = fixedAssetsAsOf(transactions, now)
  const funding = fundingAsOf(transactions, now)
  const totalAssets = cash + stockValue + receivableTotal + fixedAssets
  const liabilities = payableTotal + funding.loanBalance
  const netAssets = totalAssets - liabilities
  // Neraca lengkap (Aset = Kewajiban + Ekuitas) hari ini, pembanding modal per akhir periode lalu,
  // dan Perubahan Modal untuk periode terpilih.
  const balance = balanceSheet({ transactions, opening, asOf: now, cash, stockValue })
  const previousCapital = equityAsOf(transactions, opening, prevRange.end).equity
  const capitalChange = capitalChangeReport(transactions, opening, start, end)
  const previousCapitalChange = capitalChangeReport(transactions, opening, prevRange.start, prevRange.end)

  // Kartu Kesehatan Bisnis di halaman Laporan
  const health = {
    netProfit: pnl.netProfit, netMarginPct: pnlReport.netMarginPct, availableCash,
    sentence: healthSentence(pnl.netProfit, previousPnl.netProfit, availableCash, pnl.salesRevenue),
  }

  return {
    inPeriod, current, movements, periodMovements,
    income, expenses,
    sales, pnl, previousPnl, pnlChange, pnlReport, productProfit, spending, previous, prevRange, health, breakEven, budgetVsActual, tax, salesSummary, hpp,
    // nama lama, dipertahankan untuk layar yang sudah ada
    cogs: pnl.cogs, operations: pnl.operatingExpenses, net: pnl.netProfit, previousNet: previousPnl.netProfit,
    cash, priorCash, operatingCash, capex, fcf, cashFlow,
    receivables, payables, receivablesAtEnd, payablesAtEnd, aging, dueSoon, dueTotal, availableCash,
    low, stockValue, inventory, stockMoves,
    receivableTotal, payableTotal, fixedAssets, funding, totalAssets, liabilities, netAssets,
    balance, previousCapital, capitalChange, previousCapitalChange,
  }
}
export type Finance = ReturnType<typeof computeFinance>

// ---------- Laporan Penjualan ----------

export const NO_CUSTOMER = 'Pelanggan umum'
export const NO_CHANNEL = 'Tanpa saluran'
export type SalesDimension = 'customer' | 'channel'
export const salesKeyOf = (t: Transaction, by: SalesDimension) =>
  (by === 'customer' ? t.party?.trim() || NO_CUSTOMER : t.channel?.trim() || NO_CHANNEL)

/** Penjualan pada satu pelanggan atau saluran (drill-down Laporan Penjualan). */
export const salesOfKey = (list: Transaction[], by: SalesDimension, key: string) =>
  list.filter(t => t.type === 'Penjualan' && salesKeyOf(t, by) === key)

const salesStats = (sales: Transaction[]) => {
  const total = sum(sales.map(t => t.amount)), count = sales.length
  return { total, count, average: count ? total / count : null, received: sum(sales.map(paid)), unpaid: sum(sales.map(outstanding)) }
}

/**
 * Laporan Penjualan: total, rata-rata per transaksi, yang sudah diterima, dan rincian per pelanggan,
 * per saluran, dan per produk (unit), masing-masing dibanding periode lalu. Total = pendapatan penjualan Laba Rugi.
 */
export function salesReport(current: Transaction[], previous: Transaction[], items: Item[]) {
  const sales = current.filter(t => t.type === 'Penjualan'), before = previous.filter(t => t.type === 'Penjualan')
  const stats = salesStats(sales), previousStats = salesStats(before)
  const group = (by: SalesDimension) => {
    const keys = [...new Set([...sales, ...before].map(t => salesKeyOf(t, by)))]
    return keys.map(key => {
      const list = sales.filter(t => salesKeyOf(t, by) === key)
      const total = sum(list.map(t => t.amount))
      return { key, total, count: list.length, previous: sum(before.filter(t => salesKeyOf(t, by) === key).map(t => t.amount)), sharePct: marginPct(total, stats.total) }
    }).sort((a, b) => b.total - a.total || b.previous - a.previous || a.key.localeCompare(b.key, 'id'))
  }
  const qty = unitsSold(sales), previousQty = unitsSold(before)
  const products = [...new Set([...qty.keys(), ...previousQty.keys()])].map(id => ({
    item: id, name: items.find(i => i.id === id)?.name || id, qty: qty.get(id) || 0, previousQty: previousQty.get(id) || 0,
  })).sort((a, b) => b.qty - a.qty || b.previousQty - a.previousQty)
  const customers = group('customer'), channels = group('channel')
  return {
    ...stats, previous: previousStats, customers, channels, products,
    topCustomer: customers[0]?.total ? customers[0] : null,
    topProduct: products[0]?.qty ? products[0] : null,
  }
}
export type SalesReport = ReturnType<typeof salesReport>

// ---------- Laporan HPP (harga pokok produksi) ----------

/** Satu batch produksi selesai: HPP per unit bagus, harga jual, margin, dan rasio unit bagus. */
export function hppBatch(order: Order, items: Item[]) {
  const product = items.find(i => i.id === order.product)
  const total = order.total || 0, good = order.good || 0
  const output = good + (order.defect || 0) + (order.waste || 0)
  const unitCost = good ? total / good : null
  const price = product?.price || 0
  return {
    order, name: product?.name || order.product, total, good, unitCost, price,
    marginPct: unitCost !== null && price ? ((price - unitCost) / price) * 100 : null,
    belowCost: unitCost !== null && price > 0 && price < unitCost,
    goodPct: output ? (good / output) * 100 : null,
  }
}
export type HppBatch = ReturnType<typeof hppBatch>

const completedIn = (orders: Order[], from: string, to: string) => orders.filter(o => o.status === 'Selesai' && o.date >= from && o.date <= to)

/** Batch produksi selesai pada rentang, terbaru di atas. */
export const hppBatches = (orders: Order[], items: Item[], from = '0000-01-01', to = '9999-12-31') =>
  completedIn(orders, from, to).sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)).map(o => hppBatch(o, items))

/**
 * Laporan HPP per periode: batch selesai, lalu per produk HPP rata-rata tertimbang (total biaya ÷ total unit bagus)
 * dibanding periode lalu. Produk yang dijual di bawah HPP ditandai.
 */
export function hppReport(orders: Order[], items: Item[], range: { start: string; end: string }, prevRange: { start: string; end: string }) {
  const batches = hppBatches(orders, items, range.start, range.end)
  const before = hppBatches(orders, items, prevRange.start, prevRange.end)
  const perProduct = (list: HppBatch[], id: string) => {
    const mine = list.filter(b => b.order.product === id)
    const total = sum(mine.map(b => b.total)), good = sum(mine.map(b => b.good))
    return { batches: mine.length, total, good, unitCost: good ? total / good : null }
  }
  const products = [...new Set(batches.map(b => b.order.product))].map(id => {
    const now = perProduct(batches, id), prev = perProduct(before, id)
    const price = items.find(i => i.id === id)?.price || 0
    return {
      item: id, name: items.find(i => i.id === id)?.name || id, ...now, price, previousUnitCost: prev.unitCost,
      marginPct: now.unitCost !== null && price ? ((price - now.unitCost) / price) * 100 : null,
      belowCost: now.unitCost !== null && price > 0 && price < now.unitCost,
    }
  }).sort((a, b) => (a.marginPct ?? Infinity) - (b.marginPct ?? Infinity) || a.name.localeCompare(b.name, 'id'))
  const total = sum(batches.map(b => b.total)), good = sum(batches.map(b => b.good))
  return {
    batches, products, total, good,
    previous: { total: sum(before.map(b => b.total)), good: sum(before.map(b => b.good)), batches: before.length },
    belowCost: products.filter(p => p.belowCost),
    lowest: products.find(p => p.marginPct !== null) ?? null,
  }
}
export type HppReport = ReturnType<typeof hppReport>

/** Jumlah unit terjual per item (belum diurutkan). */
export const unitsSold = (sales: Transaction[]) => {
  const best = new Map<string, number>()
  sales.forEach(t => (t.lines || (t.item ? [{ item: t.item, qty: t.qty || 0 }] : [])).forEach(l => best.set(l.item, (best.get(l.item) || 0) + l.qty)))
  return best
}
