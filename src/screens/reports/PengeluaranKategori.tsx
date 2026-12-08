import { rupiah } from '../../data'
import { Icon } from '../../components/Icon'
import { BarCompare, ChangeNote, ReportNote, usePreviousLabel } from '../../components/report'
import { Empty } from '../../components/ui'
import { percentText } from '../../lib/format'
import { useApp } from '../../state/AppContext'

/**
 * Laporan Pengeluaran per Kategori.
 * Sumber angka: spendingReport() di src/lib/finance.ts (lewat finance.spending), kategori dari spendingCategoryOf().
 * Drill-down: spendingOfCategory().
 */
export function PengeluaranKategori() {
  const { finance, open } = useApp()
  const { rows, total, previousTotal, largest } = finance.spending
  const previousLabel = usePreviousLabel()
  if (!rows.length) return <section className="panel padded"><Empty title="Belum ada pengeluaran pada periode ini." text="Pengeluaran dan pembelian yang dicatat akan dikelompokkan di sini."/></section>
  return <div className="report-stack">
    <section className="panel padded report-summary">
      <p className="subtitle mt-0">Total pengeluaran</p>
      <strong className="report-big">{rupiah(total)}</strong>
      <ChangeNote current={total} previous={previousTotal} upIsGood={false}/>
      {largest && <p className="health-sentence">Terbesar: {largest.category}, {percentText(largest.sharePct)} dari total pengeluaran.</p>}
      <ReportNote>Termasuk pembelian stok dan belanja aset, jadi totalnya lebih besar dari beban operasional di Laba Rugi. Prive dan cicilan pokok pinjaman tidak dihitung.</ReportNote>
    </section>

    <BarCompare title="Pengeluaran terbesar" rows={rows.slice(0, 5).map(r => ({ label: r.category, current: r.amount, previous: r.previous }))}/>

    <section className="panel" aria-labelledby="spend-list">
      <div className="px-4 pt-4"><h2 id="spend-list">Semua kategori</h2><p className="subtitle">Dibanding {previousLabel}. Ketuk kategori untuk melihat transaksinya.</p></div>
      <div className="pnl-list">{rows.map(r => <button key={r.category} type="button" className="pnl-row" onClick={() => open('drill', `spend:${r.category}`)} aria-label={`${r.category} ${rupiah(r.amount)}, ${percentText(r.sharePct)} dari total. Lihat transaksinya`}>
        <span className="pnl-label font-semibold">{r.category}</span>
        <strong className="pnl-value">{rupiah(r.amount)}</strong>
        <span className="pnl-meta">
          <span className="share-track" aria-hidden="true"><span style={{ width: `${r.sharePct ?? 0}%` }}/></span>
          {percentText(r.sharePct)} · {r.count} transaksi · <ChangeNote current={r.amount} previous={r.previous} upIsGood={false}/>
        </span>
        <Icon name="chevron" size={16}/>
      </button>)}</div>
    </section>
  </div>
}
