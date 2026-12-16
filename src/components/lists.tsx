import type { ReactNode } from 'react'
import { rupiah, type Item, type Transaction } from '../data'
import { isIn, isNonCash, isOut, paid } from '../lib/finance'
import { monthLabel, units } from '../lib/format'
import { glossary } from '../glossary'
import { txIcon } from '../navigation'
import { useApp } from '../state/AppContext'
import { Icon, itemIcon } from './Icon'
import { Badge, Empty, Tile } from './ui'

// Blok tampilan yang dipakai di banyak layar.

export function TxList({ list, full = false, empty = 'Coba ubah filter atau catat transaksi baru.' }: { list: Transaction[]; full?: boolean; empty?: string }) {
  const { open } = useApp()
  return <div className="record-list">{!list.length ? <Empty title="Belum ada transaksi." text={empty}/> : list.map(t => <button className="record" key={t.id} onClick={() => open('transaction', t.id)}><Tile name={txIcon[t.type]} tone={isIn(t) ? 'mint' : t.type === 'Transfer' ? 'blue' : 'rose'}/><span className="record-text"><strong>{t.title}</strong><small>{t.type} · {monthLabel(t.date, full)}{full && t.party ? ` · ${t.party}` : ''}</small></span><span className="record-amount">{isNonCash(t) ? <><strong className="text-ink-soft">{rupiah(t.amount)}</strong><Badge tone="blue">Tanpa uang</Badge></> : <><strong className={isIn(t) ? 'text-success' : ''}>{isIn(t) ? '+' : isOut(t) ? '−' : ''}{rupiah(t.amount)}</strong><Badge tone={paid(t) < t.amount ? 'amber' : 'mint'}>{paid(t) < t.amount ? 'Belum lunas' : 'Selesai'}</Badge></>}</span></button>)}</div>
}

export function ItemList({ list }: { list: Item[] }) {
  const { open } = useApp()
  return <div className="record-list">{!list.length ? <Empty title="Belum ada item di sini." text="Ubah filter atau tambahkan item untuk mulai mengelola stok."/> : list.map(i => <button className="record" key={i.id} onClick={() => open('item-detail', i.id)}><Tile name={itemIcon(i.type)} tone="violet"/><span className="record-text"><strong>{i.name}</strong><small>{i.id} · {i.type} · {i.category}</small></span><span className="record-amount"><strong>{units(i.qty)} {i.unit}</strong><Badge tone={i.qty <= i.min ? 'amber' : 'mint'}>{i.qty <= i.min ? 'Stok rendah' : 'Stok aman'}</Badge></span></button>)}</div>
}

/** Ikon (i) yang membuka penjelasan istilah. Tidak tampil bila istilah tidak ada di glosarium. */
export function Term({ name }: { name: string }) {
  const { open } = useApp()
  if (!glossary[name]) return null
  return <button type="button" className="term" aria-label={`Apa itu ${name}?`} onClick={() => open('term', name)}><Icon name="info" size={18}/></button>
}

export function PageHead({ title, text, action, term }: { title: string; text: string; action?: ReactNode; term?: string }) {
  return <div className="page-head"><div><h1 className="flex items-center gap-1">{title}{term && <Term name={term}/>}</h1><p className="subtitle">{text}</p></div>{action}</div>
}

export function Stats({ entries }: { entries: [string, string][] }) {
  return <div className="mini-stats">{entries.map(([label, value]) => <div className="panel" key={label}><p className="subtitle mt-0">{label}</p><strong>{value}</strong></div>)}</div>
}

/** Chip periode: satu komponen untuk semua layar yang mengikuti periode. */
export function PeriodButton() {
  const { open, periodText } = useApp()
  return <button type="button" className="chip" onClick={() => open('period')} aria-label={`Periode ${periodText}, ubah periode`}><Icon name="calendar" size={16}/>{periodText}</button>
}

/** Chip pilihan cepat (satu pilihan aktif). Baris bisa digeser ke samping bila tidak muat. */
export function FilterChips({ label, options, value, set }: { label: string; options: string[]; value: string; set: (v: string) => void }) {
  return <div className="chip-row" role="group" aria-label={label}>{options.map(o => <button type="button" key={o} className="chip" aria-pressed={value === o} onClick={() => set(o)}>{value === o && <Icon name="check" size={15}/>}{o}</button>)}</div>
}

/** Tombol pembuka lembar Filter, dengan jumlah filter yang aktif. */
export function FilterButton({ kind, active }: { kind: string; active: number }) {
  const { open } = useApp()
  return <button type="button" className="chip" aria-pressed={active > 0} onClick={() => open(kind)}><Icon name="filter" size={16}/>Filter{active > 0 && ` · ${active}`}</button>
}
