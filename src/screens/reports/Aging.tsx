import { rupiah } from '../../data'
import { Icon } from '../../components/Icon'
import { BarCompare, ChangeNote, ReportNote } from '../../components/report'
import { Badge, Empty, Tile } from '../../components/ui'
import type { AgingReport } from '../../lib/finance'
import { monthLabel, percentText } from '../../lib/format'
import { txIcon } from '../../navigation'
import { useApp } from '../../state/AppContext'

type Side = 'receivable' | 'payable'
type AgingRow = AgingReport['items'][number]

/** Teks umur tagihan; selalu berupa kata, bukan hanya warna. */
export function ageText(i: Pick<AgingRow, 'days'>) {
  if (i.days > 0) return `Lewat ${i.days} hari`
  if (i.days === 0) return 'Jatuh tempo hari ini'
  return `Jatuh tempo ${-i.days} hari lagi`
}

/** Daftar tagihan terbuka dengan sisa dan umurnya. Ketuk untuk membuka detail transaksi. */
export function AgingList({ items, empty }: { items: AgingRow[]; empty: string }) {
  const { open } = useApp()
  if (!items.length) return <Empty title="Tidak ada tagihan." text={empty}/>
  return <div className="record-list">{items.map(i => <button key={i.t.id} type="button" className="record" onClick={() => open('transaction', i.t.id)}>
    <Tile name={txIcon[i.t.type]} tone={i.days > 0 ? 'amber' : 'blue'}/>
    <span className="record-text"><strong>{i.t.party || i.t.title}</strong><small>{i.t.party ? `${i.t.title} · ` : ''}Jatuh tempo {monthLabel(i.due, true)}{i.fromDate ? ' (tanggal transaksi)' : ''}</small></span>
    <span className="record-amount"><strong>{rupiah(i.amount)}</strong><Badge tone={i.days > 0 ? 'amber' : 'mint'}>{ageText(i)}</Badge></span>
  </button>)}</div>
}

/**
 * Laporan Piutang atau Utang dengan aging.
 * Sumber angka: agingReport() di src/lib/finance.ts (lewat finance.aging), per akhir periode terpilih;
 * pembanding = aging per akhir periode lalu. Drill-down: agingItems().
 */
export function Aging({ side }: { side: Side }) {
  const { finance, end, open } = useApp()
  const report = side === 'receivable' ? finance.aging.receivable : finance.aging.payable
  const previous = side === 'receivable' ? finance.aging.previousReceivable : finance.aging.previousPayable
  const noun = side === 'receivable' ? 'piutang' : 'utang'
  const partyNoun = side === 'receivable' ? 'pelanggan' : 'supplier'
  const asOf = monthLabel(end, true)
  if (!report.items.length) return <section className="panel padded"><Empty title={`Tidak ada ${noun} terbuka per ${asOf}.`} text={side === 'receivable' ? 'Penjualan yang belum dibayar lunas akan muncul di sini.' : 'Pembelian atau pengeluaran yang belum dibayar lunas akan muncul di sini.'}/></section>
  const prevTotal = previous.total
  return <div className="report-stack">
    <section className="panel padded report-summary">
      <p className="subtitle mt-0">Sisa {noun} per {asOf}</p>
      <strong className="report-big">{rupiah(report.total)}</strong>
      <ChangeNote current={report.total} previous={prevTotal} upIsGood={false}/>
      <p className="health-sentence">{report.overdue > 0
        ? `${rupiah(report.overdue)} (${percentText(report.overduePct)}) sudah lewat jatuh tempo.`
        : `Semua ${noun} belum jatuh tempo.`}</p>
      <ReportNote>{side === 'receivable' ? 'Tagih yang paling lama lewat jatuh tempo lebih dulu.' : 'Bayar yang paling lama lewat jatuh tempo lebih dulu agar hubungan dengan supplier tetap baik.'} Tagihan tanpa tanggal jatuh tempo dihitung dari tanggal transaksinya.</ReportNote>
    </section>

    <BarCompare title={`Umur ${noun}`} rows={report.buckets.map((b, n) => ({ label: b.label, current: b.amount, previous: previous.buckets[n].amount }))}/>

    <section className="panel" aria-labelledby={`${side}-buckets`}>
      <div className="px-4 pt-4"><h2 id={`${side}-buckets`}>Menurut umur</h2><p className="subtitle">Ketuk untuk melihat tagihannya.</p></div>
      <div className="pnl-list">{report.buckets.map(b => <button key={b.key} type="button" className="pnl-row" onClick={() => open('drill', `aging:${side}:${b.key}`)} aria-label={`${b.label}: ${rupiah(b.amount)}, ${b.count} tagihan. Lihat tagihannya`}>
        <span className="pnl-label font-semibold">{b.label}</span>
        <strong className="pnl-value">{rupiah(b.amount)}</strong>
        <span className="pnl-meta">{b.count} tagihan</span>
        <Icon name="chevron" size={16}/>
      </button>)}</div>
    </section>

    <section className="panel" aria-labelledby={`${side}-parties`}>
      <div className="px-4 pt-4"><h2 id={`${side}-parties`}>Per {partyNoun}</h2><p className="subtitle">Urut dari sisa terbesar.</p></div>
      <div className="pnl-list">{report.parties.map(p => <button key={p.party} type="button" className="pnl-row" onClick={() => open('drill', `party:${side}:${p.party}`)} aria-label={`${p.party}: ${rupiah(p.amount)}, ${p.count} tagihan, tertua ${ageText({ days: p.oldestDays }).toLowerCase()}. Lihat tagihannya`}>
        <span className="pnl-label font-semibold">{p.party}</span>
        <strong className="pnl-value">{rupiah(p.amount)}</strong>
        <span className="pnl-meta">{p.count} tagihan · tertua: {ageText({ days: p.oldestDays }).toLowerCase()}</span>
        <Icon name="chevron" size={16}/>
      </button>)}</div>
    </section>

    <section className="panel" aria-labelledby={`${side}-all`}>
      <div className="px-4 pt-4"><h2 id={`${side}-all`}>Semua tagihan</h2><p className="subtitle">Paling lama lewat jatuh tempo di atas. Nominal = sisa yang belum dibayar.</p></div>
      <AgingList items={report.items} empty=""/>
    </section>
  </div>
}
