import { rupiah } from '../../data'
import { useApp } from '../../state/AppContext'
import { ReportStats } from './ReportStats'

/** Sumber angka: computeFinance() di src/lib/finance.ts (receivableTotal, payableTotal, fixedAssets, netAssets). */
export function Neraca({ embedded }: { embedded: boolean }) {
  const { cash, stockValue, receivableTotal, payableTotal, fixedAssets, netAssets } = useApp().finance
  return <ReportStats embedded={embedded} entries={[
    ['Saldo kas saat ini', rupiah(cash)],
    ['Nilai persediaan', rupiah(stockValue)],
    ['Piutang usaha', rupiah(receivableTotal)],
    // Baris ini hanya muncul bila ada belanja aset; nilainya ikut dihitung di aset bersih.
    ...(fixedAssets ? [['Aset tetap (belanja aset)', rupiah(fixedAssets)] as [string, string]] : []),
    ['Utang usaha', rupiah(payableTotal)],
    ['Aset bersih tercatat', rupiah(netAssets)],
  ]}/>
}
