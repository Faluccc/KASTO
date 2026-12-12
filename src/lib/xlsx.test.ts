import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { computeFinance } from './finance.ts'
import { exportableReports, reportExport, type ExportTable } from './export.ts'
import { columnName, crc32, sheetName, sheetXml, toXlsx } from './xlsx.ts'
import { END, fixtureInput, START } from './finance.fixture.ts'

/** Baca ZIP "stored" (tanpa kompresi) kembali menjadi jalur → teks, sambil memeriksa CRC. */
function unzip(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength), files = new Map<string, string>()
  let at = 0
  while (view.getUint32(at, true) === 0x04034b50) {
    assert.equal(view.getUint16(at + 8, true), 0, 'tanpa kompresi')
    const crc = view.getUint32(at + 14, true), size = view.getUint32(at + 18, true), nameLength = view.getUint16(at + 26, true)
    const name = new TextDecoder().decode(bytes.subarray(at + 30, at + 30 + nameLength))
    const data = bytes.subarray(at + 30 + nameLength, at + 30 + nameLength + size)
    assert.equal(crc32(data), crc, name)
    files.set(name, new TextDecoder().decode(data))
    at += 30 + nameLength + size
  }
  const end = bytes.length - 22
  assert.equal(view.getUint32(end, true), 0x06054b50, 'akhir ZIP')
  assert.equal(view.getUint16(end + 10, true), files.size)
  return files
}

const sample: ExportTable = { report: 'X', title: 'Laba Rugi', period: '1 Jun – 30 Jun 2026', summary: ['Laba bersih −Rp200.000 · turun'], head: ['Baris', 'Nilai'], money: [1],
  rows: [['Penjualan <toko> & "online"', 1_500_000], ['Total', -200_000], ['Catatan', '']] }

describe('Ekspor Excel (.xlsx)', () => {
  it('CRC32 sesuai standar ZIP', () => assert.equal(crc32(new TextEncoder().encode('123456789')), 0xCBF43926))
  it('nama kolom Excel', () => assert.deepEqual([0, 25, 26, 27, 701, 702].map(columnName), ['A', 'Z', 'AA', 'AB', 'ZZ', 'AAA']))
  it('nama lembar dibersihkan dan dipotong 31 karakter', () => {
    assert.equal(sheetName('Anggaran vs Realisasi: Juni/Juli [2026]'), 'Anggaran vs Realisasi  Juni Jul')
    assert.equal(sheetName(''), 'Laporan')
  })
  it('berisi semua bagian wajib .xlsx dan bisa dibaca ulang', () => {
    const files = unzip(toXlsx(sample))
    assert.deepEqual([...files.keys()], ['[Content_Types].xml', '_rels/.rels', 'xl/workbook.xml', 'xl/_rels/workbook.xml.rels', 'xl/worksheets/sheet1.xml', 'xl/styles.xml'])
  })
  it('uang tetap angka, teks di-escape, simbol Unicode utuh', () => {
    const xml = sheetXml(sample)
    assert.match(xml, /<c r="B6" s="4"><v>1500000<\/v><\/c>/)
    assert.match(xml, /<c r="B7" s="5"><v>-200000<\/v><\/c>/, 'baris Total ditebalkan')
    assert.match(xml, /Penjualan &lt;toko&gt; &amp; &quot;online&quot;/)
    assert.ok(xml.includes('1 Jun – 30 Jun 2026') && xml.includes('−Rp200.000 · turun'))
    assert.match(xml, /<c r="A5" s="3" t="inlineStr"><is><t xml:space="preserve">Baris<\/t>/, 'kepala tabel di baris 5')
    assert.match(xml, /ySplit="5"/)
  })
  it('semua laporan bisa dibuat menjadi .xlsx dengan angka yang sama', () => {
    const f = computeFinance(fixtureInput), ctx = { business: 'Toko Uji', start: START, end: END }
    for (const report of exportableReports) {
      const table = reportExport(report, f, ctx)!
      const sheet = unzip(toXlsx(table)).get('xl/worksheets/sheet1.xml')!
      const values = [...sheet.matchAll(/<v>(-?[\d.e+]+)<\/v>/g)].map(m => Number(m[1]))
      const expected = table.rows.flat().filter((v): v is number => typeof v === 'number' && Number.isFinite(v))
      assert.deepEqual(values, expected, report)
    }
  })
})
