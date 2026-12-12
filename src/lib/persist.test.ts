import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { initialItems, initialTransactions } from '../data.ts'
import { backupFileName, backupSummary, byteSize, daysSinceBackup, needsBackup, parseSaved, SAVE_VERSION, serialize, type SavedData } from './persist.ts'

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

describe('Cadangan data', () => {
  it('file cadangan bisa dipulihkan persis dan diringkas', () => {
    const back = parseSaved(serialize({ ...data, lastBackup: '2026-12-10' }))!
    assert.equal(back.data.lastBackup, '2026-12-10')
    assert.deepEqual(backupSummary(back.data), { business: '21 Snack Batam', owner: 'Rizky', transactions: initialTransactions.length, items: initialItems.length, recipes: 0, orders: 0, partners: 1 })
    assert.equal(backupFileName('2026-12-13'), 'KASTO-cadangan-2026-12-13.json')
  })
  it('file yang bukan cadangan KASTO ditolak', () => {
    assert.equal(parseSaved('{"nama":"bukan cadangan"}'), null)
    assert.equal(parseSaved('Laporan,Rp\n1,2'), null)
  })
  it('pengingat cadangan: setelah 7 hari, atau belum pernah padahal sudah ada catatan', () => {
    assert.equal(daysSinceBackup(undefined, '2026-12-13'), null)
    assert.equal(daysSinceBackup('2026-12-06', '2026-12-13'), 7)
    assert.equal(needsBackup({ transactions: [], items: [], lastBackup: undefined }, '2026-12-13'), false)
    assert.equal(needsBackup({ ...data, lastBackup: undefined }, '2026-12-13'), true)
    assert.equal(needsBackup({ ...data, lastBackup: '2026-12-07' }, '2026-12-13'), false)
    assert.equal(needsBackup({ ...data, lastBackup: '2026-12-06' }, '2026-12-13'), true)
  })
})
