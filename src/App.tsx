import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { initialItems, initialTransactions, rupiah, today, type Item, type Transaction, type Order, type Recipe } from './data'

const glyphs: Record<string, ReactNode> = {
  logo: <><path d="m4 8 8-4 8 4-8 4-8-4Z"/><path d="m4 12 8 4 8-4M4 16l8 4 8-4"/></>,
  home: <><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z"/><path d="M9 21v-7h6v7"/></>,
  arrows: <><path d="M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4"/></>,
  box: <><path d="m12 3 9 5v8l-9 5-9-5V8l9-5ZM3 8l9 5 9-5m-9 5v8M7.5 5.5l9 5"/></>,
  factory: <><path d="M3 21V10l6 4V8l6 4V3h4l2 18H3Z"/><path d="M7 18h.01m5 0h.01m5 0h.01"/></>,
  chart: <><path d="M3 3v18h18M8 16v-4m5 4V8m5 8V5"/></>,
  cart: <><path d="M2 3h3l3 13h11l3-9H6"/><circle cx="9" cy="21" r="1"/><circle cx="18" cy="21" r="1"/></>,
  bag: <><rect x="4" y="7" width="16" height="14" rx="2"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></>,
  calc: <><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8m-7 4h.01m3 0h.01m3 0h.01m-6 4h.01m3 0h.01m3 0h.01m-6 3h.01m3 0h.01m3 0h.01"/></>,
  users: <><circle cx="9" cy="8" r="3"/><path d="M3 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 5a3 3 0 0 1 0 6m2 3a4 4 0 0 1 3 4v2"/></>,
  settings: <><circle cx="12" cy="12" r="3"/><path d="m10 3-.7 2.3-2 .9L5 5l-2 3 1.6 1.8v2.4L3 14l2 3 2.3-.9 2 1L10 20h4l.7-2.9 2-1 2.3.9 2-3-1.6-1.8V9.8L21 8l-2-3-2.3 1.2-2-.9L14 3Z"/></>,
  chevron: <path d="m9 18 6-6-6-6"/>, down: <path d="m6 9 6 6 6-6"/>, back: <path d="m14 18-6-6 6-6"/>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/></>,
  wallet: <><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 8V6l14-3v2m4 6h-6a2.5 2.5 0 0 0 0 5h6m-5-2.5h.01"/></>,
  incoming: <path d="M17 7 7 17M7 7v10h10"/>, outgoing: <path d="M7 17 17 7M7 7h10v10"/>,
  trend: <path d="m3 17 6-6 4 4 7-8m-5 0h5v5"/>, plus: <path d="M12 5v14M5 12h14"/>,
  receipt: <><path d="M5 3l2 2 2-2 3 2 3-2 2 2 2-2v18l-2-2-2 2-3-2-3 2-2-2-2 2V3Z"/><path d="M9 9h6m-6 4h6"/></>,
  alert: <><path d="M10.3 4.5 2.7 18a1.5 1.5 0 0 0 1.3 2.2h16a1.5 1.5 0 0 0 1.3-2.2L13.7 4.5a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 3h.01"/></>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>, search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></>,
  close: <path d="m6 6 12 12M18 6 6 18"/>, check: <path d="m5 12 4 4L19 6"/>, more: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
  store: <><path d="M3 9l2-5h14l2 5v2a3 3 0 0 1-5 2 3 3 0 0 1-4 0 3 3 0 0 1-4 0 3 3 0 0 1-5-2V9Zm2 5v6h14v-6M10 20v-4h4v4M3 9h18"/></>,
  eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/></>,
  cloud: <><path d="M6 18h12a4 4 0 1 0-.6-8 6 6 0 0 0-11.5 1A3.5 3.5 0 0 0 6 18Z"/></>,
}
function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">{glyphs[name] || glyphs.box}</svg>
}
const mainNav = [['Beranda', 'home'], ['Transaksi', 'arrows'], ['Stok', 'box'], ['Produksi', 'factory'], ['Laporan', 'chart']]
const businessNav = [['Penjualan', 'cart'], ['Pembelian', 'bag'], ['HPP', 'calc'], ['Mitra', 'users']]
const quick = [['Tambah Penjualan', 'cart', 'violet', 'sale'], ['Catat Pengeluaran', 'receipt', 'rose', 'expense'], ['Tambah Pembelian', 'bag', 'blue', 'purchase'], ['Buat Produksi', 'factory', 'mint', 'production']]
const reportNames = ['Laba Rugi', 'Arus Kas', 'Neraca', 'Laporan Penjualan', 'Persediaan', 'Laporan HPP', 'Piutang', 'Utang']
const txIcon: Record<string, string> = { Penjualan: 'cart', Pembelian: 'bag', Pemasukan: 'incoming', Pengeluaran: 'receipt', Transfer: 'arrows' }
const monthLabel = (date: string, year = false) => new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', ...(year && { year: 'numeric' }) }).format(new Date(`${date}T12:00:00`))
const isIn = (t: Transaction) => ['Penjualan', 'Pemasukan'].includes(t.type)
const isOut = (t: Transaction) => ['Pembelian', 'Pengeluaran'].includes(t.type)
const paid = (t: Transaction) => t.paid ?? t.amount
const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)
const cashMovements = (t: Transaction): Transaction[] => {
  if (!isIn(t) && !isOut(t)) return []
  const payments = t.payments ?? []
  const first = paid(t) - sum(payments.map(p => p.amount))
  return [{ date: t.date, amount: first }, ...payments].filter(p => p.amount > 0).map(p => ({ ...t, date: p.date, paid: p.amount }))
}
const units = (value: number) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(value)
const subDate = (n: number, from = today()) => { const d = new Date(`${from}T12:00:00`); d.setDate(d.getDate() - n); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

function Badge({ children, tone = 'mint' }: { children: ReactNode; tone?: string }) { return <span className={`badge ${tone}`}>{children}</span> }
function Tile({ name, tone }: { name: string; tone: string }) { return <span className={`icon-tile ${tone}`}><Icon name={name} /></span> }
function Empty({ title, text }: { title: string; text: string }) { return <div className="grid justify-items-center gap-2 py-10 text-center"><Tile name="box" tone="violet"/><strong>{title}</strong><p className="text-sm text-muted">{text}</p></div> }
function Btn({ children, onClick, icon, secondary, type = 'button', disabled }: { children: ReactNode; onClick?: () => void; icon?: string; secondary?: boolean; type?: 'button' | 'submit'; disabled?: boolean }) {
  return <button type={type} onClick={onClick} disabled={disabled} className={secondary ? 'btn btn-secondary' : 'btn btn-primary'}>{icon && <Icon name={icon} size={17}/>} {children}</button>
}
function Field({ label, children }: { label: string; children: ReactNode }) { return <label className="field"><span>{label}</span>{children}</label> }
function Dialog({ title, close, full, children, feedback }: { title: string; close: () => void; full?: boolean; children: ReactNode; feedback: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => { const d = ref.current; d?.showModal(); return () => d?.close() }, [])
  return <dialog ref={ref} className={`dialog${full ? ' dialog-full' : ''}`} aria-labelledby="modal-heading" onCancel={e => { e.preventDefault(); close() }} onClick={e => { if (e.target === e.currentTarget) close() }}>
    <header className="dialog-header"><h2 id="modal-heading">{title}</h2><button className="icon-button" aria-label="Tutup" autoFocus onClick={close}><Icon name="close"/></button></header>
    <div className="dialog-body">{children}</div>{feedback}
  </dialog>
}

function Trend({ list, start, end }: { list: Transaction[]; start: string; end: string }) {
  const [series, setSeries] = useState('Semua')
  const [active, setActive] = useState<number | null>(null)
  const days = Math.max(1, Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1)
  const count = Math.min(days, 7)
  const ticks = count <= 4 ? Array.from({ length: count }, (_, i) => i) : [0, Math.round((count - 1) / 3), Math.round((count - 1) * 2 / 3), count - 1]
  const buckets = Array.from({ length: count }, (_, i) => {
    const first = subDate(-Math.floor(i * days / count), start)
    const last = subDate(1 - Math.floor((i + 1) * days / count), start)
    const slice = list.filter(t => t.date >= first && t.date <= last)
    const income = sum(slice.filter(isIn).map(paid)), expense = sum(slice.filter(isOut).map(paid))
    return { first, income, expense, profit: income - expense }
  })
  const step = Math.max(250000, Math.ceil(Math.max(...buckets.flatMap(b => [b.income, b.expense, b.profit])) / 1000000) * 250000)
  const bottom = series === 'Laba' ? Math.min(0, Math.floor(Math.min(...buckets.map(b => b.profit)) / step) * step) : 0
  const max = step * 4
  const xx = (i: number) => buckets.length === 1 ? 275 : 9 + (532 / (buckets.length - 1)) * i
  const yy = (v: number) => 130 - ((v - bottom) / (max - bottom)) * 122
  const points = (key: 'income' | 'expense' | 'profit') => buckets.map((b, i) => [xx(i), yy(b[key])])
  const path = (p: number[][]) => p.map(([x, y], i) => {
    if (!i) return `M${x},${y}`
    const [px, py] = p[i - 1], mid = (px + x) / 2
    return `C${mid},${py} ${mid},${y} ${x},${y}`
  }).join(' ')
  const line = points(series === 'Laba' ? 'profit' : series === 'Pengeluaran' ? 'expense' : 'income')
  const mainColor = series === 'Pengeluaran' ? '#11a69b' : '#5444e8'
  return <section className="panel chart-panel">
    <div className="flex flex-wrap items-start justify-between gap-2"><div><h2>Performa Keuangan</h2><p className="subtitle">Pantau arus kas bisnis kamu.</p></div><select className="compact-select" aria-label="Tren keuangan" value={series} onChange={e => { setSeries(e.target.value); setActive(null) }}>{['Semua', 'Pemasukan', 'Pengeluaran', 'Laba'].map(v => <option key={v}>{v}</option>)}</select></div>
    <div className="chart-frame">
      <div className="chart-axis">{[4, 3, 2, 1, 0].map(i => { const value = bottom + (max - bottom) * i / 4; return <span key={i}>{value ? `${units(value / 1000000)} jt` : '0'}</span> })}</div>
      <div className="min-w-0 flex-1">
        <div className="plot">
          <svg viewBox="0 0 550 138" preserveAspectRatio="none" aria-label="Grafik tren keuangan" role="img">
            <defs><linearGradient id="trend-fill" x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox"><stop stopColor={mainColor} stopOpacity=".16"/><stop offset="1" stopColor={mainColor} stopOpacity=".015"/></linearGradient></defs>
            {[8, 38.5, 69, 99.5, 130].map(y => <path key={y} d={`M0 ${y}H550`} stroke="#e8eaf3" strokeDasharray="4 4" vectorEffect="non-scaling-stroke"/>)}
            {line.length > 1 && <path d={`${path(line)} L${line.at(-1)?.[0]},130 L${line[0][0]},130 Z`} fill="url(#trend-fill)"/>}
            {series === 'Semua' && <path d={path(points('expense'))} fill="none" stroke="#11a69b" strokeWidth="2" vectorEffect="non-scaling-stroke"/>}
            <path d={path(line)} fill="none" stroke={mainColor} strokeWidth="2.5" vectorEffect="non-scaling-stroke"/>
            {line.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={active === i ? 4 : 2.6} fill="white" stroke={mainColor} strokeWidth="1.5" vectorEffect="non-scaling-stroke"/>)}
          </svg>
          {active !== null && buckets[active] && <div className="chart-tooltip">{monthLabel(buckets[active].first)} · {rupiah(series === 'Laba' ? buckets[active].profit : series === 'Pengeluaran' ? buckets[active].expense : buckets[active].income)}</div>}
        </div>
        <div className="chart-dates">{ticks.map(i => <button type="button" aria-pressed={active === i} key={buckets[i].first} onClick={() => setActive(active === i ? null : i)}>{monthLabel(buckets[i].first)}</button>)}</div>
      </div>
    </div>
    <div className="legend">{(series === 'Semua' ? ['Pemasukan', 'Pengeluaran'] : [series]).map(v => <span key={v}><i className={v === 'Pengeluaran' ? 'teal-dot' : ''}/>{v}</span>)}</div>
  </section>
}

