import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import type { Order, Transaction } from '../data.ts'
import {
  breakEvenOf, budgetFactor, budgetReport,
  hppReport, NO_CHANNEL, NO_CUSTOMER, salesOfKey, salesReport,
  taxDueDate, taxGrossOf, taxGrossTransactions, umkmTaxReport, umkmTaxYear,
  inventoryReport, qtyAsOf, stockMovesIn, unitsOut,
  equityAsOf,
  ageOf, agingItems, agingReport, NO_PARTY, totalOutstandingAsOf,
  spendingOfCategory, spendingReport,
  NO_PRODUCT, productProfitReport, saleShares, salesOfProduct,
  accountOf, cashFlowReport, cashLineMovements, UNRECORDED_ACCOUNT,
  cashMovements, compareValues, computeFinance, expensesByCategory, fixedAssetsAsOf, fundingAsOf, healthSentence, marginPct, openItemsAsOf, outstandingAsOf,
  paidAsOf, periodChange, pnlLineTransactions, previousPeriod, profitAndLoss, profitAndLossReport, UNCATEGORIZED,
} from './finance.ts'
import { END, fixtureInput, fixtureItems, fixtureTransactions, NOW, OPENING, RESERVE, START } from './finance.fixture.ts'
import { averageCost, moveItem } from './stock.ts'

const f = computeFinance(fixtureInput)
const byId = (id: string) => fixtureTransactions.find(t => t.id === id)!

describe('Laba Rugi (temuan 1: pendapatan lain dipisah dari penjualan)', () => {
  it('pendapatan penjualan hanya dari Penjualan; Pemasukan non-pendanaan menjadi pendapatan lain', () => {
    assert.equal(f.pnl.salesRevenue, 1_000_000)
    assert.equal(f.pnl.otherIncome, 300_000)
    assert.equal(f.pnl.totalRevenue, 1_300_000)
  })
  it('laba kotor = penjualan − HPP (dulu 700 rb karena jasa kemas ikut dihitung)', () => {
    assert.equal(f.pnl.cogs, 600_000)
    assert.equal(f.pnl.grossProfit, 400_000)
  })
  it('pinjaman (pendanaan) bukan pendapatan dan belanja aset bukan beban', () => {
    assert.equal(f.pnl.operatingExpenses, 400_000)
  })
  it('laba bersih = laba kotor + pendapatan lain − beban operasional, sama seperti sebelumnya', () => {
    assert.equal(f.pnl.netProfit, 300_000)
    assert.equal(f.net, 300_000)
  })
  it('margin kotor dan bersih dihitung dari pendapatan penjualan, null bila tidak ada penjualan', () => {
    assert.equal(marginPct(f.pnl.grossProfit, f.pnl.salesRevenue), 40)
    assert.equal(marginPct(100, 0), null)
  })
  it('transfer tidak masuk Laba Rugi', () => {
    assert.deepEqual(profitAndLoss([byId('T1')]), profitAndLoss([]))
  })
})

describe('Perbandingan periode sebelumnya (temuan 4)', () => {
  it('periode sebelumnya punya panjang sama dan berakhir sehari sebelum mulai', () => {
    assert.deepEqual(previousPeriod(START, END), { start: '2026-05-02', end: '2026-05-31', days: 30 })
  })
  it('laba rugi periode lalu hanya dari transaksi di rentang itu', () => {
    assert.equal(f.previousPnl.salesRevenue, 500_000)
    assert.equal(f.previousPnl.grossProfit, 200_000)
    assert.equal(f.previousPnl.netProfit, 200_000)
    assert.equal(f.previousNet, 200_000)
  })
  it('compareValues membandingkan setiap baris: selisih dan persen', () => {
    assert.deepEqual(f.pnlChange.netProfit, { current: 300_000, previous: 200_000, change: 100_000, changePct: 50 })
    assert.deepEqual(f.pnlChange.grossProfit, { current: 400_000, previous: 200_000, change: 200_000, changePct: 100 })
    assert.equal(f.pnlChange.operatingExpenses.changePct, null, 'periode lalu nol → tidak ada persen')
  })
  it('persen memakai nilai mutlak pembanding agar arah tetap benar saat periode lalu rugi', () => {
    assert.equal(compareValues({ a: 100 }, { a: -200 }).a.changePct, 150)
  })
  it('teks perubahan sama seperti sebelumnya', () => {
    const fmt = (n: number) => String(Math.round(n))
    assert.equal(periodChange(300_000, 200_000, fmt), '+50%')
    assert.equal(periodChange(100_000, 200_000, fmt), '−50%')
    assert.equal(periodChange(1, 0, fmt), '—')
  })
})

describe('Arus kas dan saldo', () => {
  it('cicilan tercatat di tanggalnya masing-masing', () => {
    const moves = cashMovements(byId('S2'))
    assert.deepEqual(moves.map(m => [m.date, m.paid]), [['2026-05-20', 200_000], ['2026-06-05', 100_000]])
    assert.deepEqual(cashMovements(byId('P2')), [], 'belum dibayar → tidak ada kas keluar')
    assert.deepEqual(cashMovements(byId('T1')), [], 'transfer tidak mengubah saldo')
  })
  it('saldo kas = saldo awal + semua kas masuk − keluar sampai hari ini', () => {
    assert.equal(f.cash, 2_200_000)
  })
  it('saldo akhir Arus Kas sama dengan saldo kas saat periode berakhir hari ini', () => {
    assert.equal(f.priorCash, 1_200_000)
    assert.equal(f.income, 3_400_000)
    assert.equal(f.expenses, 2_400_000)
    assert.equal(f.priorCash + f.income - f.expenses, f.cash)
  })
  it('arus kas bebas = operasi − belanja aset; pendanaan tidak termasuk operasi', () => {
    assert.equal(f.operatingCash, 1_000_000 + 100_000 + 300_000 - 400_000 - 500_000)
    assert.equal(f.capex, 1_500_000)
    assert.equal(f.fcf, 500_000 - 1_500_000)
  })
})

describe('Piutang dan Utang per tanggal (temuan 3)', () => {
  it('laporan memuat tagihan terbuka dari periode mana pun (dulu piutang Rp0 dan utang Rp300 rb)', () => {
    assert.deepEqual(f.receivablesAtEnd.map(t => t.id), ['S2'])
    assert.deepEqual(f.payablesAtEnd.map(t => t.id), ['P1', 'P2'])
    assert.equal(f.receivableTotal, 200_000)
    assert.equal(f.payableTotal, 900_000)
  })
  it('sisa tagihan per tanggal mengabaikan pembayaran sesudahnya', () => {
    assert.equal(paidAsOf(byId('S2'), '2026-06-01'), 200_000)
    assert.equal(outstandingAsOf(byId('S2'), '2026-06-01'), 300_000)
    assert.equal(outstandingAsOf(byId('S2'), NOW), 200_000)
  })
  it('transaksi setelah tanggal posisi belum dihitung', () => {
    assert.equal(outstandingAsOf(byId('P1'), '2026-06-07'), 0)
    assert.deepEqual(openItemsAsOf(fixtureTransactions, '2026-06-07', 'payable').map(t => t.id), ['P2'])
  })
  it('tagihan lunas tidak muncul', () => {
    const lunas: Transaction = { ...byId('P2'), id: 'P3', paid: 600_000 }
    assert.deepEqual(openItemsAsOf([lunas], NOW, 'payable'), [])
  })
})

