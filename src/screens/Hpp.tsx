import { rupiah } from '../data'
import { PageHead, PeriodButton } from '../components/lists'
import { Badge, Btn, Empty, Tile } from '../components/ui'
import { units } from '../lib/format'
import { useApp } from '../state/AppContext'

/** Layar HPP (semua produksi selesai) dan Laporan HPP (produksi selesai pada periode). */
export function Hpp({ page, embedded = false }: { page: 'HPP' | 'Laporan HPP'; embedded?: boolean }) {
  const { orders, items, open, go, start, end } = useApp()
  const completed = orders.filter(o => o.status === 'Selesai' && (page === 'HPP' || (o.date >= start && o.date <= end)))
  return <>{!embedded && <PageHead title="Harga Pokok Produksi" term="HPP" text="Bandingkan biaya produksi per unit dengan harga jual." action={page === 'Laporan HPP' ? <PeriodButton/> : undefined}/>}<section className="panel padded">{!completed.length ? <Empty title="Belum ada hasil produksi." text="Selesaikan satu batch produksi untuk melihat HPP aktual."/> : completed.map(o => { const product = items.find(i => i.id === o.product); const hpp = o.good ? (o.total || 0) / o.good : 0; const price = product?.price || 0; return <button className="record" key={o.id} onClick={() => open('hpp', o.id)}><Tile name="calc" tone="violet"/><span className="record-text"><strong>{product?.name}</strong><small>{o.id} · Total biaya {rupiah(o.total || 0)} · Harga jual {rupiah(price)}</small></span><span className="record-amount"><strong>{o.good ? rupiah(hpp) : '—'} / unit</strong><Badge tone={price < hpp ? 'rose' : 'mint'}>Margin {price && o.good ? `${units((price - hpp) / price * 100)}%` : '—'}</Badge></span></button> })}{!embedded && <Btn secondary icon="factory" onClick={() => go('Produksi')}>Ke Produksi</Btn>}</section></>
}