type Modal = { kind: string; id?: string }
export default function App() {
  const [page, setPage] = useState('Beranda')
  const [items, setItems] = useState(initialItems)
  const [transactions, setTransactions] = useState(initialTransactions)
  const [business, setBusiness] = useState({ name: '21 Snack Batam', category: 'Makanan & Minuman', type: 'Hybrid', address: 'Batam, Kepulauan Riau', phone: '081234567321' })
  const [owner, setOwner] = useState('Rizky Pratama')
  const [opening, setOpening] = useState(11015000)
  const [reserve, setReserve] = useState(2500000)
  const [modal, setModal] = useState<Modal | null>(null)
  const [notice, setNotice] = useState('')
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('Semua')
  const [customerFilter, setCustomerFilter] = useState('')
  const [channelFilter, setChannelFilter] = useState('Semua')
  const [productFilter, setProductFilter] = useState('Semua')
  const [start, setStart] = useState(subDate(29))
  const [end, setEnd] = useState(today())
  const [recipes, setRecipes] = useState<Recipe[]>([{ id: 'R01', name: 'Resep Keripik Pisang Original', product: 'P01', ingredients: [{ item: 'B01', qty: .15 }, { item: 'B02', qty: .04 }, { item: 'B03', qty: .015 }] }])
  const [orders, setOrders] = useState<Order[]>([])
  const [partners, setPartners] = useState([{ name: 'UD Sumber Pangan', type: 'Supplier' }, { name: 'Toko Oleh-Oleh Batam', type: 'Reseller' }])
  const [online, setOnline] = useState(navigator.onLine)
  const [prefs, setPrefs] = useState({ units: 'pcs, kg, liter', categories: 'Penjualan, Bahan baku, Operasional' })
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update) }
  }, [])
  useEffect(() => { if (notice) { const timer = window.setTimeout(() => setNotice(''), 4200); return () => clearTimeout(timer) } }, [notice])
  const go = (target: string, category = 'Semua') => { setPage(target); setQuery(''); setFilter(category); setCustomerFilter(''); setProductFilter('Semua'); setChannelFilter('Semua'); setModal(null); window.scrollTo(0, 0) }
  const open = (kind: string, id?: string) => { setError(''); setModal({ kind, id }) }
  const done = (text: string) => { setModal(null); setError(''); setNotice(text) }
  const inPeriod = (t: Transaction) => t.date >= start && t.date <= end
  const current = transactions.filter(inPeriod)
  const movements = transactions.flatMap(cashMovements)
  const periodMovements = movements.filter(inPeriod)
  const income = sum(periodMovements.filter(isIn).map(paid)), expenses = sum(periodMovements.filter(isOut).map(paid))
  const sales = current.filter(t => t.type === 'Penjualan')
  const revenue = sum(current.filter(t => isIn(t) && t.flow !== 'financing').map(t => t.amount))
  const cogs = sum(sales.map(t => t.cost || 0))
  const operations = sum(current.filter(t => t.type === 'Pengeluaran' && (!t.flow || t.flow === 'operation')).map(t => t.amount))
  const net = revenue - cogs - operations
  const cashEffect = (t: Transaction) => isIn(t) ? paid(t) : isOut(t) ? -paid(t) : 0
  const cash = opening + sum(movements.filter(t => t.date <= today()).map(cashEffect))
  const operatingCash = sum(periodMovements.filter(t => !t.flow || t.flow === 'operation').map(cashEffect))
  const capex = sum(periodMovements.filter(t => t.flow === 'capex' && isOut(t)).map(paid))
  const fcf = operatingCash - capex
  const low = items.filter(i => i.qty <= i.min)
  const receivables = transactions.filter(t => isIn(t) && paid(t) < t.amount)
  const payables = transactions.filter(t => isOut(t) && paid(t) < t.amount)
  const dueSoon = payables.filter(t => t.date <= today() && (!t.dueDate || t.dueDate <= subDate(-30)))
  const dueTotal = sum(dueSoon.map(t => t.amount - paid(t)))
  const availableCash = cash - dueTotal - reserve
  const stockValue = sum(items.map(i => i.qty * i.cost))
  const periodDays = Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1
  const previous = transactions.filter(t => t.date >= subDate(periodDays, start) && t.date < start)
  const periodChange = (amount: number, base: number) => base ? `${amount >= base ? '+' : '−'}${units(Math.abs((amount - base) / base) * 100)}%` : '—'
  const greeting = new Date().getHours() < 11 ? 'Selamat pagi' : new Date().getHours() < 15 ? 'Selamat siang' : new Date().getHours() < 19 ? 'Selamat sore' : 'Selamat malam'
  const move = (item: Item, delta: number, note: string, date = today(), cost = item.cost): Item => ({ ...item, qty: Math.round((item.qty + delta) * 10000) / 10000, cost, moves: [{ date, delta, note }, ...item.moves] })
  const matching = (text: string) => text.toLocaleLowerCase('id').includes(query.trim().toLocaleLowerCase('id'))
  const periodText = `${monthLabel(start)} – ${monthLabel(end, true)}`
  const txList = (list: Transaction[], full = false) => <div className="record-list">{!list.length ? <Empty title="Belum ada transaksi." text="Coba ubah filter atau catat transaksi baru."/> : list.map(t => <button className="record" key={t.id} onClick={() => open('transaction', t.id)}><Tile name={txIcon[t.type]} tone={isIn(t) ? 'mint' : t.type === 'Transfer' ? 'blue' : 'rose'}/><span className="record-text"><strong>{t.title}</strong><small>{t.type} · {monthLabel(t.date, full)}{full && t.party ? ` · ${t.party}` : ''}</small></span><span className="record-amount"><strong className={isIn(t) ? 'text-positive' : ''}>{isIn(t) ? '+' : isOut(t) ? '−' : ''}{rupiah(t.amount)}</strong><Badge tone={paid(t) < t.amount ? 'amber' : 'mint'}>{paid(t) < t.amount ? 'Belum lunas' : 'Selesai'}</Badge></span></button>)}</div>
  const itemList = (list: Item[]) => <div className="record-list">{!list.length ? <Empty title="Belum ada item di sini." text="Ubah filter atau tambahkan item untuk mulai mengelola stok."/> : list.map(i => <button className="record" key={i.id} onClick={() => open('item-detail', i.id)}><Tile name="box" tone={i.type === 'Bahan Baku' ? 'amber' : 'violet'}/><span className="record-text"><strong>{i.name}</strong><small>{i.id} · {i.type} · {i.category}</small></span><span className="record-amount"><strong>{units(i.qty)} {i.unit}</strong><Badge tone={i.qty <= i.min ? 'amber' : 'mint'}>{i.qty <= i.min ? 'Stok rendah' : 'Stok aman'}</Badge></span></button>)}</div>
  const pageHead = (title: string, text: string, action?: ReactNode) => <div className="page-head"><div><h1>{title}</h1><p className="subtitle">{text}</p></div>{action}</div>
  const stats = (entries: [string, string][]) => <div className="mini-stats">{entries.map(([label, value]) => <div className="panel" key={label}><p className="subtitle mt-0">{label}</p><strong>{value}</strong></div>)}</div>
  const fieldsFooter = (label = 'Simpan', disabled = false) => <div className="form-footer"><Btn secondary onClick={() => setModal(null)}>Batal</Btn><Btn type="submit" disabled={disabled}>{label}</Btn></div>
  const onForm = (e: FormEvent<HTMLFormElement>, fn: (v: (key: string) => string, n: (key: string) => number) => void) => {
    e.preventDefault()
    setError('')
    const data = new FormData(e.currentTarget)
    const v = (key: string) => String(data.get(key) ?? '').trim()
    fn(v, key => Number(v(key)))
  }
  const periodsButton = <Btn secondary icon="calendar" onClick={() => open('period')}>{periodText}</Btn>

  function dashboard() {
    const metrics = [
      ['Pemasukan', income, 'incoming', 'mint'],
      ['Pengeluaran', expenses, 'outgoing', 'rose'],
      ['Laba Bersih', net, 'trend', 'blue'],
    ] as const
    return <>
      <div className="page-head dashboard-head"><div><div className="eyebrow"><span/> RINGKASAN BISNIS</div><h1>{greeting}, {owner.split(' ')[0]}.</h1><p className="subtitle">Ini ringkasan kondisi bisnis {business.name} hari ini.</p></div><Btn icon="plus" onClick={() => open('add')}>Tambah Transaksi</Btn></div>
      <section className="overview"><div className="section-title"><h2>Ringkasan Keuangan</h2><button className="period-note" onClick={() => open('period')}><Icon name="calendar" size={16}/>{periodText}</button></div>
        <div className="metrics">
          <div className="cash-card">
            <svg className="cash-decoration" viewBox="0 0 240 164" preserveAspectRatio="xMaxYMax slice" aria-hidden="true"><path d="M-18 163c30-17 46-13 68-38s38-13 59-28 15-30 43-38 28 2 49-18 24-29 46-38v180H-18Z" fill="#a89dff" opacity=".13"/><path d="M-18 163c30-17 46-13 68-38s38-13 59-28 15-30 43-38 28 2 49-18 24-29 46-38" fill="none" stroke="#bcb1ff" strokeOpacity=".65" strokeWidth="2"/><path d="M54 169c23-18 41-16 61-33s37-11 58-28 28-28 73-36M116 169c15-10 27-11 50-24s45-34 80-34" fill="none" stroke="#a397ff" strokeOpacity=".26"/></svg>
            <span className="cash-icon"><Icon name="wallet" size={22}/></span><p>Saldo Kas</p><strong>{rupiah(cash)}</strong><span className="cash-caption">Total saldo saat ini</span>
          </div>
          <button className="panel record col-span-full border-b px-3 last:border-b" onClick={() => open('available-cash')}><Tile name="wallet" tone="mint"/><span className="record-text"><strong>Kas Siap Pakai</strong><small>Estimasi hari ini</small></span><strong className="text-positive">{rupiah(Math.max(0, availableCash))}</strong><Icon name="chevron" size={16}/></button>
          {metrics.map(([label, value, icon, tone]) => <div className="metric panel" key={label}><Tile name={icon} tone={tone}/><p>{label}</p><strong>{rupiah(value)}</strong></div>)}
        </div>
      </section>
      <section className="quick-section"><div className="section-title"><h2>Aksi Cepat</h2></div><div className="quick-grid">{quick.map(([label, icon, tone, kind]) => <button key={kind} className="quick-button" onClick={() => open(kind)}><Tile name={icon} tone={tone}/><strong>{label}</strong><Icon name="chevron" size={16}/></button>)}</div></section>
      <div className="insights">
        <Trend list={periodMovements} start={start} end={end}/>
        <section className="panel stock-panel"><div className="flex items-start justify-between gap-3"><div><h2>Pantauan Stok</h2><p className="subtitle">Cek persediaan yang perlu diisi.</p></div><Tile name="box" tone="violet"/></div>
          <button className="stock-alert" onClick={() => go('Stok', 'Stok rendah')}><Icon name="alert" size={18}/><strong>{low.length} item stok rendah</strong><Icon name="chevron" size={16}/></button>
          <div className="stock-rows">{(low.length ? low : items).slice(0, 3).map(i => <button key={i.id} onClick={() => open('item-detail', i.id)}><span className={`stock-icon ${i.qty <= i.min ? 'amber' : 'mint'}`}><Icon name={i.type === 'Bahan Baku' ? 'bag' : 'box'} size={17}/></span><span className="record-text"><strong>{i.name}</strong><small>{i.type}</small></span><span className={i.qty <= i.min ? 'text-warning' : 'text-positive'}>{units(i.qty)} {i.unit}</span></button>)}</div>
          <button className="text-link" onClick={() => go('Stok')}>Lihat semua stok <Icon name="arrow" size={16}/></button>
        </section>
      </div>
      <section className="panel activity"><div className="flex flex-wrap items-center justify-between gap-2 px-5 pt-4"><div><h2>Aktivitas Terbaru</h2><p className="subtitle">Transaksi terakhir bisnis kamu.</p></div><button className="text-link" onClick={() => go('Transaksi')}>Lihat semua transaksi <Icon name="arrow" size={16}/></button></div>{txList(transactions.slice(0, 4))}</section>
    </>
  }

  function content(page: string, embedded = false) {
    const reportStats = (entries: [string, string][]) => !embedded ? stats(entries) : <dl className="panel mb-3 px-3">{entries.map(([label, value], i) => <div className={`detail-row last:border-b-0 ${i === entries.length - 1 ? 'font-semibold' : ''}`} key={label}><dt className="min-w-0 text-muted">{label}</dt><dd className="min-w-0 text-right font-semibold tabular-nums">{value}</dd></div>)}</dl>
    if (page === 'Beranda') return dashboard()
    if (['Transaksi', 'Penjualan', 'Pembelian'].includes(page)) {
      const list = current.filter(t => (page === 'Transaksi' || t.type === page) && (filter === 'Semua' || (filter === 'Belum lunas' ? paid(t) < t.amount : t.type === filter)) && matching(`${t.title} ${t.id} ${t.party || ''}`) && (!customerFilter || t.party?.toLowerCase().includes(customerFilter.toLowerCase())) && (productFilter === 'Semua' || t.item === productFilter || t.lines?.some(line => line.item === productFilter)) && (channelFilter === 'Semua' || t.channel === channelFilter))
      return <>{pageHead(page, page === 'Transaksi' ? 'Lihat dan catat semua pergerakan kas bisnis.' : page === 'Penjualan' ? 'Kelola pesanan dan pembayaran pelanggan.' : 'Catat pembelian barang dari supplier.', <div className="flex flex-wrap gap-2">{page === 'Penjualan' && <Btn secondary icon="cart" onClick={() => open('pos')}>Buka POS</Btn>}<Btn icon="plus" onClick={() => open(page === 'Penjualan' ? 'sale' : page === 'Pembelian' ? 'purchase' : 'cash')}>Tambah {page}</Btn></div>)}
        {page === 'Penjualan' && stats([['Total penjualan', rupiah(sum(sales.map(t => t.amount)))], ['Transaksi penjualan', String(sales.length)], ['Pendapatan diterima', rupiah(sum(sales.map(paid)))], ['Belum dibayar', rupiah(sum(sales.map(t => t.amount - paid(t))))]])}
        {page === 'Pembelian' && stats([['Pembelian periode ini', rupiah(sum(current.filter(t => t.type === 'Pembelian').map(t => t.amount)))], ['Tagihan pembelian', rupiah(sum(payables.filter(t => t.type === 'Pembelian').map(t => t.amount - paid(t))))]])}
        <section className="panel"><div className="toolbar"><Search value={query} set={setQuery} placeholder="Cari transaksi…"/><select aria-label="Kategori transaksi" value={filter} onChange={e => setFilter(e.target.value)}>{(page === 'Transaksi' ? ['Semua', 'Pemasukan', 'Pengeluaran', 'Pembelian', 'Penjualan', 'Transfer'] : ['Semua', 'Belum lunas']).map(x => <option key={x}>{x}</option>)}</select>{periodsButton}</div>
        {page === 'Penjualan' && <div className="toolbar pt-0"><input aria-label="Pelanggan" placeholder="Filter pelanggan" value={customerFilter} onChange={e => setCustomerFilter(e.target.value)}/><select aria-label="Produk" value={productFilter} onChange={e => setProductFilter(e.target.value)}><option>Semua</option>{items.filter(i => i.type !== 'Bahan Baku').map(i => <option key={i.id} value={i.id}>{i.name}</option>)}</select><select aria-label="Saluran penjualan" value={channelFilter} onChange={e => setChannelFilter(e.target.value)}>{['Semua', 'Toko', 'Online', 'Reseller'].map(x => <option key={x}>{x}</option>)}</select></div>}{txList(list, true)}</section></>
    }
    if (page === 'Stok') return <>{pageHead('Stok', 'Kelola persediaan dan pergerakan barang bisnis kamu.', <Btn icon="plus" onClick={() => open('item')}>Tambah Item</Btn>)}{stats([['Total item', String(items.length)], ['Bahan baku', String(items.filter(i => i.type === 'Bahan Baku').length)], ['Produk jadi', String(items.filter(i => i.type === 'Produk Jadi').length)], ['Barang dagang', String(items.filter(i => i.type === 'Barang Dagang').length)], ['Stok rendah', String(low.length)]])}<section className="panel"><div className="toolbar"><Search value={query} set={setQuery} placeholder="Cari nama item atau SKU…"/><select aria-label="Jenis dan status stok" value={filter} onChange={e => setFilter(e.target.value)}>{['Semua', 'Stok rendah', 'Bahan Baku', 'Produk Jadi', 'Barang Dagang'].map(x => <option key={x}>{x}</option>)}</select></div>{itemList(items.filter(i => matching(`${i.name} ${i.id} ${i.category}`) && (filter === 'Semua' || (filter === 'Stok rendah' ? i.qty <= i.min : i.type === filter))))}</section></>
    if (page === 'Produksi') return <>{pageHead('Produksi', 'Rencanakan produksi dan catat hasil setiap batch.', <Btn icon="plus" onClick={() => open('production')}>Buat Produksi Baru</Btn>)}{stats([['Direncanakan', String(orders.filter(o => o.status === 'Direncanakan').length)], ['Sedang berjalan', String(orders.filter(o => o.status === 'Berjalan').length)], ['Selesai', String(orders.filter(o => o.status === 'Selesai').length)]])}<div className="module-grid"><section className="panel padded"><div className="section-title"><h2>Riwayat Produksi</h2><select aria-label="Status produksi" value={filter} onChange={e => setFilter(e.target.value)}>{['Semua', 'Direncanakan', 'Berjalan', 'Selesai'].map(s => <option key={s}>{s}</option>)}</select></div>{!orders.filter(o => filter === 'Semua' || o.status === filter).length ? <Empty title="Belum ada aktivitas produksi." text="Buat produksi baru untuk mencatat hasil dan biayanya."/> : orders.filter(o => filter === 'Semua' || o.status === filter).map(o => <button key={o.id} className="record" onClick={() => open('order', o.id)}><Tile name="factory" tone="mint"/><span className="record-text"><strong>{items.find(i => i.id === o.product)?.name}</strong><small>{o.id} · {monthLabel(o.date)} · Target {o.target}</small></span><Badge tone={o.status === 'Selesai' ? 'mint' : 'blue'}>{o.status}</Badge></button>)}</section><section className="panel padded"><div className="section-title"><h2>Resep Produksi</h2><Btn secondary icon="plus" onClick={() => open('recipe')}>Resep</Btn></div>{recipes.map(r => <button className="record" key={r.id} onClick={() => open('recipe', r.id)}><Tile name="receipt" tone="violet"/><span className="record-text"><strong>{r.name}</strong><small>{r.ingredients.length} bahan · {rupiah(sum(r.ingredients.map(a => a.qty * (items.find(i => i.id === a.item)?.cost || 0))))} / unit</small></span><Icon name="chevron" size={17}/></button>)}</section></div></>
    if (page === 'HPP' || page === 'Laporan HPP') {
      const completed = orders.filter(o => o.status === 'Selesai' && (page === 'HPP' || (o.date >= start && o.date <= end)))
      return <>{!embedded && pageHead('Harga Pokok Produksi', 'Bandingkan biaya produksi per unit dengan harga jual.', page === 'Laporan HPP' ? periodsButton : undefined)}<section className="panel padded">{!completed.length ? <Empty title="Belum ada hasil produksi." text="Selesaikan satu batch produksi untuk melihat HPP aktual."/> : completed.map(o => { const product = items.find(i => i.id === o.product); const hpp = o.good ? (o.total || 0) / o.good : 0; const price = product?.price || 0; return <button className="record" key={o.id} onClick={() => open('hpp', o.id)}><Tile name="calc" tone="violet"/><span className="record-text"><strong>{product?.name}</strong><small>{o.id} · Total biaya {rupiah(o.total || 0)} · Harga jual {rupiah(price)}</small></span><span className="record-amount"><strong>{o.good ? rupiah(hpp) : '—'} / unit</strong><Badge tone={price < hpp ? 'rose' : 'mint'}>Margin {price && o.good ? `${units((price - hpp) / price * 100)}%` : '—'}</Badge></span></button> })}{!embedded && <Btn secondary icon="factory" onClick={() => go('Produksi')}>Ke Produksi</Btn>}</section></>
    }
    if (page === 'Laporan') {
      const icons = ['chart', 'arrows', 'wallet', 'cart', 'box', 'calc', 'incoming', 'outgoing']
      return <>{pageHead('Laporan Keuangan', 'Lihat semua laporan dalam satu halaman, atau buka laporan yang ingin kamu fokuskan.', periodsButton)}
        <details className="panel mb-5 px-3">
          <summary className="cursor-pointer rounded-lg py-3 font-semibold text-[#4937cb]">Pilih satu laporan</summary>
          <div className="report-grid pb-3">{reportNames.map((name, i) => <button key={name} className="panel report-tile" onClick={() => go(name)}><Tile name={icons[i]} tone={i % 2 ? 'mint' : 'violet'}/><strong>{name.replace('Laporan ', '')}</strong></button>)}</div>
        </details>
        <div className="grid gap-6">{reportNames.map((name, i) => <section key={name} aria-labelledby={`report-${i}`}>
          <div className="mb-2 flex items-center gap-2"><Tile name={icons[i]} tone={i % 2 ? 'mint' : 'violet'}/><h2 className="min-w-0 flex-1" id={`report-${i}`}>{name.replace('Laporan ', '')}</h2><button className="text-link" aria-label={`Buka laporan ${name.replace('Laporan ', '')}`} onClick={() => go(name)}>Buka <Icon name="chevron" size={16}/></button></div>
          {name === 'Neraca' && <p className="subtitle mb-2">Posisi bisnis saat ini, bukan saldo historis untuk periode terpilih.</p>}
          {name === 'Persediaan' && <p className="subtitle mb-2">Stok saat ini; riwayat pergerakan mengikuti periode terpilih.</p>}
          {content(name, true)}
        </section>)}</div>
      </>
    }
    if (reportNames.includes(page)) {
      const priorCash = opening + sum(movements.filter(t => t.date < start).map(cashEffect))
      const previousNet = sum(previous.filter(t => isIn(t) && t.flow !== 'financing').map(t => t.amount)) - sum(previous.filter(t => t.type === 'Pengeluaran' && (!t.flow || t.flow === 'operation')).map(t => t.amount)) - sum(previous.filter(t => t.type === 'Penjualan').map(t => t.cost || 0))
      const dimension = (key: (t: Transaction) => string) => {
        const totals = new Map<string, number>()
        sales.forEach(t => { const k = key(t); totals.set(k, (totals.get(k) || 0) + t.amount) })
        return [...totals.entries()].sort((a, b) => b[1] - a[1])
      }
      const best = new Map<string, number>()
      sales.forEach(t => (t.lines || (t.item ? [{ item: t.item, qty: t.qty || 0 }] : [])).forEach(l => best.set(l.item, (best.get(l.item) || 0) + l.qty)))
      const lists = page === 'Piutang' ? receivables.filter(inPeriod) : page === 'Utang' ? payables.filter(inPeriod) : page === 'Laporan Penjualan' ? sales : page === 'Arus Kas' ? transactions.filter(t => periodMovements.some(m => m.id === t.id)) : current
      return <>{!embedded && pageHead(page, page === 'Neraca' ? 'Posisi bisnis saat ini, bukan saldo historis untuk periode terpilih.' : 'Tinjau ringkasan dan rincian catatan bisnis.', periodsButton)}
        {page === 'Laba Rugi' && reportStats([['Pendapatan', rupiah(revenue)], ['Harga pokok penjualan', rupiah(cogs)], ['Laba kotor', rupiah(revenue - cogs)], ['Beban operasional', rupiah(operations)], ['Laba bersih', rupiah(net)], ...(!embedded ? [['vs. periode sebelumnya', periodChange(net, previousNet)] as [string, string]] : [])])}
        {page === 'Arus Kas' && <>{reportStats([['Saldo awal', rupiah(priorCash)], ['Kas masuk', rupiah(income)], ['Kas keluar', rupiah(expenses)], ['Saldo akhir', rupiah(priorCash + income - expenses)]])}
          <section className="panel padded mb-3"><div className="flex items-center gap-3"><Tile name="trend" tone="mint"/><div className="min-w-0 flex-1"><h2>Arus Kas Bebas (FCF)</h2><p className="subtitle">Kas dari operasi setelah belanja aset.</p></div></div><dl className="mt-3">
            {[['Arus kas operasi bersih', operatingCash], ['Belanja aset', -capex], ['Arus kas bebas', fcf]].map(([label, value], i) => <div className="detail-row last:border-b-0" key={label}><dt className={i === 2 ? 'font-bold' : 'text-muted'}>{label}</dt><dd className={`text-right font-bold tabular-nums ${i === 2 ? fcf < 0 ? 'text-[#a12446]' : 'text-positive' : ''}`}>{rupiah(Number(value))}</dd></div>)}
          </dl></section><div className="mb-3"><Trend list={periodMovements} start={start} end={end}/></div></>}
        {page === 'Neraca' && reportStats([['Saldo kas saat ini', rupiah(cash)], ['Nilai persediaan', rupiah(stockValue)], ['Piutang usaha', rupiah(sum(receivables.map(t => t.amount - paid(t))))], ['Utang usaha', rupiah(sum(payables.map(t => t.amount - paid(t))))], ['Aset bersih tercatat', rupiah(cash + stockValue + sum(receivables.map(t => t.amount - paid(t))) - sum(payables.map(t => t.amount - paid(t))))]])}
        {page === 'Persediaan' ? <>{stats([['Item aktif', String(items.length)], ['Nilai persediaan', rupiah(stockValue)], ['Stok rendah', String(low.length)]])}<section className="panel">{itemList(items)}</section><section className="panel padded mt-5"><h2>Pergerakan stok</h2>{items.flatMap(i => i.moves.map(m => ({ ...m, name: i.name, unit: i.unit }))).filter(m => m.date >= start && m.date <= end).sort((a, b) => b.date.localeCompare(a.date)).map((m, i) => <div className="detail-row" key={i}><span>{m.name} · {m.note} · {monthLabel(m.date)}</span><strong>{m.delta >= 0 ? '+' : ''}{units(m.delta)} {m.unit}</strong></div>)}</section></> : <>
        {page === 'Laporan Penjualan' && <>{stats([['Pendapatan penjualan', rupiah(sum(sales.map(t => t.amount)))], ['Transaksi', String(sales.length)]])}<div className="module-grid mb-5">{([['Produk terlaris', [...best.entries()].sort((a,b) => b[1]-a[1]).map(([k,v]) => [items.find(i => i.id === k)?.name || k, `${units(v)} unit`])], ['Per pelanggan', dimension(t => t.party || 'Pelanggan umum').map(([k,v]) => [k, rupiah(v)])], ['Per saluran', dimension(t => t.channel || 'Toko').map(([k,v]) => [k, rupiah(v)])], ['Per tanggal', dimension(t => monthLabel(t.date)).map(([k,v]) => [k, rupiah(v)])]] as [string, string[][]][]).map(([title, rows]) => <section className="panel padded" key={title}><h2>{title}</h2>{rows.length ? rows.slice(0,5).map(([k,v]) => <div key={k} className="detail-row"><span>{k}</span><strong>{v}</strong></div>) : <p className="subtitle">Belum ada data pada periode ini.</p>}</section>)}</div></>}
        {['Piutang','Utang'].includes(page) && stats([['Belum dibayar pada periode ini', rupiah(sum(lists.map(t => t.amount - paid(t))))]])}
        {embedded ? page !== 'Neraca' && <details className="panel"><summary className="cursor-pointer rounded-lg px-3 py-3 font-semibold">Rincian transaksi ({lists.length})</summary>{txList(lists, true)}</details> : <section className="panel"><h2 className="px-5 pt-5">Rincian Transaksi</h2>{txList(lists, true)}</section>}</>}
      </>
    }
    if (page === 'Mitra') return <>{pageHead('Mitra Bisnis','Kelola daftar supplier dan reseller.',<Btn icon="plus" onClick={() => open('partner')}>Tambah Mitra</Btn>)}<section className="panel"><div className="toolbar"><Search value={query} set={setQuery} placeholder="Cari mitra…"/><select aria-label="Jenis mitra" value={filter} onChange={e => setFilter(e.target.value)}>{['Semua','Supplier','Reseller'].map(x => <option key={x}>{x}</option>)}</select></div>{partners.filter(p => matching(p.name) && (filter === 'Semua' || p.type === filter)).map((p,i) => <div key={i} className="record"><Tile name="users" tone="blue"/><span className="record-text"><strong>{p.name}</strong><small>{p.type}</small></span></div>)}{!partners.some(p => matching(p.name) && (filter === 'Semua' || p.type === filter)) && <Empty title="Mitra tidak ditemukan." text="Ubah pencarian atau tambahkan mitra baru."/>}</section></>
    return <>{pageHead('Pengaturan', 'Sesuaikan KASTO dengan cara kamu menjalankan bisnis.')}<div className="report-grid">{[['Profil Bisnis', 'store', 'business'], ['Preferensi Bisnis', 'settings', 'preferences'], ['Profil & Akses', 'users', 'profile'], ['Offline & Sinkronisasi', 'cloud', 'sync'], ['Alur Awal Aplikasi', 'logo', 'splash']].map(([label, icon, kind]) => <button className="panel report-tile" key={kind} onClick={() => open(kind)}><Tile name={icon} tone="violet"/><strong>{label}</strong><Icon name="chevron" size={17}/></button>)}</div></>
  }

  function modalContent() {
    if (!modal) return null
    const { kind, id } = modal
    const item = items.find(i => i.id === id)
    const transaction = transactions.find(t => t.id === id)
    const order = orders.find(o => o.id === id)
    const form = (children: ReactNode, submit: (v: (key: string) => string, n: (key: string) => number) => void, label?: string) => <form className="form-stack" onSubmit={e => onForm(e, submit)}>{children}{error && <p className="form-error" role="alert">{error}</p>}{fieldsFooter(label)}</form>
    const row = (label: string, val: ReactNode) => <div className="detail-row"><span>{label}</span><strong>{val}</strong></div>
    const dateField = <Field label="Tanggal"><input required type="date" name="date" defaultValue={today()}/></Field>
    if (kind === 'available-cash') return ['Kas Siap Pakai', form(<>
      <p className="subtitle">Estimasi hari ini setelah menyisihkan cadangan dan tagihan yang perlu dibayar dalam 30 hari ke depan, termasuk yang sudah lewat jatuh tempo.</p>
      <div>{row('Saldo kas saat ini', rupiah(cash))}{row('Tagihan yang disisihkan', rupiah(dueTotal))}{row('Cadangan saat ini', rupiah(reserve))}{row('Kas siap pakai', rupiah(Math.max(0, availableCash)))}{availableCash < 0 && row('Kekurangan kas', rupiah(-availableCash))}</div>
      {dueSoon.length > 0 && <details><summary className="min-h-11 cursor-pointer py-3 font-semibold">Lihat tagihan ({dueSoon.length})</summary>{dueSoon.map(t => <button type="button" className="record" key={t.id} onClick={() => open('transaction', t.id)}><span className="record-text"><strong>{t.title}</strong><small>{t.dueDate ? `Jatuh tempo ${monthLabel(t.dueDate, true)}` : 'Belum ada tanggal; disisihkan untuk berjaga-jaga'}</small></span><strong>{rupiah(t.amount - paid(t))}</strong><Icon name="chevron" size={16}/></button>)}</details>}
      <Field label="Atur cadangan operasional (Rp)"><input name="reserve" type="number" min="0" max={Number.MAX_SAFE_INTEGER} step="1" required defaultValue={reserve}/></Field>
    </>, (_, n) => { setReserve(n('reserve')); done('Cadangan operasional diperbarui.') }, 'Simpan Cadangan')]
    if (kind === 'period') return ['Pilih Periode', form(<div className="form-grid"><Field label="Tanggal mulai"><input required name="start" type="date" defaultValue={start}/></Field><Field label="Tanggal akhir"><input required name="end" type="date" defaultValue={end}/></Field></div>, v => { if (v('start') > v('end')) return setError('Tanggal akhir harus sama dengan atau setelah tanggal mulai.'); setStart(v('start')); setEnd(v('end')); done('Periode diperbarui.') }, 'Terapkan')]
    if (kind === 'more') return ['Menu KASTO', <>
      <button className="record" onClick={() => open('business')}><Tile name="store" tone="violet"/><span className="record-text"><strong>{business.name}</strong><small>{business.category}</small></span><Icon name="chevron" size={16}/></button>
      {([...businessNav, ['Piutang','incoming'], ['Pengaturan','settings']]).map(([label, icon]) => <button className="record" key={label} onClick={() => go(label)}><Tile name={icon} tone="violet"/><span className="record-text"><strong>{label}</strong></span><Icon name="chevron" size={16}/></button>)}
      <button className="record" onClick={() => open('profile')}><Avatar name={owner}/><span className="record-text"><strong>{owner}</strong><small>Pemilik Bisnis</small></span><Icon name="chevron" size={16}/></button>
    </>]
    if (kind === 'notifications') return ['Notifikasi', low.length ? low.map(i => <button className="record" key={i.id} onClick={() => open('item-detail', i.id)}><Tile name="alert" tone="amber"/><span className="record-text"><strong>{i.name} hampir habis</strong><small>Tersisa {units(i.qty)} {i.unit} · Minimum {units(i.min)} {i.unit}</small></span><Icon name="chevron" size={16}/></button>) : <Empty title="Tidak ada notifikasi baru." text="Peringatan stok akan muncul di sini."/>]
    if (kind === 'add') return ['Tambah Transaksi', [['Catat Transaksi Kas','wallet','cash'], ...quick.slice(0, 3).map(([label, icon, , action]) => [label, icon, action])].map(([label, icon, action]) => <button className="record" key={action} onClick={() => open(action)}><Tile name={icon} tone="violet"/><span className="record-text"><strong>{label}</strong></span><Icon name="chevron" size={16}/></button>)]
    if (kind === 'cash' || kind === 'expense') return [kind === 'expense' ? 'Catat Pengeluaran' : 'Catat Transaksi Kas', form(<><div className="form-grid"><Field label="Jenis transaksi"><select name="type" defaultValue={kind === 'expense' ? 'Pengeluaran' : 'Pemasukan'}>{['Pemasukan','Pengeluaran','Transfer'].map(x => <option key={x}>{x}</option>)}</select></Field><Field label="Nominal (Rp)"><input name="amount" type="number" min="1" step="1" required placeholder="0"/></Field></div><div className="form-grid"><Field label="Kategori"><input name="category" list="categories" placeholder="Contoh: Operasional" required/><datalist id="categories">{prefs.categories.split(',').map(x => <option key={x}>{x.trim()}</option>)}</datalist></Field><Field label="Akun"><select name="method"><option>Kas Tunai</option><option>Rekening Bank</option><option>QRIS</option></select></Field></div><Field label="Kelompok arus kas"><select name="flow"><option value="operation">Operasional</option><option value="capex">Belanja aset (mesin atau peralatan)</option><option value="financing">Pendanaan (modal atau pinjaman)</option></select></Field>{dateField}<Field label="Keterangan"><textarea name="title" required placeholder="Contoh: Bayar listrik toko"/></Field></>, (v,n) => {
      const type = v('type')
      const flow = v('flow') === 'capex' ? 'capex' : v('flow') === 'financing' ? 'financing' : 'operation'
      if (flow === 'capex' && type !== 'Pengeluaran') return setError('Pilih Pengeluaran untuk mencatat belanja aset.')
      const entry: Transaction = { id: `TRX-${Date.now()}`, title: v('title'), type, flow, amount: n('amount'), date: v('date'), method: v('method'), category: v('category') }
      setTransactions(prev => [entry, ...prev]); done('Transaksi berhasil dicatat.')
    })]
    if (kind === 'item') return [item ? 'Edit Item' : 'Tambah Item Stok', form(<><Field label="Nama item"><input name="name" required defaultValue={item?.name} placeholder="Contoh: Keripik Pisang Original"/></Field><div className="form-grid"><Field label="SKU"><input name="sku" required readOnly={!!item} defaultValue={item?.id} placeholder="Contoh: P04"/></Field><Field label="Kategori"><input name="category" required defaultValue={item?.category} placeholder="Contoh: Camilan"/></Field><Field label="Jenis persediaan"><select name="type" defaultValue={item?.type}>{['Produk Jadi','Bahan Baku','Barang Dagang'].map(x => <option key={x}>{x}</option>)}</select></Field><Field label="Satuan"><select name="unit" defaultValue={item?.unit}>{Array.from(new Set([...(item ? [item.unit] : []), ...prefs.units.split(',').map(x => x.trim()).filter(Boolean)])).map(x => <option key={x}>{x}</option>)}</select></Field>{!item && <Field label="Jumlah awal"><input name="qty" type="number" min="0" step="any" defaultValue="0" required/></Field>}<Field label="Biaya per satuan (Rp)"><input name="cost" type="number" min="0" step="1" required defaultValue={item?.cost}/></Field><Field label="Stok minimum"><input name="min" type="number" min="0" step="any" defaultValue={item?.min ?? 0} required/></Field><Field label="Harga jual (Rp, opsional)"><input name="price" type="number" min="0" step="1" defaultValue={item?.price}/></Field></div></>, (v,n) => {
      const sku = v('sku').toUpperCase()
      if (!item && items.some(i => i.id === sku)) return setError('SKU sudah digunakan. Masukkan kode yang berbeda.')
      const next: Item = { id: sku, name: v('name'), type: v('type'), category: v('category'), unit: v('unit'), qty: item?.qty ?? n('qty'), cost: n('cost'), min: n('min'), price: n('price'), moves: item?.moves ?? (n('qty') ? [{ date: today(), delta: n('qty'), note: 'Stok awal' }] : []) }
      setItems(prev => item ? prev.map(i => i.id === item.id ? next : i) : [...prev, next]); done(item ? 'Item berhasil diperbarui.' : 'Item berhasil ditambahkan.')
    })]
    if (kind === 'item-detail' && item) return [item.name, <><div className="flex items-center gap-3 pb-2"><Tile name="box" tone="violet"/><Badge tone={item.qty <= item.min ? 'amber' : 'mint'}>{item.qty <= item.min ? 'Stok rendah' : 'Stok aman'}</Badge></div>{row('SKU', item.id)}{row('Jenis', item.type)}{row('Stok tersedia', `${units(item.qty)} ${item.unit}`)}{row('Stok minimum', `${units(item.min)} ${item.unit}`)}{row('Biaya rata-rata', rupiah(item.cost))}<div className="flex flex-wrap gap-2 py-4">{[['Stok Masuk','in'],['Stok Keluar','out'],['Penyesuaian','adjust']].map(([label, action]) => <Btn key={action} secondary onClick={() => open(action, item.id)}>{label}</Btn>)}<Btn secondary onClick={() => open('item', item.id)}>Edit Item</Btn></div><h3 className="font-bold">Riwayat Pergerakan</h3>{item.moves.length ? item.moves.map((m,i) => <div key={i}>{row(`${m.note} · ${monthLabel(m.date)}`, `${m.delta >= 0 ? '+' : ''}${units(m.delta)} ${item.unit}`)}</div>) : <p className="subtitle">Belum ada pergerakan stok.</p>}</>]
    if (['in','out','adjust'].includes(kind) && item) return [kind === 'in' ? 'Stok Masuk' : kind === 'out' ? 'Stok Keluar' : 'Penyesuaian Stok', form(<><p className="subtitle">{item.name} · Tersedia {units(item.qty)} {item.unit}</p><Field label={`${kind === 'adjust' ? 'Jumlah stok aktual' : 'Jumlah'} (${item.unit})`}><input name="qty" type="number" step="any" min={kind === 'adjust' ? 0 : .001} required/></Field><Field label="Alasan"><input name="note" required placeholder="Contoh: Hasil hitung fisik"/></Field></>, (v,n) => { const delta = kind === 'adjust' ? n('qty') - item.qty : kind === 'out' ? -n('qty') : n('qty'); if (item.qty + delta < 0) return setError('Jumlah keluar melebihi stok yang tersedia.'); setItems(prev => prev.map(i => i.id === id ? move(i, delta, v('note')) : i)); setNotice('Stok berhasil diperbarui.'); open('item-detail', id) })]
    if (['sale','purchase','pos'].includes(kind)) return [kind === 'purchase' ? 'Tambah Pembelian' : kind === 'pos' ? 'Kasir / POS' : 'Tambah Penjualan', <Commerce key={kind} kind={kind} items={items} partners={partners} cancel={() => setModal(null)} save={entry => {
      const purchase = kind === 'purchase'
      const newId = `${purchase ? 'PBL' : 'PJL'}-${Date.now()}`
      setItems(prev => prev.map(i => { const l = entry.lines?.find(a => a.item === i.id); return !l ? i : move(i, l.qty * (purchase ? 1 : -1), newId, entry.date, purchase ? (i.qty * i.cost + l.qty * l.price) / (i.qty + l.qty) : i.cost) }))
      setTransactions(prev => [{ ...entry, id: newId }, ...prev]); open('transaction', newId); setNotice(purchase ? 'Pembelian tersimpan dan stok diperbarui.' : 'Penjualan berhasil dicatat.')
    }}/>]
    if (['transaction','receipt','payment','correction'].includes(kind) && transaction) {
      const t = transaction
      if (kind === 'payment') return ['Catat Pembayaran', form(<><p className="subtitle">Sisa tagihan: {rupiah(t.amount - paid(t))}</p><Field label="Nominal pembayaran (Rp)"><input name="amount" type="number" min="1" max={t.amount - paid(t)} defaultValue={t.amount - paid(t)} required/></Field><Field label="Tanggal pembayaran"><input name="date" type="date" min={t.date} max={today()} required defaultValue={today()}/></Field></>, (v,n) => { setTransactions(prev => prev.map(x => x.id === t.id ? { ...x, paid: paid(x) + n('amount'), payments: [...(x.payments ?? []), { date: v('date'), amount: n('amount') }] } : x)); open('transaction', id); setNotice('Pembayaran berhasil dicatat.') })]
      if (kind === 'correction') return ['Batalkan Penjualan?', form(<p>Stok akan dikembalikan dan transaksi ini akan dihapus dari laporan. Pastikan pembayaran sudah dikembalikan jika diperlukan.</p>, () => { setItems(prev => prev.map(i => { const line = t.lines?.find(l => l.item === i.id) || (t.item === i.id ? { qty: t.qty || 0 } : undefined); return line ? move(i,line.qty,`Koreksi ${t.id}`) : i })); setTransactions(prev => prev.filter(x => x.id !== t.id)); done('Penjualan dibatalkan.') }, 'Batalkan Penjualan')]
      return [kind === 'receipt' ? 'Struk Penjualan' : 'Detail Transaksi', <><div className="flex items-center gap-3 pb-3"><Tile name={txIcon[t.type]} tone={isIn(t) ? 'mint' : 'rose'}/><div><strong>{kind === 'receipt' ? business.name : t.title}</strong><p className="subtitle">{t.id}</p></div></div>{row('Jenis transaksi', t.type)}{row('Tanggal', monthLabel(t.date,true))}{t.party && row(t.type === 'Pembelian' ? 'Supplier' : 'Pelanggan', t.party)}{t.category && row('Kategori', t.category)}{t.lines?.map(l => <div key={l.item}>{row(`${items.find(i => i.id === l.item)?.name || l.item} × ${units(l.qty)}`, rupiah(l.price * l.qty))}</div>)}{row('Total', rupiah(t.amount))}{row('Terbayar', rupiah(paid(t)))}{row('Sisa tagihan', rupiah(t.amount - paid(t)))}{row('Metode', t.method || 'Tunai')}{row('Status', <Badge tone={paid(t) < t.amount ? 'amber' : 'mint'}>{paid(t) < t.amount ? 'Belum lunas' : 'Lunas'}</Badge>)}<div className="flex flex-wrap gap-2 pt-4">{kind === 'receipt' ? <Btn secondary onClick={() => open('transaction', id)}>Kembali ke Detail</Btn> : <>{t.type === 'Penjualan' && <Btn secondary onClick={() => open('receipt', id)}>Lihat Struk</Btn>}{paid(t) < t.amount && <Btn onClick={() => open('payment', id)}>Catat Pembayaran</Btn>}{t.type === 'Penjualan' && <Btn secondary onClick={() => open('correction', id)}>Koreksi Penjualan</Btn>}</>}</div></>]
    }
    if (kind === 'recipe') return [id ? 'Edit Resep' : 'Buat Resep', <RecipeForm initial={recipes.find(r => r.id === id)} items={items} cancel={() => setModal(null)} save={r => { setRecipes(prev => id ? prev.map(a => a.id === id ? r : a) : [...prev,r]); done('Resep berhasil disimpan.') }}/>]
    if (kind === 'production') return ['Buat Produksi Baru', <ProductionForm items={items} recipes={recipes} cancel={() => setModal(null)} save={o => { const next = { ...o, id: `PRD-${Date.now()}`, date: today(), status: 'Direncanakan' as const }; setOrders(prev => [next, ...prev]); go('Produksi'); setNotice('Rencana produksi berhasil dibuat.') }}/>]
    if (order && ['order','execute','hpp'].includes(kind)) {
      const product = items.find(i => i.id === order.product)
      if (kind === 'execute') return ['Catat Hasil Produksi', form(<><p className="subtitle">Target: {order.target} {product?.unit} · {product?.name}</p>{order.materials.map(m => { const raw = items.find(i => i.id === m.item); return <Field key={m.item} label={`Pemakaian ${raw?.name} (${raw?.unit})`}><input required type="number" min="0" max={raw?.qty ?? 0} step="any" name={m.item} defaultValue={m.qty}/></Field> })}<div className="form-grid">{[['good','Unit bagus'],['defect','Unit cacat'],['waste','Unit terbuang'],['labor','Tenaga kerja (Rp)'],['overhead','Biaya tambahan (Rp)']].map(([key,label]) => <Field key={key} label={label}><input name={key} type="number" min="0" step="1" required defaultValue={key === 'good' ? order.target : 0}/></Field>)}</div></>, (_,n) => {
        const materials = order.materials.map(m => ({ ...m, qty: n(m.item) }))
        if (materials.some(m => m.qty > (items.find(i => i.id === m.item)?.qty || 0))) return setError('Stok bahan tidak cukup untuk pemakaian ini.')
        const materialCost = sum(materials.map(m => m.qty * (items.find(i => i.id === m.item)?.cost || 0)))
        const total = materialCost + n('labor') + n('overhead'), good = n('good')
        setItems(prev => prev.map(i => { const m = materials.find(a => a.item === i.id); return m ? move(i,-m.qty,order.id) : i.id === order.product && good ? move(i,good,order.id,today(),(i.qty * i.cost + total) / (i.qty + good)) : i }))
        setOrders(prev => prev.map(o => o.id === id ? { ...o, date: today(), status:'Selesai', materials, materialCost, total, good, defect: n('defect'), waste: n('waste'), labor: n('labor'), overhead: n('overhead') } : o)); open('order', id); setNotice('Produksi selesai. Stok dan HPP sudah diperbarui.')
      }, 'Selesaikan Produksi')]
      return [kind === 'hpp' ? 'Rincian HPP' : 'Detail Produksi', <><div className="flex items-center gap-3 pb-2"><Tile name="factory" tone="mint"/><div><strong>{product?.name}</strong><p className="subtitle">{order.id}</p></div></div>{row('Status', order.status)}{row('Target produksi', order.target)}{order.status === 'Selesai' && <>{row('Unit bagus', order.good)}{row('Unit cacat', order.defect)}{row('Unit terbuang', order.waste)}{row('Output aktual', (order.good || 0) + (order.defect || 0) + (order.waste || 0))}{row('Biaya bahan baku', rupiah(order.materialCost || 0))}{row('Tenaga kerja langsung', rupiah(order.labor || 0))}{row('Overhead produksi', rupiah(order.overhead || 0))}{row('Total biaya produksi', rupiah(order.total || 0))}{row('Biaya per unit bagus', order.good ? rupiah((order.total || 0) / order.good) : '—')}</>}<h3 className="mt-5 font-bold">Pemakaian Bahan</h3>{order.materials.map(m => { const raw = items.find(i => i.id === m.item); return <div key={m.item}>{row(raw?.name || m.item, `${units(m.qty)} ${raw?.unit || ''}`)}</div> })}<div className="flex flex-wrap gap-2 pt-4">{order.status === 'Direncanakan' && <Btn onClick={() => { setOrders(prev => prev.map(o => o.id === id ? { ...o, status:'Berjalan' } : o)); setNotice('Produksi dimulai.') }}>Mulai Produksi</Btn>}{order.status === 'Berjalan' && <Btn onClick={() => open('execute',id)}>Catat Hasil</Btn>}{order.status === 'Selesai' && kind !== 'hpp' && <Btn onClick={() => open('hpp',id)}>Lihat HPP</Btn>}<Btn secondary onClick={() => go('Produksi')}>Riwayat Produksi</Btn></div></>]
    }
    if (kind === 'partner') return ['Tambah Mitra', form(<><Field label="Nama mitra"><input required name="name"/></Field><Field label="Jenis mitra"><select name="type"><option>Supplier</option><option>Reseller</option></select></Field></>, v => { setPartners(prev => [...prev, { name:v('name'), type:v('type') }]); done('Mitra ditambahkan.') })]
    if (kind === 'business' || kind === 'setup') return ['Profil Bisnis', form(<><Field label="Nama bisnis"><input name="name" defaultValue={business.name} required/></Field><div className="form-grid"><Field label="Kategori bisnis"><input name="category" defaultValue={business.category} required/></Field><Field label="Jenis bisnis"><select name="type" defaultValue={business.type}>{['Produksi','Perdagangan','Hybrid'].map(x => <option key={x}>{x}</option>)}</select></Field></div><Field label="Alamat bisnis"><textarea name="address" defaultValue={business.address} required/></Field><Field label="Nomor telepon bisnis"><input name="phone" type="tel" defaultValue={business.phone} required/></Field></>, v => { setBusiness({ name:v('name'), category:v('category'), type:v('type'), address:v('address'), phone:v('phone') }); if (kind === 'setup') open('configuration'); else done('Profil bisnis diperbarui.') }, kind === 'setup' ? 'Lanjutkan' : 'Simpan')]
    if (kind === 'preferences' || kind === 'configuration') return [kind === 'configuration' ? 'Konfigurasi Bisnis · 2 dari 2' : 'Preferensi Bisnis', form(<><p className="subtitle">Isi yang kamu perlukan sekarang. Produk, bahan baku, dan stok awal bisa ditambahkan dari menu Stok.</p><Field label="Mata uang"><input readOnly value="Rupiah Indonesia (IDR)"/></Field><Field label="Satuan (pisahkan dengan koma)"><input name="units" required defaultValue={prefs.units}/></Field><Field label="Kategori transaksi (pisahkan dengan koma)"><input name="categories" required defaultValue={prefs.categories}/></Field>{kind === 'configuration' && <><Field label="Saldo kas awal (Rp)"><input name="opening" type="number" min="0" defaultValue={opening}/></Field><Btn secondary onClick={() => go('Beranda')}>Lewati untuk Sekarang</Btn></>}</>, (v,n) => { setPrefs({ units:v('units'), categories:v('categories') }); if (kind === 'configuration') { setOpening(n('opening')); go('Beranda') } done('Preferensi bisnis tersimpan.') })]
    if (kind === 'profile') return ['Profil & Akses', form(<><Field label="Nama lengkap"><input name="name" defaultValue={owner} required/></Field>{row('Peran', 'Pemilik')}{row('Anggota tim & izin', <Badge tone="violet">Belum tersedia</Badge>)}<Btn secondary onClick={() => open('welcome')}>Lihat Alur Akun</Btn></>, v => { setOwner(v('name')); done('Profil diperbarui.') })]
    if (kind === 'sync') return ['Offline & Sinkronisasi', <>{row('Koneksi', <Badge tone={online ? 'mint' : 'amber'}>{online ? 'Online' : 'Offline'}</Badge>)}{row('Sinkronisasi terakhir', 'Belum tersedia')}{row('Antrean sinkronisasi', 'Tidak aktif')}<p className="subtitle py-3">Prototipe ini tidak terhubung ke server. Perubahan hanya tersedia selama halaman ini terbuka.</p><Btn secondary onClick={() => { setOnline(navigator.onLine); setNotice(navigator.onLine ? 'Perangkat terhubung. Sinkronisasi belum tersedia.' : 'Perangkat sedang offline.') }}>Periksa Koneksi</Btn></>]
    if (kind === 'splash' || kind === 'welcome') return [kind === 'splash' ? 'KASTO' : 'Selamat Datang', <div className="grid justify-items-center gap-4 py-6 text-center"><Brand/><h2>{kind === 'splash' ? 'Run Your Business Smarter.' : 'Kelola bisnis lebih mudah, semuanya dalam satu tempat.'}</h2><p className="subtitle">Coba alur awal KASTO. Akun tidak dibuat dan data tidak dikirim ke server.</p>{kind === 'splash' ? <Btn onClick={() => open('welcome')}>Mulai</Btn> : <div className="flex flex-wrap justify-center gap-2"><Btn onClick={() => open('register')}>Buat Akun</Btn><Btn secondary onClick={() => open('login')}>Masuk</Btn></div>}</div>]
    if (kind === 'register' || kind === 'login' || kind === 'forgot') return [kind === 'register' ? 'Buat Akun' : kind === 'login' ? 'Masuk ke KASTO' : 'Lupa Kata Sandi', form(<><p className="subtitle">Ini alur demo. Gunakan data contoh, bukan kata sandi asli.</p>{kind === 'register' && <Field label="Nama lengkap"><input required name="name" autoComplete="name"/></Field>}<Field label="Email"><input name="email" type="email" required autoComplete="email" placeholder="nama@contoh.id"/></Field>{kind !== 'forgot' && <Password label="Kata sandi" name="password"/>}{kind === 'register' && <Password label="Konfirmasi kata sandi" name="confirm"/>}{kind === 'login' && <div className="flex flex-wrap gap-3"><button type="button" className="text-link" onClick={() => open('forgot')}>Lupa kata sandi?</button><button type="button" className="text-link" onClick={() => open('register')}>Buat akun</button></div>}</>, v => { if (kind === 'forgot') { setNotice('Demo selesai. Tidak ada email yang dikirim.'); open('login'); return } if (kind === 'register') { if (v('password') !== v('confirm')) return setError('Konfirmasi kata sandi belum cocok.'); setOwner(v('name')) } open('setup') }, 'Lanjutkan')]
    return null
  }

  const detail = modalContent()
  const inReport = reportNames.includes(page)
  const auxiliary = !mainNav.some(([label]) => label === page)
  const toast = notice && <div className="toast" role="status"><Icon name="check" size={19}/><span>{notice}</span><button className="icon-button" aria-label="Tutup pesan" onClick={() => setNotice('')}><Icon name="close" size={17}/></button></div>
  return <div className="app-shell">
    <header className="topbar">
      <Brand/>
      <div className="top-actions">
        <button className="icon-button" onClick={() => open('period')} aria-label={`Pilih periode, ${periodText}`}><Icon name="calendar"/></button>
        <button className="icon-button bell" aria-label={`Notifikasi, ${low.length} stok rendah`} onClick={() => open('notifications')}><Icon name="bell"/>{low.length > 0 && <i/>}</button>
        <button className="icon-button" aria-label="Menu lainnya" onClick={() => open('more')}><Icon name="more"/></button>
      </div>
    </header>
    <main className="main-content" id="main-content">
      {auxiliary && <button className="text-link section-back" onClick={() => inReport ? go('Laporan') : open('more')}><Icon name="back" size={17}/>{inReport ? 'Semua Laporan' : 'Menu KASTO'}</button>}
      {content(page)}
    </main>
    <nav className="bottom-nav" aria-label="Navigasi utama">{mainNav.map(([label, icon]) => <button key={label} aria-current={page === label ? 'page' : inReport && label === 'Laporan' ? 'location' : undefined} onClick={() => go(label)}><span><Icon name={icon} size={21}/></span>{label}</button>)}</nav>
    {modal && detail ? <Dialog key={`${modal.kind}-${modal.id || ''}`} title={String(detail[0])} full={['splash','welcome','register','login','forgot','setup','configuration','pos'].includes(modal.kind)} close={() => setModal(null)} feedback={toast}>{detail[1]}</Dialog> : toast}
  </div>
}

