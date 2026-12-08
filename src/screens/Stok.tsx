import { ItemList, PageHead, Stats } from '../components/lists'
import { Btn, Search } from '../components/ui'
import { useApp } from '../state/AppContext'

export function Stok() {
  const { items, finance, open, query, setQuery, filter, setFilter, matching } = useApp()
  const { low } = finance
  return <><PageHead title="Stok" text="Kelola persediaan dan pergerakan barang bisnis kamu." action={<Btn icon="plus" onClick={() => open('item')}>Tambah Item</Btn>}/><Stats entries={[['Total item', String(items.length)], ['Bahan baku', String(items.filter(i => i.type === 'Bahan Baku').length)], ['Produk jadi', String(items.filter(i => i.type === 'Produk Jadi').length)], ['Barang dagang', String(items.filter(i => i.type === 'Barang Dagang').length)], ['Stok rendah', String(low.length)]]}/><section className="panel"><div className="toolbar"><Search value={query} set={setQuery} placeholder="Cari nama item atau SKU…"/><select aria-label="Jenis dan status stok" value={filter} onChange={e => setFilter(e.target.value)}>{['Semua', 'Stok rendah', 'Bahan Baku', 'Produk Jadi', 'Barang Dagang'].map(x => <option key={x}>{x}</option>)}</select></div><ItemList list={items.filter(i => matching(`${i.name} ${i.id} ${i.category}`) && (filter === 'Semua' || (filter === 'Stok rendah' ? i.qty <= i.min : i.type === filter)))}/></section></>
}
