import { rupiah } from '../../data'
import { periodChange } from '../../lib/finance'
import { units } from '../../lib/format'
import { useApp } from '../../state/AppContext'
import { ReportStats } from './ReportStats'

export function LabaRugi({ embedded }: { embedded: boolean }) {
  const { revenue, cogs, operations, net, previousNet } = useApp().finance
  return <ReportStats embedded={embedded} entries={[['Pendapatan', rupiah(revenue)], ['Harga pokok penjualan', rupiah(cogs)], ['Laba kotor', rupiah(revenue - cogs)], ['Beban operasional', rupiah(operations)], ['Laba bersih', rupiah(net)], ...(!embedded ? [['vs. periode sebelumnya', periodChange(net, previousNet, units)] as [string, string]] : [])]}/>
}