function Brand() { return <div className="brand"><span><Icon name="logo" size={25}/></span><div><strong>KASTO</strong><small>KAS DAN STOK</small></div></div> }
function Avatar({ name }: { name: string }) { return <span className="avatar">{name.split(' ').slice(0,2).map(n => n[0]).join('').toUpperCase()}</span> }
function Search({ value, set, placeholder }: { value: string; set: (v: string) => void; placeholder: string }) { return <label className="search"><Icon name="search" size={18}/><input type="search" aria-label={placeholder} placeholder={placeholder} value={value} onChange={e => set(e.target.value)}/></label> }
function Password({ label, name }: { label: string; name: string }) { const [show, setShow] = useState(false); return <Field label={label}><span className="password"><input name={name} type={show ? 'text' : 'password'} minLength={8} required placeholder="Minimal 8 karakter"/><button type="button" className="icon-button" aria-label={`${show ? 'Sembunyikan' : 'Tampilkan'} ${label.toLowerCase()}`} aria-pressed={show} onClick={() => setShow(!show)}><Icon name="eye" size={19}/></button></span></Field> }

function Commerce({ kind, items, partners, cancel, save }: { kind: string; items: Item[]; partners: { name: string; type: string }[]; cancel: () => void; save: (entry: Omit<Transaction,'id'>) => void }) {
  const purchase = kind === 'purchase'
  const [rows, setRows] = useState<{ item: string; qty: number; price: number }[]>([])
  const [term, setTerm] = useState('')
  const [tier, setTier] = useState('Konsumen')
  const [payment, setPayment] = useState('Tunai')
  const [discount, setDiscount] = useState(0)
  const [partial, setPartial] = useState(0)
  const [error, setError] = useState('')
  const available = items.filter(i => purchase || i.type !== 'Bahan Baku')
  const priceFor = (i: Item, type: string) => purchase ? Math.round(i.cost) : type === 'Reseller' ? Math.round((i.price || 0) * .9) : i.price || 0
  const add = (id: string) => { const i = items.find(x => x.id === id); if (!i) return; setRows(prev => prev.some(x => x.item === id) ? prev.map(x => x.item === id ? { ...x, qty:x.qty+1 } : x) : [...prev,{ item:id,qty:1,price:priceFor(i,tier) }]) }
  const subtotal = sum(rows.map(l => l.qty * l.price)), total = Math.max(0, subtotal - discount), amountPaid = payment === 'Kredit' ? partial : total
  return <form className="form-stack" onSubmit={e => {
    e.preventDefault(); const f = new FormData(e.currentTarget); const party = String(f.get('party') || '').trim() || 'Pelanggan umum'
    if (!rows.length) return setError('Tambahkan setidaknya satu item.')
    if (rows.some(l => l.qty <= 0 || l.price < 0)) return setError('Periksa jumlah dan harga setiap item.')
    if (!purchase && rows.some(l => l.qty > (items.find(i => i.id === l.item)?.qty || 0))) return setError('Ada jumlah yang melebihi stok tersedia.')
    if (discount > subtotal || amountPaid > total) return setError('Diskon atau pembayaran melebihi jumlah yang sesuai.')
    const date = String(f.get('date'))
    const dueDate = String(f.get('dueDate') || '')
    if (dueDate && dueDate < date) return setError('Jatuh tempo tidak boleh sebelum tanggal transaksi.')
    save({ type:purchase?'Pembelian':'Penjualan', title:`${purchase?'Pembelian':'Penjualan'} · ${party}`, amount:total, paid:amountPaid, party, date, dueDate: dueDate || undefined, method:payment, channel:String(f.get('channel') || ''), lines:rows, cost:purchase?0:sum(rows.map(l => l.qty * (items.find(i => i.id === l.item)?.cost || 0))) })
  }}>
    <div className="form-grid"><Field label={purchase ? 'Supplier' : 'Pelanggan'}><input name="party" required={purchase} list="commerce-partners" placeholder={purchase ? 'Nama supplier' : 'Pelanggan umum'}/><datalist id="commerce-partners">{partners.filter(p => p.type === (purchase ? 'Supplier' : 'Reseller')).map((p,i) => <option key={i}>{p.name}</option>)}</datalist></Field><Field label="Tanggal"><input type="date" required name="date" defaultValue={today()}/></Field></div>
    {!purchase && <div className="form-grid"><Field label="Jenis harga"><select value={tier} onChange={e => { const value = e.target.value; setTier(value); setRows(prev => prev.map(l => ({ ...l,price:priceFor(items.find(i => i.id === l.item)!,value) }))) }}><option>Konsumen</option><option>Reseller</option></select></Field><Field label="Saluran"><select name="channel"><option>Toko</option><option>Online</option><option>Reseller</option></select></Field></div>}
    {kind === 'pos' ? <><Search value={term} set={setTerm} placeholder="Cari produk POS…"/><div className="pos-grid">{available.filter(i => i.name.toLowerCase().includes(term.toLowerCase())).map(i => <button type="button" key={i.id} onClick={() => add(i.id)}><Icon name="box"/><strong>{i.name}</strong><span>{rupiah(priceFor(i,tier))} · {units(i.qty)} {i.unit}</span></button>)}</div>{!available.some(i => i.name.toLowerCase().includes(term.toLowerCase())) && <Empty title="Produk tidak ditemukan." text="Coba kata kunci lain."/>}</> : <Field label={purchase ? 'Tambahkan barang' : 'Tambahkan produk'}><select value="" onChange={e => add(e.target.value)}><option value="">Pilih item</option>{available.map(i => <option value={i.id} key={i.id}>{i.name} ({units(i.qty)} {i.unit})</option>)}</select></Field>}
    {rows.map(l => <div className="line-item" key={l.item}><strong>{items.find(i => i.id === l.item)?.name}</strong><Field label="Jumlah"><input type="number" required min=".001" step="any" value={l.qty || ''} onChange={e => setRows(prev => prev.map(x => x.item === l.item ? { ...x,qty:Number(e.target.value) } : x))}/></Field><Field label="Harga (Rp)"><input type="number" required min="0" step="1" readOnly={!purchase} value={l.price} onChange={e => setRows(prev => prev.map(x => x.item === l.item ? { ...x,price:Number(e.target.value) } : x))}/></Field><button className="icon-button" type="button" aria-label={`Hapus ${items.find(i => i.id === l.item)?.name}`} onClick={() => setRows(prev => prev.filter(x => x.item !== l.item))}><Icon name="close" size={17}/></button></div>)}
    <div className="form-grid">{!purchase && <Field label="Diskon (Rp)"><input type="number" min="0" step="1" value={discount} onChange={e => setDiscount(Number(e.target.value))}/></Field>}<Field label="Pembayaran"><select value={payment} onChange={e => setPayment(e.target.value)}>{['Tunai','Transfer Bank','QRIS','Kredit'].map(x => <option key={x}>{x}</option>)}</select></Field>{payment === 'Kredit' && <Field label="Dibayar sekarang (Rp)"><input type="number" min="0" step="1" value={partial} onChange={e => setPartial(Number(e.target.value))}/></Field>}</div>
    {purchase && payment === 'Kredit' && amountPaid < total && <Field label="Jatuh tempo tagihan"><input name="dueDate" type="date" required/></Field>}
    <div className="calculation"><div><span>Subtotal</span><strong>{rupiah(subtotal)}</strong></div>{discount > 0 && <div><span>Diskon</span><strong>−{rupiah(discount)}</strong></div>}<div><span>Total</span><strong>{rupiah(total)}</strong></div><div><span>Terbayar</span><strong>{rupiah(amountPaid)}</strong></div><div><span>Sisa pembayaran</span><strong>{rupiah(total - amountPaid)}</strong></div></div>{error && <p className="form-error" role="alert">{error}</p>}<div className="form-footer"><Btn secondary onClick={cancel}>Batal</Btn><Btn type="submit" disabled={rows.length === 0}>{kind === 'pos' ? 'Checkout' : purchase ? 'Simpan Pembelian' : 'Konfirmasi Penjualan'}</Btn></div>
  </form>
}

