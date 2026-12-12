import { useRef, useState } from 'react'
import { today } from '../data'
import { Btn, DangerZone } from '../components/ui'
import { cancelled, canShareFiles, saveFile, shareFile } from '../lib/files'
import { monthLabel } from '../lib/format'
import { backupFileName, backupSummary, daysSinceBackup, parseSaved, serialize, type SavedData } from '../lib/persist'
import { useApp } from '../state/AppContext'
import type { ModalBuilder } from './helpers'

type Status = { tone: 'info' | 'error'; text: string } | null

/**
 * Cadangan & Pulihkan: simpan semua data usaha ke satu file .json (bisa dikirim ke Google Drive/WhatsApp
 * atau disalin ke HP lain), lalu pulihkan dari file itu. Isi file = format penyimpanan (src/lib/persist.ts).
 */
function BackupPanel() {
  const app = useApp()
  const [status, setStatus] = useState<Status>(null)
  const [busy, setBusy] = useState(false)
  const [found, setFound] = useState<{ data: SavedData; savedAt: string; name: string } | null>(null)
  const picker = useRef<HTMLInputElement>(null)
  const share = canShareFiles()
  const days = daysSinceBackup(app.lastBackup, today())

  const backup = (how: 'share' | 'save') => async () => {
    setBusy(true); setStatus({ tone: 'info', text: 'Menyiapkan cadangan…' })
    try {
      const date = today()
      const file = new File([serialize({ ...app.data, lastBackup: date })], backupFileName(date), { type: 'application/json' })
      const message = how === 'share' ? await shareFile(file, 'Cadangan KASTO', `Cadangan data ${app.business.name || 'KASTO'}, ${monthLabel(date, true)}`) : await saveFile(file)
      app.setLastBackup(date)
      setStatus({ tone: 'info', text: `${message} Simpan file ini di tempat aman, misalnya Google Drive.` })
    } catch (e) {
      setStatus(cancelled(e) ? null : { tone: 'error', text: 'Cadangan gagal dibuat. Coba lagi, atau pilih Simpan ke HP.' })
    } finally { setBusy(false) }
  }

  const choose = async (file: File | undefined) => {
    if (picker.current) picker.current.value = ''
    if (!file) return
    setFound(null)
    const saved = parseSaved(await file.text().catch(() => ''))
    if (!saved) return setStatus({ tone: 'error', text: `${file.name} bukan file cadangan KASTO atau isinya rusak. Pilih file yang namanya diawali KASTO-cadangan.` })
    setStatus(null)
    setFound({ ...saved, name: file.name })
  }

  const restore = () => {
    if (!found) return
    const before = app.data
    app.applyData(found.data)
    app.go('Beranda')
    app.doneUndoable('Data dipulihkan dari cadangan.', () => app.applyData(before))
  }

  if (found) {
    const s = backupSummary(found.data)
    const row = (label: string, value: string | number) => <div className="detail-row"><span>{label}</span><strong>{value}</strong></div>
    return <div className="form-stack">
      <p className="subtitle mt-0">Isi file <strong>{found.name}</strong>:</p>
      <div>
        {row('Usaha', s.business)}
        {s.owner && row('Pemilik', s.owner)}
        {found.savedAt && row('Disimpan', new Date(found.savedAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }))}
        {row('Transaksi', s.transactions.toLocaleString('id-ID'))}
        {row('Item stok', s.items.toLocaleString('id-ID'))}
        {row('Resep dan produksi', `${s.recipes} resep, ${s.orders} produksi`)}
        {row('Mitra', s.partners)}
      </div>
      <Btn secondary onClick={() => setFound(null)}>Pilih File Lain</Btn>
      <DangerZone text={`Semua data di HP ini (${app.transactions.length.toLocaleString('id-ID')} transaksi, ${app.items.length.toLocaleString('id-ID')} item) diganti dengan isi cadangan. Setelah dipulihkan, kamu masih bisa menekan Urungkan sesaat.`}>
        <Btn danger onClick={restore}>Pulihkan Data</Btn>
      </DangerZone>
    </div>
  }

  return <div className="form-stack">
    <section className="grid gap-2">
      <h3 className="text-body font-semibold">Buat cadangan</h3>
      <p className="subtitle mt-0">Semua data usaha disimpan ke satu file. Kirim ke Google Drive atau WhatsApp sendiri agar aman bila HP rusak, hilang, atau ganti HP.</p>
      <p className="text-caption text-ink-soft">{days === null ? 'Belum pernah dicadangkan.' : days === 0 ? 'Cadangan terakhir: hari ini.' : `Cadangan terakhir: ${days} hari lalu (${monthLabel(app.lastBackup!, true)}).`}</p>
      <div className="flex flex-wrap gap-2">
        {share && <Btn icon="share" disabled={busy} onClick={backup('share')}>Bagikan Cadangan</Btn>}
        <Btn secondary={share} icon="download" disabled={busy} onClick={backup('save')}>Simpan ke HP</Btn>
      </div>
    </section>
    <section className="grid gap-2 border-t border-line pt-4">
      <h3 className="text-body font-semibold">Pulihkan dari cadangan</h3>
      <p className="subtitle mt-0">Pilih file cadangan KASTO (namanya diawali <strong>KASTO-cadangan</strong>). Kamu akan melihat isinya dulu sebelum data diganti.</p>
      <input ref={picker} type="file" className="sr-only" tabIndex={-1} aria-hidden="true" onChange={e => void choose(e.target.files?.[0])}/>
      <Btn secondary icon="arrows" disabled={busy} onClick={() => picker.current?.click()}>Pilih File Cadangan</Btn>
    </section>
    <p className={`text-caption ${status?.tone === 'error' ? 'text-danger' : 'text-ink-soft'}`} role="status" aria-live="polite">{status?.text}</p>
  </div>
}

export const backupModals: ModalBuilder = (_app, { kind }) => kind === 'backup' ? ['Cadangan & Pulihkan', <BackupPanel/>] : null
