import { rupiah } from '../data'
import { FilterButton, FilterChips, PageHead, PeriodButton, Stats, TxList } from '../components/lists'
import { Btn, Search } from '../components/ui'
import { paid } from '../lib/finance'
import { sum } from '../lib/format'
import { useApp } from '../state/AppContext'

/** Layar Transaksi, Penjualan, dan Pembelian (satu pola daftar dengan chip filter dan lembar Filter). */
export function TransaksiList({ page }: { page: 'Transaksi' | 'Penjualan' | 'Pembelian' }) {
  const { finance, open, query, setQuery, filter, setFilter, customerFilter, productFilter, channelFilter, matching } = useApp()
  const { current, sales, payables } = finance
  const list = current.filter(t => (page === 'Transaksi' || t.type === page) && (filter === 'Semua' || (filter === 'Belum lunas' ? paid(t) < t.amount : t.type === filter)) && matching(`${t.title} ${t.id} ${t.party || ''}`) && (!customerFilter || t.party?.toLowerCase().includes(customerFilter.toLowerCase())) && (productFilter === 'Semua' || t.item === productFilter || t.lines?.some(line => line.item === productFilter)) && (channelFilter === 'Semua' || t.channel === channelFilter))
  const extraFilters = [customerFilter !== '', productFilter !== 'Semua', channelFilter !== 'Semua'].filter(Boolean).length
  return <><PageHead title={page} text={page === 'Transaksi' ? 'Lihat dan catat semua pergerakan kas bisnis.' : page === 'Penjualan' ? 'Kelola pesanan dan pembayaran pelanggan.' : 'Catat pembelian barang dari supplier.'} action={<div className="flex flex-wrap gap-2">{page === 'Penjualan' && <Btn secondary icon="cart" onClick={() => open('pos')}>Buka POS</Btn>}<Btn icon="plus" onClick={() => open(page === 'Penjualan' ? 'sale' : page === 'Pembelian' ? 'purchase' : 'cash')}>Catat {page}</Btn></div>}/>
    {page === 'Penjualan' && <Stats entries={[['Total penjualan', rupiah(sum(sales.map(t => t.amount)))], ['Transaksi penjualan', String(sales.length)], ['Pendapatan diterima', rupiah(sum(sales.map(paid)))], ['Belum dibayar', rupiah(sum(sales.map(t => t.amount - paid(t))))]]}/>}
    {page === 'Pembelian' && <Stats entries={[['Pembelian periode ini', rupiah(sum(current.filter(t => t.type === 'Pembelian').map(t => t.amount)))], ['Tagihan pembelian', rupiah(sum(payables.filter(t => t.type === 'Pembelian').map(t => t.amount - paid(t))))]]}/>}
    <section className="panel">
      <div className="toolbar">
        <Search value={query} set={setQuery} placeholder="Cari transaksi…"/>
        <FilterChips label="Kategori transaksi" options={page === 'Transaksi' ? ['Semua', 'Pemasukan', 'Pengeluaran', 'Penjualan', 'Pembelian', 'Transfer', 'Belum lunas'] : ['Semua', 'Belum lunas']} value={filter} set={setFilter}/>
        <div className="chip-line"><PeriodButton/>{page === 'Penjualan' && <FilterButton kind="sale-filter" active={extraFilters}/>}</div>
      </div>
      <TxList list={list} full/>
    </section></>
}
