import { useState } from 'react'
import { rupiah } from '../../data'
import { Icon } from '../../components/Icon'
import { FilterChips } from '../../components/lists'
import { BarCompare, ChangeNote, ReportNote } from '../../components/report'
import { Badge } from '../../components/ui'
import { UMKM_GROSS_LIMIT, UMKM_TAX_FREE, UMKM_TAX_RATE, type TaxMonth } from '../../lib/finance'
import { monthLabel, monthName, percentText } from '../../lib/format'
import { useApp } from '../../state/AppContext'

type Line = { label: string; value: string; meta?: string; onClick?: () => void; hint?: string; strong?: boolean }

function Lines({ id, title, lines }: { id: string; title: string; lines: Line[] }) {
  return <section className="panel" aria-labelledby={id}>
    <h2 id={id} className="px-4 pt-4">{title}</h2>
    <div className="pnl-list">{lines.map(l => l.onClick
      ? <button key={l.label} type="button" className="pnl-row" onClick={l.onClick} aria-label={`${l.label} ${l.value}. ${l.hint}`}>
          <span className="pnl-label">{l.label}</span><strong className="pnl-value">{l.value}</strong>{l.meta && <span className="pnl-meta">{l.meta}</span>}<Icon name="chevron" size={16}/>
        </button>
      : <div key={l.label} className={`pnl-row${l.strong ? ' strong' : ''}`}><span className="pnl-label">{l.label}</span><strong className="pnl-value">{l.value}</strong>{l.meta && <span className="pnl-meta">{l.meta}</span>}</div>)}
    </div>
  </section>
}

/** Status satu bulan, selalu berupa teks. */
const monthStatus = (m: TaxMonth) => m.tax > 0 ? <Badge tone="amber">Setor {rupiah(m.tax)}</Badge> : <Badge tone="mint">Belum ada pajak</Badge>

/**
 * Ringkasan Pajak UMKM: perkiraan PPh final 0,5% untuk wajib pajak orang pribadi.
 * Acuan aturan dicatat di CLAUDE.md (PP 55/2022 jo. PP 20/2026, PMK 164/2023, SP-3/2024).
 * Sumber angka: umkmTaxReport()/umkmTaxYear()/taxGrossOf() di src/lib/finance.ts (lewat finance.tax).
 * Bulan yang dipakai = bulan akhir periode. Drill-down per bulan: taxGrossTransactions().
 */
