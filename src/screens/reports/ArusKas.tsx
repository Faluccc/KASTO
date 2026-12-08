import { rupiah } from '../../data'
import { Trend } from '../../charts/Trend'
import { Tile } from '../../components/ui'
import { useApp } from '../../state/AppContext'
import { ReportStats } from './ReportStats'

export function ArusKas({ embedded }: { embedded: boolean }) {
  const { finance, start, end } = useApp()
  const { priorCash, income, expenses, operatingCash, capex, fcf, periodMovements } = finance
  return <><ReportStats embedded={embedded} entries={[['Saldo awal', rupiah(priorCash)], ['Kas masuk', rupiah(income)], ['Kas keluar', rupiah(expenses)], ['Saldo akhir', rupiah(priorCash + income - expenses)]]}/>
    <section className="panel padded mb-3"><div className="flex items-center gap-3"><Tile name="trend" tone="mint"/><div className="min-w-0 flex-1"><h2>Arus Kas Bebas (FCF)</h2><p className="subtitle">Kas dari operasi setelah belanja aset.</p></div></div><dl className="mt-3">
      {[['Arus kas operasi bersih', operatingCash], ['Belanja aset', -capex], ['Arus kas bebas', fcf]].map(([label, value], i) => <div className="detail-row last:border-b-0" key={label}><dt className={i === 2 ? 'font-bold' : 'text-muted'}>{label}</dt><dd className={`text-right font-bold tabular-nums ${i === 2 ? fcf < 0 ? 'text-[#a12446]' : 'text-positive' : ''}`}>{rupiah(Number(value))}</dd></div>)}
    </dl></section><div className="mb-3"><Trend list={periodMovements} start={start} end={end}/></div></>
}
