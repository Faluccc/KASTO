import { useState } from 'react'
import { rupiah, type Item, type Recipe } from '../data'
import { Icon } from '../components/Icon'
import { Btn, Field } from '../components/ui'
import { sum } from '../lib/format'
import { newProduct } from '../lib/records'

/** Pilihan "Produk baru" di daftar produk: membuat produk jadi baru bersama resepnya. */
export const NEW_PRODUCT = '__new'

/** Data produk baru yang diisi di form resep. */
export type NewProductFields = { name: string; unit: string; price?: number; category?: string }

export function RecipeForm({ initial, items, units, product: preset, cancel, save }: { initial?: Recipe; items: Item[]; units: string[]; product?: string; cancel: () => void; save: (r: Recipe, product?: Item) => void }) {
  const [ingredients,setIngredients] = useState(initial?.ingredients || [])
  const [product,setProduct] = useState(initial?.product || preset || '')
  const [error,setError] = useState('')
  const creating = product === NEW_PRODUCT
  const products = items.filter(i => i.type === 'Produk Jadi')
  return <form className="form-stack" onSubmit={e => {
    e.preventDefault()
    const f = new FormData(e.currentTarget), text = (k: string) => String(f.get(k) ?? '').trim()
    if (!ingredients.length || ingredients.some(x => x.qty <= 0)) return setError('Tambahkan bahan dengan jumlah lebih dari nol.')
    if (creating && items.some(i => i.name.toLocaleLowerCase('id') === text('productName').toLocaleLowerCase('id'))) return setError('Nama produk ini sudah ada. Pilih dari daftar produk atau pakai nama lain.')
    const made = creating ? newProduct(items, { name: text('productName'), unit: text('productUnit'), price: Number(text('productPrice')) || undefined, category: text('productCategory') }) : undefined
    save({ id: initial?.id || `R-${Date.now()}`, name: text('name') || `Resep ${made?.name ?? products.find(p => p.id === product)?.name ?? ''}`.trim(), product: made?.id ?? product, ingredients }, made)
  }}>
    <Field label="Produk jadi"><select name="product" value={product} required onChange={e => setProduct(e.target.value)}><option value="">Pilih produk</option>{products.map(i => <option key={i.id} value={i.id}>{i.name}</option>)}{!initial && <option value={NEW_PRODUCT}>+ Produk baru…</option>}</select></Field>
    {creating && <fieldset className="grid gap-3 rounded-2xl border border-line p-3">
      <legend className="px-1 text-caption font-semibold">Produk baru</legend>
      <Field label="Nama produk"><input name="productName" required autoFocus placeholder="Contoh: Stik Keju"/></Field>
      <div className="form-grid">
        <Field label="Satuan"><select name="productUnit" defaultValue={units[0]}>{units.map(u => <option key={u}>{u}</option>)}</select></Field>
        <Field label="Harga jual (Rp, opsional)"><input name="productPrice" type="number" inputMode="numeric" min="0" step="1"/></Field>
      </div>
      <Field label="Kategori (opsional)"><input name="productCategory" placeholder="Contoh: Keripik"/></Field>
      <p className="subtitle mt-0">Stok awalnya 0. Stok dan biaya per unit terisi otomatis setelah produksi pertama selesai.</p>
    </fieldset>}
    <Field label="Nama resep"><input name="name" defaultValue={initial?.name} placeholder="Kosongkan untuk memakai nama produk"/></Field>
    <Field label="Tambah bahan baku"><select value="" onChange={e => { const id=e.target.value; if (id && !ingredients.some(l => l.item===id)) setIngredients([...ingredients,{item:id,qty:1}]) }}><option value="">Pilih bahan</option>{items.filter(i => i.type === 'Bahan Baku').map(i => <option key={i.id} value={i.id}>{i.name}</option>)}</select></Field>
    {ingredients.map(l => { const i = items.find(x => x.id===l.item); return <div className="line-item recipe-line" key={l.item}><strong>{i?.name}</strong><Field label={`${i?.unit} per unit produk`}><input type="number" min=".001" step="any" required value={l.qty || ''} onChange={e => setIngredients(prev => prev.map(x => x.item===l.item ? {...x,qty:Number(e.target.value)} : x))}/></Field><button className="icon-button" type="button" aria-label={`Hapus ${i?.name}`} onClick={() => setIngredients(prev => prev.filter(x => x.item!==l.item))}><Icon name="close"/></button></div> })}
    <div className="calculation"><div><span>Perkiraan bahan per unit</span><strong>{rupiah(sum(ingredients.map(l => l.qty*(items.find(i=>i.id===l.item)?.cost || 0))))}</strong></div></div>{error && <p role="alert" className="form-error">{error}</p>}<div className="form-footer"><Btn secondary onClick={cancel}>Batal</Btn><Btn type="submit">Simpan Resep</Btn></div>
  </form>
}