describe('Neraca (temuan 2: belanja aset)', () => {
  it('belanja aset tercatat sebagai aset tetap, bukan hilang dari aset', () => {
    assert.equal(fixedAssetsAsOf(fixtureTransactions, NOW), 1_500_000)
    assert.equal(fixedAssetsAsOf(fixtureTransactions, '2026-06-19'), 0)
    assert.equal(f.fixedAssets, 1_500_000)
  })
  it('aset = kas + persediaan + piutang + aset tetap; kewajiban = utang usaha + sisa pinjaman', () => {
    assert.equal(f.stockValue, 10_000)
    assert.equal(f.totalAssets, 2_200_000 + 10_000 + 200_000 + 1_500_000)
    assert.equal(f.liabilities, 900_000 + 2_000_000)
  })
  it('aset bersih = aset − kewajiban (dulu 1.510.000: mesin hilang dan pinjaman tidak dihitung)', () => {
    assert.equal(f.netAssets, 3_910_000 - 2_900_000)
  })
})

describe('Pendanaan: pinjaman, setoran modal, prive', () => {
  const extra: Transaction[] = [
    { id: 'M1', type: 'Pemasukan', title: 'Setoran modal', amount: 1_000_000, date: '2026-06-02', flow: 'financing', funding: 'equity' },
    { id: 'L2', type: 'Pengeluaran', title: 'Bayar pokok pinjaman', amount: 500_000, date: '2026-06-25', flow: 'financing', funding: 'loan' },
    { id: 'D1', type: 'Pengeluaran', title: 'Prive', amount: 200_000, date: '2026-06-28', flow: 'financing', funding: 'drawing' },
  ]
  const g = computeFinance({ ...fixtureInput, transactions: [...fixtureTransactions, ...extra] })
  it('pembayaran pokok mengurangi sisa pinjaman', () => {
    assert.equal(g.funding.loanBalance, 2_000_000 - 500_000)
  })
  it('setoran modal dan prive tercatat terpisah', () => {
    assert.equal(g.funding.contributions, 1_000_000)
    assert.equal(g.funding.drawings, 200_000)
  })
  it('pendanaan tidak memengaruhi laba rugi maupun arus kas operasi', () => {
    assert.deepEqual(g.pnl, f.pnl)
    assert.equal(g.operatingCash, f.operatingCash)
  })
  it('pendanaan mengubah kas, dan aset bersih bergerak sebesar setoran − prive', () => {
    assert.equal(g.cash, 2_200_000 + 1_000_000 - 500_000 - 200_000)
    assert.equal(g.netAssets - f.netAssets, 1_000_000 - 200_000)
  })
  it('data lama tanpa jenis pendanaan: Pemasukan = setoran modal, Pengeluaran = prive', () => {
    const legacy: Transaction[] = [
      { id: 'X1', type: 'Pemasukan', title: 'Modal', amount: 700_000, date: '2026-06-03', flow: 'financing' },
      { id: 'X2', type: 'Pengeluaran', title: 'Ambil pribadi', amount: 100_000, date: '2026-06-04', flow: 'financing' },
    ]
    assert.deepEqual(fundingAsOf(legacy, NOW), { loanBalance: 0, contributions: 700_000, drawings: 100_000 })
  })
  it('pendanaan setelah tanggal posisi belum dihitung', () => {
    assert.equal(fundingAsOf(extra, '2026-06-24').loanBalance, 0)
    assert.equal(fundingAsOf(extra, '2026-06-24').contributions, 1_000_000)
  })
})

describe('Kas Siap Pakai (temuan 5: satu rumus)', () => {
  it('tagihan disisihkan: jatuh tempo ≤ 30 hari ke depan, sudah lewat, atau tanpa tanggal', () => {
    assert.deepEqual(f.dueSoon.map(t => t.id), ['P1', 'P2'])
    assert.equal(f.dueTotal, 900_000)
  })
  it('kas siap pakai = saldo − tagihan − cadangan', () => {
    assert.equal(f.availableCash, 2_200_000 - 900_000 - RESERVE)
    assert.equal(f.availableCash, 800_000)
  })
  it('tagihan yang jatuh tempo lebih dari 30 hari lagi tidak disisihkan', () => {
    const later = computeFinance({ ...fixtureInput, transactions: fixtureTransactions.map(t => t.id === 'P1' ? { ...t, dueDate: '2026-08-15' } : t) })
    assert.deepEqual(later.dueSoon.map(t => t.id), ['P2'])
    assert.equal(later.availableCash, 2_200_000 - 600_000 - RESERVE)
  })
})

describe('Stok', () => {
  const item = fixtureInput.items[0]
  it('moveItem membulatkan ke 4 desimal dan mencatat riwayat di atas', () => {
    const moved = moveItem(item, 0.12345, 'uji', '2026-06-01')
    assert.equal(moved.qty, 10.1235)
    assert.deepEqual(moved.moves[0], { date: '2026-06-01', delta: 0.12345, note: 'uji' })
  })
  it('averageCost = rata-rata tertimbang', () => {
    assert.equal(averageCost(item, 10, 30_000), (10 * 1_000 + 30_000) / 20)
  })
})

