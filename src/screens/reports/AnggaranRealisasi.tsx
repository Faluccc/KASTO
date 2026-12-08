import { rupiah } from '../../data'
import { Icon } from '../../components/Icon'
import { BarCompare, ChangeNote, ReportNote, ShowMore } from '../../components/report'
import { Badge, Btn, Empty } from '../../components/ui'
import type { BudgetReport } from '../../lib/finance'
import { percentText, units } from '../../lib/format'
import { useApp } from '../../state/AppContext'

type Row = BudgetReport['rows'][number]

/** Status anggaran selalu ditulis sebagai teks, bukan hanya warna. */
const status = (r: Row) => r.unbudgeted ? <Badge tone="blue">Tanpa anggaran</Badge> : r.over ? <Badge tone="rose">Lewat {rupiah(-r.diff)}</Badge> : <Badge tone="mint">Sisa {rupiah(r.diff)}</Badge>

/**
 * Laporan Anggaran vs Realisasi. Anggaran diisi per bulan lalu disesuaikan dengan panjang periode.
 * Sumber angka: budgetReport() di src/lib/finance.ts (lewat finance.budgetVsActual); realisasi pengeluaran
 * dari spendingReport(), penjualan dari profitAndLoss(). Drill-down kategori: spendingOfCategory().
 */
export function AnggaranRealisasi() {
  const { finance, open, go } = useApp()
  const r = finance.budgetVsActual
  if (!r.hasBudget) return <section className="panel padded"><Empty title="Anggaran belum diatur." text="Isi target penjualan dan batas pengeluaran per bulan, lalu bandingkan dengan yang terjadi."/><div className="mt-3"><Btn icon="calc" onClick={() => open('budget')}>Atur Anggaran</Btn></div></section>
  const months = Math.round(r.factor * 10) / 10
  return <div className="report-stack">
    <section className="panel padded report-summary">
      <p className="subtitle mt-0">Pengeluaran dibanding anggaran</p>
      <strong className="report-big">{rupiah(r.spending.actual)}</strong>
      <span className="text-caption text-muted">dari anggaran {rupiah(Math.round(r.spending.budget))} ({percentText(r.spending.usedPct)} terpakai)</span>
      <div className={`share-track progress${r.spending.actual > r.spending.budget ? ' over' : ''}`} role="img" aria-label={`${percentText(r.spending.usedPct)} anggaran pengeluaran terpakai`}><span style={{ width: `${Math.min(100, r.spending.usedPct ?? 100)}%` }}/></div>
      <span className="flex flex-wrap items-center gap-x-1 text-caption text-muted">Pengeluaran dibanding periode lalu: <ChangeNote current={r.spending.actual} previous={r.spending.previous} upIsGood={false}/></span>
      <p className="health-sentence">{r.over.length
        ? `${r.over.length} kategori melewati anggaran: ${r.over.map(x => x.category).join(', ')}.`
        : 'Semua kategori yang dianggarkan masih dalam batas.'}
        {r.sales.budget > 0 && ` Penjualan ${rupiah(r.sales.actual)}, ${percentText(r.sales.usedPct)} dari target.`}</p>
      <ReportNote>Anggaran diisi per bulan, lalu disesuaikan dengan panjang periode (periode ini = {units(months)} bulan). Termasuk pembelian stok dan belanja aset, sama seperti Pengeluaran per Kategori.</ReportNote>
      <div className="mt-3"><Btn secondary icon="calc" onClick={() => open('budget')}>Atur Anggaran</Btn></div>
    </section>

    <BarCompare title="Realisasi dibanding anggaran" labels={['Realisasi', 'Anggaran']} rows={[
      ...(r.sales.budget > 0 ? [{ label: 'Penjualan', current: r.sales.actual, previous: Math.round(r.sales.budget) }] : []),
      ...r.rows.filter(x => !x.unbudgeted).slice(0, 5).map(x => ({ label: x.category, current: x.actual, previous: Math.round(x.budget) })),
    ]}/>

    {r.sales.budget > 0 && <section className="panel" aria-labelledby="budget-sales">
      <h2 id="budget-sales" className="px-4 pt-4">Target penjualan</h2>
      <div className="pnl-list"><button type="button" className="pnl-row" onClick={() => go('Laba Rugi')} aria-label={`Penjualan ${rupiah(r.sales.actual)} dari target ${rupiah(Math.round(r.sales.budget))}, ${percentText(r.sales.usedPct)}. Buka Laba Rugi`}>
        <span className="pnl-label font-semibold">Penjualan</span><strong className="pnl-value">{rupiah(r.sales.actual)}</strong>
        <span className="pnl-meta"><span className="share-track" aria-hidden="true"><span style={{ width: `${Math.min(100, r.sales.usedPct ?? 0)}%` }}/></span>
          Target {rupiah(Math.round(r.sales.budget))} · {percentText(r.sales.usedPct)} {r.sales.actual >= r.sales.budget ? <Badge tone="mint">Target tercapai</Badge> : <Badge tone="amber">Kurang {rupiah(Math.round(r.sales.budget - r.sales.actual))}</Badge>}</span>
        <Icon name="chevron" size={16}/>
      </button></div>
    </section>}

    <section className="panel" aria-labelledby="budget-spend">
      <div className="px-4 pt-4"><h2 id="budget-spend">Pengeluaran per kategori</h2><p className="subtitle">Ketuk kategori untuk melihat transaksinya.</p></div>
      <div className="pnl-list"><ShowMore items={r.rows} label="kategori" render={x => <button key={x.category} type="button" className="pnl-row" onClick={() => open('drill', `spend:${x.category}`)} aria-label={`${x.category}: realisasi ${rupiah(x.actual)}, ${x.unbudgeted ? 'tanpa anggaran' : `anggaran ${rupiah(Math.round(x.budget))}, ${x.over ? `lewat ${rupiah(Math.round(-x.diff))}` : `sisa ${rupiah(Math.round(x.diff))}`}`}. Lihat transaksinya`}>
        <span className="pnl-label font-semibold">{x.category}</span><strong className="pnl-value">{rupiah(x.actual)}</strong>
        <span className="pnl-meta">
          {!x.unbudgeted && <span className={`share-track${x.over ? ' over' : ''}`} aria-hidden="true"><span style={{ width: `${Math.min(100, x.usedPct ?? 0)}%` }}/></span>}
          {x.unbudgeted ? 'Belum dianggarkan' : `Anggaran ${rupiah(Math.round(x.budget))} · ${percentText(x.usedPct)}`} {status({ ...x, diff: Math.round(x.diff) })}
        </span>
        <Icon name="chevron" size={16}/>
      </button>}/></div>
    </section>
  </div>
}
