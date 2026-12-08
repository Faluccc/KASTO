import { today, type Item, type Transaction } from '../data.ts'
import { subDate, sum } from './format.ts'

// Fungsi murni untuk semua angka keuangan KASTO. Tidak ada React di sini.

export const isIn = (t: Transaction) => ['Penjualan', 'Pemasukan'].includes(t.type)
export const isOut = (t: Transaction) => ['Pembelian', 'Pengeluaran'].includes(t.type)
/** Jumlah yang sudah dibayar. Tanpa field `paid`, transaksi dianggap lunas. */
export const paid = (t: Transaction) => t.paid ?? t.amount
/** Sisa tagihan (piutang atau utang) satu transaksi. */
export const outstanding = (t: Transaction) => t.amount - paid(t)

/**
 * Pecah satu transaksi menjadi pergerakan kas per tanggal pembayaran.
 * Pembayaran pertama = total terbayar dikurangi cicilan yang tercatat di `payments`.
 * Setiap pergerakan adalah salinan transaksi dengan `date` dan `paid` milik pembayaran itu.
 */
export const cashMovements = (t: Transaction): Transaction[] => {
  if (!isIn(t) && !isOut(t)) return []
  const payments = t.payments ?? []
  const first = paid(t) - sum(payments.map(p => p.amount))
  return [{ date: t.date, amount: first }, ...payments].filter(p => p.amount > 0).map(p => ({ ...t, date: p.date, paid: p.amount }))
}

/** Pengaruh satu pergerakan terhadap saldo kas: masuk positif, keluar negatif, transfer nol. */
export const cashEffect = (t: Transaction) => (isIn(t) ? paid(t) : isOut(t) ? -paid(t) : 0)

const isOperation = (t: Transaction) => !t.flow || t.flow === 'operation'

/** Pendapatan untuk Laba Rugi: semua transaksi masuk kecuali pendanaan, nilai penuh (bukan kas). */
export const revenueOf = (list: Transaction[]) => sum(list.filter(t => isIn(t) && t.flow !== 'financing').map(t => t.amount))
/** HPP: dari biaya pokok yang tersimpan di transaksi Penjualan. */
export const cogsOf = (list: Transaction[]) => sum(list.filter(t => t.type === 'Penjualan').map(t => t.cost || 0))
/** Beban operasional: Pengeluaran dengan kelompok arus kas operasi. */
export const operatingExpensesOf = (list: Transaction[]) => sum(list.filter(t => t.type === 'Pengeluaran' && isOperation(t)).map(t => t.amount))

export type FinanceInput = {
  transactions: Transaction[]
  items: Item[]
  opening: number
  reserve: number
  start: string
  end: string
  /** Tanggal "hari ini" (YYYY-MM-DD). Bisa diisi untuk tes. */
  now?: string
}

export function computeFinance({ transactions, items, opening, reserve, start, end, now = today() }: FinanceInput) {
  const inPeriod = (t: Transaction) => t.date >= start && t.date <= end
  const current = transactions.filter(inPeriod)
  const movements = transactions.flatMap(cashMovements)
  const periodMovements = movements.filter(inPeriod)

  // Kas masuk/keluar pada periode (basis kas)
  const income = sum(periodMovements.filter(isIn).map(paid))
  const expenses = sum(periodMovements.filter(isOut).map(paid))

  // Laba Rugi (basis transaksi)
  const sales = current.filter(t => t.type === 'Penjualan')
  const revenue = revenueOf(current)
  const cogs = cogsOf(current)
  const operations = operatingExpensesOf(current)
  const net = revenue - cogs - operations

  // Saldo dan arus kas
  const cash = opening + sum(movements.filter(t => t.date <= now).map(cashEffect))
  const priorCash = opening + sum(movements.filter(t => t.date < start).map(cashEffect))
  const operatingCash = sum(periodMovements.filter(isOperation).map(cashEffect))
  const capex = sum(periodMovements.filter(t => t.flow === 'capex' && isOut(t)).map(paid))
  const fcf = operatingCash - capex

  // Piutang, utang, dan Kas Siap Pakai
  const receivables = transactions.filter(t => isIn(t) && paid(t) < t.amount)
  const payables = transactions.filter(t => isOut(t) && paid(t) < t.amount)
  const dueSoon = payables.filter(t => t.date <= now && (!t.dueDate || t.dueDate <= subDate(-30, now)))
  const dueTotal = sum(dueSoon.map(outstanding))
  const availableCash = cash - dueTotal - reserve

  // Persediaan
  const low = items.filter(i => i.qty <= i.min)
  const stockValue = sum(items.map(i => i.qty * i.cost))

  // Periode sebelumnya dengan panjang yang sama
  const periodDays = Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1
  const previous = transactions.filter(t => t.date >= subDate(periodDays, start) && t.date < start)
  const previousNet = revenueOf(previous) - operatingExpensesOf(previous) - cogsOf(previous)

  return {
    inPeriod, current, movements, periodMovements,
    income, expenses,
    sales, revenue, cogs, operations, net,
    cash, priorCash, operatingCash, capex, fcf,
    receivables, payables, dueSoon, dueTotal, availableCash,
    low, stockValue,
    periodDays, previous, previousNet,
  }
}
export type Finance = ReturnType<typeof computeFinance>

/** Persentase perubahan terhadap periode lalu, misalnya "+12%" atau "−5%". */
export const periodChange = (amount: number, base: number, fmt: (n: number) => string) =>
  base ? `${amount >= base ? '+' : '−'}${fmt(Math.abs((amount - base) / base) * 100)}%` : '—'

/** Total nilai penjualan per kunci (pelanggan, saluran, tanggal), urut terbesar. */
export const salesBy = (sales: Transaction[], key: (t: Transaction) => string) => {
  const totals = new Map<string, number>()
  sales.forEach(t => { const k = key(t); totals.set(k, (totals.get(k) || 0) + t.amount) })
  return [...totals.entries()].sort((a, b) => b[1] - a[1])
}

/** Jumlah unit terjual per item (belum diurutkan). */
export const unitsSold = (sales: Transaction[]) => {
  const best = new Map<string, number>()
  sales.forEach(t => (t.lines || (t.item ? [{ item: t.item, qty: t.qty || 0 }] : [])).forEach(l => best.set(l.item, (best.get(l.item) || 0) + l.qty)))
  return best
}