export function RingkasanPajak() {
  const { finance, open } = useApp()
  const [view, setView] = useState('Per bulan')
  const r = finance.tax
  const m = r.thisMonth
  const freeLeftMonth = Math.max(0, UMKM_TAX_FREE - m.cumulative)
  const drill = (month: string) => () => open('drill', `tax:${month}`)
  const rate = percentText(UMKM_TAX_RATE * 100)

  const progress = <div className={`share-track progress${r.freeUsedPct > 100 ? ' over' : ''}`} role="img" aria-label={`Omzet sejak Januari ${percentText(r.freeUsedPct)} dari batas bebas pajak ${rupiah(UMKM_TAX_FREE)}`}><span style={{ width: `${Math.min(100, r.freeUsedPct)}%` }}/></div>

  const warning = !r.eligible
    ? <ReportNote>Omzet {r.year - 1} tercatat {rupiah(r.previousYearGross)}, lebih dari {rupiah(UMKM_GROSS_LIMIT)}. Tarif {rate} tidak berlaku untuk tahun {r.year}, jadi angka di bawah tidak bisa dipakai. Tanyakan ke kantor pajak.</ReportNote>
    : r.overLimit
      ? <ReportNote>Omzet {r.year} sudah lebih dari {rupiah(UMKM_GROSS_LIMIT)}. Tahun ini tetap memakai tarif {rate}, tetapi mulai {r.year + 1} tidak lagi. Tanyakan ke kantor pajak.</ReportNote>
      : null

  const notes = <section className="panel padded" aria-labelledby="tax-notes">
    <h2 id="tax-notes">Perlu diingat</h2>
    <ul className="mt-2 grid list-disc gap-2 pl-5 text-body">
      <li><strong>Ini perkiraan, bukan tagihan resmi.</strong> Usaha yang belum punya NPWP sebaiknya mendaftar dulu. Pajak disetor dan dilaporkan atas nama NPWP pemilik.</li>
      <li>Omzet suami dan istri yang menjalankan usaha bersama digabung, dan batas bebas pajak {rupiah(UMKM_TAX_FREE)} dipakai berdua. Bila masing-masing mengurus pajak sendiri, tiap orang punya batasnya sendiri.</li>
      <li>SPT Tahunan tetap wajib dilaporkan walaupun omzet belum mencapai {rupiah(UMKM_TAX_FREE)}.</li>
      <li>Bila tanggal 15 jatuh pada hari libur, setoran dilakukan pada hari kerja berikutnya.</li>
      <li>Aturan: PP 55/2022 sebagaimana diubah PP 20/2026, dan PMK 164/2023. Cek pajak.go.id untuk aturan terbaru.</li>
    </ul>
  </section>

  const head = <div className="grid gap-2">
    <FilterChips label="Tampilan pajak" options={['Per bulan', 'Per tahun']} value={view} set={setView}/>
    <p className="text-caption text-muted">Bulan mengikuti akhir periode yang dipilih ({monthName(m.month)}). Ubah lewat tombol periode.</p>
  </div>

  if (view === 'Per bulan') {
    const sentence = m.tax > 0
      ? `Perkiraan PPh final ${monthName(m.month)} ${rupiah(m.tax)}, disetor paling lambat ${monthLabel(m.dueDate, true)}.`
      : m.cumulative > UMKM_TAX_FREE
        ? `Tidak ada omzet baru yang kena pajak pada ${monthName(m.month)}.`
        : `Belum ada pajak terutang. Omzet sejak Januari ${rupiah(m.cumulative)}, masih ${rupiah(freeLeftMonth)} di bawah batas bebas pajak.`
    return <div className="report-stack">
      {head}
      <section className="panel padded report-summary">
        <p className="subtitle mt-0">Perkiraan PPh final {monthName(m.month)}</p>
        <strong className="report-big">{rupiah(m.tax)}</strong>
        <span className="flex flex-wrap items-center gap-x-1 text-caption text-muted">Omzet dibanding {monthName(r.previousMonth.month)}: <ChangeNote current={m.gross} previous={r.previousMonth.gross}/></span>
        <p className="health-sentence">{sentence}</p>
        {progress}
        <ReportNote>Pajak UMKM {rate} dihitung dari omzet (penjualan sebelum diskon dan pemasukan usaha), bukan dari laba. Untuk orang pribadi, {rupiah(UMKM_TAX_FREE)} pertama setiap tahun tidak kena pajak.</ReportNote>
        {warning}
      </section>

      <BarCompare title="Omzet bulan ini dan bulan lalu" labels={[monthName(m.month), monthName(r.previousMonth.month)]} rows={[
        { label: 'Omzet', current: m.gross, previous: r.previousMonth.gross },
        { label: 'Kena pajak', current: m.taxable, previous: r.previousMonth.taxable },
      ]}/>

      <Lines id="tax-month" title="Cara menghitung" lines={[
        { label: 'Omzet bulan ini', value: rupiah(m.gross), onClick: drill(m.month), hint: 'Lihat transaksinya', meta: 'Penjualan sebelum diskon + pemasukan usaha. Pinjaman dan setoran modal tidak ikut.' },
        { label: 'Omzet sejak Januari', value: rupiah(m.cumulative) },
        { label: 'Sisa batas bebas pajak', value: rupiah(freeLeftMonth), meta: `Batas ${rupiah(UMKM_TAX_FREE)} per tahun` },
        { label: 'Bagian yang kena pajak', value: rupiah(m.taxable), meta: 'Hanya omzet yang melewati batas bebas pajak' },
        { label: `Perkiraan PPh final (${rate})`, value: rupiah(m.tax), strong: true },
        { label: 'Batas setor', value: m.tax > 0 ? monthLabel(m.dueDate, true) : 'Tidak ada', meta: m.tax > 0 ? 'Tanggal 15 bulan berikutnya' : 'Belum ada pajak yang perlu disetor untuk bulan ini' },
      ]}/>
      {notes}
    </div>
  }

  const y = r.yearToDate, span = `Januari – ${monthName(m.month)}`
  // Bulan tanpa omzet (tahun ini dan tahun lalu) disembunyikan agar daftar tidak penuh nol.
  const active = r.months.map((x, i) => ({ ...x, previous: r.previousYearMonths[i] })).filter(x => x.gross || x.previous)
  const hidden = r.months.length - active.length
  const sentence = y.tax > 0
    ? `Omzet melewati batas bebas pajak pada ${monthName(r.crossedIn!)}. Perkiraan PPh final ${span} ${rupiah(y.tax)}.`
    : `Belum ada pajak terutang tahun ${r.year}. Sisa batas bebas pajak ${rupiah(r.freeLeft)}.`
  return <div className="report-stack">
    {head}
    <section className="panel padded report-summary">
      <p className="subtitle mt-0">Perkiraan PPh final {span}</p>
      <strong className="report-big">{rupiah(y.tax)}</strong>
      <span className="text-caption text-muted">Omzet {rupiah(y.gross)} · {percentText(r.freeUsedPct)} dari batas bebas pajak</span>
      <span className="flex flex-wrap items-center gap-x-1 text-caption text-muted">Omzet dibanding rentang yang sama {r.year - 1}: <ChangeNote current={y.gross} previous={r.previousYearToDate.gross}/></span>
      <p className="health-sentence">{sentence}</p>
      {progress}
      <ReportNote>Omzet dijumlahkan sejak Januari. Pajak baru muncul pada bulan saat jumlahnya melewati {rupiah(UMKM_TAX_FREE)}, dan hanya untuk kelebihannya.</ReportNote>
      {warning}
    </section>

    {active.length > 0 && <><BarCompare title={`Omzet per bulan, ${r.year} dan ${r.year - 1}`} labels={[String(r.year), String(r.year - 1)]} rows={active.map(x => ({ label: monthName(x.month, true), current: x.gross, previous: x.previous }))}/>

    <section className="panel" aria-labelledby="tax-months">
      <div className="px-4 pt-4"><h2 id="tax-months">Per bulan</h2><p className="subtitle">Ketuk bulan untuk melihat transaksi penyusun omzetnya.{hidden > 0 && ` ${hidden} bulan tanpa omzet tidak ditampilkan.`}</p></div>
      <div className="pnl-list">{[...active].reverse().map(x => <button key={x.month} type="button" className="pnl-row" onClick={drill(x.month)} aria-label={`${monthName(x.month)}: omzet ${rupiah(x.gross)}, sejak Januari ${rupiah(x.cumulative)}, ${x.tax > 0 ? `perkiraan pajak ${rupiah(x.tax)}, setor paling lambat ${monthLabel(x.dueDate, true)}` : 'belum ada pajak'}. Lihat transaksinya`}>
        <span className="pnl-label font-semibold">{monthName(x.month)}</span><strong className="pnl-value">{rupiah(x.gross)}</strong>
        <span className="pnl-meta">Sejak Januari {rupiah(x.cumulative)} {monthStatus(x)}{x.tax > 0 && ` Batas ${monthLabel(x.dueDate, true)}`}</span>
        <Icon name="chevron" size={16}/>
      </button>)}</div>
    </section></>}

    <Lines id="tax-year" title={`Total ${span}`} lines={[
      { label: 'Omzet', value: rupiah(y.gross) },
      { label: 'Batas bebas pajak', value: rupiah(UMKM_TAX_FREE), meta: `Sisa ${rupiah(r.freeLeft)}` },
      { label: 'Bagian yang kena pajak', value: rupiah(y.taxable) },
      { label: `Perkiraan PPh final (${rate})`, value: rupiah(y.tax), strong: true },
      { label: `Omzet ${r.year - 1} setahun`, value: rupiah(r.previousYearGross), meta: `Menentukan tarif ${rate} tahun ${r.year}: ${r.eligible ? 'berlaku' : 'tidak berlaku'} (batas ${rupiah(UMKM_GROSS_LIMIT)})` },
    ]}/>
    {notes}
  </div>
}
