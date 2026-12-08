import { rupiah } from '../../data'
import { Icon } from '../../components/Icon'
import { BarCompare, ChangeNote, ReportNote, ShowMore, usePreviousLabel } from '../../components/report'
import { Empty } from '../../components/ui'
import type { SalesDimension, SalesReport } from '../../lib/finance'
import { percentText, units } from '../../lib/format'
import { useApp } from '../../state/AppContext'

type Group = SalesReport['customers'][number]

/**
 * Laporan Penjualan: total, rata-rata, yang sudah diterima, dan rincian per pelanggan, saluran, dan produk.
 * Sumber angka: salesReport() di src/lib/finance.ts (lewat finance.salesSummary); total = pendapatan penjualan
 * Laba Rugi. Drill-down: salesOfKey() per pelanggan/saluran, salesOfProduct() per produk.
 */
export function LaporanPenjualan() {
  const { finance, open } = useApp()
  const r = finance.salesSummary
  const previousLabel = usePreviousLabel()
  if (!r.count && !r.previous.count) return <section className="panel padded"><Empty title="Belum ada penjualan pada periode ini." text="Penjualan yang dicatat akan dirangkum di sini per pelanggan, saluran, dan produk."/></section>

  const groupList = (id: string, title: string, by: SalesDimension, rows: Group[], label: string) => <section className="panel" aria-labelledby={id}>
    <div className="px-4 pt-4"><h2 id={id}>{title}</h2><p className="subtitle">Dibanding {previousLabel}. Ketuk untuk melihat penjualannya.</p></div>
    <div className="pnl-list"><ShowMore items={rows} label={label} render={g => <button key={g.key} type="button" className="pnl-row" onClick={() => open('drill', `sales:${by}:${g.key}`)} aria-label={`${g.key} ${rupiah(g.total)}, ${percentText(g.sharePct)} dari total, ${g.count} transaksi. Lihat penjualannya`}>
      <span className="pnl-label font-semibold">{g.key}</span><strong className="pnl-value">{rupiah(g.total)}</strong>
      <span className="pnl-meta">
        <span className="share-track" aria-hidden="true"><span style={{ width: `${g.sharePct ?? 0}%` }}/></span>
        {percentText(g.sharePct)} · {g.count} transaksi · <ChangeNote current={g.total} previous={g.previous}/>
      </span>
      <Icon name="chevron" size={16}/>
    </button>}/></div>
  </section>

  const top = r.topCustomer
  return <div className="report-stack">
    <section className="panel padded report-summary">
      <p className="subtitle mt-0">Total penjualan</p>
      <strong className="report-big">{rupiah(r.total)}</strong>
      <ChangeNote current={r.total} previous={r.previous.total}/>
      <p className="mt-1 text-caption text-muted">{r.count} transaksi · rata-rata {r.average === null ? '—' : rupiah(Math.round(r.average))} per transaksi</p>
      <p className="health-sentence">{r.count
        ? `${top ? `Pelanggan terbesar ${top.key} (${percentText(top.sharePct)} dari penjualan).` : ''}${r.topProduct ? ` Paling laku: ${r.topProduct.name}, ${units(r.topProduct.qty)} unit.` : ''}${r.unpaid ? ` Masih ada ${rupiah(r.unpaid)} yang belum dibayar.` : ' Semua penjualan sudah dibayar.'}`
        : 'Tidak ada penjualan pada periode ini.'}</p>
      <ReportNote>Total penjualan sama dengan pendapatan penjualan di Laba Rugi. Penjualan yang belum dibayar tetap dihitung; sisanya ada di laporan Piutang.</ReportNote>
    </section>

    <BarCompare title="Penjualan per saluran" rows={r.channels.slice(0, 5).map(c => ({ label: c.key, current: c.total, previous: c.previous }))}/>

    {groupList('sales-customers', 'Per pelanggan', 'customer', r.customers, 'pelanggan')}
    {groupList('sales-channels', 'Per saluran', 'channel', r.channels, 'saluran')}

    <section className="panel" aria-labelledby="sales-products">
      <div className="px-4 pt-4"><h2 id="sales-products">Produk terjual</h2><p className="subtitle">Dalam unit, dibanding {previousLabel}. Ketuk untuk melihat penjualannya.</p></div>
      <div className="pnl-list"><ShowMore items={r.products} label="produk" render={p => <button key={p.item} type="button" className="pnl-row" onClick={() => open('drill', `product:${p.item}`)} aria-label={`${p.name} ${units(p.qty)} unit, periode lalu ${units(p.previousQty)} unit. Lihat penjualannya`}>
        <span className="pnl-label font-semibold">{p.name}</span><strong className="pnl-value">{units(p.qty)} unit</strong>
        <span className="pnl-meta">Periode lalu {units(p.previousQty)} unit · <ChangeNote current={p.qty} previous={p.previousQty}/></span>
        <Icon name="chevron" size={16}/>
      </button>}/></div>
    </section>
  </div>
}
