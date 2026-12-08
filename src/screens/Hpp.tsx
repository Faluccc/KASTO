import { PageHead } from '../components/lists'
import { Btn, Empty } from '../components/ui'
import { hppBatches } from '../lib/finance'
import { useApp } from '../state/AppContext'
import { BatchRow } from './reports/LaporanHpp'

/**
 * Layar HPP: semua batch produksi yang sudah selesai. Laporan HPP per periode ada di reports/LaporanHpp.tsx.
 * Sumber angka: hppBatches()/hppBatch() di src/lib/finance.ts.
 */
export function Hpp() {
  const { orders, items, go } = useApp()
  const batches = hppBatches(orders, items)
  return <><PageHead title="Harga Pokok Produksi" term="HPP" text="Bandingkan biaya produksi per unit dengan harga jual."/>
    <section className="panel padded">
      {!batches.length ? <Empty title="Belum ada hasil produksi." text="Selesaikan satu batch produksi untuk melihat HPP aktual."/> : batches.map(b => <BatchRow key={b.order.id} b={b}/>)}
      <div className="mt-3 grid gap-2"><Btn secondary icon="chart" onClick={() => go('Laporan HPP')}>Lihat Laporan HPP</Btn><Btn secondary icon="factory" onClick={() => go('Produksi')}>Ke Produksi</Btn></div>
    </section></>
}
