import { Icon } from '../components/Icon'
import { PageHead, PeriodButton, Term } from '../components/lists'
import { Tile } from '../components/ui'
import { reportIcons } from '../navigation'
import { useApp } from '../state/AppContext'
import { ReportPage } from './reports/ReportPage'

/** Halaman indeks Laporan: pilihan laporan + semua laporan dalam mode ringkas (embedded). */
export function Laporan() {
  const { go, nav } = useApp()
  return <><PageHead title="Laporan Keuangan" text="Lihat semua laporan dalam satu halaman, atau buka laporan yang ingin kamu fokuskan." action={<PeriodButton/>}/>
    <details className="panel mb-5 px-3">
      <summary className="cursor-pointer rounded-lg py-3 font-semibold text-primary-text">Pilih satu laporan</summary>
      <div className="report-grid pb-3">{nav.reports.map((name, i) => <button key={name} className="panel report-tile" onClick={() => go(name)}><Tile name={reportIcons[name]} tone={i % 2 ? 'mint' : 'violet'}/><strong>{name.replace('Laporan ', '')}</strong></button>)}</div>
    </details>
    <div className="grid gap-6">{nav.reports.map((name, i) => <section key={name} aria-labelledby={`report-${i}`}>
      <div className="mb-2 flex items-center gap-2"><Tile name={reportIcons[name]} tone={i % 2 ? 'mint' : 'violet'}/><h2 className="flex min-w-0 flex-1 items-center gap-1" id={`report-${i}`}>{name.replace('Laporan ', '')}<Term name={name}/></h2><button className="text-link" aria-label={`Buka laporan ${name.replace('Laporan ', '')}`} onClick={() => go(name)}>Buka <Icon name="chevron" size={16}/></button></div>
      {name === 'Neraca' && <p className="subtitle mb-2">Posisi bisnis saat ini, bukan saldo historis untuk periode terpilih.</p>}
      {name === 'Persediaan' && <p className="subtitle mb-2">Stok saat ini; riwayat pergerakan mengikuti periode terpilih.</p>}
      <ReportPage page={name} embedded/>
    </section>)}</div>
  </>
}
