import { Component, useState, type ReactNode } from 'react'
import { saveRescueCopy } from '../lib/files'
import { Btn } from './ui'

/** Layar pengganti saat tampilan gagal: data tidak dihapus, dan pengguna bisa menyimpan salinannya. */
function Recovery() {
  const [status, setStatus] = useState('')
  const rescue = async () => {
    setStatus('Menyimpan salinan…')
    try { setStatus(await saveRescueCopy()) } catch { setStatus('Salinan gagal disimpan. Coba lagi.') }
  }
  return <main className="app-shell grid content-center gap-4 p-6" role="alert">
    <h1 className="text-dialog font-bold">Ada masalah saat membuka data</h1>
    <p className="subtitle mt-0">Data usahamu tidak dihapus. Simpan salinannya dulu, lalu buka ulang aplikasi. Bila masalah berlanjut, pulihkan dari file cadangan terakhir di Pengaturan.</p>
    <Btn icon="download" onClick={() => void rescue()}>Simpan Salinan Data</Btn>
    <Btn secondary onClick={() => location.reload()}>Buka Ulang</Btn>
    <p className="text-caption text-ink-soft" role="status" aria-live="polite">{status}</p>
  </main>
}

/** Menangkap galat tampilan agar aplikasi tidak menjadi layar putih. */
export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false }
  static getDerivedStateFromError() { return { failed: true } }
  render() { return this.state.failed ? <Recovery/> : this.props.children }
}
