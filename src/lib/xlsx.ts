import type { Cell, ExportTable } from './export.ts'

/**
 * File Excel asli (.xlsx) dari tabel ekspor, tanpa dependensi: XML Office Open + ZIP tanpa kompresi.
 * Kolom terpisah dengan benar di Excel, WPS, dan Google Sheets (CSV sering menjadi satu kolom di HP),
 * angka uang tetap angka (format ribuan), dan teks Unicode (−, ·, –) tampil benar.
 */
export const XLSX_MIME = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'

const esc = (text: string) => text
  // Karakter kontrol tidak boleh ada di XML.
  .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, '')
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

/** Nama kolom Excel: 0 → A, 25 → Z, 26 → AA. */
export function columnName(index: number) {
  let name = ''
  for (let n = index + 1; n > 0; n = Math.floor((n - 1) / 26)) name = String.fromCharCode(65 + (n - 1) % 26) + name
  return name
}

// Gaya (styles.xml, urutan cellXfs): 0 biasa, 1 tebal, 2 judul besar tebal, 3 kepala tabel (tebal, latar abu),
// 4 angka ribuan, 5 angka ribuan tebal (baris total).
const S = { text: 0, bold: 1, title: 2, head: 3, money: 4, moneyBold: 5 }

function cellXml(ref: string, value: Cell, style: number) {
  const s = style ? ` s="${style}"` : ''
  if (typeof value === 'number' && Number.isFinite(value)) return `<c r="${ref}"${s}><v>${value}</v></c>`
  const text = String(value ?? '')
  if (!text) return style ? `<c r="${ref}"${s}/>` : ''
  return `<c r="${ref}"${s} t="inlineStr"><is><t xml:space="preserve">${esc(text)}</t></is></c>`
}

/** Baris yang dianggap total (ditebalkan): label diawali "Total", "=", atau "Laba bersih". */
const isTotal = (row: Cell[]) => /^(total|=|laba bersih|saldo akhir)/i.test(String(row[0] ?? '').trim())

/** XML lembar kerja: judul, periode, ringkasan, baris kosong, kepala tabel, lalu isi. */
export function sheetXml(table: ExportTable) {
  const rows: string[] = []
  const add = (cells: string) => rows.push(`<row r="${rows.length + 1}">${cells}</row>`)
  add(cellXml('A1', table.title, S.title))
  add(cellXml('A2', table.period, S.text))
  for (const line of table.summary) add(cellXml(`A${rows.length + 1}`, line, S.text))
  add('')
  const headRow = rows.length + 1
  add(table.head.map((h, i) => cellXml(`${columnName(i)}${headRow}`, h, S.head)).join(''))
  for (const row of table.rows) {
    const r = rows.length + 1, total = isTotal(row)
    add(row.map((value, i) => cellXml(`${columnName(i)}${r}`, value, table.money.includes(i) && typeof value === 'number' ? (total ? S.moneyBold : S.money) : total ? S.bold : S.text)).join(''))
  }
  // Lebar kolom menurut isi tabel (bukan judul/ringkasan yang panjang di kolom A).
  const widths = table.head.map((h, i) => Math.min(48, Math.max(10, h.length + 2, ...table.rows.map(row => {
    const v = row[i]
    return (typeof v === 'number' ? new Intl.NumberFormat('id-ID').format(v).length + 2 : String(v ?? '').length) + 2
  }))))
  const cols = `<cols>${widths.map((w, i) => `<col min="${i + 1}" max="${i + 1}" width="${w}" customWidth="1"/>`).join('')}</cols>`
  // Bekukan baris kepala tabel agar tetap terlihat saat menggulir.
  const pane = `<sheetViews><sheetView workbookViewId="0"><pane ySplit="${headRow}" topLeftCell="A${headRow + 1}" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews>`
  return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">${pane}${cols}<sheetData>${rows.join('')}</sheetData></worksheet>`
}

