import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import type { Item, Order, Recipe, Transaction } from '../data.ts'
import { findItems, itemDeleteBlocker, newStockItem, itemUsage, knownUnits, nameTaken, newMaterial, itemsWithoutOrder, itemsWithoutTransaction, newProduct, nextSku, reinsert, restoreItems } from './records.ts'
import { averageCost, moveItem } from './stock.ts'

const item = (id: string, qty: number, cost: number, type = 'Bahan Baku'): Item => ({ id, name: id, type, category: 'Uji', unit: 'kg', qty, min: 0, cost, moves: [] })
const get = (r: { items: Item[] } | { error: string }, id: string) => { assert.ok('items' in r, 'error' in r ? r.error : ''); return r.items.find(i => i.id === id)! }

describe('Produk baru', () => {
  it('memberi SKU berikutnya yang belum dipakai', () => {
    assert.equal(nextSku([item('P01', 0, 0), item('P03', 0, 0), item('B09', 0, 0)], 'P'), 'P04')
    assert.equal(nextSku([], 'P'), 'P01')
  })
  it('membuat produk jadi tanpa stok, dengan harga jual bila diisi', () => {
    const p = newProduct([item('P01', 0, 0)], { name: 'Stik Keju', unit: 'pcs', price: 15000 })
    assert.deepEqual([p.id, p.type, p.qty, p.cost, p.price, p.category], ['P02', 'Produk Jadi', 0, 0, 15000, 'Produk'])
    assert.equal('price' in newProduct([], { name: 'X', unit: 'pcs' }), false)
  })
  it('produksi pertama mengisi biaya rata-rata produk baru', () => {
    const p = newProduct([], { name: 'Stik Keju', unit: 'pcs' })
    assert.equal(averageCost(p, 40, 200000), 5000)
  })
})

describe('Bahan baku baru', () => {
  it('memakai nama, satuan, dan harga yang diisi sendiri', () => {
    const b = newMaterial([item('B01', 0, 0), item('B02', 0, 0)], { name: 'Keju Cheddar', unit: 'gram', cost: 120 })
    assert.deepEqual([b.id, b.type, b.unit, b.cost, b.qty, b.moves.length], ['B03', 'Bahan Baku', 'gram', 120, 0, 0])
  })
  it('stok awal dicatat sebagai pergerakan', () => {
    const b = newMaterial([], { name: 'Tepung', unit: 'kg', cost: 14000, qty: 5 }, '2026-12-09')
    assert.deepEqual([b.qty, b.moves[0]], [5, { date: '2026-12-09', delta: 5, note: 'Stok awal' }])
  })
  it('nama yang sama tidak dibedakan huruf besar/kecil', () => {
    assert.equal(nameTaken([{ ...item('B01', 0, 0), name: 'Gula Pasir' }], ' gula pasir '), true)
  })
  it('saran satuan dari preferensi dan item yang ada, tanpa duplikat', () => {
    assert.deepEqual(knownUnits([{ ...item('B01', 0, 0), unit: 'gram' }, item('B02', 0, 0)], 'pcs, kg'), ['pcs', 'kg', 'gram'])
  })
})

describe('Hapus transaksi', () => {
  const sale: Transaction = { id: 'PJL-1', type: 'Penjualan', title: 'Jual', amount: 100000, date: '2026-12-01', lines: [{ item: 'P01', qty: 5, price: 20000 }] }
  it('penjualan: barang kembali ke stok, biaya tetap', () => {
    const p = get(itemsWithoutTransaction([item('P01', 10, 7000)], sale, '2026-12-09'), 'P01')
    assert.deepEqual([p.qty, p.cost, p.moves[0].note], [15, 7000, 'Hapus PJL-1'])
  })
  it('penjualan data lama tanpa rincian memakai item dan qty', () => {
    assert.equal(get(itemsWithoutTransaction([item('P01', 10, 7000)], { ...sale, lines: undefined, item: 'P01', qty: 3 }), 'P01').qty, 13)
  })
  it('pembelian: barang ditarik dan biaya rata-rata kembali seperti sebelum dibeli', () => {
    const before = item('B01', 4, 12000)
    const purchase: Transaction = { id: 'PBL-1', type: 'Pembelian', title: 'Beli', amount: 300000, date: '2026-12-01', lines: [{ item: 'B01', qty: 20, price: 15000 }] }
    const after = moveItem(before, 20, 'PBL-1', '2026-12-01', averageCost(before, 20, 300000))
    const b = get(itemsWithoutTransaction([after], purchase), 'B01')
    assert.equal(b.qty, 4)
    assert.ok(Math.abs(b.cost - 12000) < 1e-6)
  })
  it('pembelian yang barangnya sudah terpakai tidak bisa dihapus', () => {
    const purchase: Transaction = { id: 'PBL-2', type: 'Pembelian', title: 'Beli', amount: 150000, date: '2026-12-01', lines: [{ item: 'B01', qty: 10, price: 15000 }] }
    const r = itemsWithoutTransaction([item('B01', 6, 15000)], purchase)
    assert.ok('error' in r && r.error.includes('B01'))
  })
  it('transaksi kas tidak mengubah stok', () => {
    const items = [item('B01', 6, 15000)]
    const r = itemsWithoutTransaction(items, { id: 'TRX-1', type: 'Pengeluaran', title: 'Listrik', amount: 50000, date: '2026-12-01' })
    assert.ok('items' in r && r.items === items)
  })
})

