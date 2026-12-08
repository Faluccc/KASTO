import type { ReactNode } from 'react'
import { rupiah } from '../../data'
import { Trend } from '../../charts/Trend'
import { Icon } from '../../components/Icon'
import { BarCompare, ChangeNote, ReportNote, usePreviousLabel } from '../../components/report'
import { UNRECORDED_ACCOUNT, type CashLine } from '../../lib/finance'
import { useApp } from '../../state/AppContext'

const fundingLabels: Record<string, string> = { loan: 'Pinjaman', equity: 'Setoran modal', drawing: 'Prive' }
const signed = (n: number) => `${n > 0 ? '+' : ''}${rupiah(n)}`

/**
 * Laporan Arus Kas (basis kas, per tanggal pembayaran).
 * Sumber angka: cashFlowReport() di src/lib/finance.ts (lewat finance.cashFlow): flowTotals per kelompok
 * (cashGroupOf), per jenis pendanaan (fundingKind), dan per akun (accountOf). Drill-down: cashLineMovements().
 */
export function ArusKas() {
  const { finance, open, start, end } = useApp()
  const cf = finance.cashFlow
  const previousLabel = usePreviousLabel()

  const line = (key: CashLine, label: string, net: number, meta: ReactNode, opts: { sub?: boolean } = {}) =>
    <button key={key} type="button" className={`pnl-row${opts.sub ? ' sub' : ''}`} onClick={() => open('drill', key)} aria-label={`${label} ${signed(net)}. Lihat transaksi penyusunnya`}>
      <span className="pnl-label">{label}</span><strong className={`pnl-value ${net < 0 ? 'text-danger' : ''}`}>{signed(net)}</strong><span className="pnl-meta">{meta}</span><Icon name="chevron" size={16}/>
    </button>

  return <div className="report-stack">
    <section className="panel padded report-summary">
      <p className="subtitle mt-0">Perubahan kas periode ini</p>
      <strong className={`report-big ${cf.net < 0 ? 'text-danger' : ''}`}>{signed(cf.net)}</strong>
      <ChangeNote current={cf.net} previous={cf.previousNet}/>
      <dl className="health-grid">
        <div><dt>Saldo awal</dt><dd>{rupiah(cf.openingCash)}</dd></div>
        <div><dt>Kas masuk</dt><dd>{rupiah(cf.cashIn)}</dd></div>
        <div><dt>Kas keluar</dt><dd>{rupiah(cf.cashOut)}</dd></div>
        <div><dt>Saldo akhir</dt><dd>{rupiah(cf.closingCash)}</dd></div>
      </dl>
      <ReportNote>Arus kas bebas {signed(cf.freeCashFlow)}: uang dari operasi setelah belanja aset. {cf.freeCashFlow >= 0 ? 'Positif berarti usaha menghasilkan uang sendiri.' : 'Negatif berarti operasi belum cukup membiayai belanja aset, selisihnya ditutup dari saldo atau pendanaan.'}</ReportNote>
    </section>

    <BarCompare title="Arus bersih per kelompok" rows={cf.groups.map(g => ({ label: g.label, current: g.net, previous: g.previousNet }))}/>

    <section className="panel" aria-labelledby="cash-groups">
      <div className="px-4 pt-4"><h2 id="cash-groups">Per kelompok</h2><p className="subtitle">Dibanding {previousLabel}. Ketuk baris untuk melihat transaksinya.</p></div>
      <div className="pnl-list">
        {cf.groups.map(g => <div key={g.key}>
          {line(`group:${g.key}`, g.label, g.net, <>Masuk {rupiah(g.cashIn)} · Keluar {rupiah(g.cashOut)} · <ChangeNote current={g.net} previous={g.previousNet}/></>)}
          {g.key === 'financing' && cf.financing.map(x => <div key={x.kind} className="pnl-row sub"><span className="pnl-label">{fundingLabels[x.kind]}</span><strong className="pnl-value">{signed(x.net)}</strong></div>)}
        </div>)}
      </div>
    </section>

    <section className="panel" aria-labelledby="cash-accounts">
      <div className="px-4 pt-4"><h2 id="cash-accounts">Per akun</h2><p className="subtitle">Uang masuk dan keluar di tiap akun pada periode ini. Transfer antar akun tidak dihitung.</p></div>
      <div className="pnl-list">
        {cf.accounts.map(a => line(`account:${a.account}`, a.account, a.net, <>Masuk {rupiah(a.cashIn)} · Keluar {rupiah(a.cashOut)}</>))}
      </div>
      {cf.accounts.some(a => a.account === UNRECORDED_ACCOUNT) && <p className="subtitle px-4 pb-4">"{UNRECORDED_ACCOUNT}" berisi pembayaran tanpa akun, misalnya penjualan atau pembelian Kredit dan cicilannya.</p>}
    </section>

    <Trend list={finance.periodMovements} start={start} end={end}/>
  </div>
}
