import { rupiah } from '../../data'
import { Icon } from '../../components/Icon'
import { ChangeNote, ReportNote } from '../../components/report'
import { compactRupiah, monthLabel } from '../../lib/format'
import { useApp } from '../../state/AppContext'

type Line = { label: string; value: number; onClick: () => void; hint: string; meta?: string }

function Lines({ title, id, lines, total }: { title: string; id: string; lines: Line[]; total: number }) {
  return <section className="panel" aria-labelledby={id}>
    <h2 id={id} className="px-4 pt-4">{title}</h2>
    <div className="pnl-list">
      {lines.map(l => <button key={l.label} type="button" className="pnl-row" onClick={l.onClick} aria-label={`${l.label} ${rupiah(l.value)}. ${l.hint}`}>
        <span className="pnl-label">{l.label}</span>
        <strong className="pnl-value">{rupiah(l.value)}</strong>
        {l.meta && <span className="pnl-meta">{l.meta}</span>}
        <Icon name="chevron" size={16}/>
      </button>)}
      <div className="pnl-row strong"><span className="pnl-label">Total {title.toLowerCase()}</span><strong className="pnl-value">{rupiah(total)}</strong></div>
    </div>
  </section>
}

/** Dua batang bertumpuk: Aset di atas, Kewajiban + Ekuitas di bawah. Panjangnya sama bila seimbang. */
function BalanceBars({ assets, sources }: { assets: [string, number, string][]; sources: [string, number, string][] }) {
  const max = Math.max(1, ...[assets, sources].map(r => r.reduce((a, [, v]) => a + Math.max(0, v), 0)))
  const bar = (rows: [string, number, string][]) => <span className="stack-bar">{rows.filter(([, v]) => v > 0).map(([label, v, tone]) => <span key={label} className={tone} style={{ width: `${(v / max) * 100}%` }}/>)}</span>
  const legend = (rows: [string, number, string][]) => <ul className="stack-legend">{rows.map(([label, v, tone]) => <li key={label}><i className={tone}/>{label} <strong>{compactRupiah(v)}</strong></li>)}</ul>
  const text = (rows: [string, number, string][]) => rows.map(([label, v]) => `${label} ${rupiah(v)}`).join(', ')
  return <figure className="panel bar-chart">
    <figcaption><h2>Susunan neraca</h2></figcaption>
    <p className="sr-only">Aset terdiri dari {text(assets)}. Sumbernya: {text(sources)}.</p>
    <div aria-hidden="true">
      <p className="bar-label mt-3">Aset (yang dimiliki usaha)</p>{bar(assets)}{legend(assets)}
      <p className="bar-label mt-3">Kewajiban + ekuitas (dari mana asalnya)</p>{bar(sources)}{legend(sources)}
    </div>
  </figure>
}

/**
 * Neraca hari ini: Aset = Kewajiban + Ekuitas.
 * Sumber angka: balanceSheet() di src/lib/finance.ts (lewat finance.balance); modal dari equityAsOf(),
 * pembanding = modal per akhir periode lalu (finance.previousCapital).
 */
export function Neraca() {
  const { finance, go, open } = useApp()
  const { assets, liabilities, equity, asOf } = finance.balance
  const balanced = assets.total === liabilities.total + equity.total
  const assetLines: Line[] = [
    { label: 'Kas', value: assets.cash, onClick: () => go('Arus Kas'), hint: 'Buka Arus Kas' },
    { label: 'Persediaan', value: assets.stock, onClick: () => go('Persediaan'), hint: 'Buka laporan Persediaan', meta: 'Nilai stok saat ini' },
    { label: 'Piutang', value: assets.receivables, onClick: () => go('Piutang'), hint: 'Buka laporan Piutang' },
    { label: 'Aset tetap', value: assets.fixedAssets, onClick: () => open('drill', 'capex'), hint: 'Lihat belanja aset', meta: 'Dari belanja aset, belum disusutkan' },
  ]
  const liabilityLines: Line[] = [
    { label: 'Utang usaha', value: liabilities.payables, onClick: () => go('Utang'), hint: 'Buka laporan Utang' },
    { label: 'Sisa pinjaman', value: liabilities.loans, onClick: () => open('drill', 'fund:loan:now'), hint: 'Lihat transaksi pinjaman' },
  ]
  const equityLines: Line[] = [
    { label: 'Modal pemilik', value: equity.capital, onClick: () => go('Perubahan Modal'), hint: 'Buka Perubahan Modal', meta: 'Saldo kas awal + setoran + laba − prive' },
    ...(equity.stockDifference ? [{ label: 'Selisih catatan stok', value: equity.stockDifference, onClick: () => open('drill', 'stockdiff'), hint: 'Lihat penjelasannya', meta: 'Stok di daftar Stok berbeda dari catatan pembelian' }] : []),
  ]
  return <div className="report-stack">
    <section className="panel padded report-summary">
      <p className="subtitle mt-0">Aset bersih (milik pemilik) per {monthLabel(asOf, true)}</p>
      <strong className="report-big">{rupiah(equity.total)}</strong>
      <span className="flex flex-wrap items-center gap-x-1 text-caption text-muted">Modal pemilik dibanding akhir periode lalu: <ChangeNote current={equity.capital} previous={finance.previousCapital}/></span>
      <p className="balance-check"><Icon name={balanced ? 'check' : 'alert'} size={16}/><span>Aset {rupiah(assets.total)} = Kewajiban {rupiah(liabilities.total)} + Ekuitas {rupiah(equity.total)}. {balanced ? 'Seimbang.' : 'Belum seimbang.'}</span></p>
      <ReportNote>Neraca selalu menunjukkan posisi hari ini, apa pun periode yang dipilih. Ketuk angka untuk melihat asalnya.</ReportNote>
    </section>

    <BalanceBars
      assets={[['Kas', assets.cash, 'tone-1'], ['Persediaan', assets.stock, 'tone-2'], ['Piutang', assets.receivables, 'tone-3'], ['Aset tetap', assets.fixedAssets, 'tone-4']]}
      sources={[['Kewajiban', liabilities.total, 'tone-5'], ['Ekuitas', equity.total, 'tone-6']]}/>

    <Lines title="Aset" id="bs-assets" lines={assetLines} total={assets.total}/>
    <Lines title="Kewajiban" id="bs-liabilities" lines={liabilityLines} total={liabilities.total}/>
    <Lines title="Ekuitas" id="bs-equity" lines={equityLines} total={equity.total}/>
  </div>
}