describe('Laporan Laba Rugi (Fase 4 butir 1)', () => {
  const expense = (id: string, amount: number, category?: string, flow: Transaction['flow'] = 'operation'): Transaction =>
    ({ id, type: 'Pengeluaran', title: id, amount, date: '2026-06-10', category, flow })
  const list = [expense('A', 300_000, 'Gaji'), expense('B', 100_000, 'Listrik'), expense('C', 50_000, 'Gaji'), expense('D', 20_000), expense('X', 900_000, 'Mesin', 'capex')]

  it('beban per kategori: urut terbesar, tanpa kategori dikelompokkan, belanja aset tidak ikut', () => {
    assert.deepEqual(expensesByCategory(list), [
      { category: 'Gaji', amount: 350_000 }, { category: 'Listrik', amount: 100_000 }, { category: UNCATEGORIZED, amount: 20_000 },
    ])
  })
  it('jumlah beban per kategori sama dengan beban operasional', () => {
    const total = expensesByCategory(list).reduce((a, c) => a + c.amount, 0)
    assert.equal(total, profitAndLoss(list).operatingExpenses)
  })
  it('drill-down: transaksi penyusun tiap baris menjumlah ke angka baris itu', () => {
    const sumOf = (ts: Transaction[], pick: (t: Transaction) => number) => ts.reduce((a, t) => a + pick(t), 0)
    const cur = f.current
    assert.equal(sumOf(pnlLineTransactions(cur, 'salesRevenue'), t => t.amount), f.pnl.salesRevenue)
    assert.equal(sumOf(pnlLineTransactions(cur, 'cogs'), t => t.cost || 0), f.pnl.cogs)
    assert.equal(sumOf(pnlLineTransactions(cur, 'otherIncome'), t => t.amount), f.pnl.otherIncome)
    assert.equal(sumOf(pnlLineTransactions(cur, 'operatingExpenses'), t => t.amount), f.pnl.operatingExpenses)
    assert.deepEqual(pnlLineTransactions(list, 'expense:Gaji').map(t => t.id), ['A', 'C'])
    assert.deepEqual(pnlLineTransactions(list, `expense:${UNCATEGORIZED}`).map(t => t.id), ['D'])
  })
  it('margin kotor dan bersih kedua periode; periode lalu = Mei (S2)', () => {
    const r = f.pnlReport
    assert.equal(r.grossMarginPct, 40)
    assert.equal(r.netMarginPct, 30)
    assert.equal(r.previous.netProfit, 200_000)
    assert.equal(r.previousNetMarginPct, 40)
    assert.equal(r.change.netProfit.changePct, 50)
  })
  it('kategori yang hanya ada di periode lalu tetap muncul dengan nilai 0', () => {
    const r = profitAndLossReport([expense('N', 10_000, 'Baru')], [expense('O', 40_000, 'Lama')])
    assert.deepEqual(r.categories, [{ category: 'Baru', amount: 10_000, previous: 0 }, { category: 'Lama', amount: 0, previous: 40_000 }])
  })
})

