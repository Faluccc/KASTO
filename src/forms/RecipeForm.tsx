import { useId, useState, type KeyboardEvent } from 'react'
import { rupiah, type Item, type Recipe } from '../data'
import { Icon } from '../components/Icon'
import { Btn, Field } from '../components/ui'
import { sum } from '../lib/format'
import { nameTaken, newMaterial, newProduct } from '../lib/records'

/** Pilihan "Produk baru" di daftar produk: membuat produk jadi baru bersama resepnya. */
export const NEW_PRODUCT = '__new'
/** Pilihan "Bahan baru" di daftar bahan: membuat bahan baku sendiri tanpa memilih dari daftar. */
const NEW_MATERIAL = '__new-material'

/** Isian satuan bebas dengan saran (bukan daftar tetap). */
export function UnitInput({ name, units, value, onChange, defaultValue, required = true }: { name?: string; units: string[]; value?: string; onChange?: (v: string) => void; defaultValue?: string; required?: boolean }) {
  const list = useId()
  return <><input name={name} required={required} list={list} value={value} defaultValue={defaultValue} onChange={onChange && (e => onChange(e.target.value))} placeholder="Contoh: kg, gram, pcs, bungkus" autoComplete="off"/><datalist id={list}>{units.map(u => <option key={u} value={u}/>)}</datalist></>
}

/** Isian bahan baku baru di dalam form resep. Ditambahkan ke resep dengan tombol, belum disimpan sebelum resep disimpan. */
function MaterialDraft({ units, taken, add, cancel }: { units: string[]; taken: Item[]; add: (item: Item) => void; cancel: () => void }) {
  const [f, setF] = useState({ name: '', unit: '', cost: '', qty: '' })
  const [error, setError] = useState('')
  const set = (k: keyof typeof f) => (v: string) => setF(prev => ({ ...prev, [k]: v }))
  const submit = () => {
    if (!f.name.trim()) return setError('Isi nama bahan.')
    if (nameTaken(taken, f.name)) return setError('Bahan dengan nama ini sudah ada. Pilih dari daftar bahan.')
    if (!f.unit.trim()) return setError('Isi satuan bahan, misalnya kg atau gram.')
    if (!(Number(f.cost) >= 0) || f.cost === '') return setError('Isi harga per satuan, boleh 0 bila belum tahu.')
    add(newMaterial(taken, { name: f.name, unit: f.unit, cost: Number(f.cost), qty: Number(f.qty) || 0 }))
  }
  // Enter di isian ini menambah bahan, bukan menyimpan resep.
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Enter' && e.target instanceof HTMLInputElement) { e.preventDefault(); submit() } }
  return <fieldset className="grid gap-3 rounded-2xl border border-line p-3" onKeyDown={onKey}>
    <legend className="px-1 text-caption font-semibold">Bahan baku baru</legend>
    <Field label="Nama bahan"><input value={f.name} onChange={e => set('name')(e.target.value)} autoFocus placeholder="Contoh: Keju Cheddar"/></Field>
    <div className="form-grid">
      <Field label="Satuan"><UnitInput units={units} value={f.unit} onChange={set('unit')} required={false}/></Field>
      <Field label="Harga per satuan (Rp)"><input type="number" inputMode="decimal" min="0" step="any" value={f.cost} onChange={e => set('cost')(e.target.value)}/></Field>
    </div>
    <Field label="Stok yang sudah ada (opsional)"><input type="number" inputMode="decimal" min="0" step="any" value={f.qty} onChange={e => set('qty')(e.target.value)} placeholder="0"/></Field>
    {error && <p role="alert" className="form-error">{error}</p>}
    <div className="flex flex-wrap gap-2"><Btn secondary onClick={cancel}>Batal</Btn><Btn secondary icon="plus" onClick={submit}>Tambahkan ke Resep</Btn></div>
  </fieldset>
}

