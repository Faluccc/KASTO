import { rupiah } from '../../data'
import { paid } from '../../lib/finance'
import { sum } from '../../lib/format'
import { useApp } from '../../state/AppContext'
import { ReportStats } from './ReportStats'

export function Neraca({ embedded }: { embedded: boolean }) {
  const { cash, stockValue, receivables, payables } = useApp().finance
  return <ReportStats embedded={embedded} entries={[['Saldo kas saat ini', rupiah(cash)], ['Nilai persediaan', rupiah(stockValue)], ['Piutang usaha', rupiah(sum(receivables.map(t => t.amount - paid(t))))], ['Utang usaha', rupiah(sum(payables.map(t => t.amount - paid(t))))], ['Aset bersih tercatat', rupiah(cash + stockValue + sum(receivables.map(t => t.amount - paid(t))) - sum(payables.map(t => t.amount - paid(t))))]]}/>
}
