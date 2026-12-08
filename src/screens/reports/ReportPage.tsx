import { PageHead, PeriodButton, TxList } from '../../components/lists'
import { useApp } from '../../state/AppContext'
import { Icon } from '../../components/Icon'
import { exportableReports } from '../../lib/export'
import { Aging } from './Aging'
import { LaporanHpp } from './LaporanHpp'
import { ArusKas } from './ArusKas'
import { LabaPerProduk } from './LabaPerProduk'
import { PengeluaranKategori } from './PengeluaranKategori'
import { LabaRugi } from './LabaRugi'
import { LaporanPenjualan } from './LaporanPenjualan'
import { Neraca } from './Neraca'
import { Persediaan } from './Persediaan'
import { PerubahanModal } from './PerubahanModal'
import { TitikImpas } from './TitikImpas'
import { AnggaranRealisasi } from './AnggaranRealisasi'
import { RingkasanPajak } from './RingkasanPajak'

/**
 * Satu laporan, sebagai halaman penuh atau ringkas (`embedded`) di halaman Laporan.
 * Sumber angka: computeFinance() di src/lib/finance.ts.
 */
export function ReportPage({ page, embedded = false }: { page: string; embedded?: boolean }) {
  return <ReportBody page={page} embedded={embedded}/>
}

function ReportBody({ page, embedded }: { page: string; embedded: boolean }) {
  const { finance, transactions, open } = useApp()
  const { sales, periodMovements, current } = finance
  const lists = page === 'Laporan Penjualan' ? sales : page === 'Arus Kas' ? transactions.filter(t => periodMovements.some(m => m.id === t.id)) : current
  return <>{!embedded && <PageHead title={page} term={page} text={page === 'Neraca' ? 'Posisi usaha hari ini: apa yang dimiliki, dan dari mana asalnya.' : page === 'Perubahan Modal' ? 'Perubahan modal pemilik pada periode terpilih.' : page === 'Titik Impas' ? 'Berapa penjualan yang dibutuhkan agar tidak rugi.' : page === 'Anggaran vs Realisasi' ? 'Rencana bulanan dibanding yang benar-benar terjadi.' : page === 'Ringkasan Pajak' ? 'Perkiraan PPh final UMKM 0,5% dari omzet.' : page === 'Laporan Penjualan' ? 'Siapa yang membeli, lewat mana, dan produk apa.' : page === 'Laporan HPP' ? 'Biaya produksi per unit dibanding harga jual.' : 'Tinjau ringkasan dan rincian catatan bisnis.'} action={<div className="chip-line"><PeriodButton/>{exportableReports.includes(page) && <button type="button" className="chip" onClick={() => open('export', page)}><Icon name="share" size={16}/>Ekspor & Bagikan</button>}</div>}/>}
    {page === 'Laba Rugi' && <LabaRugi/>}
    {page === 'Arus Kas' && <ArusKas/>}
    {page === 'Laba per Produk' && <LabaPerProduk/>}
    {page === 'Pengeluaran per Kategori' && <PengeluaranKategori/>}
    {page === 'Neraca' && <Neraca/>}
    {page === 'Perubahan Modal' && <PerubahanModal/>}
    {page === 'Titik Impas' && <TitikImpas/>}
    {page === 'Anggaran vs Realisasi' && <AnggaranRealisasi/>}
    {page === 'Ringkasan Pajak' && <RingkasanPajak/>}
    {page === 'Laporan HPP' && <LaporanHpp/>}
    {page === 'Piutang' && <Aging side="receivable"/>}
    {page === 'Utang' && <Aging side="payable"/>}
    {['Laba Rugi', 'Arus Kas', 'Laba per Produk', 'Pengeluaran per Kategori', 'Piutang', 'Utang', 'Neraca', 'Perubahan Modal', 'Titik Impas', 'Anggaran vs Realisasi', 'Ringkasan Pajak', 'Laporan HPP'].includes(page) ? null : page === 'Persediaan' ? <Persediaan/> : <>
      {page === 'Laporan Penjualan' && <LaporanPenjualan/>}
      {embedded ? <details className="panel"><summary className="cursor-pointer rounded-lg px-3 py-3 font-semibold">Rincian transaksi ({lists.length})</summary><TxList list={lists} full/></details> : <section className="panel"><h2 className="px-5 pt-5">Rincian Transaksi</h2><TxList list={lists} full/></section>}</>}
  </>
}
