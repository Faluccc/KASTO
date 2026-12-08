import { rupiah } from '../../data'
import { Icon } from '../../components/Icon'
import { BarCompare, ChangeNote, ReportNote } from '../../components/report'
import { monthLabel } from '../../lib/format'
import { useApp } from '../../state/AppContext'

/**
 * Laporan Perubahan Modal: modal awal periode + setoran modal + laba bersih − prive = modal akhir periode.
 * Sumber angka: capitalChangeReport() di src/lib/finance.ts (lewat finance.capitalChange),
 * pembanding = finance.previousCapitalChange. Laba bersih sama dengan Laba Rugi periode yang sama.
 */
export function PerubahanModal() {
  const { finance, start, end, go, open } = useApp()
  const c = finance.capitalChange, p = finance.previousCapitalChange
  const change = c.ending - c.beginning
  const rows: { label: string; sign: string; value: number; onClick?: () => void; hint?: string; meta?: string }[] = [
    { label: `Modal awal (${monthLabel(start, true)})`, sign: '', value: c.beginning, meta: 'Saldo kas awal + setoran + laba − prive sebelum periode ini' },
    { label: 'Setoran modal', sign: '+', value: c.contributions, onClick: () => open('drill', 'fund:equity:period'), hint: 'Lihat transaksinya' },
    { label: 'Laba bersih', sign: c.profit < 0 ? '−' : '+', value: Math.abs(c.profit), onClick: () => go('Laba Rugi'), hint: 'Buka Laba Rugi', meta: c.profit < 0 ? 'Rugi mengurangi modal' : undefined },
    { label: 'Prive', sign: '−', value: c.drawings, onClick: () => open('drill', 'fund:drawing:period'), hint: 'Lihat transaksinya', meta: 'Uang usaha yang diambil untuk pribadi' },
  ]
  return <div className="report-stack">
    <section className="panel padded report-summary">
      <p className="subtitle mt-0">Modal akhir per {monthLabel(end, true)}</p>
      <strong className="report-big">{rupiah(c.ending)}</strong>
      <ChangeNote current={c.ending} previous={p.ending}/>
      <p className="health-sentence">{change === 0 ? 'Modal tidak berubah pada periode ini.' : `Modal ${change > 0 ? 'bertambah' : 'berkurang'} ${rupiah(Math.abs(change))} pada periode ini.`}</p>
      <ReportNote>Modal bertambah dari laba dan setoran, berkurang karena rugi dan prive. Modal awal usaha diambil dari Saldo kas awal di Pengaturan.</ReportNote>
    </section>

    <BarCompare title="Yang mengubah modal" rows={[
      { label: 'Setoran modal', current: c.contributions, previous: p.contributions },
      { label: 'Laba bersih', current: c.profit, previous: p.profit },
      { label: 'Prive', current: c.drawings, previous: p.drawings },
    ]}/>

    <section className="panel" aria-labelledby="capital-lines">
      <h2 id="capital-lines" className="px-4 pt-4">Rincian</h2>
      <div className="pnl-list">
        {rows.map(r => r.onClick
          ? <button key={r.label} type="button" className="pnl-row" onClick={r.onClick} aria-label={`${r.label} ${r.sign === '−' ? 'dikurangi' : 'ditambah'} ${rupiah(r.value)}. ${r.hint}`}>
              <span className="pnl-label">{r.sign} {r.label}</span><strong className="pnl-value">{rupiah(r.value)}</strong>
              {r.meta && <span className="pnl-meta">{r.meta}</span>}<Icon name="chevron" size={16}/>
            </button>
          : <div key={r.label} className="pnl-row"><span className="pnl-label">{r.label}</span><strong className="pnl-value">{rupiah(r.value)}</strong>{r.meta && <span className="pnl-meta">{r.meta}</span>}</div>)}
        <button type="button" className="pnl-row strong" onClick={() => go('Neraca')} aria-label={`Modal akhir ${rupiah(c.ending)}. Buka Neraca`}>
          <span className="pnl-label">= Modal akhir</span><strong className="pnl-value">{rupiah(c.ending)}</strong>
          <span className="pnl-meta">Masuk ke Ekuitas di Neraca</span><Icon name="chevron" size={16}/>
        </button>
      </div>
    </section>
  </div>
}
