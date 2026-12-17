import { createContext, useContext, useEffect, useRef, useState, type FormEvent } from 'react'
import { withOpeningStock } from '../lib/records'
import { initialItems, initialTransactions, today, type Budget, type Order, type Recipe } from '../data'
import { computeFinance } from '../lib/finance'
import { monthLabel, subDate } from '../lib/format'
import { navFor } from '../navigation'
import { startsEmpty } from '../edition'
import { loadRaw, parseSaved, requestPersistence, saveNow, saveRaw, serialize, type SavedData, needsSetup } from '../lib/persist'

export type Modal = { kind: string; id?: string }
export type FormReader = (v: (key: string) => string, n: (key: string) => number) => void

const sampleRecipes: Recipe[] = [{ id: 'R01', name: 'Resep Keripik Pisang Original', product: 'P01', ingredients: [{ item: 'B01', qty: .15 }, { item: 'B02', qty: .04 }, { item: 'B03', qty: .015 }] }]
const samplePartners = [{ name: 'UD Sumber Pangan', type: 'Supplier' }, { name: 'Toko Oleh-Oleh Batam', type: 'Reseller' }]
const sampleOpening = 11015000
const sampleReserve = 2500000
const sampleBudget: Budget = { sales: 20000000, spending: { Operasional: 4000000, 'Bahan baku': 6000000 } }
const noBudget: Budget = { sales: 0, spending: {} }
const sampleBusiness = { name: '21 Snack Batam', category: 'Makanan & Minuman', type: 'Hybrid', address: 'Batam, Kepulauan Riau', phone: '081234567321' }
const blankBusiness = { name: '', category: '', type: 'Hybrid', address: '', phone: '' }

/** Data contoh dengan stok awal tercatat sebagai modal, sama seperti data asli. */
const sampleTransactions = withOpeningStock(initialItems, initialTransactions)

/** Semua state aplikasi, aksi navigasi, dan angka keuangan turunan. Dipakai sekali di App. */

