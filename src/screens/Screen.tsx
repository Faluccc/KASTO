import { reportNames } from '../navigation'
import { Beranda } from './Beranda'
import { Hpp } from './Hpp'
import { Laporan } from './Laporan'
import { Mitra } from './Mitra'
import { Pengaturan } from './Pengaturan'
import { Produksi } from './Produksi'
import { ReportPage } from './reports/ReportPage'
import { Stok } from './Stok'
import { TransaksiList } from './TransaksiList'

/** Pilih layar berdasarkan nama halaman. Nama yang tidak dikenal menampilkan Pengaturan. */
export function Screen({ page }: { page: string }) {
  if (page === 'Beranda') return <Beranda/>
  if (page === 'Transaksi' || page === 'Penjualan' || page === 'Pembelian') return <TransaksiList page={page}/>
  if (page === 'Stok') return <Stok/>
  if (page === 'Produksi') return <Produksi/>
  if (page === 'HPP') return <Hpp page="HPP"/>
  if (page === 'Laporan') return <Laporan/>
  if (reportNames.includes(page)) return <ReportPage page={page}/>
  if (page === 'Mitra') return <Mitra/>
  return <Pengaturan/>
}