describe('Kalimat Kesehatan Bisnis', () => {
  it('naik dan turun dalam persen dibanding periode lalu', () => {
    assert.equal(healthSentence(300_000, 200_000, 1, 1_000_000), 'Laba naik 50% dibanding periode lalu.')
    assert.equal(healthSentence(176_000, 200_000, 1, 1_000_000), 'Laba turun 12% dibanding periode lalu.')
    assert.ok(f.health.sentence.startsWith('Laba naik 50% dibanding periode lalu.'))
  })
  it('rugi, untung setelah rugi, stabil, dan belum ada penjualan', () => {
    assert.equal(healthSentence(-50_000, 100_000, 1, 500_000), 'Usaha rugi pada periode ini: biaya lebih besar dari laba kotor.')
    assert.equal(healthSentence(80_000, -20_000, 1, 500_000), 'Usaha untung pada periode ini, setelah rugi pada periode lalu.')
    assert.equal(healthSentence(100_500, 100_000, 1, 500_000), 'Laba stabil dibanding periode lalu.')
    assert.equal(healthSentence(0, 0, 1, 0), 'Belum ada penjualan pada periode ini.')
  })
  it('menambahkan peringatan bila kas siap pakai kurang', () => {
    assert.match(healthSentence(300_000, 200_000, -1, 1_000_000), /Kas siap pakai sedang kurang/)
  })
})
describe('Laporan Arus Kas (Fase 4 butir 2)', () => {
  const cf = f.cashFlow
  it('kas masuk, keluar, dan saldo akhir periode cocok dengan saldo kas', () => {
    assert.equal(cf.openingCash, 1_200_000)
    assert.equal(cf.cashIn, 3_400_000)
    assert.equal(cf.cashOut, 2_400_000)
    assert.equal(cf.closingCash, 2_200_000)
    assert.equal(cf.closingCash, f.cash)
  })
  it('per kelompok: operasi, belanja aset, pendanaan; jumlahnya = perubahan kas', () => {
    assert.deepEqual(cf.groups.map(g => [g.key, g.net]), [['operation', 500_000], ['capex', -1_500_000], ['financing', 2_000_000]])
    assert.equal(cf.groups.reduce((a, g) => a + g.net, 0), cf.net)
    assert.equal(cf.groups[0].previousNet, 200_000)
    assert.equal(cf.previousNet, 200_000)
  })
  it('arus kas bebas = operasi − belanja aset, sama dengan fcf lama', () => {
    assert.equal(cf.freeCashFlow, -1_000_000)
    assert.equal(cf.freeCashFlow, f.fcf)
  })
  it('rincian pendanaan per jenis', () => {
    assert.deepEqual(cf.financing.map(x => [x.kind, x.net]), [['loan', 2_000_000]])
  })
  it('akun dari field method: nama lama dan baru dipetakan, Kredit tidak ditebak', () => {
    const t = (method?: string) => ({ id: 'x', type: 'Pemasukan', title: 'x', amount: 1, date: '2026-06-01', method }) as Transaction
    assert.equal(accountOf(t('Tunai')), 'Kas Tunai')
    assert.equal(accountOf(t('Kas Tunai')), 'Kas Tunai')
    assert.equal(accountOf(t('Transfer Bank')), 'Rekening Bank')
    assert.equal(accountOf(t('Rekening Bank')), 'Rekening Bank')
    assert.equal(accountOf(t('QRIS')), 'QRIS')
    assert.equal(accountOf(t('Kredit')), UNRECORDED_ACCOUNT)
    assert.equal(accountOf(t()), UNRECORDED_ACCOUNT)
  })
  it('per akun: jumlah semua akun = perubahan kas, transfer tidak dihitung', () => {
    const mv = (id: string, type: string, amount: number, method?: string): Transaction => ({ id, type, title: id, amount, date: '2026-06-02', method })
    const list = [mv('a', 'Penjualan', 500, 'QRIS'), mv('b', 'Pengeluaran', 200, 'Kas Tunai'), mv('c', 'Pembelian', 100, 'Transfer Bank'), mv('d', 'Pemasukan', 50), mv('e', 'Transfer', 999, 'QRIS')]
    const r = cashFlowReport(list, [], 0)
    assert.deepEqual(r.accounts.map(a => [a.account, a.net]), [['Kas Tunai', -200], ['Rekening Bank', -100], ['QRIS', 500], [UNRECORDED_ACCOUNT, 50]])
    assert.equal(r.accounts.reduce((a, x) => a + x.net, 0), r.net)
    assert.deepEqual(cashLineMovements(list, 'account:QRIS').map(t => t.id), ['a'])
  })
  it('"Akun belum dicatat" hanya muncul bila ada pergerakannya', () => {
    const r = cashFlowReport([{ id: 'a', type: 'Penjualan', title: 'a', amount: 10, date: '2026-06-02', method: 'QRIS' }], [], 0)
    assert.deepEqual(r.accounts.map(a => a.account), ['Kas Tunai', 'Rekening Bank', 'QRIS'])
  })
  it('drill-down per kelompok menjumlah ke kelompok itu', () => {
    for (const g of cf.groups) {
      const list = cashLineMovements(f.periodMovements, `group:${g.key}`)
      const net = list.reduce((a, t) => a + (['Penjualan', 'Pemasukan'].includes(t.type) ? 1 : -1) * (t.paid ?? t.amount), 0)
      assert.equal(net, g.net)
    }
  })
})
describe('Laba per Produk (Fase 4 butir 3)', () => {
  const items = [
    { id: 'A', name: 'Keripik A', type: 'Produk Jadi', category: 'x', unit: 'pcs', qty: 0, min: 0, cost: 1_000, moves: [] },
    { id: 'B', name: 'Keripik B', type: 'Produk Jadi', category: 'x', unit: 'pcs', qty: 0, min: 0, cost: 3_000, moves: [] },
  ]
  // Dua produk, total kotor 20 rb, diskon 2 rb → nilai 18 rb. HPP 2×1.000 + 1×3.000 = 5.000.
  const mixed: Transaction = { id: 'M', type: 'Penjualan', title: 'campur', amount: 18_000, cost: 5_000, date: '2026-06-10', lines: [{ item: 'A', qty: 2, price: 5_000 }, { item: 'B', qty: 1, price: 10_000 }] }

  it('satu penjualan dua produk: diskon dibagi menurut harga, HPP menurut biaya pokok', () => {
    assert.deepEqual(saleShares(mixed, items), [
      { item: 'A', qty: 2, revenue: 9_000, cogs: 2_000 },
      { item: 'B', qty: 1, revenue: 9_000, cogs: 3_000 },
    ])
  })
  it('urut dari laba terbesar, dengan margin dan jumlah terjual', () => {
    const r = productProfitReport([mixed], [], items)
    assert.deepEqual(r.rows.map(x => [x.item, x.profit, x.qty]), [['A', 7_000, 2], ['B', 6_000, 1]])
    assert.equal(Math.round(r.rows[0].marginPct! * 100) / 100, 77.78)
    assert.equal(r.top?.item, 'A')
  })
  it('jumlah pendapatan dan HPP semua produk = Laba Rugi', () => {
    const r = f.productProfit
    assert.equal(r.rows.reduce((a, x) => a + x.revenue, 0), f.pnl.salesRevenue)
    assert.equal(r.rows.reduce((a, x) => a + x.cogs, 0), f.pnl.cogs)
    assert.equal(r.totalProfit, f.pnl.grossProfit)
  })
  it('penjualan lama tanpa produk dikelompokkan, dibanding periode lalu', () => {
    const row = f.productProfit.rows.find(x => x.item === NO_PRODUCT)!
    assert.equal(row.profit, 400_000)
    assert.equal(row.previousProfit, 200_000)
  })
  it('produk yang hanya terjual periode lalu tetap muncul dengan laba 0; produk rugi ditandai', () => {
    const loss: Transaction = { id: 'L', type: 'Penjualan', title: 'rugi', amount: 2_000, cost: 3_000, date: '2026-06-11', item: 'B', qty: 1 }
    const r = productProfitReport([loss], [mixed], items)
    assert.deepEqual(r.rows.map(x => [x.item, x.profit, x.previousProfit]), [['A', 0, 7_000], ['B', -1_000, 6_000]])
    assert.deepEqual(r.losing.map(x => x.item), ['B'])
  })
  it('drill-down: penjualan yang memuat produk', () => {
    assert.deepEqual(salesOfProduct([mixed, { ...mixed, id: 'N', lines: [{ item: 'B', qty: 1, price: 1 }] }], 'A').map(t => t.id), ['M'])
  })
})
describe('Pengeluaran per Kategori (Fase 4 butir 4)', () => {
  const s = f.spending
  it('menghitung Pengeluaran, belanja aset, dan Pembelian; pendanaan tidak ikut', () => {
    assert.deepEqual(s.rows.map(r => [r.category, r.amount, r.previous]), [
      ['Belanja aset', 1_500_000, 0], ['Pembelian stok', 800_000, 600_000], [UNCATEGORIZED, 400_000, 0],
    ])
    assert.equal(s.total, 2_700_000)
    assert.equal(s.previousTotal, 600_000)
  })
  it('porsi % menjumlah 100 dan kategori terbesar dikenali', () => {
    assert.equal(Math.round(s.rows.reduce((a, r) => a + (r.sharePct ?? 0), 0)), 100)
    assert.equal(s.largest?.category, 'Belanja aset')
  })
  it('kategori yang dicatat dipakai; prive tidak dihitung sebagai belanja', () => {
    const list: Transaction[] = [
      { id: 'a', type: 'Pengeluaran', title: 'a', amount: 100, date: '2026-06-01', category: 'Gaji', flow: 'operation' },
      { id: 'b', type: 'Pembelian', title: 'b', amount: 50, date: '2026-06-01', category: 'Bahan baku' },
      { id: 'c', type: 'Pengeluaran', title: 'c', amount: 999, date: '2026-06-01', flow: 'financing', funding: 'drawing' },
    ]
    assert.deepEqual(spendingReport(list, []).rows.map(r => r.category), ['Gaji', 'Bahan baku'])
    assert.deepEqual(spendingOfCategory(list, 'Gaji').map(t => t.id), ['a'])
  })
  it('drill-down setiap kategori menjumlah ke kategori itu', () => {
    for (const r of s.rows) assert.equal(spendingOfCategory(f.current, r.category).reduce((a, t) => a + t.amount, 0), r.amount)
  })
})
describe('Aging Piutang dan Utang', () => {
  const r = f.aging.receivable, p = f.aging.payable
  it('umur dihitung dari jatuh tempo; tanpa jatuh tempo dihitung dari tanggal transaksi', () => {
    assert.deepEqual(ageOf(byId('S2'), END), { due: '2026-05-20', days: 41, bucket: '31-60', fromDate: true })
    assert.deepEqual(ageOf(byId('P1'), END), { due: '2026-07-15', days: -15, bucket: 'current', fromDate: false })
    assert.equal(ageOf({ ...byId('P1'), dueDate: '2026-06-30' }, END).bucket, 'current')
    assert.equal(ageOf({ ...byId('P1'), dueDate: '2026-06-29' }, END).bucket, '1-30')
    assert.equal(ageOf({ ...byId('P1'), dueDate: '2026-05-31' }, END).bucket, '1-30')
    assert.equal(ageOf({ ...byId('P1'), dueDate: '2026-05-30' }, END).bucket, '31-60')
    assert.equal(ageOf({ ...byId('P1'), dueDate: '2026-04-30' }, END).bucket, '60+')
  })
  it('piutang per akhir periode: S2 sisa 200 rb, lewat 31–60 hari', () => {
    assert.equal(r.total, 200_000)
    assert.equal(r.overdue, 200_000)
    assert.equal(r.overduePct, 100)
    assert.deepEqual(r.buckets.map(b => [b.key, b.amount, b.count]), [['current', 0, 0], ['1-30', 0, 0], ['31-60', 200_000, 1], ['60+', 0, 0]])
  })
  it('utang per akhir periode: P2 lewat 51 hari dulu, lalu P1 belum jatuh tempo', () => {
    assert.equal(p.total, 900_000)
    assert.equal(p.overdue, 600_000)
    assert.deepEqual(p.items.map(i => [i.t.id, i.days, i.amount]), [['P2', 51, 600_000], ['P1', -15, 300_000]])
  })
  it('jumlah bucket = jumlah per pihak = total = sisa tagihan laporan', () => {
    for (const [rep, list] of [[r, f.receivablesAtEnd], [p, f.payablesAtEnd]] as const) {
      const bucketSum = rep.buckets.reduce((a, b) => a + b.amount, 0)
      const partySum = rep.parties.reduce((a, b) => a + b.amount, 0)
      assert.equal(bucketSum, rep.total)
      assert.equal(partySum, rep.total)
      assert.equal(rep.total, totalOutstandingAsOf(list, END))
    }
  })
  it('tanpa nama pihak dikumpulkan sebagai Tanpa nama, dengan tagihan tertua', () => {
    assert.deepEqual(p.parties, [{ party: NO_PARTY, amount: 900_000, count: 2, oldestDays: 51 }])
    const named = agingReport([{ ...byId('P2'), party: ' Toko A ' }, byId('P1')], END, 'payable')
    assert.deepEqual(named.parties.map(x => x.party), ['Toko A', NO_PARTY])
  })
  it('pembanding per akhir periode lalu memakai sisa saat itu', () => {
    assert.equal(f.aging.previousReceivable.total, 300_000)
    assert.equal(f.aging.previousReceivable.items[0].bucket, '1-30')
    assert.equal(f.aging.previousPayable.total, 600_000)
    assert.equal(f.aging.previousPayable.items[0].days, 21)
  })
  it('drill-down per bucket dan per pihak menjumlah ke barisnya', () => {
    for (const b of p.buckets) assert.equal(agingItems(p, { bucket: b.key }).reduce((a, i) => a + i.amount, 0), b.amount)
    assert.equal(agingItems(p, { party: NO_PARTY }).length, 2)
    assert.equal(agingItems(p, { party: 'Lain' }).length, 0)
  })
})