function RecipeForm({ initial, items, cancel, save }: { initial?: Recipe; items: Item[]; cancel: () => void; save: (r: Recipe) => void }) {
  const [ingredients,setIngredients] = useState(initial?.ingredients || [])
  const [error,setError] = useState('')
  return <form className="form-stack" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); if (!ingredients.length || ingredients.some(x => x.qty <= 0)) return setError('Tambahkan bahan dengan jumlah lebih dari nol.'); save({ id:initial?.id || `R-${Date.now()}`, name:String(f.get('name')).trim(), product:String(f.get('product')), ingredients }) }}>
    <Field label="Nama resep"><input name="name" defaultValue={initial?.name} required/></Field><Field label="Produk jadi"><select name="product" defaultValue={initial?.product || ''} required><option value="">Pilih produk</option>{items.filter(i => i.type === 'Produk Jadi').map(i => <option key={i.id} value={i.id}>{i.name}</option>)}</select></Field>
    <Field label="Tambah bahan baku"><select value="" onChange={e => { const id=e.target.value; if (id && !ingredients.some(l => l.item===id)) setIngredients([...ingredients,{item:id,qty:1}]) }}><option value="">Pilih bahan</option>{items.filter(i => i.type === 'Bahan Baku').map(i => <option key={i.id} value={i.id}>{i.name}</option>)}</select></Field>
    {ingredients.map(l => { const i = items.find(x => x.id===l.item); return <div className="line-item recipe-line" key={l.item}><strong>{i?.name}</strong><Field label={`${i?.unit} per unit produk`}><input type="number" min=".001" step="any" required value={l.qty || ''} onChange={e => setIngredients(prev => prev.map(x => x.item===l.item ? {...x,qty:Number(e.target.value)} : x))}/></Field><button className="icon-button" type="button" aria-label={`Hapus ${i?.name}`} onClick={() => setIngredients(prev => prev.filter(x => x.item!==l.item))}><Icon name="close"/></button></div> })}
    <div className="calculation"><div><span>Perkiraan bahan per unit</span><strong>{rupiah(sum(ingredients.map(l => l.qty*(items.find(i=>i.id===l.item)?.cost || 0))))}</strong></div></div>{error && <p role="alert" className="form-error">{error}</p>}<div className="form-footer"><Btn secondary onClick={cancel}>Batal</Btn><Btn type="submit">Simpan Resep</Btn></div>
  </form>
}

