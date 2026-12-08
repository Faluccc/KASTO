import { rupiah } from '../data'
import { Trend } from '../charts/Trend'
import { Icon, itemIcon } from '../components/Icon'
import { TxList } from '../components/lists'
import { Btn, Tile } from '../components/ui'
import { units } from '../lib/format'
import { quick } from '../navigation'
import { useApp } from '../state/AppContext'

export function Beranda() {
  const { finance, open, go, greeting, owner, business, periodText, items, transactions, start, end } = useApp()
  const { income, expenses, net, cash, availableCash, periodMovements, low } = finance
  const metrics = [
    ['Pemasukan', income, 'incoming', 'mint'],
    ['Pengeluaran', expenses, 'outgoing', 'rose'],
    ['Laba Bersih', net, 'trend', 'blue'],
  ] as const
  return <>
    <div className="page-head dashboard-head"><div><div className="eyebrow"><span/> RINGKASAN BISNIS</div><h1>{greeting}, {owner.split(' ')[0]}.</h1><p className="subtitle">Ini ringkasan kondisi bisnis {business.name} hari ini.</p></div><Btn icon="plus" onClick={() => open('add')}>Catat Transaksi</Btn></div>
    <section className="overview"><div className="section-title"><h2>Ringkasan Keuangan</h2><button className="period-note" onClick={() => open('period')}><Icon name="calendar" size={16}/>{periodText}</button></div>
      <div className="metrics">
        <div className="cash-card">
          <svg className="cash-decoration" viewBox="0 0 240 164" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><path d="M-18 163c30-17 46-13 68-38s38-13 59-28 15-30 43-38 28 2 49-18 24-29 46-38v180H-18Z" fill="var(--color-primary-glow)" opacity=".13"/><path d="M-18 163c30-17 46-13 68-38s38-13 59-28 15-30 43-38 28 2 49-18 24-29 46-38" fill="none" stroke="var(--color-primary-glow)" strokeOpacity=".65" strokeWidth="2"/><path d="M54 169c23-18 41-16 61-33s37-11 58-28 28-28 73-36M116 169c15-10 27-11 50-24s45-34 80-34" fill="none" stroke="var(--color-primary-glow)" strokeOpacity=".26"/></svg>
          <span className="cash-icon"><Icon name="wallet" size={22}/></span><p>Saldo Kas</p><strong>{rupiah(cash)}</strong><span className="cash-caption">Total saldo saat ini</span>
        </div>
        <button className="panel record col-span-full border-b px-3 last:border-b" onClick={() => open('available-cash')}><Tile name="wallet" tone="mint"/><span className="record-text"><strong>Kas Siap Pakai</strong><small>Estimasi hari ini</small></span><strong className="text-success">{rupiah(Math.max(0, availableCash))}</strong><Icon name="chevron" size={16}/></button>
        {metrics.map(([label, value, icon, tone]) => <div className="metric panel" key={label}><Tile name={icon} tone={tone}/><p>{label}</p><strong>{rupiah(value)}</strong></div>)}
      </div>
    </section>
    <section className="quick-section"><div className="section-title"><h2>Aksi Cepat</h2></div><div className="quick-grid">{quick.map(([label, icon, tone, kind]) => <button key={kind} className="quick-button" onClick={() => open(kind)}><Tile name={icon} tone={tone}/><strong>{label}</strong><Icon name="chevron" size={16}/></button>)}</div></section>
    <div className="insights">
      <Trend list={periodMovements} start={start} end={end}/>
      <section className="panel stock-panel"><div className="flex items-start justify-between gap-3"><div><h2>Pantauan Stok</h2><p className="subtitle">Cek persediaan yang perlu diisi.</p></div><Tile name="box" tone="violet"/></div>
        <button className="stock-alert" onClick={() => go('Stok', 'Stok rendah')}><Icon name="alert" size={18}/><strong>{low.length} item stok rendah</strong><Icon name="chevron" size={16}/></button>
        <div className="stock-rows">{(low.length ? low : items).slice(0, 3).map(i => <button key={i.id} onClick={() => open('item-detail', i.id)}><span className={`stock-icon ${i.qty <= i.min ? 'amber' : 'mint'}`}><Icon name={itemIcon(i.type)} size={17}/></span><span className="record-text"><strong>{i.name}</strong><small>{i.type}{i.qty <= i.min ? ' · Stok rendah' : ''}</small></span><span className={i.qty <= i.min ? 'text-warning' : 'text-success'}>{units(i.qty)} {i.unit}</span></button>)}</div>
        <button className="text-link" onClick={() => go('Stok')}>Lihat semua stok <Icon name="arrow" size={16}/></button>
      </section>
    </div>
    <section className="panel activity"><div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4"><div><h2>Aktivitas Terbaru</h2><p className="subtitle">Transaksi terakhir bisnis kamu.</p></div><button className="text-link" onClick={() => go('Transaksi')}>Lihat semua transaksi <Icon name="arrow" size={16}/></button></div><TxList list={transactions.slice(0, 4)}/></section>
  </>
}
