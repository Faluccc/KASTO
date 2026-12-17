import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import type { Item, Transaction } from '../data.ts'
import { balanceSheet, capitalChangeReport, cashEffect, cashMovements, expensesByCategory, openItemsAsOf, profitAndLoss, spendingReport, taxGrossOf } from './finance.ts'
import { autoRecordsOf, openingStockRecord, productionCostRecord, productionLossRecord, stockAdjustment } from './records.ts'
import { sum } from './format.ts'

// Skenario yang sama dengan analisa laporan keuangan: angka yang benar menurut akuntansi akrual.
const OPENING = 1_000_000
const DAY = '2026-12-10'
const tx = (o: Partial<Transaction>): Transaction => ({ id: Math.random().toString(36), title: 'x', date: DAY, amount: 0, type: 'Pengeluaran', ...o })
const item = (o: Partial<Item> = {}): Item => ({ id: 'P01', name: 'Keripik', type: 'Produk Jadi', category: 'Keripik', unit: 'pcs', qty: 0, min: 0, cost: 0, moves: [], ...o })
const cashOf = (list: Transaction[]) => OPENING + sum(list.flatMap(cashMovements).map(cashEffect))
const books = (list: Transaction[], stockValue: number) => {
  const cash = cashOf(list)
  const sheet = balanceSheet({ transactions: list, opening: OPENING, asOf: '2026-12-31', cash, stockValue })
  return { cash, pnl: profitAndLoss(list), sheet, capital: capitalChangeReport(list, OPENING, '2026-12-01', '2026-12-31') }
}

describe('Upah dan biaya produksi', () => {
  // Beli bahan 100rb, produksi 10 pcs dengan upah 50rb (HPP 15rb/pcs), lalu 10 pcs terjual @30rb.
  const labor = productionCostRecord({ id: 'PRD-1', labor: 40_000, overhead: 10_000 }, 'Keripik', 'Kas Tunai', DAY)!
  const list = [tx({ type: 'Pembelian', amount: 100_000 }), labor, tx({ type: 'Penjualan', amount: 300_000, cost: 150_000 })]

  it('dicatat sekali sebagai uang keluar, terhubung ke produksinya', () => {
    assert.deepEqual({ type: labor.type, amount: labor.amount, paid: labor.paid, auto: labor.auto, ref: labor.ref, method: labor.method }, { type: 'Pengeluaran', amount: 50_000, paid: 50_000, auto: 'production', ref: 'PRD-1', method: 'Kas Tunai' })
    assert.equal(productionCostRecord({ id: 'PRD-2', labor: 0, overhead: 0 }, 'Keripik', 'Kas Tunai'), null)
  })
  it('laba tidak terpotong dua kali: upah hanya lewat HPP', () => {
    const { pnl, cash, sheet } = books(list, 0)
    assert.equal(pnl.netProfit, 150_000)
    assert.equal(pnl.operatingExpenses, 0)
    assert.deepEqual(expensesByCategory(list), [])
    assert.equal(cash, OPENING - 100_000 - 50_000 + 300_000)
    assert.equal(sheet.equity.stockDifference, 0)
  })
  it('tetap terhitung sebagai belanja uang di Pengeluaran per Kategori', () => {
    assert.equal(spendingReport(list, []).rows.find(r => r.category === 'Biaya produksi')?.amount, 50_000)
  })
})

describe('Stok keluar karena rusak, hilang, dipakai sendiri, atau selisih hitung', () => {
  const goods = item({ id: 'D01', name: 'Teh', type: 'Barang Dagang', unit: 'botol', qty: 10, cost: 10_000 })

  it('rusak menjadi beban Kerugian persediaan tanpa uang keluar', () => {
    const loss = stockAdjustment(goods, -2, 'Rusak', DAY, 'A1')!
    assert.deepEqual({ type: loss.type, amount: loss.amount, category: loss.category, flow: loss.flow, auto: loss.auto, ref: loss.ref }, { type: 'Pengeluaran', amount: 20_000, category: 'Kerugian persediaan', flow: 'operation', auto: 'stock', ref: 'D01' })
    // Beli 10 @10rb, 2 rusak, 8 terjual @20rb: laba yang benar 60rb.
    const list = [tx({ type: 'Pembelian', amount: 100_000 }), loss, tx({ type: 'Penjualan', amount: 160_000, cost: 80_000 })]
    const { pnl, cash, sheet } = books(list, 0)
    assert.equal(pnl.netProfit, 60_000)
    assert.equal(cash, OPENING + 60_000)
    assert.equal(sheet.equity.stockDifference, 0)
    assert.deepEqual(cashMovements(loss), [])
    assert.deepEqual(openItemsAsOf(list, '2026-12-31', 'payable'), [])
    assert.equal(spendingReport(list, []).rows.some(r => r.category === 'Kerugian persediaan'), false)
  })
  it('kedaluwarsa, hilang, dan alasan lain juga kerugian', () => {
    for (const reason of ['Kedaluwarsa', 'Hilang', 'Tumpah']) assert.equal(stockAdjustment(goods, -1, reason)?.category, 'Kerugian persediaan')
  })
  it('dipakai sendiri adalah prive: mengurangi modal, bukan laba', () => {
    const own = stockAdjustment(goods, -3, 'Dipakai sendiri', DAY)!
    assert.equal(own.funding, 'drawing')
    const list = [tx({ type: 'Pembelian', amount: 100_000 }), own]
    const { pnl, sheet, capital } = books(list, 70_000)
    assert.equal(pnl.netProfit, 0)
    assert.equal(capital.drawings, 30_000)
    assert.equal(sheet.equity.stockDifference, 0)
  })
  it('koreksi hitung: kurang = beban, lebih = pendapatan lain', () => {
    const less = stockAdjustment(goods, -1, 'Koreksi hitung')!, more = stockAdjustment(goods, 2, 'Koreksi hitung')!
    assert.deepEqual([less.type, less.category, more.type, more.category], ['Pengeluaran', 'Selisih stok opname', 'Pemasukan', 'Selisih stok opname'])
    const pnl = profitAndLoss([less, more])
    assert.equal(pnl.netProfit, 10_000)
    assert.equal(pnl.salesRevenue, 0)
  })
  it('bonus atau hadiah barang: pendapatan lain, bukan omzet pajak', () => {
    const bonus = stockAdjustment(goods, 5, 'Bonus atau hadiah')!
    assert.equal(profitAndLoss([bonus]).otherIncome, 50_000)
    assert.equal(taxGrossOf(bonus), 0)
  })
  it('tanpa nilai bila jumlah atau biayanya nol', () => {
    assert.equal(stockAdjustment(goods, 0, 'Rusak'), null)
    assert.equal(stockAdjustment({ ...goods, cost: 0 }, -2, 'Rusak'), null)
  })
})

