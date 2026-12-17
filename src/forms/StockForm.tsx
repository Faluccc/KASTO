import { useState } from 'react'
import type { Item } from '../data'
import { Icon, itemIcon } from '../components/Icon'
import { Btn, Field } from '../components/ui'
import { FilterChips } from '../components/lists'
import { units as fmt } from '../lib/format'
import { fitStock } from '../lib/stock'
import { findItems, nameTaken, newStockItem, STOCK_IN_REASONS as IN_REASONS, STOCK_OUT_REASONS as OUT_REASONS } from '../lib/records'

/** Dampak tiap alasan ke laporan, ditampilkan di bawah pilihan alasan. */
const EFFECT: Record<string, string> = {
  'Stok awal': 'Nilainya dicatat sebagai modal awal berupa barang.',
  'Bonus atau hadiah': 'Nilainya dicatat sebagai pendapatan lain.',
  'Koreksi hitung': 'Selisihnya dicatat di Laba Rugi sebagai selisih stok opname.',
  Rusak: 'Nilainya dicatat sebagai kerugian persediaan di Laba Rugi.', Kedaluwarsa: 'Nilainya dicatat sebagai kerugian persediaan di Laba Rugi.', Hilang: 'Nilainya dicatat sebagai kerugian persediaan di Laba Rugi.',
  'Dipakai sendiri': 'Nilainya dicatat sebagai prive (diambil untuk pribadi), bukan beban usaha.',
}
const TYPES = [
  ['Produk Jadi', 'Produk buatan sendiri', 'Dibuat dari bahan, lalu dijual'],
  ['Bahan Baku', 'Bahan baku', 'Bahan dan kemasan untuk produksi'],
  ['Barang Dagang', 'Barang dagangan', 'Dibeli untuk dijual lagi'],
] as const

/** Pilihan sekali ketuk yang tetap bisa diketik sendiri lewat kolom di bawahnya. */
function Choices({ label, options, value, set }: { label: string; options: string[]; value: string; set: (v: string) => void }) {
  return <div className="chip-line" role="group" aria-label={label}>{options.map(o => <button type="button" key={o} className="chip" aria-pressed={value === o} onClick={() => set(o)}>{value === o && <Icon name="check" size={15}/>}{o}</button>)}</div>
}

type Props = {
  mode: 'in' | 'out'; items: Item[]; units: string[]; categories: string[]; produces: boolean; initial?: string
  cancel: () => void; purchase: () => void
  move: (id: string, delta: number, note: string) => void
  create: (item: Item, recipe: boolean) => void
}

/**
 * Tambah Stok / Stok Keluar. Satu kolom Barang: ketik untuk mencari lalu pilih barang yang ada,
 * atau (Tambah Stok) jadikan ketikan itu barang baru lengkap dengan jenis, satuan, dan harganya.
 */
