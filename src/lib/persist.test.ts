import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { initialItems, initialTransactions } from '../data.ts'
import { byteSize, parseSaved, SAVE_VERSION, serialize, type SavedData } from './persist.ts'

const data: SavedData = {
  items: initialItems, transactions: initialTransactions, recipes: [], orders: [], partners: [{ name: 'UD Uji', type: 'Supplier' }],
  business: { name: '21 Snack Batam', category: 'Makanan', type: 'Hybrid', address: 'Batam', phone: '08' }, owner: 'Rizky',
  opening: 1_000_000, reserve: 0, budget: { sales: 0, spending: {} }, prefs: { units: 'pcs, kg', categories: 'Penjualan' },
}

describe('Penyimpanan data', () => {
  it('data yang disimpan terbaca kembali persis sama', () => {
    const back = parseSaved(serialize(data, '2026-12-13T05:00:00.000Z'))
    // Nilai undefined (mis. paid kosong) memang hilang di JSON dan dibaca kembali sebagai tidak ada.
    assert.deepEqual(back, { data: JSON.parse(JSON.stringify(data)), savedAt: '2026-12-13T05:00:00.000Z' })
  })
  it('data kosong, rusak, atau tidak lengkap diabaikan', () => {
    for (const raw of [null, '', '{', '[]', '{"version":1}', JSON.stringify({ version: 1, data: { ...data, items: 'x' } }), JSON.stringify({ version: 1, data: { ...data, opening: 'Rp' } })]) {
      assert.equal(parseSaved(raw), null, String(raw))
    }
  })
  it('data dari versi aplikasi yang lebih baru tidak dibaca (agar tidak tertimpa)', () => {
    assert.equal(parseSaved(JSON.stringify({ version: SAVE_VERSION + 1, savedAt: '', data })), null)
  })
  it('ukuran per transaksi kecil (perkiraan kapasitas)', () => {
    const one = byteSize(JSON.stringify(initialTransactions[0]))
    assert.ok(one < 600, `${one} byte`)
  })
})
