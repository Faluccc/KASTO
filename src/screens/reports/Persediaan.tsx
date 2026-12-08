import { rupiah } from '../../data'
import { ItemList, Stats } from '../../components/lists'
import { monthLabel, units } from '../../lib/format'
import { useApp } from '../../state/AppContext'

export function Persediaan() {
  const { items, finance, start, end } = useApp()
  const { stockValue, low } = finance
  return <><Stats entries={[['Item aktif', String(items.length)], ['Nilai persediaan', rupiah(stockValue)], ['Stok rendah', String(low.length)]]}/><section className="panel"><ItemList list={items}/></section><section className="panel padded mt-5"><h2>Pergerakan stok</h2>{items.flatMap(i => i.moves.map(m => ({ ...m, name: i.name, unit: i.unit }))).filter(m => m.date >= start && m.date <= end).sort((a, b) => b.date.localeCompare(a.date)).map((m, i) => <div className="detail-row" key={i}><span>{m.name} · {m.note} · {monthLabel(m.date)}</span><strong>{m.delta >= 0 ? '+' : ''}{units(m.delta)} {m.unit}</strong></div>)}</section></>
}
