import { test } from 'node:test'
import assert from 'node:assert/strict'
import { compactRupiah, percentText, periodPresets } from './format.ts'

test('percentText: satu desimal dengan koma, tanda pisah bila kosong', () => {
  assert.equal(percentText(30.0712), '30,1%')
  assert.equal(percentText(40), '40%')
  assert.equal(percentText(null), '—')
})

test('periodPresets: rentang benar, termasuk pergantian tahun', () => {
  assert.deepEqual(periodPresets('2026-03-15'), [
    ['7 hari terakhir', '2026-03-09', '2026-03-15'],
    ['30 hari terakhir', '2026-02-14', '2026-03-15'],
    ['Bulan ini', '2026-03-01', '2026-03-15'],
    ['Bulan lalu', '2026-02-01', '2026-02-28'],
  ])
  assert.deepEqual(periodPresets('2027-01-05')[3], ['Bulan lalu', '2026-12-01', '2026-12-31'])
})

test('compactRupiah: juta dengan satu desimal, koma Indonesia', () => {
  assert.equal(compactRupiah(3_800_000), 'Rp 3,8 jt')
  assert.equal(compactRupiah(19_725_000), 'Rp 19,7 jt')
  assert.equal(compactRupiah(2_000_000), 'Rp 2 jt')
})

test('compactRupiah: ribu, miliar, dan di bawah seribu', () => {
  assert.equal(compactRupiah(950_000), 'Rp 950 rb')
  assert.equal(compactRupiah(1_250_000_000), 'Rp 1,3 M')
  assert.equal(compactRupiah(750), 'Rp 750')
  assert.equal(compactRupiah(1_000_029_542_654), 'Rp 1 T')
  assert.equal(compactRupiah(999_960_000_000), 'Rp 1 T')
  assert.equal(compactRupiah(999_900_000_000), 'Rp 999,9 M')
  assert.equal(compactRupiah(0), 'Rp 0')
})

test('compactRupiah: pembulatan di batas satuan tidak menghasilkan 1.000 rb', () => {
  assert.equal(compactRupiah(999_950), 'Rp 1 jt')
  assert.equal(compactRupiah(999_960_000), 'Rp 1 M')
})

test('compactRupiah: nilai negatif memakai tanda minus', () => {
  assert.equal(compactRupiah(-1_200_000), '−Rp 1,2 jt')
})
