import { rupiah } from '../../data'
import { Icon } from '../../components/Icon'
import { BarCompare, ChangeNote, ReportNote, usePreviousLabel } from '../../components/report'
import type { PnlLine } from '../../lib/finance'
import { percentText as percent, units } from '../../lib/format'
import { useApp } from '../../state/AppContext'

/**
 * Laporan Laba Rugi.
 * Sumber angka: profitAndLossReport() di src/lib/finance.ts (lewat finance.pnlReport): profitAndLoss() untuk
 * periode ini dan periode lalu, compareValues() untuk perubahan, expensesByCategory() untuk rincian beban,
 * marginPct() untuk margin. Drill-down: pnlLineTransactions().
 */
export function LabaRugi() {
  const { finance, open } = useApp()
  const { pnl, previous, categories, grossMarginPct, previousGrossMarginPct, netMarginPct, previousNetMarginPct } = finance.pnlReport
  const previousLabel = usePreviousLabel()
  const showOther = pnl.otherIncome !== 0 || previous.otherIncome !== 0

  /** Satu baris: label, nilai, periode lalu, dan perubahan. Bila `line` ada, baris bisa diketuk untuk melihat transaksinya. */
  const row = (label: string, value: number, prev: number, opts: { line?: PnlLine; upIsGood?: boolean; strong?: boolean; sub?: boolean } = {}) => {
    const content = <>
      <span className="pnl-label">{label}</span>
      <strong className="pnl-value">{rupiah(value)}</strong>
      <span className="pnl-meta">Periode lalu {rupiah(prev)} · <ChangeNote current={value} previous={prev} upIsGood={opts.upIsGood}/></span>
    </>
    const cls = `pnl-row${opts.strong ? ' strong' : ''}${opts.sub ? ' sub' : ''}`
    return opts.line
      ? <button key={label} type="button" className={cls} onClick={() => open('drill', opts.line)} aria-label={`${label} ${rupiah(value)}. Lihat transaksi penyusunnya`}>{content}<Icon name="chevron" size={16}/></button>
      : <div key={label} className={cls}>{content}</div>
  }

  return <div className="report-stack">
    <section className="panel padded report-summary">
      <p className="subtitle mt-0">Laba bersih</p>
      <strong className="report-big">{rupiah(pnl.netProfit)}</strong>
      <ChangeNote current={pnl.netProfit} previous={previous.netProfit}/>
      <div className="summary-pair">
        <div><p className="subtitle mt-0">Margin kotor</p><strong>{percent(grossMarginPct)}</strong><ChangeNote current={grossMarginPct} previous={previousGrossMarginPct} points/></div>
        <div><p className="subtitle mt-0">Margin bersih</p><strong>{percent(netMarginPct)}</strong><ChangeNote current={netMarginPct} previous={previousNetMarginPct} points/></div>
      </div>
      <ReportNote>Laba bersih adalah sisa penjualan setelah dikurangi HPP dan biaya operasional. Margin bersih {percent(netMarginPct)} berarti dari setiap Rp100 penjualan, sekitar Rp{netMarginPct === null ? '—' : units(Math.round(netMarginPct))} menjadi laba.</ReportNote>
    </section>

    <BarCompare title="Dibanding periode lalu" rows={[
      { label: 'Penjualan', current: pnl.salesRevenue, previous: previous.salesRevenue },
      { label: 'Laba kotor', current: pnl.grossProfit, previous: previous.grossProfit },
      { label: 'Beban operasional', current: pnl.operatingExpenses, previous: previous.operatingExpenses },
      { label: 'Laba bersih', current: pnl.netProfit, previous: previous.netProfit },
    ]}/>

    <section className="panel" aria-labelledby="pnl-detail">
      <div className="px-4 pt-4"><h2 id="pnl-detail">Rincian</h2><p className="subtitle">Dibanding {previousLabel}. Ketuk baris untuk melihat transaksinya.</p></div>
      <div className="pnl-list">
        {row('Penjualan', pnl.salesRevenue, previous.salesRevenue, { line: 'salesRevenue' })}
        {row('Harga pokok penjualan (HPP)', pnl.cogs, previous.cogs, { line: 'cogs', upIsGood: false })}
        {row('Laba kotor', pnl.grossProfit, previous.grossProfit, { strong: true })}
        {showOther && row('Pendapatan lain', pnl.otherIncome, previous.otherIncome, { line: 'otherIncome' })}
        {row('Beban operasional', pnl.operatingExpenses, previous.operatingExpenses, { line: 'operatingExpenses', upIsGood: false })}
        {categories.map(c => row(c.category, c.amount, c.previous, { line: `expense:${c.category}`, upIsGood: false, sub: true }))}
        {row('Laba bersih', pnl.netProfit, previous.netProfit, { strong: true })}
      </div>
    </section>
  </div>
}
