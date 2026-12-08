import type { ReactNode } from 'react'
import { rupiah, type Item, type Transaction } from '../data'
import { isIn, isOut, paid } from '../lib/finance'
import { monthLabel, units } from '../lib/format'
import { txIcon } from '../navigation'
import { useApp } from '../state/AppContext'
import { itemIcon } from './Icon'
import { Badge, Btn, Empty, Tile } from './ui'

// Blok tampilan yang dipakai di banyak layar.

export function TxList({ list, full = false }: { list: Transaction[]; full?: boolean }) {
  const { open } = useApp()
  return <div className="record-list">{!list.length ? <Empty title="Belum ada transaksi." text="Coba ubah filter atau catat transaksi baru."/> : list.map(t => <button className="record" key={t.id} onClick={() => open('transaction', t.id)}><Tile name={txIcon[t.type]} tone={isIn(t) ? 'mint' : t.type === 'Transfer' ? 'blue' : 'rose'}/><span className="record-text"><strong>{t.title}</strong><small>{t.type} · {monthLabel(t.date, full)}{full && t.party ? ` · ${t.party}` : ''}</small></span><span className="record-amount"><strong className={isIn(t) ? 'text-success' : ''}>{isIn(t) ? '+' : isOut(t) ? '−' : ''}{rupiah(t.amount)}</strong><Badge tone={paid(t) < t.amount ? 'amber' : 'mint'}>{paid(t) < t.amount ? 'Belum lunas' : 'Selesai'}</Badge></span></button>)}</div>
}

export function ItemList({ list }: { list: Item[] }) {
  const { open } = useApp()
  return <div className="record-list">{!list.length ? <Empty title="Belum ada item di sini." text="Ubah filter atau tambahkan item untuk mulai mengelola stok."/> : list.map(i => <button className="record" key={i.id} onClick={() => open('item-detail', i.id)}><Tile name={itemIcon(i.type)} tone="violet"/><span className="record-text"><strong>{i.name}</strong><small>{i.id} · {i.type} · {i.category}</small></span><span className="record-amount"><strong>{units(i.qty)} {i.unit}</strong><Badge tone={i.qty <= i.min ? 'amber' : 'mint'}>{i.qty <= i.min ? 'Stok rendah' : 'Stok aman'}</Badge></span></button>)}</div>
}

export function PageHead({ title, text, action }: { title: string; text: string; action?: ReactNode }) {
  return <div className="page-head"><div><h1>{title}</h1><p className="subtitle">{text}</p></div>{action}</div>
}

export function Stats({ entries }: { entries: [string, string][] }) {
  return <div className="mini-stats">{entries.map(([label, value]) => <div className="panel" key={label}><p className="subtitle mt-0">{label}</p><strong>{value}</strong></div>)}</div>
}

export function PeriodButton() {
  const { open, periodText } = useApp()
  return <Btn secondary icon="calendar" onClick={() => open('period')}>{periodText}</Btn>
}