describe('Neraca dan Perubahan Modal', () => {
  const extra: Transaction[] = [
    { id: 'M1', type: 'Pemasukan', title: 'Setoran modal', amount: 1_000_000, date: '2026-06-02', flow: 'financing', funding: 'equity' },
    { id: 'L2', type: 'Pengeluaran', title: 'Bayar pokok pinjaman', amount: 500_000, date: '2026-06-25', flow: 'financing', funding: 'loan' },
    { id: 'D1', type: 'Pengeluaran', title: 'Prive', amount: 200_000, date: '2026-06-28', flow: 'financing', funding: 'drawing' },
  ]
  const g = computeFinance({ ...fixtureInput, transactions: [...fixtureTransactions, ...extra] })
  it('modal = saldo kas awal + setoran + laba sejak awal − prive', () => {
    assert.deepEqual(equityAsOf(fixtureTransactions, OPENING, NOW), { opening: 1_000_000, contributions: 0, profit: 500_000, drawings: 0, equity: 1_500_000 })
    assert.equal(equityAsOf([...fixtureTransactions, ...extra], OPENING, NOW).equity, 1_500_000 + 1_000_000 - 200_000)
  })
  it('perubahan modal: modal awal periode + setoran + laba − prive = modal akhir', () => {
    assert.deepEqual(f.capitalChange, { beginning: 1_200_000, contributions: 0, profit: 300_000, drawings: 0, ending: 1_500_000 })
    const c = g.capitalChange
    assert.deepEqual([c.contributions, c.profit, c.drawings], [1_000_000, 300_000, 200_000])
    assert.equal(c.beginning + c.contributions + c.profit - c.drawings, c.ending)
  })
  it('laba di perubahan modal sama dengan laba bersih Laba Rugi periode itu', () => {
    assert.equal(f.capitalChange.profit, f.pnl.netProfit)
    assert.equal(f.previousCapitalChange.profit, f.previousPnl.netProfit)
  })
  it('modal awal periode = modal akhir periode sebelumnya', () => {
    assert.equal(f.capitalChange.beginning, f.previousCapitalChange.ending)
    assert.equal(f.previousCapital, f.capitalChange.beginning)
    assert.equal(f.previousCapitalChange.beginning, OPENING)
  })
  it('aset = kewajiban + ekuitas', () => {
    for (const b of [f.balance, g.balance]) {
      assert.equal(b.assets.total, b.liabilities.total + b.equity.total)
      assert.equal(b.assets.total, b.assets.cash + b.assets.stock + b.assets.receivables + b.assets.fixedAssets)
    }
    assert.deepEqual(f.balance.assets, { cash: 2_200_000, stock: 10_000, receivables: 200_000, fixedAssets: 1_500_000, total: 3_910_000 })
    assert.deepEqual(f.balance.liabilities, { payables: 900_000, loans: 2_000_000, total: 2_900_000 })
    assert.equal(f.balance.equity.total, f.netAssets)
  })
  it('selisih stok = nilai stok di daftar Stok − (pembelian − HPP), bukan selisih lain', () => {
    // Pembelian 1.400.000, HPP 900.000: stok menurut catatan 500.000, di daftar Stok 10.000.
    assert.equal(f.balance.equity.capital, 1_500_000)
    assert.equal(f.balance.equity.stockDifference, 10_000 - (1_400_000 - 900_000))
    // Setoran modal, cicilan pinjaman, dan prive tidak mengubah selisih stok.
    assert.equal(g.balance.equity.stockDifference, f.balance.equity.stockDifference)
  })
  it('bila nilai stok sesuai catatan, tidak ada selisih', () => {
    const items = [{ ...fixtureItems[0], qty: 500, cost: 1_000 }]
    const h = computeFinance({ ...fixtureInput, items })
    assert.equal(h.balance.equity.stockDifference, 0)
    assert.equal(h.balance.equity.total, h.balance.equity.capital)
  })
})

