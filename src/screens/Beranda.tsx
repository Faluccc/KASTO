import { rupiah, today } from '../data'
import { daysSinceBackup, needsBackup } from '../lib/persist'
import { Trend } from '../charts/Trend'
import { Icon } from '../components/Icon'
import { PeriodButton, TxList } from '../components/lists'
import { Tile } from '../components/ui'
import { compactRupiah } from '../lib/format'
import { useApp } from '../state/AppContext'

/** Angka ringkas yang tetap terbaca lengkap oleh pembaca layar. */
function Compact({ amount }: { amount: number }) {
  return <><span aria-hidden="true">{compactRupiah(amount)}</span><span className="sr-only">{rupiah(amount)}</span></>
}

/** Beranda: saldo, kas siap pakai, tiga angka utama, hal yang perlu perhatian, tren, dan aktivitas. Mencatat lewat tombol Catat (FAB). */
export function Beranda() {
  const { finance, open, go, greeting, owner, business, transactions, items, start, end, reserve, data } = useApp()
  const { income, expenses, net, cash, availableCash, dueTotal, dueSoon, periodMovements, low } = finance
  const metrics = [
    ['Pemasukan', income, 'incoming', 'mint', () => go('Arus Kas')],
    ['Pengeluaran', expenses, 'outgoing', 'rose', () => go('Arus Kas')],
    ['Laba Bersih', net, 'trend', 'blue', () => go('Laba Rugi')],
  ] as const
  // Panduan langkah pertama untuk pengguna baru: tampil sampai ketiga langkah selesai.
  const steps = [
    { done: items.some(i => i.type !== 'Bahan Baku'), title: 'Tambah produk yang kamu jual', text: 'Nama, satuan, harga jual, dan stok yang ada sekarang.', action: () => { go('Stok'); open('stock-in') } },
    { done: transactions.some(t => t.type === 'Penjualan'), title: 'Catat penjualan pertama', text: 'Pilih produk dan jumlahnya. Stok dan kas berubah otomatis.', action: () => open('sale') },
    { done: !!data.lastBackup, title: 'Buat cadangan data', text: 'Simpan ke Google Drive agar data aman bila HP rusak atau hilang.', action: () => open('backup') },
  ]
  const showGuide = steps.some(s => !s.done)
  const attention = [
    low.length > 0 && { icon: 'alert', text: `${low.length} item stok rendah`, action: () => go('Stok', 'Stok rendah') },
    !showGuide && needsBackup(data, today()) && { icon: 'download', text: data.lastBackup ? `Cadangan terakhir ${daysSinceBackup(data.lastBackup, today())} hari lalu · buat cadangan` : 'Data belum pernah dicadangkan · buat cadangan', action: () => open('backup') },
    dueSoon.length > 0 && { icon: 'outgoing', text: `${dueSoon.length} tagihan perlu dibayar · ${compactRupiah(dueTotal)}`, action: () => go('Utang') },
  ].filter(x => !!x)
  return <>
    <div className="page-head home-head">
      <div><h1>{owner.trim() ? `${greeting}, ${owner.trim().split(' ')[0]}.` : `${greeting}.`}</h1><p className="subtitle">{business.name.trim() ? `Ringkasan ${business.name.trim()}.` : <button className="text-link" onClick={() => open('setup')}>Isi nama usahamu</button>}</p></div>
      <PeriodButton/>
    </div>
    {showGuide && <section className="panel guide" aria-labelledby="guide-title">
      <h2 id="guide-title">Mulai dari sini</h2>
      <p className="subtitle mt-0">{steps.filter(s => s.done).length} dari {steps.length} langkah selesai</p>
      <ol>{steps.map((s, i) => <li key={s.title}><button className="record" onClick={s.action} disabled={s.done}>
        <span className={s.done ? 'guide-step done' : 'guide-step'} aria-hidden="true">{s.done ? <Icon name="check" size={16}/> : i + 1}</span>
        <span className="record-text"><strong>{s.title}</strong><small>{s.done ? 'Selesai' : s.text}</small></span>
        {!s.done && <Icon name="chevron" size={16}/>}
      </button></li>)}</ol>
    </section>}
    <section className="metrics" aria-label="Ringkasan keuangan">
      <div className="cash-card">
        <svg className="cash-decoration" viewBox="0 0 240 164" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><path d="M-18 163c30-17 46-13 68-38s38-13 59-28 15-30 43-38 28 2 49-18 24-29 46-38v180H-18Z" fill="var(--color-primary-glow)" opacity=".13"/><path d="M-18 163c30-17 46-13 68-38s38-13 59-28 15-30 43-38 28 2 49-18 24-29 46-38" fill="none" stroke="var(--color-primary-glow)" strokeOpacity=".65" strokeWidth="2"/></svg>
        <p>Saldo Kas</p><strong><Compact amount={cash}/></strong><span className="cash-caption">Tepatnya {rupiah(cash)}</span>
      </div>
      <button className="panel available" onClick={() => open('available-cash')}>
        <span className="available-top"><Tile name="wallet" tone="mint"/><strong className="flex-1">Kas Siap Pakai</strong><strong className={availableCash < 0 ? 'text-danger' : 'text-success'}><Compact amount={Math.max(0, availableCash)}/></strong><Icon name="chevron" size={16}/></span>
        <span className="formula">Saldo {compactRupiah(cash)} − tagihan 30 hari {compactRupiah(dueTotal)} − cadangan {compactRupiah(reserve)}</span>
        {availableCash < 0 && <span className="formula text-danger"><Icon name="alert" size={15}/> Kurang {compactRupiah(-availableCash)}</span>}
      </button>
      {metrics.map(([label, value, icon, tone, action]) => <button className="metric panel" key={label} onClick={action}><Tile name={icon} tone={tone}/><p>{label}</p><strong><Compact amount={value}/></strong></button>)}
    </section>
    <section className="panel attention" aria-labelledby="attention-title">
      <h2 id="attention-title">Perlu Perhatian</h2>
      {attention.length ? attention.map(a => <button className="record" key={a.text} onClick={a.action}><Tile name={a.icon} tone="amber"/><span className="record-text"><strong>{a.text}</strong></span><Icon name="chevron" size={16}/></button>)
        : <p className="record"><Tile name="check" tone="mint"/><span className="record-text"><strong>Semua aman</strong><small>Tidak ada stok rendah atau tagihan dalam 30 hari.</small></span></p>}
    </section>
    <Trend list={periodMovements} start={start} end={end}/>
    <section className="panel activity"><div className="flex flex-wrap items-center justify-between gap-2 px-4 pt-4"><h2>Aktivitas Terbaru</h2><button className="text-link" onClick={() => go('Transaksi')}>Lihat semua <Icon name="arrow" size={16}/></button></div><TxList list={transactions.slice(0, 4)} empty="Tekan Catat untuk mencatat transaksi pertama."/></section>
  </>
}
