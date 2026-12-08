import { rupiah } from '../data'
import type { ExportTable } from './export'
import { monthLabel, units } from './format'

// Membuat file PDF satu laporan. jsPDF dan jspdf-autotable dimuat hanya saat fungsi ini dipanggil,
// jadi tidak menambah ukuran aplikasi saat dibuka.

/** Font PDF standar (Helvetica) tidak punya beberapa simbol; ganti dengan padanan yang aman. */
const pdfSafe = (text: string) => text.replace(/−/g, '-').replace(/÷/g, '/').replace(/≈/g, '~').replace(/[  ]/g, ' ')

/** Warna token desain dari CSS (`--color-*`) sebagai RGB, agar PDF memakai warna yang sama dengan aplikasi. */
function tokenRgb(name: string, fallback: [number, number, number]): [number, number, number] {
  const value = getComputedStyle(document.documentElement).getPropertyValue(`--color-${name}`).trim()
  const hex = /^#([0-9a-f]{6})$/i.exec(value)?.[1]
  return hex ? [0, 2, 4].map(i => parseInt(hex.slice(i, i + 2), 16)) as [number, number, number] : fallback
}

/** PDF A4 berisi judul, periode, ringkasan, dan tabel laporan. */
export async function reportPdf(table: ExportTable, today: string): Promise<Blob> {
  const [{ jsPDF }, { autoTable }] = await Promise.all([import('jspdf'), import('jspdf-autotable')])
  const doc = new jsPDF({ unit: 'mm', format: 'a4' })
  const ink = tokenRgb('ink', [23, 27, 50]), muted = tokenRgb('muted', [90, 95, 110]), primary = tokenRgb('primary', [70, 60, 200])
  const surface = tokenRgb('surface', [255, 255, 255]), canvas = tokenRgb('canvas', [246, 246, 250])
  const margin = 14
  doc.setTextColor(...ink).setFont('helvetica', 'bold').setFontSize(16).text(pdfSafe(table.title), margin, 20)
  doc.setFont('helvetica', 'normal').setFontSize(10).setTextColor(...muted).text(pdfSafe(table.period), margin, 27)
  let y = 35
  doc.setTextColor(...ink).setFontSize(10)
  for (const line of table.summary) {
    const wrapped = doc.splitTextToSize(pdfSafe(`• ${line}`), 210 - margin * 2) as string[]
    doc.text(wrapped, margin, y)
    y += wrapped.length * 5
  }
  const cell = (value: string | number, col: number) => typeof value === 'number' ? (table.money.includes(col) ? rupiah(value) : units(value)) : pdfSafe(value)
  const numeric = new Set(table.rows.flatMap(row => row.flatMap((v, col) => typeof v === 'number' ? [col] : [])))
  autoTable(doc, {
    startY: y + 2, margin: { left: margin, right: margin },
    head: [table.head.map(pdfSafe)],
    body: table.rows.map(row => row.map(cell)),
    styles: { font: 'helvetica', fontSize: 9, textColor: ink, cellPadding: 2 },
    headStyles: { fillColor: primary, textColor: surface, fontStyle: 'bold' },
    columnStyles: Object.fromEntries([...numeric].map(col => [col, { halign: 'right' }])),
    alternateRowStyles: { fillColor: canvas },
  })
  const pages = doc.getNumberOfPages()
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page).setFontSize(8).setTextColor(...muted)
    doc.text(`Dibuat dengan KASTO, ${monthLabel(today, true)}`, margin, 287)
    doc.text(`Halaman ${page} dari ${pages}`, 210 - margin, 287, { align: 'right' })
  }
  return doc.output('blob')
}