describe('Persediaan: perputaran dan stok lambat', () => {
  const base = { type: 'Produk Jadi', category: 'Uji', unit: 'pcs', min: 0 }
  // A: Mei keluar 4; Juni masuk 30, keluar 5 + 10, 5 kembali karena pembatalan (Koreksi). Sekarang 20.
  const A = { ...base, id: 'A', name: 'A', qty: 20, cost: 1_000, moves: [
    { date: '2026-06-25', delta: 5, note: 'Koreksi S9' }, { date: '2026-06-20', delta: -10, note: 'Penjualan' },
    { date: '2026-06-10', delta: 30, note: 'Pembelian' }, { date: '2026-06-05', delta: -5, note: 'Penjualan' },
    { date: '2026-05-15', delta: -4, note: 'Penjualan' },
  ] }
  // B: tidak pernah bergerak. C: habis dipakai di Juni.
  const B = { ...base, id: 'B', name: 'B', type: 'Bahan Baku', qty: 50, cost: 2_000, moves: [] }
  const C = { ...base, id: 'C', name: 'C', type: 'Bahan Baku', qty: 0, cost: 500, moves: [{ date: '2026-06-15', delta: -3, note: 'Pakai produksi' }] }
  const inv = inventoryReport([A, B, C], START, END, previousPeriod(START, END))
  const row = (id: string) => inv.rows.find(r => r.item.id === id)!
  it('jumlah stok di masa lalu dihitung mundur dari riwayat pergerakan', () => {
    assert.equal(qtyAsOf(A, '2026-05-31'), 0)
    assert.equal(qtyAsOf(A, '2026-05-01'), 4)
    assert.equal(qtyAsOf(A, END), 20)
  })
  it('unit keluar = pengurangan − stok kembali karena pembatalan', () => {
    assert.equal(unitsOut(A, START, END), 10)
    assert.equal(unitsOut(A, '2026-05-02', '2026-05-31'), 4)
  })
  it('perputaran = nilai keluar ÷ rata-rata nilai stok awal dan akhir', () => {
    // Keluar: A 10 rb + C 1,5 rb. Rata-rata: A (0+20)/2 × 1.000 + B 100 rb + C (3+0)/2 × 500.
    assert.equal(inv.outValue, 11_500)
    assert.equal(inv.turnover, 11_500 / 110_750)
    // Mei: A keluar 4 dari rata-rata (4+0)/2 × 1.000, B tetap 100 rb, C tetap 3 × 500.
    assert.equal(inv.previousOutValue, 4_000)
    assert.equal(inv.previousTurnover, 4_000 / 103_500)
  })
  it('perkiraan hari stok habis memakai laju keluar periode ini', () => {
    assert.equal(Math.round(inv.daysCover!), Math.round(120_000 / (11_500 / 30)))
    assert.equal(row('A').daysCover, 60)
    assert.equal(row('B').daysCover, null)
  })
  it('stok lambat: masih ada tetapi tidak keluar, atau habis lebih dari 60 hari lagi', () => {
    assert.equal(row('A').slow, false)
    assert.equal(row('B').slow, true)
    assert.equal(row('C').slow, false)
    assert.deepEqual(inv.slow.map(r => r.item.id), ['B'])
    assert.equal(inv.slowValue, 100_000)
    assert.equal(row('B').lastOut, null)
    assert.equal(row('A').lastOut, '2026-06-20')
  })
  it('nilai per jenis dan per item menjumlah ke total, urut dari nilai terbesar', () => {
    assert.deepEqual(inv.rows.map(r => r.item.id), ['B', 'A', 'C'])
    assert.equal(inv.types.reduce((a, t) => a + t.value, 0), inv.stockValue)
    assert.equal(inv.types.reduce((a, t) => a + t.outValue, 0), inv.outValue)
  })
  it('tanpa stok sama sekali, perputaran dan hari stok tidak dihitung', () => {
    const empty = inventoryReport([], START, END, previousPeriod(START, END))
    assert.equal(empty.turnover, null)
    assert.equal(empty.daysCover, null)
  })
  it('riwayat pergerakan periode ini, terbaru di atas', () => {
    assert.deepEqual(stockMovesIn([A, C], START, END).map(m => m.date), ['2026-06-25', '2026-06-20', '2026-06-15', '2026-06-10', '2026-06-05'])
  })
})

describe('Titik Impas', () => {
  const b = f.breakEven.current
  it('penjualan titik impas = (beban operasional − pendapatan lain) ÷ rasio margin', () => {
    assert.equal(b.fixedCosts, 400_000 - 300_000)
    assert.equal(b.ratioPct, 40)
    assert.equal(b.breakEven, 250_000)
    assert.equal(b.dailyBreakEven, 250_000 / 30)
  })
  it('pada penjualan titik impas, laba bersih tepat nol', () => {
    assert.equal(b.breakEven! * (b.ratioPct! / 100) + b.otherIncome - b.operatingExpenses, 0)
  })
  it('batas aman = penjualan − titik impas, dan tanggal titik impas tercapai', () => {
    assert.equal(b.safety, 750_000)
    assert.equal(b.safetyPct, 75)
    assert.equal(b.progressPct, 400)
    assert.equal(b.reachedOn, '2026-06-10')
  })
  it('tanpa biaya tetap, titik impas nol dan langsung tercapai', () => {
    const p = f.breakEven.previous
    assert.equal(p.breakEven, 0)
    assert.equal(p.progressPct, 100)
    assert.equal(p.reachedOn, '2026-05-20')
  })
  it('tanpa penjualan atau margin negatif, titik impas tidak bisa dihitung', () => {
    assert.equal(breakEvenOf([byId('E1')], 30).breakEven, null)
    const loss = breakEvenOf([{ id: 'X', type: 'Penjualan', title: 'Rugi', amount: 100, cost: 200, date: '2026-06-03' }, byId('E1')], 30)
    assert.equal(loss.breakEven, null)
    assert.equal(loss.reachedOn, null)
  })
})

