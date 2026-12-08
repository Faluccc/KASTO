import { rupiah } from '../data'
import { PageHead, PeriodButton, Stats, TxList } from '../components/lists'
import { Btn, Search } from '../components/ui'
import { paid } from '../lib/finance'
import { sum } from '../lib/format'
import { useApp } from '../state/AppContext'

/** Layar Transaksi, Penjualan, dan Pembelian (satu pola daftar dengan filter). */
export function TransaksiList({ page }: { page: 'Transaksi' | 'Penjualan' | 'Pembelian' }) {
  const { finance, items, open, query, setQuery, filter, setFilter, customerFilter, setCustomerFilter, productFilter, setProductFilter, channelFilter, setChannelFilter, matching } = useApp()
  const { current, sales, payables } = finance
  const list = current.filter(t => (page === 'Transaksi' || t.type === page) && (filter === 'Semua' || (filter === 'Belum lunas' ? paid(t) < t.amount : t.type === filter)) && matching(`${t.title} ${t.id} ${t.party || ''}`) && (!customerFilter || t.party?.toLowerCase().includes(customerFilter.toLowerCase())) && (productFilter === 'Semua' || t.item === productFilter || t.lines?.some(line => line.item === productFilter)) && (channelFilter === 'Semua' || t.channel === channelFilter))
  return <><PageHead title={page} text={page === 'Transaksi' ? 'Lihat dan catat semua pergerakan kas bisnis.' : page === 'Penjualan' ? 'Kelola pesanan dan pembayaran pelanggan.' : 'Catat pembelian barang dari supplier.'} action={<div className="flex flex-wrap gap-2">{page === 'Penjualan' && <Btn secondary icon="cart" onClick={() => open('pos')}>Buka POS</Btn>}<Btn icon="plus" onClick={() => open(page === 'Penjualan' ? 'sale' : page === 'Pembelian' ? 'purchase' : 'cash')}>Tambah {page}</Btn></div>}/>
    {page === 'Penjualan' && <Stats entries={[['Total penjualan', rupiah(sum(sales.map(t => t.amount)))], ['Transaksi penjualan', String(sales.length)], ['Pendapatan diterima', rupiah(sum(sales.map(paid)))], ['Belum dibayar', rupiah(sum(sales.map(t => t.amount - paid(t))))]]}/>}
    {page === 'Pembelian' && <Stats entries={[['Pembelian periode ini', rupiah(sum(current.filter(t => t.type === 'Pembelian').map(t => t.amount)))], ['Tagihan pembelian', rupiah(sum(payables.filter(t => t.type === 'Pembelian').map(t => t.amount - paid(t))))]]}/>}
    <section className="panel"><div className="toolbar"><Search value={query} set={setQuery} placeholder="Cari transaksi…"/><select aria-label="Kategori transaksi" value={filter} onChange={e => setFilter(e.target.value)}>{(page === 'Transaksi' ? ['Semua', 'Pemasukan', 'Pengeluaran', 'Pembelian', 'Penjualan', 'Transfer'] : ['Semua', 'Belum lunas']).map(x => <option key={x}>{x}</option>)}</select><PeriodButton/></div>
    {page === 'Penjualan' && <div className="toolbar pt-0"><input aria-label="Pelanggan" placeholder="Filter pelanggan" value={customerFilter} onChange={e => setCustomerFilter(e.target.value)}/><select aria-label="Produk" value={productFilter} onChange={e => setProductFilter(e.target.value)}><option>Semua</option>{items.filter(i => i.type !== 'Bahan Baku').map(i => <option key={i.id} value={i.id}>{i.name}</option>)}</select><select aria-label="Saluran penjualan" value={channelFilter} onChange={e => setChannelFilter(e.target.value)}>{['Semua', 'Toko', 'Online', 'Reseller'].map(x => <option key={x}>{x}</option>)}</select></div>}<TxList list={list} full/></section></>
}
