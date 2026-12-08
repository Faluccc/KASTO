import { useState } from 'react'
import { today } from '../data'
import { Btn } from '../components/ui'
import { exportFileName, reportExport, shareText, toCsv } from '../lib/export'
import { useApp } from '../state/AppContext'

type Status = { tone: 'info' | 'error'; text: string } | null

/** Simpan file lewat unduhan browser. */
function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.append(link); link.click(); link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Apakah perangkat bisa membagikan file (Web Share API level 2), misalnya ke WhatsApp di Android. */
const canShareFiles = () => typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([''], 'cek.pdf', { type: 'application/pdf' })] })

/** Pengguna menutup lembar bagikan: bukan galat. */
const cancelled = (e: unknown) => e instanceof DOMException && e.name === 'AbortError'

/**
 * Lembar Ekspor & Bagikan satu laporan: PDF (jsPDF, dimuat saat dipakai), Excel (CSV tanpa dependensi),
 * dan teks ringkas untuk WhatsApp. Tabel dan angka dari reportExport() di src/lib/export.ts.
 */
export function ExportPanel({ report }: { report: string }) {
  const { finance, business, start, end } = useApp()
  const [status, setStatus] = useState<Status>(null)
  const [busy, setBusy] = useState(false)
  const table = reportExport(report, finance, { business: business.name, start, end })
  if (!table) return <p className="subtitle">Laporan ini belum bisa diekspor.</p>
  const shareFiles = canShareFiles()
  const date = today()

  const run = async (task: () => Promise<string>) => {
    setBusy(true); setStatus({ tone: 'info', text: 'Menyiapkan file…' })
    try { setStatus({ tone: 'info', text: await task() }) }
    catch (e) { setStatus(cancelled(e) ? null : { tone: 'error', text: 'File gagal dibuat atau dibagikan. Coba lagi, atau pilih Unduh.' }) }
    finally { setBusy(false) }
  }
  const pdf = async () => new File([await (await import('../lib/pdf')).reportPdf(table, date)], exportFileName(report, date, 'pdf'), { type: 'application/pdf' })
  const csv = () => new File(['﻿' + toCsv(table)], exportFileName(report, date, 'csv'), { type: 'text/csv' })
  const share = (file: File) => run(async () => { await navigator.share({ files: [file], title: table.title, text: `${table.title}, ${table.period}` }); return 'Laporan dibagikan.' })
  const save = (make: () => Promise<File> | File) => run(async () => { const file = await make(); download(file, file.name); return `${file.name} diunduh. Cari di folder Unduhan.` })
  const sendText = () => run(async () => {
    const text = shareText(table)
    if (typeof navigator.share === 'function') { await navigator.share({ title: table.title, text }); return 'Ringkasan dibagikan.' }
    window.open(`https://wa.me/?text=${encodeURIComponent(text)}`, '_blank', 'noopener')
    return 'WhatsApp dibuka di tab baru.'
  })

  return <div className="form-stack">
    <div className="export-preview">
      <strong>{table.title}</strong>
      <span className="text-caption text-muted">{table.period}</span>
      <ul>{table.summary.map(line => <li key={line}>{line}</li>)}</ul>
    </div>
    <div className="export-actions">
      {shareFiles && <Btn icon="share" disabled={busy} onClick={() => run(async () => { const file = await pdf(); await navigator.share({ files: [file], title: table.title, text: `${table.title}, ${table.period}` }); return 'Laporan dibagikan.' })}>Bagikan PDF</Btn>}
      {shareFiles ? <Btn secondary icon="download" disabled={busy} onClick={() => save(pdf)}>Unduh PDF</Btn> : <Btn icon="download" disabled={busy} onClick={() => save(pdf)}>Unduh PDF</Btn>}
      <Btn secondary icon={shareFiles ? 'share' : 'download'} disabled={busy} onClick={() => shareFiles ? share(csv()) : save(csv)}>{shareFiles ? 'Bagikan Excel (CSV)' : 'Unduh Excel (CSV)'}</Btn>
      <Btn secondary icon="message" disabled={busy} onClick={sendText}>Kirim ringkasan ke WhatsApp</Btn>
    </div>
    <p className="text-caption text-muted">PDF berisi ringkasan dan tabel lengkap. File CSV bisa dibuka di Excel, Google Sheets, atau WPS; angkanya tanpa titik ribuan agar bisa dijumlah.</p>
    <p className={`text-caption ${status?.tone === 'error' ? 'text-danger' : 'text-ink-soft'}`} role="status" aria-live="polite">{status?.text}</p>
  </div>
}
