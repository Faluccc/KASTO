import { useState } from 'react'
import { today } from '../data'
import { Btn } from '../components/ui'
import { exportFileName, reportExport, shareText } from '../lib/export'
import { toXlsx, XLSX_MIME } from '../lib/xlsx'
import { nativeApp, toBase64 } from '../lib/native'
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
  const shareFiles = nativeApp ? nativeApp.canShareFiles() : canShareFiles()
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
  // Di aplikasi Android: lewat jembatan KastoAndroid (src/lib/native.ts). Di browser: Web Share API.
  const shareFile = async (file: File) => {
    const text = `${table.title}, ${table.period}`
    if (nativeApp) { if (!nativeApp.shareFile(file.name, file.type, await toBase64(file), text)) throw new Error('share'); return 'Pilih aplikasi untuk membagikan. File juga tersimpan di Download/KASTO.' }
    await navigator.share({ files: [file], title: table.title, text }); return 'Laporan dibagikan.'
  }
  const share = (file: File) => run(() => shareFile(file))
  const save = (make: () => Promise<File> | File) => run(async () => {
    const file = await make()
    if (nativeApp) { const message = nativeApp.saveFile(file.name, file.type, await toBase64(file)); if (!message) throw new Error('save'); return message }
    download(file, file.name); return `${file.name} diunduh. Cari di folder Unduhan.`
  })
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
