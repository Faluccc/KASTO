import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import type { Item, Transaction } from '../data.ts'
import { unitsOut } from './finance.ts'
import { itemsWithoutTransaction } from './records.ts'
import { fitStock, moveItem, sameQty } from './stock.ts'

const base: Item = { id: 'P1', name: 'Keripik', type: 'Produk Jadi', category: 'x', unit: 'pcs', qty: 50, min: 0, cost: 1000, moves: [] }
const range = ['2026-12-01', '2026-12-31'] as const

describe('Laporan Persediaan: transaksi yang dihapus bukan barang keluar', () => {
  it('penjualan dihapus: unit keluar kembali 0', () => {
    const sale: Transaction = { id: 'PJL-1', type: 'Penjualan', title: 'x', amount: 10, date: '2026-12-10', lines: [{ item: 'P1', qty: 10, price: 1 }] }
    const sold = moveItem(base, -10, 'PJL-1', '2026-12-10')
    assert.equal(unitsOut(sold, ...range), 10)
    const undone = (itemsWithoutTransaction([sold], sale, '2026-12-11') as { items: Item[] }).items[0]
    assert.equal(unitsOut(undone, ...range), 0)
  })
  it('pembelian dihapus: penarikan stoknya tidak dihitung keluar', () => {
    const bought = moveItem(base, 20, 'PBL-1', '2026-12-10')
    const purchase: Transaction = { id: 'PBL-1', type: 'Pembelian', title: 'x', amount: 1, date: '2026-12-10', lines: [{ item: 'P1', qty: 20, price: 1000 }] }
    const undone = (itemsWithoutTransaction([bought], purchase, '2026-12-11') as { items: Item[] }).items[0]
    assert.equal(unitsOut(undone, ...range), 0)
  })
  it('koreksi hitung yang menambah stok bukan pembatalan; catatan "Koreksi" lama tetap pembatalan', () => {
    const counted = moveItem(moveItem(base, -5, 'Rusak', '2026-12-05'), 2, 'Koreksi hitung', '2026-12-06')
    assert.equal(unitsOut(counted, ...range), 5)
    const legacy = moveItem(moveItem(base, -5, 'PJL-2', '2026-12-05'), 5, 'Koreksi hapus PJL-2', '2026-12-06')
    assert.equal(unitsOut(legacy, ...range), 0)
  })
})

describe('Jumlah stok yang tampil dibulatkan 2 desimal', () => {
  it('mengetik angka tampilan dianggap mengambil semua sisa', () => {
    assert.equal(fitStock(17.99, 17.985), 17.985)
    assert.equal(fitStock(18, 17.985), 18)
    assert.equal(fitStock(5, 10), 5)
    assert.equal(fitStock(0.3, 0.1 + 0.2), 0.3)
  })
  it('jumlah yang sama dengan tampilan dianggap tidak berubah', () => {
    assert.equal(sameQty(17.99, 17.985), true)
    assert.equal(sameQty(17.98, 17.985), true)
    assert.equal(sameQty(17.97, 17.985), false)
    assert.equal(sameQty(40, 40), true)
  })
})
