import { rupiah, today, type Funding, type Transaction } from '../data'
import { Icon } from '../components/Icon'
import { Badge, Btn, DangerZone, Field, Tile } from '../components/ui'
import { Commerce } from '../forms/Commerce'
import { isNonCash, agingItems, agingLabels, cashGroupLabels, fundingKind, spendingCategories, cashLineMovements, isIn, paid, pnlLineTransactions, salesOfKey, salesOfProduct, spendingOfCategory, taxGrossOf, taxGrossTransactions, type AgingBucket, type SalesDimension, type CashGroup, type CashLine, type PnlLine } from '../lib/finance'
import { TxList } from '../components/lists'
import { AgingList } from '../screens/reports/Aging'
import { ExportPanel } from './ExportPanel'
import { monthLabel, monthName, periodPresets, units } from '../lib/format'
import { averageCost, moveItem as move } from '../lib/stock'
import { txIcon } from '../navigation'
import type { ModalBuilder } from './helpers'

/** Jenis modal form kas → judul dan jenis transaksi bawaan. */
const cashKinds: Record<string, string> = { cash: 'Transaksi Kas', expense: 'Pengeluaran', income: 'Pemasukan', transfer: 'Transfer' }

/** Kas Siap Pakai, periode, pilihan tambah transaksi, form kas, penjualan/pembelian, detail transaksi. */
export const transactionModals: ModalBuilder = (app, { kind, id }, { form, row, dateField }) => {
  const { finance, items, transactions, business, prefs, reserve, start, end, open, done, doneUndoable, setModal, setError, setNotice, setReserve, setStart, setEnd, setItems, setTransactions, partners, nav, customerFilter, setCustomerFilter, productFilter, setProductFilter, channelFilter, setChannelFilter } = app
  const { cash, dueTotal, availableCash, dueSoon } = finance
  const transaction = transactions.find(t => t.id === id)
  if (kind === 'available-cash') return ['Kas Siap Pakai', form(<>
    <p className="subtitle">Estimasi hari ini setelah menyisihkan cadangan dan tagihan yang perlu dibayar dalam 30 hari ke depan, termasuk yang sudah lewat jatuh tempo.</p>
    <div>{row('Saldo kas saat ini', rupiah(cash))}{row('Tagihan yang disisihkan', rupiah(dueTotal))}{row('Cadangan saat ini', rupiah(reserve))}{row('Kas siap pakai', rupiah(Math.max(0, availableCash)))}{availableCash < 0 && row('Kekurangan kas', rupiah(-availableCash))}</div>
    {dueSoon.length > 0 && <details><summary className="min-h-11 cursor-pointer py-3 font-semibold">Lihat tagihan ({dueSoon.length})</summary>{dueSoon.map(t => <button type="button" className="record" key={t.id} onClick={() => open('transaction', t.id)}><span className="record-text"><strong>{t.title}</strong><small>{t.dueDate ? `Jatuh tempo ${monthLabel(t.dueDate, true)}` : 'Belum ada tanggal; disisihkan untuk berjaga-jaga'}</small></span><strong>{rupiah(t.amount - paid(t))}</strong><Icon name="chevron" size={16}/></button>)}</details>}
    <Field label="Atur cadangan operasional (Rp)"><input name="reserve" type="number" min="0" max={Number.MAX_SAFE_INTEGER} step="1" required defaultValue={reserve}/></Field>
  </>, (_, n) => { setReserve(n('reserve')); done('Cadangan operasional diperbarui.') }, 'Simpan Cadangan')]
  if (kind === 'export' && id) return ['Ekspor & Bagikan', <ExportPanel report={id}/>]
  if (kind === 'budget') {
    // Anggaran bulanan untuk laporan Anggaran vs Realisasi (budgetReport di finance.ts).
    const { budget, setBudget } = app
    const fromPrefs = prefs.categories.split(',').map(c => c.trim()).filter(c => c && c !== 'Penjualan')
    const names = [...new Set([...Object.keys(budget.spending), ...spendingCategories(transactions), ...fromPrefs])].sort((a, b) => a.localeCompare(b, 'id'))
    return ['Atur Anggaran', form(<>
      <p className="subtitle">Isi per bulan. Kosongkan atau isi 0 bila tidak ingin dianggarkan. Untuk periode yang lebih pendek atau panjang, anggaran disesuaikan otomatis.</p>
      <Field label="Target penjualan per bulan (Rp)"><input name="sales" type="number" inputMode="numeric" min="0" max={Number.MAX_SAFE_INTEGER} step="1" defaultValue={budget.sales || ''}/></Field>
      <h3 className="mt-2 text-body font-semibold">Batas pengeluaran per bulan</h3>
      {names.map((name, i) => <Field key={name} label={`${name} (Rp)`}><input name={`cat-${i}`} type="number" inputMode="numeric" min="0" max={Number.MAX_SAFE_INTEGER} step="1" defaultValue={budget.spending[name] || ''}/></Field>)}
    </>, (_, n) => {
      const spending: Record<string, number> = {}
      names.forEach((name, i) => { const value = n(`cat-${i}`); if (value > 0) spending[name] = value })
      setBudget({ sales: n('sales'), spending })
      done('Anggaran disimpan.')
    }, 'Simpan Anggaran')]
  }
  if (kind === 'drill' && id === 'stockdiff') {
    // Selisih stok di Neraca (balanceSheet di finance.ts): nilai di daftar Stok vs stok menurut catatan.
    const { assets, equity } = finance.balance
    return ['Selisih catatan stok', <>
      <div className="detail-row"><span>Nilai stok di daftar Stok</span><strong>{rupiah(assets.stock)}</strong></div>
      <div className="detail-row"><span>Stok menurut catatan (pembelian − HPP)</span><strong>{rupiah(assets.stock - equity.stockDifference)}</strong></div>
      <div className="detail-row font-semibold"><span>Selisih</span><strong>{equity.stockDifference > 0 ? '+' : ''}{rupiah(equity.stockDifference)}</strong></div>
      <p className="subtitle">Selisih ini muncul bila nilai stok di daftar Stok tidak berasal dari pembelian yang dicatat. Penyebab yang umum: stok awal yang dimasukkan saat Tambah Item, stok opname, barang rusak atau hilang, atau biaya pokok di penjualan berbeda dari biaya rata-rata stok.</p>
      <p className="subtitle">Selisih tidak mengubah laba. Neraca menampilkannya terpisah agar terlihat, bukan disembunyikan di dalam modal.</p>
    </>]
  }
  if (kind === 'drill' && id && (id === 'capex' || id.startsWith('fund:'))) {
    // Drill-down Neraca dan Perubahan Modal: belanja aset (fixedAssetsAsOf) atau pendanaan per jenis (fundingKind).
    const [, fund, scope] = id.split(':')
    const asOf = finance.balance.asOf
    const inScope = (t: Transaction) => scope === 'period' ? t.date >= start && t.date <= end : t.date <= asOf
    const list = transactions.filter(t => inScope(t) && (id === 'capex' ? t.flow === 'capex' && t.type === 'Pengeluaran' : fundingKind(t) === fund))
    const title = id === 'capex' ? 'Aset tetap (belanja aset)' : fund === 'loan' ? 'Pinjaman' : fund === 'equity' ? 'Setoran modal' : 'Prive'
    return [title, <><div className="detail-row"><span>{list.length} transaksi{scope === 'period' ? ' pada periode ini' : ' sampai hari ini'}</span><strong>{rupiah(list.reduce((a, t) => a + (isIn(t) ? t.amount : -t.amount) * (id === 'capex' || fund === 'drawing' ? -1 : 1), 0))}</strong></div>
      {fund === 'loan' && <p className="subtitle">Pinjaman masuk menambah sisa pinjaman, pembayaran pokok menguranginya. Bunga dicatat sebagai pengeluaran biasa.</p>}
      <TxList list={list} full empty={id === 'capex' ? 'Catat lewat Pengeluaran, lalu pilih Belanja aset di Pengaturan lanjutan.' : 'Catat lewat Pemasukan atau Pengeluaran, lalu pilih Pendanaan di Pengaturan lanjutan.'}/></>]
  }
  if (kind === 'drill' && id && (id.startsWith('aging:') || id.startsWith('party:'))) {
    // Drill-down Piutang/Utang: tagihan terbuka per umur atau per pihak (agingItems di finance.ts).
    const [by, side, ...rest] = id.split(':'), value = rest.join(':')
    const report = side === 'receivable' ? finance.aging.receivable : finance.aging.payable
    const list = by === 'aging' ? agingItems(report, { bucket: value as AgingBucket }) : agingItems(report, { party: value })
    const title = by === 'aging' ? `${side === 'receivable' ? 'Piutang' : 'Utang'}: ${agingLabels[value as AgingBucket]}` : value
    return [title, <><div className="detail-row"><span>{list.length} tagihan, sisa</span><strong>{rupiah(list.reduce((a, i) => a + i.amount, 0))}</strong></div><AgingList items={list} empty="Tagihan yang masih terbuka ada di kelompok umur lain."/></>]
  }
  if (kind === 'drill' && id?.startsWith('tax:')) {
    // Drill-down Ringkasan Pajak: transaksi penyusun omzet satu bulan (taxGrossTransactions/taxGrossOf di finance.ts).
    // Nominal = omzet sebelum diskon, jadi bisa lebih besar dari total transaksi.
    const month = id.slice(4)
    const list = taxGrossTransactions(transactions, month).map(t => ({ ...t, amount: taxGrossOf(t) }))
    return [`Omzet ${monthName(month)}`, <><div className="detail-row"><span>{list.length} transaksi</span><strong>{rupiah(list.reduce((a, t) => a + t.amount, 0))}</strong></div>
      <p className="subtitle">Penjualan ditulis sebelum diskon, sesuai aturan pajak UMKM. Pinjaman dan setoran modal tidak ikut.</p>
      <TxList list={list} full empty="Tidak ada omzet pada bulan ini."/></>]
  }
  if (kind === 'drill' && id?.startsWith('spend:')) {
    // Drill-down Pengeluaran per Kategori (spendingOfCategory di finance.ts).
    const category = id.slice(6)
    const list = spendingOfCategory(finance.current, category)
    return [category, <><div className="detail-row"><span>{list.length} transaksi</span><strong>{rupiah(list.reduce((a, t) => a + t.amount, 0))}</strong></div><TxList list={list} full empty="Tidak ada pengeluaran kategori ini pada periode ini."/></>]
  }
  if (kind === 'drill' && id?.startsWith('sales:')) {
    // Drill-down Laporan Penjualan: penjualan satu pelanggan atau saluran (salesOfKey di finance.ts).
    const [, by, ...rest] = id.split(':'), key = rest.join(':')
    const list = salesOfKey(finance.current, by as SalesDimension, key)
    return [key, <><div className="detail-row"><span>{list.length} penjualan</span><strong>{rupiah(list.reduce((a, t) => a + t.amount, 0))}</strong></div><TxList list={list} full empty="Tidak ada penjualan pada periode ini."/></>]
  }
  if (kind === 'drill' && id?.startsWith('product:')) {
    // Drill-down Laba per Produk: penjualan yang memuat produk ini (salesOfProduct di finance.ts).
    const item = id.slice(8)
    const row = finance.productProfit.rows.find(r => r.item === item)
    const list = salesOfProduct(finance.current, item)
    return [row?.name || 'Produk', <><div className="detail-row"><span>Laba dari produk ini</span><strong>{rupiah(row?.profit || 0)}</strong></div><p className="subtitle">{list.length} penjualan memuat produk ini. Nilai di daftar adalah total tiap penjualan, bisa termasuk produk lain.</p><TxList list={list} full empty="Tidak ada penjualan produk ini pada periode ini."/></>]
  }
  if (kind === 'drill' && id && (id.startsWith('group:') || id.startsWith('account:'))) {
    // Drill-down Arus Kas: pergerakan kas per tanggal bayar (cashLineMovements di finance.ts).
    // Nominal yang ditampilkan = jumlah yang dibayar pada pergerakan itu, bukan total transaksi.
    const list = cashLineMovements(finance.periodMovements, id as CashLine).map(t => ({ ...t, amount: paid(t) }))
    const net = list.reduce((a, t) => a + (isIn(t) ? t.amount : -t.amount), 0)
    const label = id.startsWith('group:') ? `Arus kas: ${cashGroupLabels[id.slice(6) as CashGroup]}` : `Akun: ${id.slice(8)}`
    return [label, <><div className="detail-row"><span>{list.length} pergerakan kas</span><strong>{net > 0 ? '+' : ''}{rupiah(net)}</strong></div><TxList list={list} full empty="Tidak ada pergerakan kas pada periode ini."/></>]
  }
  if (kind === 'drill' && id) {
    // Drill-down Laba Rugi: transaksi penyusun satu baris (pnlLineTransactions di finance.ts).
    const line = id as PnlLine
    const list = pnlLineTransactions(finance.current, line)
    const label = line.startsWith('expense:') ? `Beban: ${line.slice(8)}` : ({ salesRevenue: 'Penjualan', cogs: 'HPP', otherIncome: 'Pendapatan lain', operatingExpenses: 'Beban operasional' } as Record<string, string>)[line]
    const total = line === 'cogs' ? list.reduce((a, t) => a + (t.cost || 0), 0) : list.reduce((a, t) => a + t.amount, 0)
    return [label, <><div className="detail-row"><span>{list.length} transaksi{line === 'cogs' ? ' · HPP dari biaya pokok tiap penjualan' : ''}</span><strong>{rupiah(total)}</strong></div><TxList list={list} full empty="Tidak ada transaksi pada periode ini."/></>]
  }
  if (kind === 'sale-filter') return ['Filter Penjualan', form(<>
    <Field label="Pelanggan"><input name="customer" defaultValue={customerFilter} placeholder="Ketik nama pelanggan"/></Field>
    <Field label="Produk"><select name="product" defaultValue={productFilter}><option>Semua</option>{items.filter(i => i.type !== 'Bahan Baku').map(i => <option key={i.id} value={i.id}>{i.name}</option>)}</select></Field>
    <Field label="Saluran penjualan"><select name="channel" defaultValue={channelFilter}>{['Semua', 'Toko', 'Online', 'Reseller'].map(x => <option key={x}>{x}</option>)}</select></Field>
    <button type="button" className="text-link justify-self-start" onClick={() => { setCustomerFilter(''); setProductFilter('Semua'); setChannelFilter('Semua'); setModal(null) }}>Hapus semua filter</button>
  </>, v => { setCustomerFilter(v('customer')); setProductFilter(v('product')); setChannelFilter(v('channel')); setModal(null) }, 'Terapkan')]
  if (kind === 'period') return ['Pilih Periode', form(<><div className="chip-row" role="group" aria-label="Pilihan cepat">{periodPresets().map(([label, from, to]) => <button type="button" key={label} className="chip" aria-pressed={from === start && to === end} onClick={() => { setStart(from); setEnd(to); done(`Periode: ${label}.`) }}>{label}</button>)}</div><div className="form-grid"><Field label="Tanggal mulai"><input required name="start" type="date" defaultValue={start}/></Field><Field label="Tanggal akhir"><input required name="end" type="date" defaultValue={end}/></Field></div></>, v => { if (v('start') > v('end')) return setError('Tanggal akhir harus sama dengan atau setelah tanggal mulai.'); setStart(v('start')); setEnd(v('end')); done('Periode diperbarui.') }, 'Terapkan')]
  if (kind === 'add') return ['Catat', <div className="record-grid">{nav.record.map(([label, icon, action]) => <button className="record-choice" key={action} onClick={() => open(action)}><Tile name={icon} tone="violet"/><strong>{label}</strong></button>)}</div>]
  if (cashKinds[kind]) return [`Catat ${cashKinds[kind]}`, form(<><div className="form-grid"><Field label="Jenis transaksi"><select name="type" defaultValue={cashKinds[kind] === 'Transaksi Kas' ? 'Pemasukan' : cashKinds[kind]}>{['Pemasukan','Pengeluaran','Transfer'].map(x => <option key={x}>{x}</option>)}</select></Field><Field label="Nominal (Rp)"><input name="amount" type="number" min="1" step="1" required placeholder="0"/></Field></div><div className="form-grid"><Field label="Kategori"><input name="category" list="categories" placeholder="Contoh: Operasional" required defaultValue={kind === 'expense' ? 'Operasional' : undefined}/><datalist id="categories">{prefs.categories.split(',').map(x => <option key={x}>{x.trim()}</option>)}</datalist></Field><Field label="Akun"><select name="method"><option>Kas Tunai</option><option>Rekening Bank</option><option>QRIS</option></select></Field></div><details className="advanced"><summary>Pengaturan lanjutan</summary><div className="grid gap-3 pt-1"><p className="subtitle mt-0">Biarkan <strong>Operasional</strong> untuk transaksi sehari-hari. Ubah hanya untuk belanja aset, pinjaman, setoran modal, atau prive (uang usaha yang dipakai untuk pribadi).</p><Field label="Jenis pencatatan"><select name="flow" defaultValue="operation"><option value="operation">Operasional</option><option value="capex">Belanja aset (mesin atau peralatan)</option><option value="financing:loan">Pendanaan: pinjaman masuk atau bayar pokok pinjaman</option><option value="financing:equity">Pendanaan: setoran modal pemilik</option><option value="financing:drawing">Pendanaan: prive (ambil uang usaha untuk pribadi)</option></select></Field></div></details>{dateField}<Field label="Keterangan"><textarea name="title" required placeholder="Contoh: Bayar listrik toko"/></Field></>, (v,n) => {
    const type = v('type')
    const [group, kindOfFunding] = v('flow').split(':')
    const flow = group === 'capex' ? 'capex' : group === 'financing' ? 'financing' : 'operation'
    const funding: Funding | undefined = flow !== 'financing' ? undefined : kindOfFunding === 'loan' ? 'loan' : kindOfFunding === 'drawing' ? 'drawing' : 'equity'
    if (flow === 'capex' && type !== 'Pengeluaran') return setError('Pilih Pengeluaran untuk mencatat belanja aset.')
    if (flow === 'financing' && type === 'Transfer') return setError('Pilih Pemasukan atau Pengeluaran untuk mencatat pendanaan.')
    if (funding === 'equity' && type !== 'Pemasukan') return setError('Setoran modal dicatat sebagai Pemasukan.')
    if (funding === 'drawing' && type !== 'Pengeluaran') return setError('Prive dicatat sebagai Pengeluaran.')
    const entry: Transaction = { id: `TRX-${Date.now()}`, title: v('title'), type, flow, ...(funding && { funding }), amount: n('amount'), date: v('date'), method: v('method'), category: v('category') }
    setTransactions(prev => [entry, ...prev]); done('Transaksi berhasil dicatat.')
  })]
  if (['sale','purchase','pos'].includes(kind)) return [kind === 'purchase' ? 'Catat Pembelian' : kind === 'pos' ? 'Kasir / POS' : 'Catat Penjualan', <Commerce key={kind} kind={kind} items={items} partners={partners} cancel={() => setModal(null)} save={entry => {
    const purchase = kind === 'purchase'
    const newId = `${purchase ? 'PBL' : 'PJL'}-${Date.now()}`
    setItems(prev => prev.map(i => { const l = entry.lines?.find(a => a.item === i.id); return !l ? i : move(i, l.qty * (purchase ? 1 : -1), newId, entry.date, purchase ? averageCost(i, l.qty, l.qty * l.price) : i.cost) }))
    setTransactions(prev => [{ ...entry, id: newId }, ...prev]); open('transaction', newId); setNotice(purchase ? 'Pembelian tersimpan dan stok diperbarui.' : 'Penjualan berhasil dicatat.')
  }}/>]
  if (['transaction','receipt','payment'].includes(kind) && transaction) {
    const t = transaction
    if (kind === 'payment') return ['Catat Pembayaran', form(<><p className="subtitle">Sisa tagihan: {rupiah(t.amount - paid(t))}</p><Field label="Nominal pembayaran (Rp)"><input name="amount" type="number" min="1" max={t.amount - paid(t)} defaultValue={t.amount - paid(t)} required/></Field><Field label="Tanggal pembayaran"><input name="date" type="date" min={t.date} max={today()} required defaultValue={today()}/></Field></>, (v,n) => { const before = t; setTransactions(prev => prev.map(x => x.id === t.id ? { ...x, paid: paid(x) + n('amount'), payments: [...(x.payments ?? []), { date: v('date'), amount: n('amount') }] } : x)); doneUndoable(`Pembayaran ${rupiah(n('amount'))} dicatat.`, () => setTransactions(prev => prev.map(x => x.id === before.id ? before : x))); open('transaction', id) })]
    return [kind === 'receipt' ? 'Struk Penjualan' : 'Detail Transaksi', <><div className="flex items-center gap-3 pb-3"><Tile name={txIcon[t.type]} tone={isIn(t) ? 'mint' : 'rose'}/><div><strong>{kind === 'receipt' ? business.name : t.title}</strong><p className="subtitle">{t.id}</p></div></div>{row('Jenis transaksi', t.type)}{row('Tanggal', monthLabel(t.date,true))}{t.party && row(t.type === 'Pembelian' ? 'Supplier' : 'Pelanggan', t.party)}{t.category && row('Kategori', t.category)}{t.lines?.map(l => <div key={l.item}>{row(`${items.find(i => i.id === l.item)?.name || l.item} × ${units(l.qty)}`, rupiah(l.price * l.qty))}</div>)}{isNonCash(t) ? <>{row('Nilai barang', rupiah(t.amount))}{row('Uang', <Badge tone="blue">Tanpa uang masuk/keluar</Badge>)}<p className="subtitle">Dicatat otomatis dari perubahan stok, dinilai dengan biaya per satuan barang. {t.flow === 'financing' ? (t.funding === 'drawing' ? 'Mengurangi modal sebagai prive.' : 'Menambah modal pemilik.') : t.type === 'Pemasukan' ? 'Menambah laba sebagai pendapatan lain.' : 'Mengurangi laba sebagai beban.'}</p></> : <>{row('Total', rupiah(t.amount))}{row('Terbayar', rupiah(paid(t)))}{t.payments?.length ? <>{paid(t) - t.payments.reduce((a, p) => a + p.amount, 0) > 0 && row('· Dibayar saat transaksi', rupiah(paid(t) - t.payments.reduce((a, p) => a + p.amount, 0)))}{t.payments.map((p, i) => <div key={i}>{row(`· Pembayaran ${monthLabel(p.date)}`, rupiah(p.amount))}</div>)}</> : null}{row('Sisa tagihan', rupiah(t.amount - paid(t)))}{row('Metode', t.method || 'Tunai')}{row('Status', <Badge tone={paid(t) < t.amount ? 'amber' : 'mint'}>{paid(t) < t.amount ? 'Belum lunas' : 'Lunas'}</Badge>)}</>}{t.auto === 'production' && <p className="subtitle">Dicatat otomatis dari Catat Hasil Produksi. Sudah masuk HPP produk, jadi tidak dihitung lagi sebagai beban operasional.</p>}<div className="flex flex-wrap gap-2 pt-4">{kind === 'receipt' ? <Btn secondary onClick={() => open('transaction', id)}>Kembali ke Detail</Btn> : <>{t.type === 'Penjualan' && <Btn secondary onClick={() => open('receipt', id)}>Lihat Struk</Btn>}{paid(t) < t.amount && <Btn onClick={() => open('payment', id)}>Catat Pembayaran</Btn>}</>}</div>{kind !== 'receipt' && !t.auto && <DangerZone text={t.type === 'Penjualan' ? 'Barang dikembalikan ke stok dan transaksi dihapus dari laporan.' : t.type === 'Pembelian' ? 'Barang ditarik dari stok dan transaksi dihapus dari laporan.' : 'Transaksi dihapus dari kas dan laporan.'}><Btn danger onClick={() => open('delete', `tx:${t.id}`)}>Hapus Transaksi</Btn></DangerZone>}</>]
  }
  return null
}