describe('Anggaran vs Realisasi', () => {
  const near = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} ≈ ${b}`)
  it('anggaran bulanan disesuaikan dengan panjang periode, per hari di bulannya', () => {
    near(budgetFactor('2026-06-01', '2026-06-30'), 1)
    near(budgetFactor('2026-06-16', '2026-07-15'), 15 / 30 + 15 / 31)
    near(budgetFactor('2026-05-02', '2026-05-31'), 30 / 31)
  })
  const budget = { sales: 1_200_000, spending: { Operasional: 500_000, 'Pembelian stok': 600_000 } }
  const r = budgetReport(budget, f.current, f.previous, { start: START, end: END })
  it('penjualan: target vs pendapatan penjualan Laba Rugi', () => {
    near(r.sales.budget, 1_200_000)
    assert.equal(r.sales.actual, f.pnl.salesRevenue)
    near(r.sales.usedPct!, 1_000_000 / 1_200_000 * 100)
  })
  it('pengeluaran per kategori; kategori tanpa anggaran tetap tampil, tidak dihitung lewat anggaran', () => {
    assert.deepEqual(r.rows.map(x => [x.category, Math.round(x.budget), x.actual, x.over, x.unbudgeted]), [
      ['Pembelian stok', 600_000, 800_000, true, false],
      ['Operasional', 500_000, 0, false, false],
      ['Belanja aset', 0, 1_500_000, false, true],
      [UNCATEGORIZED, 0, 400_000, false, true],
    ])
    assert.deepEqual(r.over.map(x => x.category), ['Pembelian stok'])
  })
  it('total realisasi pengeluaran sama dengan Pengeluaran per Kategori', () => {
    assert.equal(r.spending.actual, f.spending.total)
    assert.equal(r.rows.reduce((a, x) => a + x.actual, 0), f.spending.total)
    near(r.spending.budget, 1_100_000)
  })
  it('tanpa anggaran: hasBudget false dan persen tidak dihitung', () => {
    const empty = budgetReport({ sales: 0, spending: {} }, f.current, f.previous, { start: START, end: END })
    assert.equal(empty.hasBudget, false)
    assert.equal(empty.sales.usedPct, null)
    assert.equal(f.budgetVsActual.hasBudget, false)
  })
})

describe('Laporan Penjualan', () => {
  const s = (id: string, amount: number, extra: Partial<Transaction> = {}): Transaction => ({ id, type: 'Penjualan', title: id, amount, date: '2026-06-10', ...extra })
  const items = [{ id: 'A', name: 'Stik Keju', type: 'Produk Jadi', category: '', unit: 'pcs', qty: 0, min: 0, cost: 0, moves: [] }]
  const now = [
    s('1', 300_000, { party: 'Toko Batam', channel: 'Reseller', paid: 100_000, lines: [{ item: 'A', qty: 10, price: 30_000 }] }),
    s('2', 100_000, { party: ' ', channel: '', lines: [{ item: 'A', qty: 2, price: 50_000 }] }),
    s('3', 100_000, { party: 'Toko Batam', channel: 'Reseller', item: 'B', qty: 4 }),
    { ...s('X', 999_000), type: 'Pemasukan' },
  ]
  const before = [s('P', 200_000, { party: 'Toko Batam', channel: 'Reseller', date: '2026-05-10', lines: [{ item: 'A', qty: 5, price: 40_000 }] })]
  const r = salesReport(now, before, items)

  it('total, jumlah transaksi, rata-rata, diterima, dan belum dibayar; Pemasukan tidak ikut', () => {
    assert.deepEqual([r.total, r.count, r.average, r.received, r.unpaid], [500_000, 3, 500_000 / 3, 300_000, 200_000])
    assert.deepEqual([r.previous.total, r.previous.count], [200_000, 1])
  })
  it('per pelanggan dan saluran: tanpa nama dikelompokkan, porsi, dan pembanding', () => {
    assert.deepEqual(r.customers.map(c => [c.key, c.total, c.previous, c.sharePct]), [['Toko Batam', 400_000, 200_000, 80], [NO_CUSTOMER, 100_000, 0, 20]])
    assert.deepEqual(r.channels.map(c => [c.key, c.total]), [['Reseller', 400_000], [NO_CHANNEL, 100_000]])
    assert.equal(r.topCustomer?.key, 'Toko Batam')
  })
  it('unit terjual per produk, termasuk data lama tanpa rincian; nama dari daftar item', () => {
    assert.deepEqual(r.products.map(p => [p.name, p.qty, p.previousQty]), [['Stik Keju', 12, 5], ['B', 4, 0]])
    assert.equal(r.topProduct?.name, 'Stik Keju')
  })
  it('drill-down per pelanggan dan saluran menjumlah ke barisnya', () => {
    for (const by of ['customer', 'channel'] as const)
      for (const row of by === 'customer' ? r.customers : r.channels)
        assert.equal(salesOfKey(now, by, row.key).reduce((a, t) => a + t.amount, 0), row.total)
  })
  it('total Laporan Penjualan = pendapatan penjualan Laba Rugi', () => {
    assert.equal(f.salesSummary.total, f.pnl.salesRevenue)
    assert.equal(f.salesSummary.previous.total, f.previousPnl.salesRevenue)
  })
})

describe('Laporan HPP', () => {
  const items = [
    { id: 'A', name: 'Stik Keju', type: 'Produk Jadi', category: '', unit: 'pcs', qty: 0, min: 0, cost: 0, price: 15_000, moves: [] },
    { id: 'B', name: 'Keripik', type: 'Produk Jadi', category: '', unit: 'pcs', qty: 0, min: 0, cost: 0, price: 9_000, moves: [] },
  ]
  const o = (id: string, product: string, date: string, total: number, good: number, extra: Partial<Order> = {}): Order =>
    ({ id, date, status: 'Selesai', product, recipe: 'R', target: good, materials: [], total, good, ...extra })
  const orders = [
    o('1', 'A', '2026-06-05', 500_000, 50, { defect: 5, waste: 5 }),
    o('2', 'A', '2026-06-20', 700_000, 50),
    o('3', 'B', '2026-06-21', 500_000, 50),
    o('4', 'A', '2026-05-20', 400_000, 50),
    o('5', 'B', '2026-06-22', 100_000, 0),
    { ...o('6', 'A', '2026-06-25', 1, 1), status: 'Berjalan' as const },
  ]
  const r = hppReport(orders, items, { start: '2026-06-01', end: '2026-06-30' }, { start: '2026-05-01', end: '2026-05-31' })

  it('satu batch: HPP per unit bagus, margin dari harga jual, rasio unit bagus', () => {
    const b = r.batches.find(x => x.order.id === '1')!
    assert.deepEqual([b.unitCost, b.marginPct, b.belowCost], [10_000, (5_000 / 15_000) * 100, false])
    assert.equal(b.goodPct, (50 / 60) * 100)
    const none = r.batches.find(x => x.order.id === '5')!
    assert.deepEqual([none.unitCost, none.marginPct], [null, null])
  })
  it('hanya batch selesai pada periode, terbaru di atas', () => {
    assert.deepEqual(r.batches.map(b => b.order.id), ['5', '3', '2', '1'])
  })
  it('per produk: HPP rata-rata tertimbang, pembanding periode lalu, urut dari margin terendah', () => {
    assert.deepEqual(r.products.map(p => [p.name, p.batches, p.unitCost, p.previousUnitCost]), [['Keripik', 2, 12_000, null], ['Stik Keju', 2, 12_000, 8_000]])
    assert.equal(r.products[0].belowCost, true)
    assert.deepEqual(r.belowCost.map(p => p.name), ['Keripik'])
    assert.equal(r.lowest?.name, 'Keripik')
  })
  it('total biaya dan unit bagus, dibanding periode lalu', () => {
    assert.deepEqual([r.total, r.good], [1_800_000, 150])
    assert.deepEqual(r.previous, { total: 400_000, good: 50, batches: 1 })
  })
  it('tanpa produksi: laporan kosong', () => {
    assert.equal(f.hpp.batches.length, 0)
    assert.equal(f.hpp.lowest, null)
  })
})

describe('Ringkasan Pajak UMKM (PP 20/2026, PMK 164/2023)', () => {
  const tx = (id: string, date: string, amount: number, extra: Partial<Transaction> = {}): Transaction => ({ id, type: 'Penjualan', title: id, amount, date, ...extra })
  const JT = 1_000_000

  it('peredaran bruto: penjualan sebelum potongan, pemasukan usaha ikut, pendanaan dan pengeluaran tidak', () => {
    assert.equal(taxGrossOf(tx('D', '2026-01-05', 18_000, { lines: [{ item: 'A', qty: 2, price: 10_000 }] })), 20_000)
    assert.equal(taxGrossOf(tx('S', '2026-01-05', 50_000)), 50_000)
    assert.equal(taxGrossOf(tx('I', '2026-01-05', 30_000, { type: 'Pemasukan' })), 30_000)
    assert.equal(taxGrossOf(tx('L', '2026-01-05', 9_000_000, { type: 'Pemasukan', flow: 'financing', funding: 'loan' })), 0)
    assert.equal(taxGrossOf(tx('B', '2026-01-05', 40_000, { type: 'Pembelian' })), 0)
    assert.equal(taxGrossOf(tx('E', '2026-01-05', 40_000, { type: 'Pengeluaran' })), 0)
  })

  it('penjualan yang belum dibayar tetap dihitung pada bulan transaksinya', () => {
    const y = umkmTaxYear([tx('K', '2026-03-10', 70_000, { paid: 0, payments: [{ date: '2026-04-02', amount: 70_000 }] })], 2026)
    assert.equal(y.months[2].gross, 70_000)
    assert.equal(y.months[3].gross, 0)
  })

  it('di bawah Rp500 juta setahun: tidak ada pajak', () => {
    const r = umkmTaxReport([tx('A', '2026-01-10', 40 * JT), tx('B', '2026-02-10', 60 * JT)], '2026-02-28')
    assert.equal(r.yearToDate.gross, 100 * JT)
    assert.equal(r.yearToDate.tax, 0)
    assert.equal(r.freeLeft, 400 * JT)
    assert.equal(r.freeUsedPct, 20)
    assert.equal(r.crossedIn, null)
  })

  it('contoh PMK 164/2023: bruto Rp1,2 miliar setahun, Rp700 juta kena pajak, pajak Rp3,5 juta', () => {
    const list = Array.from({ length: 12 }, (_, i) => tx(`M${i}`, `2026-${String(i + 1).padStart(2, '0')}-15`, 100 * JT))
    const r = umkmTaxReport(list, '2026-12-31')
    assert.equal(r.yearToDate.gross, 1_200 * JT)
    assert.equal(r.yearToDate.taxable, 700 * JT)
    assert.equal(r.yearToDate.tax, 3_500_000)
    // Januari-Mei kumulatif baru Rp500 juta: belum kena pajak. Juni pertama kali kena.
    assert.deepEqual(r.months.map(m => m.tax), [0, 0, 0, 0, 0, 500_000, 500_000, 500_000, 500_000, 500_000, 500_000, 500_000])
    assert.equal(r.crossedIn, '2026-06')
    assert.equal(r.freeLeft, 0)
  })

  it('bulan yang melewati Rp500 juta hanya dikenai pajak atas kelebihannya', () => {
    const r = umkmTaxReport([tx('A', '2026-01-10', 450 * JT), tx('B', '2026-02-10', 100 * JT)], '2026-02-28')
    assert.equal(r.thisMonth.taxable, 50 * JT)
    assert.equal(r.thisMonth.tax, 250_000)
    assert.equal(r.thisMonth.cumulative, 550 * JT)
    assert.equal(r.thisMonth.freeLeft, 0)
    assert.equal(r.months[0].freeLeft, 50 * JT)
    assert.equal(r.thisMonth.dueDate, '2026-03-15')
  })

  it('batas Rp500 juta dimulai lagi tiap Januari', () => {
    const r = umkmTaxReport([tx('A', '2025-11-10', 600 * JT), tx('B', '2026-01-10', 100 * JT)], '2026-01-31')
    assert.equal(r.yearToDate.tax, 0)
    assert.equal(r.previousYearGross, 600 * JT)
  })

  it('batas setor tanggal 15 bulan berikutnya, Desember ke Januari tahun berikutnya', () => {
    assert.equal(taxDueDate('2026-06'), '2026-07-15')
    assert.equal(taxDueDate('2026-12'), '2027-01-15')
  })

  it('pembanding: bulan lalu (Januari dibanding Desember tahun lalu) dan rentang yang sama tahun lalu', () => {
    const list = [tx('A', '2025-12-05', 8 * JT), tx('B', '2026-01-05', 10 * JT), tx('C', '2025-01-20', 3 * JT), tx('D', '2026-02-01', 99 * JT)]
    const r = umkmTaxReport(list, '2026-01-31')
    assert.equal(r.thisMonth.gross, 10 * JT)
    assert.equal(r.previousMonth.gross, 8 * JT)
    assert.equal(r.months.length, 1)
    assert.equal(r.yearToDate.gross, 10 * JT)
    assert.equal(r.previousYearToDate.gross, 3 * JT)
    assert.deepEqual(r.previousYearMonths, [3 * JT])
  })

  it('tarif 0,5% hanya bila bruto tahun lalu tidak lebih dari Rp4,8 miliar', () => {
    assert.equal(umkmTaxReport([tx('A', '2025-06-01', 4_800 * JT)], '2026-03-31').eligible, true)
    assert.equal(umkmTaxReport([tx('A', '2025-06-01', 4_800 * JT + 1)], '2026-03-31').eligible, false)
    assert.equal(umkmTaxReport([tx('A', '2026-02-01', 4_900 * JT)], '2026-03-31').overLimit, true)
  })

  it('computeFinance: bruto bulan akhir periode = transaksi penyusunnya, dan total per bulan cocok dengan tahun', () => {
    const list = taxGrossTransactions(fixtureTransactions, END.slice(0, 7))
    assert.ok(list.length > 0)
    assert.equal(f.tax.thisMonth.gross, list.reduce((a, t) => a + taxGrossOf(t), 0))
    assert.equal(f.tax.yearToDate.gross, f.tax.months.reduce((a, m) => a + m.gross, 0))
    assert.equal(f.tax.yearToDate.gross, f.tax.thisMonth.cumulative)
  })
})