const STYLES = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main">
<fonts count="3"><font><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="11"/><name val="Calibri"/></font><font><b/><sz val="14"/><name val="Calibri"/></font></fonts>
<fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FFE9EDF7"/><bgColor indexed="64"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left/><right/><top/><bottom style="thin"><color rgb="FF9AA3B5"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="6">
<xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="2" fillId="0" borderId="0" xfId="0" applyFont="1"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1"/>
<xf numFmtId="3" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/>
<xf numFmtId="3" fontId="1" fillId="0" borderId="0" xfId="0" applyNumberFormat="1" applyFont="1"/>
</cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles>
</styleSheet>`

/** Nama lembar Excel: maksimal 31 karakter, tanpa : \ / ? * [ ]. */
export const sheetName = (title: string) => title.replace(/[:\\/?*[\]]/g, ' ').trim().slice(0, 31) || 'Laporan'

/** Semua file di dalam .xlsx (jalur → isi teks). */
export function xlsxParts(table: ExportTable): [string, string][] {
  const xml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n'
  return [
    ['[Content_Types].xml', `${xml}<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`],
    ['_rels/.rels', `${xml}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ['xl/workbook.xml', `${xml}<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="${esc(sheetName(table.title))}" sheetId="1" r:id="rId1"/></sheets></workbook>`],
    ['xl/_rels/workbook.xml.rels', `${xml}<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`],
    ['xl/worksheets/sheet1.xml', sheetXml(table)],
    ['xl/styles.xml', STYLES],
  ]
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
export const crc32 = (data: Uint8Array) => { let c = 0xFFFFFFFF; for (const b of data) c = CRC_TABLE[(c ^ b) & 0xFF] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0 }

/** ZIP tanpa kompresi (metode "stored"), cukup untuk .xlsx. */
export function zipStore(files: [string, string][]): Uint8Array<ArrayBuffer> {
  const enc = new TextEncoder(), chunks: Uint8Array[] = [], central: Uint8Array[] = []
  let offset = 0
  // Tanggal DOS tetap (1 Jan 2026) agar hasil sama setiap kali.
  const time = 0, date = ((2026 - 1980) << 9) | (1 << 5) | 1
  for (const [path, text] of files) {
    const name = enc.encode(path), data = enc.encode(text), crc = crc32(data)
    const local = new DataView(new ArrayBuffer(30))
    local.setUint32(0, 0x04034b50, true); local.setUint16(4, 20, true); local.setUint16(6, 0x0800, true); local.setUint16(8, 0, true)
    local.setUint16(10, time, true); local.setUint16(12, date, true); local.setUint32(14, crc, true)
    local.setUint32(18, data.length, true); local.setUint32(22, data.length, true); local.setUint16(26, name.length, true); local.setUint16(28, 0, true)
    const head = new DataView(new ArrayBuffer(46))
    head.setUint32(0, 0x02014b50, true); head.setUint16(4, 20, true); head.setUint16(6, 20, true); head.setUint16(8, 0x0800, true); head.setUint16(10, 0, true)
    head.setUint16(12, time, true); head.setUint16(14, date, true); head.setUint32(16, crc, true)
    head.setUint32(20, data.length, true); head.setUint32(24, data.length, true); head.setUint16(28, name.length, true)
    head.setUint32(42, offset, true)
    chunks.push(new Uint8Array(local.buffer), name, data)
    central.push(new Uint8Array(head.buffer), name)
    offset += 30 + name.length + data.length
  }
  const size = central.reduce((a, c) => a + c.length, 0)
  const end = new DataView(new ArrayBuffer(22))
  end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true)
  end.setUint32(12, size, true); end.setUint32(16, offset, true)
  const all = [...chunks, ...central, new Uint8Array(end.buffer)]
  const out = new Uint8Array(all.reduce((a, c) => a + c.length, 0))
  let at = 0
  for (const c of all) { out.set(c, at); at += c.length }
  return out
}

/** Isi file .xlsx untuk satu laporan. */
export const toXlsx = (table: ExportTable) => zipStore(xlsxParts(table))
