import { FilterChips, ItemList, PageHead, Stats } from '../components/lists'
import { Btn, Search } from '../components/ui'
import { useApp } from '../state/AppContext'

export function Stok() {
  const { items, finance, open, query, setQuery, filter, setFilter, matching } = useApp()
  const { low } = finance
  return <><PageHead title="Stok" text="Kelola persediaan dan pergerakan barang bisnis kamu." action={<div className="flex flex-wrap gap-2"><Btn icon="plus" onClick={() => open('stock-in')}>Tambah Stok</Btn><Btn secondary onClick={() => open('stock-out')}>Stok Keluar</Btn></div>}/><Stats entries={[['Total item', String(items.length)], ['Bahan baku', String(items.filter(i => i.type === 'Bahan Baku').length)], ['Produk jadi', String(items.filter(i => i.type === 'Produk Jadi').length)], ['Barang dagang', String(items.filter(i => i.type === 'Barang Dagang').length)], ['Stok rendah', String(low.length)]]}/><section className="panel"><div className="toolbar"><Search value={query} set={setQuery} placeholder="Cari nama item atau SKU…"/><FilterChips label="Jenis dan status stok" options={['Semua', 'Stok rendah', 'Bahan Baku', 'Produk Jadi', 'Barang Dagang']} value={filter} set={setFilter}/></div><ItemList list={items.filter(i => matching(`${i.name} ${i.id} ${i.category}`) && (filter === 'Semua' || (filter === 'Stok rendah' ? i.qty <= i.min : i.type === filter)))}/></section></>
}
