import { rupiah } from '../../data'
import { Icon } from '../../components/Icon'
import { BarCompare, ChangeNote, ReportNote } from '../../components/report'
import { Empty } from '../../components/ui'
import { monthLabel, percentText } from '../../lib/format'
import { useApp } from '../../state/AppContext'

/**
 * Laporan Titik Impas (BEP): penjualan yang dibutuhkan agar laba bersih = 0.
 * Sumber angka: breakEvenReport()/breakEvenOf() di src/lib/finance.ts (lewat finance.breakEven).
 * Drill-down baris Laba Rugi memakai pnlLineTransactions().
 */
export function TitikImpas() {
  const { finance, go, open } = useApp()
  const { current: b, previous: p } = finance.breakEven
  if (!b.sales) return <section className="panel padded"><Empty title="Belum ada penjualan pada periode ini." text="Titik impas dihitung dari margin penjualan. Catat penjualan untuk melihatnya."/></section>
  if (b.breakEven === null) return <section className="panel padded report-summary">
    <p className="health-sentence mt-0">Titik impas belum bisa dihitung karena HPP sama dengan atau lebih besar dari penjualan. Setiap penjualan belum menyisakan laba kotor.</p>
    <ReportNote>Periksa harga jual dan HPP di laporan Laba per Produk.</ReportNote>
  </section>
  const reached = b.sales >= b.breakEven
  const lines: { label: string; value: string; meta?: string; onClick?: () => void; hint?: string; strong?: boolean }[] = [
    { label: 'Penjualan', value: rupiah(b.sales), onClick: () => open('drill', 'salesRevenue'), hint: 'Lihat transaksinya' },
    { label: 'Rasio margin', value: percentText(b.ratioPct), meta: 'Laba kotor ÷ penjualan: sisa tiap Rp100 penjualan setelah HPP' },
    { label: 'Beban operasional', value: rupiah(b.operatingExpenses), onClick: () => open('drill', 'operatingExpenses'), hint: 'Lihat transaksinya', meta: 'Dianggap biaya tetap' },
    ...(b.otherIncome ? [{ label: 'Pendapatan lain', value: `− ${rupiah(b.otherIncome)}`, onClick: () => open('drill', 'otherIncome'), hint: 'Lihat transaksinya', meta: 'Ikut menutup beban' }] : []),
    { label: 'Biaya yang harus ditutup', value: rupiah(b.fixedCosts) },
    { label: 'Penjualan titik impas', value: rupiah(b.breakEven), meta: `Biaya ÷ rasio margin · sekitar ${rupiah(Math.round(b.dailyBreakEven!))} per hari`, strong: true },
  ]
  return <div className="report-stack">
    <section className="panel padded report-summary">
      <p className="subtitle mt-0">Penjualan titik impas periode ini</p>
      <strong className="report-big">{rupiah(b.breakEven)}</strong>
      <ChangeNote current={b.breakEven} previous={p.breakEven} upIsGood={false}/>
      <p className="health-sentence">{reached
        ? `Penjualan ${rupiah(b.sales)} sudah melewati titik impas${b.reachedOn ? ` sejak ${monthLabel(b.reachedOn, true)}` : ''}. Batas aman ${rupiah(b.safety!)} (${percentText(b.safetyPct)} dari penjualan).`
        : `Butuh penjualan ${rupiah(b.breakEven - b.sales)} lagi untuk mencapai titik impas. Saat ini baru ${percentText(b.progressPct)}.`}</p>
      <div className="share-track progress" role="img" aria-label={`Tercapai ${percentText(b.progressPct)} dari titik impas`}><span style={{ width: `${Math.min(100, b.progressPct ?? 0)}%` }}/></div>
      <ReportNote>Titik impas = penjualan yang menutup semua beban operasional, sehingga laba bersih nol. Semua beban operasional dianggap tetap, dan rasio margin memakai penjualan periode ini.</ReportNote>
    </section>

    <BarCompare title="Penjualan dibanding titik impas" rows={[
      { label: 'Penjualan', current: b.sales, previous: p.sales },
      { label: 'Titik impas', current: b.breakEven, previous: p.breakEven ?? 0 },
    ]}/>

    <section className="panel" aria-labelledby="bep-lines">
      <h2 id="bep-lines" className="px-4 pt-4">Cara menghitung</h2>
      <div className="pnl-list">{lines.map(l => l.onClick
        ? <button key={l.label} type="button" className="pnl-row" onClick={l.onClick} aria-label={`${l.label} ${l.value}. ${l.hint}`}>
            <span className="pnl-label">{l.label}</span><strong className="pnl-value">{l.value}</strong>{l.meta && <span className="pnl-meta">{l.meta}</span>}<Icon name="chevron" size={16}/>
          </button>
        : <div key={l.label} className={`pnl-row${l.strong ? ' strong' : ''}`}><span className="pnl-label">{l.label}</span><strong className="pnl-value">{l.value}</strong>{l.meta && <span className="pnl-meta">{l.meta}</span>}</div>)}
        <button type="button" className="report-link" onClick={() => go('Laba per Produk')}>Naikkan margin: lihat Laba per Produk<Icon name="chevron" size={16}/></button>
      </div>
    </section>
  </div>
}
