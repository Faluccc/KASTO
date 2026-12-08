import { rupiah } from '../data'
import { Icon } from '../components/Icon'
import { FilterChips, PageHead, PeriodButton } from '../components/lists'
import { Tile } from '../components/ui'
import { percentText } from '../lib/format'
import { reportIcons, reportInfo } from '../navigation'
import { useApp } from '../state/AppContext'

/**
 * Halaman Laporan: kartu Kesehatan Bisnis, pilihan mode Sederhana/Lengkap, dan daftar laporan yang dibuka satu per satu.
 * Sumber angka kartu: finance.health dari computeFinance() (laba bersih, margin bersih, kas siap pakai, healthSentence()).
 */
export function Laporan() {
  const { go, nav, finance, reportMode, setReportMode } = useApp()
  const { health } = finance
  const reports = nav.reports.filter(name => reportMode === 'Lengkap' || reportInfo[name]?.simple)
  return <><PageHead title="Laporan Keuangan" text="Pilih laporan yang ingin kamu lihat." action={<PeriodButton/>}/>
    <section className="panel padded health" aria-labelledby="health-title">
      <h2 id="health-title">Kesehatan Bisnis</h2>
      <p className="health-sentence">{health.sentence}</p>
      <dl className="health-grid">
        <div><dt>Laba bersih</dt><dd className={health.netProfit < 0 ? 'text-danger' : ''}>{rupiah(health.netProfit)}</dd></div>
        <div><dt>Margin bersih</dt><dd>{percentText(health.netMarginPct)}</dd></div>
        <div><dt>Kas siap pakai</dt><dd className={health.availableCash < 0 ? 'text-danger' : ''}>{health.availableCash < 0 ? `Kurang ${rupiah(-health.availableCash)}` : rupiah(health.availableCash)}</dd></div>
      </dl>
    </section>
    <div className="my-4"><FilterChips label="Tampilan laporan" options={['Sederhana', 'Lengkap']} value={reportMode} set={setReportMode}/>
      <p className="subtitle">{reportMode === 'Sederhana' ? 'Laporan inti untuk dipantau setiap minggu.' : 'Semua laporan, termasuk Neraca.'}</p></div>
    <section className="panel report-list" aria-label="Daftar laporan">
      {reports.map(name => <button key={name} className="record" onClick={() => go(name)}><Tile name={reportIcons[name]} tone="violet"/><span className="record-text"><strong>{name}</strong><small>{reportInfo[name]?.text}</small></span><Icon name="chevron" size={16}/></button>)}
    </section>
  </>
}
