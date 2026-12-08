import { rupiah, type Transaction } from '../../data'
import { Stats } from '../../components/lists'
import { salesBy, unitsSold } from '../../lib/finance'
import { monthLabel, sum, units } from '../../lib/format'
import { useApp } from '../../state/AppContext'

export function LaporanPenjualan() {
  const { finance, items } = useApp()
  const { sales } = finance
  const dimension = (key: (t: Transaction) => string) => salesBy(sales, key)
  const best = unitsSold(sales)
  return <><Stats entries={[['Pendapatan penjualan', rupiah(sum(sales.map(t => t.amount)))], ['Transaksi', String(sales.length)]]}/><div className="module-grid mb-5">{([['Produk terlaris', [...best.entries()].sort((a,b) => b[1]-a[1]).map(([k,v]) => [items.find(i => i.id === k)?.name || k, `${units(v)} unit`])], ['Per pelanggan', dimension(t => t.party || 'Pelanggan umum').map(([k,v]) => [k, rupiah(v)])], ['Per saluran', dimension(t => t.channel || 'Toko').map(([k,v]) => [k, rupiah(v)])], ['Per tanggal', dimension(t => monthLabel(t.date)).map(([k,v]) => [k, rupiah(v)])]] as [string, string[][]][]).map(([title, rows]) => <section className="panel padded" key={title}><h2>{title}</h2>{rows.length ? rows.slice(0,5).map(([k,v]) => <div key={k} className="detail-row"><span>{k}</span><strong>{v}</strong></div>) : <p className="subtitle">Belum ada data pada periode ini.</p>}</section>)}</div></>
}