describe('Stok awal sebagai modal', () => {
  // Stok awal 40 pcs @6rb lewat Tambah Stok, lalu 10 pcs terjual @12,5rb.
  const product = item({ qty: 40, cost: 6000, moves: [{ date: '2026-12-01', delta: 40, note: 'Stok awal' }] })
  const opening = openingStockRecord(product, 'OPN-P01')!

  it('dicatat sebagai setoran modal berupa persediaan', () => {
    assert.deepEqual({ type: opening.type, amount: opening.amount, funding: opening.funding, flow: opening.flow, date: opening.date, category: opening.category }, { type: 'Pemasukan', amount: 240_000, funding: 'equity', flow: 'financing', date: '2026-12-01', category: 'Modal persediaan' })
    assert.equal(openingStockRecord(item({ qty: 5, cost: 6000, moves: [{ date: DAY, delta: 5, note: 'Pembelian TRX-1' }] })), null)
    assert.equal(openingStockRecord(item({ cost: 6000, moves: [{ date: DAY, delta: 5, note: 'Stok awal demo' }] }))?.amount, 30_000)
  })
  it('Neraca dan Perubahan Modal sama, tanpa selisih catatan stok, dan kas tidak berubah', () => {
    const list = [opening, tx({ type: 'Penjualan', amount: 125_000, cost: 60_000 })]
    const { pnl, sheet, capital, cash } = books(list, 180_000)
    assert.equal(pnl.netProfit, 65_000)
    assert.equal(cash, OPENING + 125_000)
    assert.equal(sheet.equity.stockDifference, 0)
    assert.equal(capital.ending, sheet.equity.total)
    assert.equal(capital.contributions, 240_000)
  })
  it('catatan otomatis ditemukan lewat item atau produksi asalnya', () => {
    const labor = productionCostRecord({ id: 'PRD-1', labor: 1000 }, 'Keripik', 'QRIS')!
    const list = [opening, labor, tx({ type: 'Penjualan', amount: 5 })]
    assert.deepEqual(autoRecordsOf(list, 'P01').map(t => t.id), ['OPN-P01'])
    assert.deepEqual(autoRecordsOf(list, 'PRD-1').map(t => t.id), ['PRC-PRD-1'])
  })
})

describe('Bug hunting Desember 2026', () => {
  it('produksi tanpa unit bagus: seluruh biaya jadi beban Kerugian produksi', () => {
    // Bahan 2.740 terpakai, upah 20.000 dibayar, 0 unit bagus.
    const order = { id: 'PRD-9', good: 0, total: 22_740, labor: 20_000 }
    const labor = productionCostRecord(order, 'Keripik', 'Kas Tunai', DAY)!
    const loss = productionLossRecord(order, 'Keripik', DAY)!
    assert.deepEqual({ id: loss.id, amount: loss.amount, category: loss.category, auto: loss.auto, ref: loss.ref }, { id: 'LOSS-PRD-9', amount: 22_740, category: 'Kerugian produksi', auto: 'stock', ref: 'PRD-9' })
    const list = [tx({ type: 'Pembelian', amount: 2_740 }), labor, loss]
    const { pnl, cash, sheet } = books(list, 0)
    assert.equal(pnl.netProfit, -22_740)
    assert.equal(cash, OPENING - 2_740 - 20_000)
    assert.equal(sheet.equity.stockDifference, 0)
    assert.deepEqual(autoRecordsOf(list, 'PRD-9').map(t => t.id).sort(), ['LOSS-PRD-9', 'PRC-PRD-9'])
  })
  it('produksi dengan unit bagus tidak dicatat sebagai kerugian', () => {
    assert.equal(productionLossRecord({ id: 'P', good: 1, total: 5000 }, 'K'), null)
    assert.equal(productionLossRecord({ id: 'P', good: 0, total: 0 }, 'K'), null)
  })
})
