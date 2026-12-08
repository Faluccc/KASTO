import { rupiah } from '../../data'
import { Icon } from '../../components/Icon'
import { BarCompare, ChangeNote, ReportNote, ShowMore, usePreviousLabel } from '../../components/report'
import { Badge, Empty } from '../../components/ui'
import { SLOW_DAYS, type InventoryReport } from '../../lib/finance'
import { monthLabel, units } from '../../lib/format'
import { useApp } from '../../state/AppContext'

type Row = InventoryReport['rows'][number]
const oneDecimal = (n: number) => units(Math.round(n * 10) / 10)
const days = (n: number) => `${units(Math.round(n))} hari`

/** Keterangan gerak satu item; selalu berupa teks, bukan hanya warna. */
function moveText(r: Row) {
  if (!r.item.qty) return 'Stok habis'
  if (r.daysCover === null) return r.lastOut ? `Tidak keluar periode ini · terakhir keluar ${monthLabel(r.lastOut, true)}` : 'Belum pernah keluar'
  return `Keluar ${units(r.out)} ${r.item.unit} · cukup ±${days(r.daysCover)}`
}

function ItemRow({ r }: { r: Row }) {
  const { open } = useApp()
  return <button type="button" className="pnl-row" onClick={() => open('item-detail', r.item.id)} aria-label={`${r.item.name}: ${units(r.item.qty)} ${r.item.unit}, nilai ${rupiah(r.value)}. ${moveText(r)}.${r.slow ? ' Bergerak lambat.' : ''}${r.low ? ' Stok rendah.' : ''} Lihat detail item`}>
    <span className="pnl-label font-semibold">{r.item.name}</span>
    <strong className="pnl-value">{rupiah(r.value)}</strong>
    <span className="pnl-meta">{units(r.item.qty)} {r.item.unit} · {moveText(r)}{r.slow && <Badge tone="amber">Lambat</Badge>}{r.low && <Badge tone="rose">Stok rendah</Badge>}</span>
    <Icon name="chevron" size={16}/>
  </button>
}

/**
 * Laporan Persediaan: nilai stok, perputaran, perkiraan hari stok habis, dan stok lambat.
 * Sumber angka: inventoryReport() di src/lib/finance.ts (lewat finance.inventory), riwayat dari stockMovesIn() (finance.stockMoves).
 * Daftar dibatasi 5 baris dengan "Lihat semua".
 */
export function Persediaan() {
  const { finance } = useApp()
  const inv = finance.inventory
  const previousLabel = usePreviousLabel()
  if (!inv.rows.length) return <section className="panel padded"><Empty title="Belum ada item stok." text="Tambah item di menu Stok untuk melihat nilai dan perputarannya di sini."/></section>
  const low = inv.rows.filter(r => r.low)
  return <div className="report-stack">
    <section className="panel padded report-summary">
      <p className="subtitle mt-0">Nilai persediaan saat ini</p>
      <strong className="report-big">{rupiah(inv.stockValue)}</strong>
      {inv.turnover !== null && <span className="flex flex-wrap items-center gap-x-1 text-caption text-muted">Perputaran {oneDecimal(inv.turnover)} kali: <ChangeNote current={inv.turnover} previous={inv.previousTurnover}/></span>}
      <p className="health-sentence">{inv.daysCover === null
        ? 'Belum ada stok yang keluar pada periode ini.'
        : `Dengan laju keluar periode ini, stok saat ini cukup untuk sekitar ${days(inv.daysCover)}.`}
        {inv.slow.length ? ` ${inv.slow.length} item bergerak lambat, senilai ${rupiah(inv.slowValue)}.` : ' Tidak ada stok yang bergerak lambat.'}</p>
      <ReportNote>Perputaran = nilai stok keluar ÷ rata-rata nilai stok. Makin tinggi, makin cepat stok berubah jadi penjualan. Nilai memakai biaya per satuan saat ini.</ReportNote>
    </section>

    <BarCompare title="Nilai stok keluar per jenis" rows={inv.types.map(t => ({ label: t.type, current: t.outValue, previous: t.previousOutValue }))}/>

    <section className="panel" aria-labelledby="inv-slow">
      <div className="px-4 pt-4"><h2 id="inv-slow">Stok lambat</h2><p className="subtitle">Tidak keluar pada periode ini, atau baru habis lebih dari {SLOW_DAYS} hari lagi. Pertimbangkan promo atau kurangi pembelian.</p></div>
      <div className="pnl-list">{inv.slow.length ? <ShowMore items={inv.slow} label="stok lambat" render={r => <ItemRow key={r.item.id} r={r}/>}/> : <p className="py-3 text-body text-muted">Semua stok bergerak normal.</p>}</div>
    </section>

    {low.length > 0 && <section className="panel" aria-labelledby="inv-low">
      <div className="px-4 pt-4"><h2 id="inv-low">Stok rendah</h2><p className="subtitle">Sudah di bawah batas minimum. Saatnya beli atau produksi lagi.</p></div>
      <div className="pnl-list"><ShowMore items={low} label="stok rendah" render={r => <ItemRow key={r.item.id} r={r}/>}/></div>
    </section>}

    <section className="panel" aria-labelledby="inv-all">
      <div className="px-4 pt-4"><h2 id="inv-all">Semua item</h2><p className="subtitle">Urut dari nilai stok terbesar. Ketuk untuk melihat detail item.</p></div>
      <div className="pnl-list"><ShowMore items={inv.rows} label="item" render={r => <ItemRow key={r.item.id} r={r}/>}/></div>
    </section>

    <section className="panel" aria-labelledby="inv-moves">
      <div className="px-4 pt-4"><h2 id="inv-moves">Pergerakan stok</h2><p className="subtitle">Pada periode ini, terbaru di atas. Pembanding grafik: {previousLabel}.</p></div>
      <div className="pnl-list">{finance.stockMoves.length ? <ShowMore items={finance.stockMoves} label="pergerakan" render={(m, n) => <div key={n} className="pnl-row">
        <span className="pnl-label">{m.item.name}</span>
        <strong className={`pnl-value ${m.delta >= 0 ? 'text-success' : ''}`}>{m.delta >= 0 ? '+' : '−'}{units(Math.abs(m.delta))} {m.item.unit}</strong>
        <span className="pnl-meta">{m.delta >= 0 ? 'Masuk' : 'Keluar'} · {m.note} · {monthLabel(m.date)}</span>
      </div>}/> : <p className="py-3 text-body text-muted">Belum ada pergerakan stok pada periode ini.</p>}</div>
    </section>
  </div>
}
