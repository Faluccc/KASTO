import { rupiah } from '../../data'
import { Icon } from '../../components/Icon'
import { BarCompare, ChangeNote, ReportNote, usePreviousLabel } from '../../components/report'
import { Badge, Empty } from '../../components/ui'
import { NO_PRODUCT } from '../../lib/finance'
import { percentText, units } from '../../lib/format'
import { useApp } from '../../state/AppContext'

/**
 * Laporan Laba per Produk.
 * Sumber angka: productProfitReport() di src/lib/finance.ts (lewat finance.productProfit), yang membagi setiap
 * penjualan per produk dengan saleShares(). Drill-down: salesOfProduct().
 */
export function LabaPerProduk() {
  const { finance, open } = useApp()
  const { rows, totalProfit, top, topSharePct, losing } = finance.productProfit
  const previousLabel = usePreviousLabel()
  if (!rows.length) return <section className="panel padded"><Empty title="Belum ada penjualan pada periode ini." text="Laba per produk muncul setelah ada penjualan."/></section>
  return <div className="report-stack">
    <section className="panel padded report-summary">
      <p className="subtitle mt-0">Laba kotor dari semua produk</p>
      <strong className={`report-big ${totalProfit < 0 ? 'text-danger' : ''}`}>{rupiah(totalProfit)}</strong>
      {top && <p className="health-sentence">{top.name} paling menguntungkan{topSharePct !== null ? `, menyumbang ${percentText(topSharePct)} laba kotor` : ''}.</p>}
      {losing.length > 0 && <p className="formula mt-2 text-danger"><Icon name="alert" size={15}/>{losing.length} produk dijual rugi: {losing.map(r => r.name).join(', ')}.</p>}
      <ReportNote>Laba di sini adalah penjualan dikurangi HPP (laba kotor), belum dikurangi biaya operasional seperti listrik atau gaji. Margin kecil berarti harga jual terlalu dekat dengan biaya pokoknya.</ReportNote>
    </section>

    <BarCompare title="Laba per produk" rows={rows.slice(0, 5).map(r => ({ label: r.name, current: r.profit, previous: r.previousProfit }))}/>

    <section className="panel" aria-labelledby="product-list">
      <div className="px-4 pt-4"><h2 id="product-list">Semua produk</h2><p className="subtitle">Urut dari laba terbesar. Dibanding {previousLabel}. Ketuk produk untuk melihat penjualannya.</p></div>
      <div className="pnl-list">{rows.map((r, i) => <button key={r.item} type="button" className="pnl-row" onClick={() => open('drill', `product:${r.item}`)} aria-label={`${i + 1}. ${r.name}, laba ${rupiah(r.profit)}. Lihat penjualannya`}>
        <span className="pnl-label font-semibold">{i + 1}. {r.name}</span>
        <strong className={`pnl-value ${r.profit < 0 ? 'text-danger' : ''}`}>{rupiah(r.profit)}</strong>
        <span className="pnl-meta">
          {r.item === NO_PRODUCT ? 'Penjualan lama tanpa nama produk' : `${units(r.qty)} terjual`} · Penjualan {rupiah(r.revenue)} · HPP {rupiah(r.cogs)} · Margin {percentText(r.marginPct)}
          {r.profit < 0 && <Badge tone="rose">Rugi</Badge>}
          <span className="basis-full"><ChangeNote current={r.profit} previous={r.previousProfit}/></span>
        </span>
        <Icon name="chevron" size={16}/>
      </button>)}</div>
    </section>
  </div>
}