export function RecipeForm({ initial, items, units, product: preset, cancel, save }: { initial?: Recipe; items: Item[]; units: string[]; product?: string; cancel: () => void; save: (r: Recipe, product?: Item, materials?: Item[]) => void }) {
  const [ingredients,setIngredients] = useState(initial?.ingredients || [])
  const [product,setProduct] = useState(initial?.product || preset || '')
  const [drafts,setDrafts] = useState<Item[]>([])
  const [drafting,setDrafting] = useState(false)
  const [error,setError] = useState('')
  const creating = product === NEW_PRODUCT
  const products = items.filter(i => i.type === 'Produk Jadi')
  const all = [...items, ...drafts]
  return <form className="form-stack" onSubmit={e => {
    e.preventDefault()
    const f = new FormData(e.currentTarget), text = (k: string) => String(f.get(k) ?? '').trim()
    if (!ingredients.length || ingredients.some(x => x.qty <= 0)) return setError('Tambahkan bahan dengan jumlah lebih dari nol.')
    if (creating && nameTaken(all, text('productName'))) return setError('Nama produk ini sudah ada. Pilih dari daftar produk atau pakai nama lain.')
    const made = creating ? newProduct(all, { name: text('productName'), unit: text('productUnit'), price: Number(text('productPrice')) || undefined, category: text('productCategory') }) : undefined
    const used = drafts.filter(d => ingredients.some(l => l.item === d.id))
    save({ id: initial?.id || `R-${Date.now()}`, name: text('name') || `Resep ${made?.name ?? products.find(p => p.id === product)?.name ?? ''}`.trim(), product: made?.id ?? product, ingredients }, made, used)
  }}>
    <Field label="Produk jadi"><select name="product" value={product} required onChange={e => setProduct(e.target.value)}><option value="">Pilih produk</option>{products.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}{!initial && <option value={NEW_PRODUCT}>+ Produk baru…</option>}</select></Field>
    {creating && <fieldset className="grid gap-3 rounded-2xl border border-line p-3">
      <legend className="px-1 text-caption font-semibold">Produk baru</legend>
      <Field label="Nama produk"><input name="productName" required autoFocus placeholder="Contoh: Stik Keju"/></Field>
      <div className="form-grid">
        <Field label="Satuan"><UnitInput name="productUnit" units={units} defaultValue="pcs"/></Field>
        <Field label="Harga jual (Rp, opsional)"><input name="productPrice" type="number" inputMode="numeric" min="0" step="1"/></Field>
      </div>
      <Field label="Kategori (opsional)"><input name="productCategory" placeholder="Contoh: Keripik"/></Field>
      <p className="subtitle mt-0">Stok awalnya 0. Stok dan biaya per unit terisi otomatis setelah produksi pertama selesai.</p>
    </fieldset>}
    <Field label="Nama resep"><input name="name" defaultValue={initial?.name} placeholder="Kosongkan untuk memakai nama produk"/></Field>
    <Field label="Tambah bahan baku"><select value="" onChange={e => { const id=e.target.value; if (id === NEW_MATERIAL) return setDrafting(true); if (id && !ingredients.some(l => l.item===id)) setIngredients([...ingredients,{item:id,qty:1}]) }}><option value="">Pilih bahan</option>{all.filter(i => i.type === 'Bahan Baku').map(i => <option key={i.id} value={i.id}>{i.name}</option>)}<option value={NEW_MATERIAL}>+ Bahan baru…</option></select></Field>
    {!drafting && <p className="subtitle mt-0">Bahan belum ada di daftar? Pilih <strong>+ Bahan baru…</strong> lalu isi nama, satuan, dan harganya sendiri.</p>}
    {drafting && <MaterialDraft units={units} taken={all} cancel={() => setDrafting(false)} add={m => { setDrafts(prev => [...prev, m]); setIngredients(prev => [...prev, { item: m.id, qty: 1 }]); setDrafting(false) }}/>}
    {ingredients.map(l => { const i = all.find(x => x.id===l.item), fresh = drafts.some(d => d.id === l.item); return <div className="line-item recipe-line" key={l.item}><strong>{i?.name}{fresh && <small className="block text-caption font-normal text-muted">Bahan baru · {rupiah(i?.cost || 0)}/{i?.unit}</small>}</strong><Field label={`${i?.unit} per unit produk`}><input type="number" min=".001" step="any" required value={l.qty || ''} onChange={e => setIngredients(prev => prev.map(x => x.item===l.item ? {...x,qty:Number(e.target.value)} : x))}/></Field><button className="icon-button" type="button" aria-label={`Hapus ${i?.name}`} onClick={() => { setIngredients(prev => prev.filter(x => x.item!==l.item)); setDrafts(prev => prev.filter(d => d.id !== l.item)) }}><Icon name="close"/></button></div> })}
    <div className="calculation"><div><span>Perkiraan bahan per unit</span><strong>{rupiah(sum(ingredients.map(l => l.qty*(all.find(i=>i.id===l.item)?.cost || 0))))}</strong></div></div>{error && <p role="alert" className="form-error">{error}</p>}<div className="form-footer"><Btn secondary onClick={cancel}>Batal</Btn><Btn type="submit">Simpan Resep</Btn></div>
  </form>
}
