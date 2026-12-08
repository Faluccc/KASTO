import { useState } from 'react'
import type { Item, Order, Recipe } from '../data'
import { Btn, Field } from '../components/ui'
import { units } from '../lib/format'
import { NEW_PRODUCT } from './RecipeForm'

/** Rencana produksi. `addRecipe` membuka form resep (untuk produk baru bila tanpa id) lalu kembali ke sini. */
export function ProductionForm({ items, recipes, initialProduct = '', addRecipe, cancel, save }: { items: Item[]; recipes: Recipe[]; initialProduct?: string; addRecipe: (product?: string) => void; cancel: () => void; save: (order: Pick<Order,'product'|'recipe'|'target'|'materials'>) => void }) {
  const firstRecipe = (p: string) => { const own = recipes.filter(r => r.product === p); return own.length === 1 ? own[0].id : '' }
  const [product,setProduct] = useState(initialProduct)
  const [recipe,setRecipe] = useState(firstRecipe(initialProduct))
  const [target,setTarget] = useState(0)
  const materials = (recipes.find(r => r.id === recipe)?.ingredients || []).map(m => ({...m,qty:Math.round(m.qty*target*10000)/10000}))
  const insufficient = materials.some(m => m.qty > (items.find(i=>i.id===m.item)?.qty || 0))
  const noRecipe = product && !recipes.some(r=>r.product===product)
  return <form className="form-stack" onSubmit={e => { e.preventDefault(); if (product && recipe && target > 0 && !insufficient) save({product,recipe,target,materials}) }}>
    <Field label="Produk jadi"><select value={product} required onChange={e => { const p = e.target.value; if (p === NEW_PRODUCT) return addRecipe(); setProduct(p); setRecipe(firstRecipe(p)) }}><option value="">Pilih produk</option>{items.filter(i=>i.type==='Produk Jadi').map(i=><option key={i.id} value={i.id}>{i.name}</option>)}<option value={NEW_PRODUCT}>+ Produk baru…</option></select></Field>
    <p className="subtitle mt-0">Mau membuat makanan jenis baru? Pilih <strong>+ Produk baru…</strong>, lalu isi resepnya.</p>
    {noRecipe ? <div className="grid gap-2"><p className="form-error">Produk ini belum punya resep.</p><Btn secondary icon="plus" onClick={() => addRecipe(product)}>Tambah Resep</Btn></div>
      : <Field label="Resep"><select required value={recipe} onChange={e => setRecipe(e.target.value)}><option value="">Pilih resep</option>{recipes.filter(r=>r.product===product).map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></Field>}
    <Field label="Target produksi (unit)"><input min="1" step="1" type="number" required value={target || ''} onChange={e => setTarget(Number(e.target.value))}/></Field>
    {materials.length > 0 && <div className="calculation">{materials.map(m => { const raw=items.find(i=>i.id===m.item); return <div key={m.item}><span>{raw?.name}</span><strong>{units(m.qty)} / {units(raw?.qty || 0)} {raw?.unit}</strong></div> })}</div>}
    {insufficient && <p className="form-error" role="alert">Stok bahan tidak mencukupi. Kurangi target atau tambah stok terlebih dahulu.</p>}
    <div className="form-footer"><Btn secondary onClick={cancel}>Batal</Btn><Btn type="submit" disabled={!recipe || !target || insufficient}>Simpan Rencana Produksi</Btn></div>
  </form>
}
