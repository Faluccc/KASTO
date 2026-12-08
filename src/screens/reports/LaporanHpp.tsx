import { rupiah } from '../../data'
import { Icon } from '../../components/Icon'
import { BarCompare, ChangeNote, ReportNote, ShowMore, usePreviousLabel } from '../../components/report'
import { Badge, Btn, Empty, Tile } from '../../components/ui'
import type { HppBatch } from '../../lib/finance'
import { monthLabel, percentText, units } from '../../lib/format'
import { useApp } from '../../state/AppContext'

/** Status margin selalu berupa teks, bukan hanya warna. */
export function MarginBadge({ marginPct, belowCost, price }: { marginPct: number | null; belowCost: boolean; price: number }) {
  if (!price) return <Badge tone="blue">Harga jual belum diisi</Badge>
  if (marginPct === null) return <Badge tone="blue">Belum ada unit bagus</Badge>
  return belowCost ? <Badge tone="rose">Di bawah HPP · margin {percentText(marginPct)}</Badge> : <Badge tone="mint">Margin {percentText(marginPct)}</Badge>
}

/** Satu batch produksi selesai; membuka Rincian HPP. Angka dari hppBatch() di finance.ts. */
export function BatchRow({ b }: { b: HppBatch }) {
  const { open } = useApp()
  return <button type="button" className="record" onClick={() => open('hpp', b.order.id)} aria-label={`${b.name}, ${b.order.id}, selesai ${monthLabel(b.order.date, true)}. HPP ${b.unitCost === null ? 'belum ada' : `${rupiah(Math.round(b.unitCost))} per unit`}. Lihat rincian HPP`}>
    <Tile name="calc" tone="violet"/>
    <span className="record-text"><strong>{b.name}</strong><small>{b.order.id} · {monthLabel(b.order.date, true)} · {units(b.good)} unit bagus{b.goodPct !== null && ` (${percentText(b.goodPct)})`} · biaya {rupiah(b.total)}</small></span>
    <span className="record-amount"><strong>{b.unitCost === null ? '—' : rupiah(Math.round(b.unitCost))} / unit</strong><MarginBadge marginPct={b.marginPct} belowCost={b.belowCost} price={b.price}/></span>
  </button>
}

/**
 * Laporan HPP: biaya produksi per unit dari batch yang selesai pada periode, per produk dan per batch.
 * Sumber angka: hppReport()/hppBatch() di src/lib/finance.ts (lewat finance.hpp).
 * Drill-down: tiap batch membuka Rincian HPP.
 */
export function LaporanHpp() {
  const { finance, go } = useApp()
  const r = finance.hpp
  const previousLabel = usePreviousLabel()
  if (!r.batches.length) return <section className="panel padded"><Empty title="Belum ada produksi selesai pada periode ini." text="HPP dihitung dari batch produksi yang sudah selesai. Catat hasil produksi untuk melihatnya."/><div className="mt-3"><Btn secondary icon="factory" onClick={() => go('Produksi')}>Ke Produksi</Btn></div></section>
  const sentence = r.belowCost.length
    ? `${r.belowCost.map(p => p.name).join(', ')} dijual di bawah HPP. Setiap unit yang terjual merugi; naikkan harga atau tekan biaya.`
    : r.lowest ? `Semua produk dijual di atas HPP. Margin terendah: ${r.lowest.name} (${percentText(r.lowest.marginPct)}).`
      : 'Isi harga jual produk untuk melihat marginnya.'
  return <div className="report-stack">
    <section className="panel padded report-summary">
      <p className="subtitle mt-0">Total biaya produksi</p>
      <strong className="report-big">{rupiah(r.total)}</strong>
      <span className="text-caption text-muted">{units(r.good)} unit bagus dari {r.batches.length} batch</span>
      <span className="flex flex-wrap items-center gap-x-1 text-caption text-muted">Unit bagus dibanding periode lalu: <ChangeNote current={r.good} previous={r.previous.good}/></span>
      <p className="health-sentence">{sentence}</p>
      <ReportNote>HPP per unit = biaya bahan, tenaga kerja, dan overhead ÷ unit bagus. Unit cacat dan terbuang ikut menaikkan HPP.</ReportNote>
    </section>

    <BarCompare title="HPP per unit" rows={r.products.slice(0, 5).map(p => ({ label: p.name, current: Math.round(p.unitCost ?? 0), previous: Math.round(p.previousUnitCost ?? 0) }))}/>

    <section className="panel" aria-labelledby="hpp-products">
      <div className="px-4 pt-4"><h2 id="hpp-products">Per produk</h2><p className="subtitle">HPP rata-rata semua batch, dibanding {previousLabel}. Urut dari margin terendah.</p></div>
      <div className="pnl-list">{r.products.map(p => <div key={p.item} className="pnl-row">
        <span className="pnl-label font-semibold">{p.name}</span><strong className="pnl-value">{p.unitCost === null ? '—' : `${rupiah(Math.round(p.unitCost))} / unit`}</strong>
        <span className="pnl-meta">Harga jual {p.price ? rupiah(p.price) : '—'} · {p.batches} batch · <MarginBadge marginPct={p.marginPct} belowCost={p.belowCost} price={p.price}/> · HPP <ChangeNote current={p.unitCost} previous={p.previousUnitCost} upIsGood={false}/></span>
      </div>)}</div>
    </section>

    <section className="panel" aria-labelledby="hpp-batches">
      <div className="px-4 pt-4"><h2 id="hpp-batches">Batch produksi</h2><p className="subtitle">Ketuk batch untuk melihat rincian biayanya.</p></div>
      <div className="px-2 pb-2"><ShowMore items={r.batches} label="batch" render={b => <BatchRow key={b.order.id} b={b}/>}/></div>
      <button type="button" className="report-link" onClick={() => go('Produksi')}>Ke Produksi<Icon name="chevron" size={16}/></button>
    </section>
  </div>
}