export function useKastoState() {
  const [page, setPage] = useState('Beranda')
  const [items, setItems] = useState(startsEmpty ? [] : initialItems)
  const [transactions, setTransactions] = useState(startsEmpty ? [] : sampleTransactions)
  const [business, setBusiness] = useState(startsEmpty ? blankBusiness : sampleBusiness)
  const [owner, setOwner] = useState(startsEmpty ? '' : 'Rizky Pratama')
  const [opening, setOpening] = useState(startsEmpty ? 0 : sampleOpening)
  const [reserve, setReserve] = useState(startsEmpty ? 0 : sampleReserve)
  const [budget, setBudget] = useState<Budget>(startsEmpty ? noBudget : sampleBudget)
  const [modal, setModal] = useState<Modal | null>(null)
  const [notice, setNotice] = useState('')
  /** Aksi Urungkan untuk toast terakhir (mis. setelah membatalkan penjualan). */
  const [undo, setUndo] = useState<(() => void) | null>(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState('Semua')
  /** Mode halaman Laporan: Sederhana (laporan inti) atau Lengkap (semua). */
  const [reportMode, setReportMode] = useState('Sederhana')
  const [customerFilter, setCustomerFilter] = useState('')
  const [channelFilter, setChannelFilter] = useState('Semua')
  const [productFilter, setProductFilter] = useState('Semua')
  const [start, setStart] = useState(subDate(29))
  const [end, setEnd] = useState(today())
  const [recipes, setRecipes] = useState<Recipe[]>(startsEmpty ? [] : sampleRecipes)
  const [orders, setOrders] = useState<Order[]>([])
  const [partners, setPartners] = useState(startsEmpty ? [] : samplePartners)
  const [online, setOnline] = useState(navigator.onLine)
  const [prefs, setPrefs] = useState({ units: 'pcs, kg, liter', categories: 'Penjualan, Bahan baku, Operasional' })
  useEffect(() => {
    const update = () => setOnline(navigator.onLine)
    window.addEventListener('online', update)
    window.addEventListener('offline', update)
    return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update) }
  }, [])
  // Penyimpanan di perangkat (src/lib/persist.ts): dibaca sekali saat dibuka, lalu disimpan setiap ada perubahan.
  /** false sampai data tersimpan selesai dibaca; layar belum ditampilkan agar tidak berkedip. */
  const [loaded, setLoaded] = useState(false)
  /** Waktu terakhir data tersimpan (ISO), atau '' bila belum pernah. */
  const [savedAt, setSavedAt] = useState('')
  /** Data tersimpan ada tetapi tidak terbaca: jangan ditimpa. */
  const [saveBlocked, setSaveBlocked] = useState(false)
  /** Tanggal cadangan terakhir (YYYY-MM-DD), disimpan bersama data. */
  const [lastBackup, setLastBackup] = useState<string | undefined>(undefined)
  const data: SavedData = { items, transactions, recipes, orders, partners, business, owner, opening, reserve, budget, prefs, lastBackup }
  /** Ganti semua data usaha (memuat data tersimpan atau memulihkan cadangan). */
  const applyData = (d: SavedData) => {
    setItems(d.items); setTransactions(d.transactions); setRecipes(d.recipes); setOrders(d.orders); setPartners(d.partners)
    setBusiness(d.business); setOwner(d.owner); setOpening(d.opening); setReserve(d.reserve); setBudget(d.budget); setPrefs(d.prefs); setLastBackup(d.lastBackup)
  }
  useEffect(() => {
    let active = true
    loadRaw().then(({ raw, failed }) => {
      if (!active) return
      const saved = parseSaved(raw)
      if (saved) {
        applyData(saved.data)
        setSavedAt(saved.savedAt)
        if (startsEmpty && needsSetup(saved.data)) setModal({ kind: 'setup' })
      } else if (raw || failed) {
        setSaveBlocked(true)
        setNotice(failed ? 'Penyimpanan HP tidak bisa dibaca. Tutup lalu buka lagi aplikasinya; catatan baru belum disimpan agar data lama tidak tertimpa.' : 'Data tersimpan tidak bisa dibaca. Catatan baru belum disimpan agar data lama tidak tertimpa. Simpan salinannya di Pengaturan > Penyimpanan Data.')
      } else if (startsEmpty) {
        setModal({ kind: 'setup' })
      }
      setLoaded(true)
      void requestPersistence()
    })
    return () => { active = false }
  }, [])
  const pending = useRef('')
  /** Teks data terbaru (sudah atau belum tersimpan), untuk salinan darurat saat aplikasi ditutup. */
  const lastText = useRef('')
  const flush = () => { const text = pending.current; if (!text) return; pending.current = ''; void saveRaw(text).then(ok => { if (ok) setSavedAt(new Date().toISOString()); else setNotice('Data gagal disimpan. Ruang penyimpanan HP mungkin penuh.') }) }
  useEffect(() => {
    if (!loaded || saveBlocked) return
    pending.current = lastText.current = serialize(data)
    const timer = window.setTimeout(flush, 400)
    return () => clearTimeout(timer)
  }, [loaded, saveBlocked, items, transactions, recipes, orders, partners, business, owner, opening, reserve, budget, prefs, lastBackup])
  // Simpan segera saat aplikasi ditinggalkan (pindah aplikasi, layar mati, ditutup).
  useEffect(() => {
    // Saat aplikasi ditinggalkan/ditutup: tulis salinan darurat seketika, lalu simpan ke IndexedDB.
    const leave = () => { if (lastText.current) saveNow(lastText.current); flush() }
    const onHide = () => { if (document.visibilityState === 'hidden') leave() }
    document.addEventListener('visibilitychange', onHide)
    window.addEventListener('pagehide', leave)
    // Dipanggil aplikasi Android saat layar ditinggalkan (MainActivity.onPause).
    const w = window as Window & { kastoFlush?: () => void }
    w.kastoFlush = leave
    return () => { document.removeEventListener('visibilitychange', onHide); window.removeEventListener('pagehide', leave); delete w.kastoFlush }
  }, [])

  useEffect(() => {
    if (!notice) { setUndo(null); return }
    // Toast dengan Urungkan tampil lebih lama agar sempat ditekan.
    const timer = window.setTimeout(() => setNotice(''), undo ? 7000 : 4200)
    return () => clearTimeout(timer)
  }, [notice, undo])

  /** Pindah halaman dan reset pencarian/filter. */
  const go = (target: string, category = 'Semua') => { setPage(target); setQuery(''); setFilter(category); setCustomerFilter(''); setProductFilter('Semua'); setChannelFilter('Semua'); setModal(null); window.scrollTo(0, 0) }
  /** Buka modal/sheet. */
  const open = (kind: string, id?: string) => { setError(''); setModal({ kind, id }) }
  /** Tutup modal dan tampilkan toast. */
  const done = (text: string) => { setModal(null); setError(''); setUndo(null); setNotice(text) }
  /** Seperti done, tetapi toast menampilkan tombol Urungkan yang menjalankan evert. */
  const doneUndoable = (text: string, revert: () => void) => { setModal(null); setError(''); setUndo(() => revert); setNotice(text) }
  /** Isi aplikasi dengan data contoh (onboarding: Coba dengan data contoh). */
  const loadSample = () => { setItems(initialItems); setTransactions(sampleTransactions); setRecipes(sampleRecipes); setOrders([]); setPartners(samplePartners); setOpening(sampleOpening); setReserve(sampleReserve); setBudget(sampleBudget) }
  /** Kosongkan semua catatan (onboarding: Mulai dari awal). Saldo kas awal diisi dari konfigurasi. */
  const startEmpty = (openingCash: number) => { setItems([]); setTransactions([]); setRecipes([]); setOrders([]); setPartners([]); setOpening(openingCash); setReserve(0); setBudget(noBudget) }
  const runUndo = () => { undo?.(); setUndo(null); setNotice('Dikembalikan seperti semula.') }

  // Tombol kembali Android/browser: tutup lembar dulu, lalu kembali ke Beranda, baru keluar.
  // Satu entri riwayat penjaga dipasang selama ada lembar terbuka atau halaman selain Beranda.
  const guarded = useRef(false)
  const latest = useRef({ modal, page, go })
  latest.current = { modal, page, go }
  useEffect(() => { if ((modal || page !== 'Beranda') && !guarded.current) { history.pushState({ kasto: true }, ''); guarded.current = true } })
  useEffect(() => {
    const onBack = () => {
      guarded.current = false
      const { modal, page, go } = latest.current
      if (modal) setModal(null)
      else if (page !== 'Beranda') go('Beranda')
      else history.back()
    }
    window.addEventListener('popstate', onBack)
    return () => window.removeEventListener('popstate', onBack)
  }, [])
  const onForm = (e: FormEvent<HTMLFormElement>, fn: FormReader) => {
    e.preventDefault()
    setError('')
    const data = new FormData(e.currentTarget)
    const v = (key: string) => String(data.get(key) ?? '').trim()
    fn(v, key => Number(v(key)))
  }

  const nav = navFor(business.type)
  // Halaman produksi tidak ada untuk bisnis Perdagangan: kembali ke Beranda bila jenis bisnis diubah.
  useEffect(() => { if (nav.hidden.includes(page)) setPage('Beranda') }, [business.type, page])

  const finance = computeFinance({ transactions, items, opening, reserve, start, end, budget, orders })
  const greeting = new Date().getHours() < 11 ? 'Selamat pagi' : new Date().getHours() < 15 ? 'Selamat siang' : new Date().getHours() < 19 ? 'Selamat sore' : 'Selamat malam'
  const matching = (text: string) => text.toLocaleLowerCase('id').includes(query.trim().toLocaleLowerCase('id'))
  const periodText = `${monthLabel(start)} – ${monthLabel(end, true)}`

  return {
    page, items, setItems, transactions, setTransactions, business, setBusiness, owner, setOwner, opening, setOpening, reserve, setReserve, budget, setBudget,
    modal, setModal, notice, setNotice, undo, runUndo, doneUndoable, error, setError, query, setQuery, filter, setFilter, reportMode, setReportMode, customerFilter, setCustomerFilter,
    channelFilter, setChannelFilter, productFilter, setProductFilter, start, setStart, end, setEnd, recipes, setRecipes,
    orders, setOrders, partners, setPartners, online, setOnline, prefs, setPrefs,
    nav, loadSample, startEmpty, loaded, savedAt, saveBlocked, data, applyData, lastBackup, setLastBackup, go, open, done, onForm, finance, greeting, matching, periodText,
  }
}
export type AppState = ReturnType<typeof useKastoState>

export const AppContext = createContext<AppState | null>(null)

export function useApp() {
  const app = useContext(AppContext)
  if (!app) throw new Error('useApp harus dipakai di dalam AppContext')
  return app
}