function ProductionForm({ items, recipes, cancel, save }: { items: Item[]; recipes: Recipe[]; cancel: () => void; save: (order: Pick<Order,'product'|'recipe'|'target'|'materials'>) => void }) {
  const [product,setProduct] = useState('')
  const [recipe,setRecipe] = useState('')
  const [target,setTarget] = useState(0)
  const materials = (recipes.find(r => r.id === recipe)?.ingredients || []).map(m => ({...m,qty:Math.round(m.qty*target*10000)/10000}))
  const insufficient = materials.some(m => m.qty > (items.find(i=>i.id===m.item)?.qty || 0))
  return <form className="form-stack" onSubmit={e => { e.preventDefault(); if (product && recipe && target > 0 && !insufficient) save({product,recipe,target,materials}) }}>
    <Field label="Produk jadi"><select value={product} required onChange={e => {setProduct(e.target.value);setRecipe('')}}><option value="">Pilih produk</option>{items.filter(i=>i.type==='Produk Jadi').map(i=><option key={i.id} value={i.id}>{i.name}</option>)}</select></Field>
    <Field label="Resep"><select required value={recipe} onChange={e => setRecipe(e.target.value)}><option value="">Pilih resep</option>{recipes.filter(r=>r.product===product).map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></Field>
    {product && !recipes.some(r=>r.product===product) && <p className="form-error">Produk ini belum punya resep. Tambahkan resep di menu Produksi.</p>}
    <Field label="Target produksi (unit)"><input min="1" step="1" type="number" required value={target || ''} onChange={e => setTarget(Number(e.target.value))}/></Field>
    {materials.length > 0 && <div className="calculation">{materials.map(m => { const raw=items.find(i=>i.id===m.item); return <div key={m.item}><span>{raw?.name}</span><strong>{units(m.qty)} / {units(raw?.qty || 0)} {raw?.unit}</strong></div> })}</div>}
    {insufficient && <p className="form-error" role="alert">Stok bahan tidak mencukupi. Kurangi target atau tambah stok terlebih dahulu.</p>}
    <div className="form-footer"><Btn secondary onClick={cancel}>Batal</Btn><Btn type="submit" disabled={!recipe || !target || insufficient}>Konfirmasi Produksi</Btn></div>
  </form>
}
