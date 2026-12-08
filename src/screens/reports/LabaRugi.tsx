import { rupiah } from '../../data'
import { periodChange } from '../../lib/finance'
import { units } from '../../lib/format'
import { useApp } from '../../state/AppContext'
import { ReportStats } from './ReportStats'

/** Sumber angka: profitAndLoss() di src/lib/finance.ts (lewat finance.pnl). */
export function LabaRugi({ embedded }: { embedded: boolean }) {
  const { pnl, previousPnl } = useApp().finance
  return <ReportStats embedded={embedded} entries={[
    ['Pendapatan', rupiah(pnl.salesRevenue)],
    ['Harga pokok penjualan', rupiah(pnl.cogs)],
    ['Laba kotor', rupiah(pnl.grossProfit)],
    // Baris ini hanya muncul bila ada Pemasukan non-penjualan, agar rincian tetap menjumlah ke laba bersih.
    ...(pnl.otherIncome ? [['Pendapatan lain', rupiah(pnl.otherIncome)] as [string, string]] : []),
    ['Beban operasional', rupiah(pnl.operatingExpenses)],
    ['Laba bersih', rupiah(pnl.netProfit)],
    ...(!embedded ? [['vs. periode sebelumnya', periodChange(pnl.netProfit, previousPnl.netProfit, units)] as [string, string]] : []),
  ]}/>
}
