import { useState } from 'react'
import { today } from '../data'
import { Btn } from '../components/ui'
import { exportFileName, reportExport, shareText } from '../lib/export'
import { toXlsx, XLSX_MIME } from '../lib/xlsx'
import { nativeApp } from '../lib/native'
import { cancelled, canShareFiles, saveFile, shareFile as shareAny } from '../lib/files'
import { useApp } from '../state/AppContext'

type Status = { tone: 'info' | 'error'; text: string } | null


/**
 * Lembar Ekspor & Bagikan satu laporan: PDF (jsPDF, dimuat saat dipakai), Excel (.xlsx tanpa dependensi),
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
  // File Excel asli (.xlsx): kolom rapi di Excel, WPS, dan Google Sheets di HP. CSV sering menjadi satu kolom.
  const excel = () => new File([toXlsx(table)], exportFileName(report, date, 'xlsx'), { type: XLSX_MIME })
  // Simpan/bagikan lewat src/lib/files.ts (jembatan Android di APK, Web Share di browser).
  const shareFile = (file: File) => shareAny(file, table.title, `${table.title}, ${table.period}`)
  const share = (file: File) => run(() => shareFile(file))
  const save = (make: () => Promise<File> | File) => run(async () => saveFile(await make()))
  const sendText = () => run(async () => {
    const text = shareText(table)
    if (nativeApp) { nativeApp.shareText(table.title, text); return 'Pilih WhatsApp di lembar Bagikan.' }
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
      {shareFiles && <Btn icon="share" disabled={busy} onClick={() => run(async () => shareFile(await pdf()))}>Bagikan PDF</Btn>}
      {shareFiles ? <Btn secondary icon="download" disabled={busy} onClick={() => save(pdf)}>Unduh PDF</Btn> : <Btn icon="download" disabled={busy} onClick={() => save(pdf)}>Unduh PDF</Btn>}
      <Btn secondary icon={shareFiles ? 'share' : 'download'} disabled={busy} onClick={() => shareFiles ? share(excel()) : save(excel)}>{shareFiles ? 'Bagikan Excel' : 'Unduh Excel'}</Btn>
      <Btn secondary icon="message" disabled={busy} onClick={sendText}>Kirim ringkasan ke WhatsApp</Btn>
    </div>
    <p className="text-caption text-muted">PDF berisi ringkasan dan tabel lengkap. File Excel bisa dibuka di Excel, WPS, atau Google Sheets; angkanya tetap angka sehingga bisa dijumlah.</p>
    <p className={`text-caption ${status?.tone === 'error' ? 'text-danger' : 'text-ink-soft'}`} role="status" aria-live="polite">{status?.text}</p>
  </div>
}
