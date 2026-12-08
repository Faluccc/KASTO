import { useState, type ReactNode } from 'react'
import { rupiah } from '../data'
import { compactRupiah, monthLabel } from '../lib/format'
import { useApp } from '../state/AppContext'
import { Icon } from './Icon'

// Blok bersama untuk halaman laporan: perbandingan periode, grafik batang, dan keterangan.

/** Teks periode pembanding, misalnya "10 Okt – 8 Nov". */
export function usePreviousLabel() {
  const { prevRange } = useApp().finance
  return `${monthLabel(prevRange.start)} – ${monthLabel(prevRange.end, true)}`
}

/**
 * Perubahan dibanding periode lalu: panah + persen + kata ("naik"/"turun"), diberi warna.
 * `upIsGood` = false untuk biaya (naik berarti kurang baik). Warna tidak pernah jadi satu-satunya penanda.
 */
export function ChangeNote({ current, previous, upIsGood = true, points = false }: { current: number | null; previous: number | null; upIsGood?: boolean; points?: boolean }) {
  if (current === null || previous === null) return <span className="change neutral">Belum ada pembanding</span>
  const diff = current - previous
  // `points`: untuk persentase (margin), perubahan ditulis dalam poin, bukan persen dari persen.
  const amount = points ? diff : previous ? (diff / Math.abs(previous)) * 100 : null
  if (amount === null) return <span className="change neutral">{current ? 'Baru pada periode ini' : 'Sama seperti periode lalu'}</span>
  const rounded = Math.round(Math.abs(amount))
  if (rounded === 0) return <span className="change neutral">Sama seperti periode lalu</span>
  const up = diff > 0
  const good = up === upIsGood
  return <span className={`change ${good ? 'good' : 'bad'}`}><Icon name={up ? 'trend' : 'trendDown'} size={15}/>{up ? 'Naik' : 'Turun'} {rounded}{points ? ' poin' : '%'}</span>
}

/** Keterangan satu kalimat tentang arti angka laporan. */
export function ReportNote({ children }: { children: ReactNode }) {
  return <p className="report-note"><Icon name="info" size={16}/><span>{children}</span></p>
}

export type BarRow = { label: string; current: number; previous: number }

/**
 * Grafik batang horizontal: periode ini vs periode lalu per baris. Nilai juga ditulis sebagai teks,
 * dan ringkasan lengkap tersedia untuk pembaca layar.
 */
export function BarCompare({ title, rows, labels }: { title: string; rows: BarRow[]; labels?: [string, string] }) {
  const previousLabel = usePreviousLabel()
  // `labels` mengganti nama dua seri, misalnya ['Realisasi', 'Anggaran']; bawaan: periode ini vs periode lalu.
  const [currentName, previousName] = labels ?? ['Periode ini', previousLabel]
  const max = Math.max(1, ...rows.flatMap(r => [Math.abs(r.current), Math.abs(r.previous)]))
  const width = (v: number) => `${Math.max(v ? 2 : 0, (Math.abs(v) / max) * 100)}%`
  const summary = rows.map(r => `${r.label}: ${labels ? `${currentName} ` : ''}${rupiah(r.current)}, ${labels ? previousName.toLowerCase() : 'periode lalu'} ${rupiah(r.previous)}`).join('. ')
  return <figure className="panel bar-chart">
    <figcaption className="flex flex-wrap items-center justify-between gap-2"><h2>{title}</h2><span className="legend"><span><i/>{currentName}</span><span><i className="teal-dot"/>{previousName}</span></span></figcaption>
    <p className="sr-only">{summary}.</p>
    <div aria-hidden="true">{rows.map(r => <div className="bar-row" key={r.label}>
      <span className="bar-label">{r.label}</span>
      <span className="bar-track"><span className={`bar${r.current < 0 ? ' negative' : ''}`} style={{ width: width(r.current) }}/><span className="bar-value">{compactRupiah(r.current)}</span></span>
      <span className="bar-track"><span className={`bar previous${r.previous < 0 ? ' negative' : ''}`} style={{ width: width(r.previous) }}/><span className="bar-value">{compactRupiah(r.previous)}</span></span>
    </div>)}</div>
  </figure>
}

/**
 * Daftar yang menampilkan `limit` baris pertama, dengan tombol "Lihat semua" untuk membuka sisanya di tempat.
 * `label` dipakai di tombol, misalnya "item" menjadi "Lihat semua item (12)".
 */
export function ShowMore<T>({ items, render, label, limit = 5 }: { items: T[]; render: (item: T, index: number) => ReactNode; label: string; limit?: number }) {
  const [all, setAll] = useState(false)
  const shown = all ? items : items.slice(0, limit)
  return <>{shown.map(render)}{items.length > limit && <button type="button" className="show-more" aria-expanded={all} onClick={() => setAll(!all)}>
    {all ? 'Tampilkan lebih sedikit' : `Lihat semua ${label} (${items.length})`}<Icon name="chevron" size={16}/>
  </button>}</>
}
