import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { initialItems, initialTransactions } from '../data.ts'
import { backupFileName, backupSummary, byteSize, daysSinceBackup, needsBackup, newest, parseSaved, SAVE_VERSION, serialize, type SavedData } from './persist.ts'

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

describe('Data rusak tidak boleh membuat aplikasi macet', () => {
  const broken = (change: (d: SavedData) => void) => {
    const copy = JSON.parse(serialize(data))
    change(copy.data)
    return parseSaved(JSON.stringify(copy))
  }
  it('menolak item, transaksi, resep, produksi, dan mitra yang kolomnya hilang atau salah jenis', () => {
    assert.equal(broken(d => { (d.items as unknown[]).push({ name: 'Rusak' }) }), null)
    assert.equal(broken(d => { (d.items[0] as unknown as Record<string, unknown>).qty = '12' }), null)
    assert.equal(broken(d => { d.items[0].moves = [{ date: '2026-12-01' } as never] }), null)
    assert.equal(broken(d => { (d.transactions as unknown[]).push({ id: 'X', amount: 'seratus' }) }), null)
    assert.equal(broken(d => { (d.transactions[0] as unknown as Record<string, unknown>).date = undefined }), null)
    assert.equal(broken(d => { d.transactions[0].lines = [{ item: 'P01', qty: 1 } as never] }), null)
    assert.equal(broken(d => { d.recipes = [{ id: 'R1', name: 'Resep', product: 'P01' } as never] }), null)
    assert.equal(broken(d => { d.orders = [{ id: 'O1', date: '2026-12-01', status: 'Selesai', product: 'P01', recipe: 'R1', target: 10 } as never] }), null)
    assert.equal(broken(d => { d.partners = [{ name: 'Tanpa jenis' } as never] }), null)
    assert.equal(broken(d => { d.budget = { sales: 0, spending: { Operasional: 'banyak' } } as never }), null)
  })
  it('data lengkap dengan kolom opsional tetap diterima', () => {
    assert.ok(broken(d => { d.recipes = [{ id: 'R1', name: 'Resep', product: 'P01', ingredients: [{ item: 'B01', qty: 2 }] }] }))
    assert.ok(broken(d => { d.orders = [{ id: 'O1', date: '2026-12-01', status: 'Selesai', product: 'P01', recipe: 'R1', target: 10, materials: [], good: 9, total: 5000 }] }))
  })
  it('memilih salinan yang paling baru dari dua tempat penyimpanan', () => {
    const older = serialize(data, '2026-12-01T10:00:00.000Z'), newer = serialize(data, '2026-12-01T10:00:05.000Z')
    assert.equal(newest(older, newer), newer)
    assert.equal(newest(newer, older), newer)
    assert.equal(newest(null, older), older)
    assert.equal(newest(older, null), older)
    assert.equal(newest(null, null), null)
  })
})