export function StockForm({ mode, items, units, categories, produces, initial, cancel, purchase, move, create }: Props) {
  const [term, setTerm] = useState('')
  const [kind, setKind] = useState('Semua')
  const [picked, setPicked] = useState<string | null>(initial ?? null)
  const [qty, setQty] = useState('')
  const [reason, setReason] = useState(mode === 'in' ? 'Stok awal' : 'Rusak')
  const [draft, setDraft] = useState({ name: '', type: produces ? 'Produk Jadi' : 'Barang Dagang', unit: '', cost: '', price: '', category: '', min: '' })
  const [recipe, setRecipe] = useState(true)
  const [error, setError] = useState('')
  const set = (key: keyof typeof draft) => (value: string) => setDraft(d => ({ ...d, [key]: value }))
  const item = items.find(i => i.id === picked)
  const fresh = picked === 'new'
  const kinds = ['Semua', ...TYPES.map(([t]) => t).filter(t => items.some(i => i.type === t))]
  const shown = kind === 'Semua' ? items : items.filter(i => i.type === kind)
  const matches = findItems(shown, term).slice(0, 60)
  const exact = items.some(i => nameTaken([i], term))
  const choose = (id: string) => { setPicked(id); setError('') }
  const startNew = () => { setDraft(d => ({ ...d, name: term.trim(), type: kind === 'Semua' ? d.type : kind })); choose('new') }
  const sells = draft.type !== 'Bahan Baku'

  const submit = () => {
    setError('')
    const amount = Number(qty)
    if (fresh) {
      if (!draft.name.trim()) return setError('Isi nama barang.')
      if (nameTaken(items, draft.name)) return setError('Nama ini sudah ada. Pilih barangnya dari daftar.')
      if (!draft.unit.trim()) return setError('Pilih atau ketik satuannya, misalnya pcs atau kg.')
      if (draft.cost === '' || !(Number(draft.cost) >= 0)) return setError(draft.type === 'Produk Jadi' ? 'Isi perkiraan biaya per satuan, boleh 0 bila belum tahu.' : 'Isi harga beli per satuan.')
      if (qty !== '' && !(amount >= 0)) return setError('Jumlah stok tidak boleh minus.')
      const made = newStockItem(items, { name: draft.name, type: draft.type, unit: draft.unit, cost: Number(draft.cost), price: sells ? Number(draft.price) || undefined : undefined, qty: amount || 0, category: draft.category, min: Number(draft.min) || 0 })
      return create(made, produces && draft.type === 'Produk Jadi' && recipe)
    }
    if (!item) return setError('Pilih barang dari daftar, atau ketik nama barang baru.')
    if (!(amount > 0)) return setError('Isi jumlah lebih dari 0.')
    const take = mode === 'out' ? fitStock(amount, item.qty) : amount
    if (mode === 'out' && take > item.qty) return setError(`Stok ${item.name} hanya ${fmt(item.qty)} ${item.unit}.`)
    if (!reason.trim()) return setError('Pilih atau ketik alasannya.')
    move(item.id, mode === 'in' ? take : -take, reason.trim())
  }

  return <form className="form-stack" onSubmit={e => { e.preventDefault(); submit() }}>
    {!picked && <>
      <Field label="Barang"><input value={term} onChange={e => setTerm(e.target.value)} placeholder={mode === 'in' ? 'Ketik nama, atau pilih dari daftar' : 'Cari barang'} autoComplete="off" enterKeyHint="search"/></Field>
      {kinds.length > 2 && <FilterChips label="Jenis barang" options={kinds} value={kind} set={setKind}/>}
      <div className="pick-list" role="list" aria-label="Pilih barang">
        {matches.map(i => <button type="button" role="listitem" className="record" key={i.id} onClick={() => choose(i.id)}>
          <span className="icon-tile violet"><Icon name={itemIcon(i.type)}/></span>
          <span className="record-text"><strong>{i.name}</strong><small>{i.type} · sisa {fmt(i.qty)} {i.unit}</small></span>
          <Icon name="chevron" size={16}/>
        </button>)}
        {mode === 'in' && term.trim() && !exact && <button type="button" className="record pick-new" onClick={startNew}>
          <span className="icon-tile mint"><Icon name="plus"/></span>
          <span className="record-text"><strong>Tambah “{term.trim()}” sebagai barang baru</strong><small>Isi jenis, satuan, dan harganya</small></span>
        </button>}
        {!matches.length && !(mode === 'in' && term.trim()) && <p className="subtitle mt-0 px-1">{shown.length ? 'Barang tidak ditemukan. Coba kata lain.' : items.length ? `Belum ada ${kind}.` : mode === 'in' ? 'Belum ada barang. Ketik nama barang pertamamu.' : 'Belum ada barang.'}</p>}
      </div>
      {mode === 'in' && <p className="subtitle mt-0">Barang dibeli? <button type="button" className="text-link" onClick={purchase}>Catat Pembelian</button> agar kas dan HPP ikut tercatat. Barang dikembalikan pelanggan? Hapus penjualannya agar penjualan dan stok ikut kembali.</p>}
    </>}

    {item && <>
      <div className="picked"><span className="icon-tile violet"><Icon name={itemIcon(item.type)}/></span><span className="record-text"><strong>{item.name}</strong><small>Sisa {fmt(item.qty)} {item.unit}</small></span>{!initial && <button type="button" className="text-link" onClick={() => setPicked(null)}>Ganti</button>}</div>
      <Field label={`Jumlah ${mode === 'in' ? 'masuk' : 'keluar'} (${item.unit})`}><input type="number" inputMode="decimal" min="0.001" step="any" required value={qty} onChange={e => setQty(e.target.value)} autoFocus/></Field>
      <div className="grid gap-2"><span className="text-body font-medium text-ink-soft">Alasan</span><Choices label="Alasan" options={mode === 'in' ? IN_REASONS : OUT_REASONS} value={reason} set={setReason}/><input aria-label="Alasan lain" value={reason} onChange={e => setReason(e.target.value)} placeholder="Atau ketik alasan lain"/><small className="text-caption text-muted">{EFFECT[reason] ?? (mode === 'in' ? 'Nilainya dicatat sebagai pendapatan lain.' : 'Nilainya dicatat sebagai kerugian persediaan di Laba Rugi.')} Kas tidak berubah.</small></div>
    </>}

    {fresh && <>
      <div className="picked"><span className="icon-tile mint"><Icon name="plus"/></span><span className="record-text"><strong>Barang baru</strong><small>Setelah ini cukup pilih dari daftar</small></span><button type="button" className="text-link" onClick={() => setPicked(null)}>Ganti</button></div>
      <Field label="Nama barang"><input required value={draft.name} onChange={e => set('name')(e.target.value)}/></Field>
      <div className="grid gap-2" role="radiogroup" aria-label="Jenis barang"><span className="text-body font-medium text-ink-soft">Jenis barang</span>
        {TYPES.filter(([t]) => produces || t !== 'Produk Jadi').map(([type, title, text]) => <button type="button" role="radio" aria-checked={draft.type === type} className="type-choice" key={type} onClick={() => set('type')(type)}>
          <span className="icon-tile violet"><Icon name={itemIcon(type)}/></span><span className="record-text"><strong>{title}</strong><small>{text}</small></span>{draft.type === type && <Icon name="check" size={18}/>}
        </button>)}
      </div>
      <div className="grid gap-2"><span className="text-body font-medium text-ink-soft">Satuan</span><Choices label="Satuan" options={units} value={draft.unit} set={set('unit')}/><input aria-label="Satuan lain" value={draft.unit} onChange={e => set('unit')(e.target.value)} placeholder="Atau ketik satuan lain"/></div>
      <div className="form-grid">
        <Field label={draft.type === 'Produk Jadi' ? 'Perkiraan biaya per satuan (Rp)' : 'Harga beli per satuan (Rp)'}><input type="number" inputMode="numeric" min="0" step="1" required value={draft.cost} onChange={e => set('cost')(e.target.value)}/></Field>
        {sells && <Field label="Harga jual (Rp)"><input type="number" inputMode="numeric" min="0" step="1" value={draft.price} onChange={e => set('price')(e.target.value)}/></Field>}
        <Field label={`Stok sekarang${draft.unit ? ` (${draft.unit})` : ''}`}><input type="number" inputMode="decimal" min="0" step="any" value={qty} onChange={e => setQty(e.target.value)} placeholder="0"/></Field>
      </div>
      {Number(qty) > 0 && <p className="subtitle mt-0">Stok yang sudah ada dicatat sebagai modal awal berupa barang, bukan uang keluar.</p>}
      {draft.type === 'Produk Jadi' && <p className="subtitle mt-0">Biaya per satuan dihitung ulang otomatis setiap kali hasil produksi dicatat.</p>}
      {produces && draft.type === 'Produk Jadi' && <label className="check-line"><input type="checkbox" checked={recipe} onChange={e => setRecipe(e.target.checked)}/><span>Buat resepnya setelah ini (bahan dan takaran), agar bisa dicatat di Produksi</span></label>}
      <details className="more-details">
        <summary><span><strong>Detail lainnya</strong><small>Kategori dan stok minimum</small></span><Icon name="chevron" size={16}/></summary>
        <div className="form-stack pt-3">
          <div className="grid gap-2"><span className="text-body font-medium text-ink-soft">Kategori</span>{categories.length > 0 && <Choices label="Kategori" options={categories} value={draft.category} set={set('category')}/>}<input aria-label="Kategori lain" value={draft.category} onChange={e => set('category')(e.target.value)} placeholder={categories.length ? 'Atau ketik kategori lain' : 'Contoh: Camilan'}/></div>
          <Field label={`Stok minimum${draft.unit ? ` (${draft.unit})` : ''}`}><input type="number" min="0" step="any" value={draft.min} onChange={e => set('min')(e.target.value)} placeholder="0"/></Field>
          <p className="subtitle mt-0">KASTO mengingatkan di Beranda bila stok sampai di angka ini.</p>
        </div>
      </details>
    </>}

    {error && <p className="form-error" role="alert">{error}</p>}
    <div className="form-footer"><Btn secondary onClick={cancel}>Batal</Btn><Btn type="submit" disabled={!picked}>{fresh ? 'Simpan Barang Baru' : mode === 'in' ? 'Simpan Stok Masuk' : 'Simpan Stok Keluar'}</Btn></div>
  </form>
}
