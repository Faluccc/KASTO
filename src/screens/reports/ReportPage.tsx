import { rupiah } from '../../data'
import { PageHead, PeriodButton, Stats, TxList } from '../../components/lists'
import { totalOutstandingAsOf } from '../../lib/finance'
import { monthLabel } from '../../lib/format'
import { useApp } from '../../state/AppContext'
import { Hpp } from '../Hpp'
import { ArusKas } from './ArusKas'
import { LabaPerProduk } from './LabaPerProduk'
import { PengeluaranKategori } from './PengeluaranKategori'
import { LabaRugi } from './LabaRugi'
import { LaporanPenjualan } from './LaporanPenjualan'
import { Neraca } from './Neraca'
import { Persediaan } from './Persediaan'

/**
 * Satu laporan, sebagai halaman penuh atau ringkas (`embedded`) di halaman Laporan.
 * Sumber angka: computeFinance() di src/lib/finance.ts.
 */
export function ReportPage({ page, embedded = false }: { page: string; embedded?: boolean }) {
  if (page === 'Laporan HPP') return <Hpp page="Laporan HPP" embedded={embedded}/>
  return <ReportBody page={page} embedded={embedded}/>
}

function ReportBody({ page, embedded }: { page: string; embedded: boolean }) {
  const { finance, transactions, end } = useApp()
  const { receivablesAtEnd, payablesAtEnd, sales, periodMovements, current } = finance
  // Piutang/Utang: semua tagihan yang masih terbuka per akhir periode, dari tanggal transaksi berapa pun.
  const lists = page === 'Piutang' ? receivablesAtEnd : page === 'Utang' ? payablesAtEnd : page === 'Laporan Penjualan' ? sales : page === 'Arus Kas' ? transactions.filter(t => periodMovements.some(m => m.id === t.id)) : current
  return <>{!embedded && <PageHead title={page} term={page} text={page === 'Neraca' ? 'Posisi bisnis saat ini, bukan saldo historis untuk periode terpilih.' : 'Tinjau ringkasan dan rincian catatan bisnis.'} action={<PeriodButton/>}/>}
    {page === 'Laba Rugi' && <LabaRugi/>}
    {page === 'Arus Kas' && <ArusKas/>}
    {page === 'Laba per Produk' && <LabaPerProduk/>}
    {page === 'Pengeluaran per Kategori' && <PengeluaranKategori/>}
    {page === 'Neraca' && <Neraca embedded={embedded}/>}
    {['Laba Rugi', 'Arus Kas', 'Laba per Produk', 'Pengeluaran per Kategori'].includes(page) ? null : page === 'Persediaan' ? <Persediaan/> : <>
      {page === 'Laporan Penjualan' && <LaporanPenjualan/>}
      {['Piutang','Utang'].includes(page) && <Stats entries={[[`Sisa tagihan per ${monthLabel(end, true)}`, rupiah(totalOutstandingAsOf(lists, end))]]}/>}
      {embedded ? page !== 'Neraca' && <details className="panel"><summary className="cursor-pointer rounded-lg px-3 py-3 font-semibold">Rincian transaksi ({lists.length})</summary><TxList list={lists} full/></details> : <section className="panel"><h2 className="px-5 pt-5">Rincian Transaksi</h2><TxList list={lists} full/></section>}</>}
  </>
}