describe('Hapus produksi', () => {
  const order: Order = { id: 'PRD-1', date: '2026-12-01', status: 'Selesai', product: 'P01', recipe: 'R01', target: 10, materials: [{ item: 'B01', qty: 2 }], good: 10, total: 60000 }
  it('produksi belum selesai tidak mengubah stok', () => {
    const items = [item('P01', 0, 0)]
    const r = itemsWithoutOrder(items, { ...order, status: 'Direncanakan' })
    assert.ok('items' in r && r.items === items)
  })
  it('produksi selesai: bahan kembali, hasil ditarik, biaya produk kembali', () => {
    const p0 = item('P01', 10, 5000, 'Produk Jadi')
    const p1 = moveItem(p0, 10, 'PRD-1', '2026-12-01', averageCost(p0, 10, 60000))
    const r = itemsWithoutOrder([p1, item('B01', 3, 12000)], order)
    const p = get(r, 'P01'), b = get(r, 'B01')
    assert.deepEqual([p.qty, b.qty, b.cost], [10, 5, 12000])
    assert.ok(Math.abs(p.cost - 5000) < 1e-6)
  })
  it('produk yang sudah terjual dari batch ini menahan penghapusan', () => {
    assert.ok('error' in itemsWithoutOrder([item('P01', 4, 6000, 'Produk Jadi')], order))
  })
})

describe('Hapus item', () => {
  const recipes: Recipe[] = [{ id: 'R01', name: 'Resep A', product: 'P01', ingredients: [{ item: 'B01', qty: 1 }] }]
  const empty = { transactions: [] as Transaction[], recipes, orders: [] as Order[] }
  it('produk tanpa transaksi boleh dihapus; resepnya ikut terhapus', () => {
    const u = itemUsage('P01', empty)
    assert.equal(itemDeleteBlocker(u), null)
    assert.deepEqual(u.ownRecipes.map(r => r.id), ['R01'])
  })
  it('bahan yang dipakai di resep lain tidak bisa dihapus', () => {
    assert.match(itemDeleteBlocker(itemUsage('B01', empty)) ?? '', /Resep A/)
  })
  it('item yang tercatat di transaksi atau produksi tidak bisa dihapus', () => {
    const tx: Transaction = { id: 'PJL-1', type: 'Penjualan', title: 'Jual', amount: 1, date: '2026-12-01', item: 'P01', qty: 1 }
    assert.match(itemDeleteBlocker(itemUsage('P01', { ...empty, transactions: [tx] })) ?? '', /1 transaksi/)
    const o: Order = { id: 'PRD-1', date: '2026-12-01', status: 'Direncanakan', product: 'P02', recipe: 'R02', target: 1, materials: [{ item: 'P01', qty: 1 }] }
    assert.match(itemDeleteBlocker(itemUsage('P01', { ...empty, orders: [o] })) ?? '', /1 produksi/)
  })
})

describe('Urungkan hapus', () => {
  it('mengembalikan entri ke posisi semula, sekali saja', () => {
    const back = reinsert(['a', 'c'], 'b', 1, x => x === 'b')
    assert.deepEqual(back, ['a', 'b', 'c'])
    assert.equal(reinsert(back, 'b', 1, x => x === 'b'), back)
  })
  it('mengembalikan item yang berubah tanpa menyentuh yang lain', () => {
    const list = [item('A', 1, 1), item('B', 9, 9)]
    assert.deepEqual(restoreItems(list, [item('A', 5, 5)]).map(i => i.qty), [5, 9])
  })
})

describe('Tambah Stok: barang baru dan pencarian', () => {
  const list: Item[] = [
    { id: 'P01', name: 'Keripik Pisang Original', type: 'Produk Jadi', category: 'Keripik', unit: 'pcs', qty: 5, min: 0, cost: 6000, price: 12500, moves: [] },
    { id: 'B01', name: 'Pisang Kepok', type: 'Bahan Baku', category: 'Bahan', unit: 'kg', qty: 4, min: 0, cost: 12000, moves: [] },
    { id: 'D01', name: 'Air Mineral', type: 'Barang Dagang', category: 'Minuman', unit: 'botol', qty: 10, min: 0, cost: 2500, price: 4000, moves: [] },
  ]
  it('SKU mengikuti jenis, stok awal tercatat, bahan baku tanpa harga jual', () => {
    const p = newStockItem(list, { name: ' Keripik Balado ', type: 'Produk Jadi', unit: 'bungkus', cost: 7000, price: 15000, qty: 20 }, '2026-12-16')
    assert.deepEqual(p, { id: 'P02', name: 'Keripik Balado', type: 'Produk Jadi', category: 'Lainnya', unit: 'bungkus', qty: 20, min: 0, cost: 7000, price: 15000, moves: [{ date: '2026-12-16', delta: 20, note: 'Stok awal' }] })
    const b = newStockItem(list, { name: 'Gula', type: 'Bahan Baku', unit: 'kg', cost: 15000, price: 99999, category: 'Bahan' })
    assert.equal(b.id, 'B02'); assert.equal(b.price, undefined); assert.equal(b.qty, 0); assert.deepEqual(b.moves, [])
    assert.equal(newStockItem(list, { name: 'Teh Botol', type: 'Barang Dagang', unit: 'botol', cost: 3000, price: 5000 }).id, 'D02')
  })
  it('pencarian: nama atau SKU, awalan nama diutamakan, kosong = semua urut abjad', () => {
    assert.deepEqual(findItems(list, 'pisang').map(i => i.id), ['B01', 'P01'])
    assert.deepEqual(findItems(list, 'KERIPIK').map(i => i.id), ['P01'])
    assert.deepEqual(findItems(list, 'd01').map(i => i.id), ['D01'])
    assert.deepEqual(findItems(list, '').map(i => i.id), ['D01', 'P01', 'B01'])
    assert.deepEqual(findItems(list, 'xyz'), [])
  })
})
