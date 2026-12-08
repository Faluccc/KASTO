import { useState } from 'react'
import type { Item, Order, Recipe } from '../data'
import { Btn, Field } from '../components/ui'
import { units } from '../lib/format'

export function ProductionForm({ items, recipes, cancel, save }: { items: Item[]; recipes: Recipe[]; cancel: () => void; save: (order: Pick<Order,'product'|'recipe'|'target'|'materials'>) => void }) {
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
    <div className="form-footer"><Btn secondary onClick={cancel}>Batal</Btn><Btn type="submit" disabled={!recipe || !target || insufficient}>Simpan Rencana Produksi</Btn></div>
  </form>
}
