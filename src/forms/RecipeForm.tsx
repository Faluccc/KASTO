import { useState } from 'react'
import { rupiah, type Item, type Recipe } from '../data'
import { Icon } from '../components/Icon'
import { Btn, Field } from '../components/ui'
import { sum } from '../lib/format'

export function RecipeForm({ initial, items, cancel, save }: { initial?: Recipe; items: Item[]; cancel: () => void; save: (r: Recipe) => void }) {
  const [ingredients,setIngredients] = useState(initial?.ingredients || [])
  const [error,setError] = useState('')
  return <form className="form-stack" onSubmit={e => { e.preventDefault(); const f = new FormData(e.currentTarget); if (!ingredients.length || ingredients.some(x => x.qty <= 0)) return setError('Tambahkan bahan dengan jumlah lebih dari nol.'); save({ id:initial?.id || `R-${Date.now()}`, name:String(f.get('name')).trim(), product:String(f.get('product')), ingredients }) }}>
    <Field label="Nama resep"><input name="name" defaultValue={initial?.name} required/></Field><Field label="Produk jadi"><select name="product" defaultValue={initial?.product || ''} required><option value="">Pilih produk</option>{items.filter(i => i.type === 'Produk Jadi').map(i => <option key={i.id} value={i.id}>{i.name}</option>)}</select></Field>
    <Field label="Tambah bahan baku"><select value="" onChange={e => { const id=e.target.value; if (id && !ingredients.some(l => l.item===id)) setIngredients([...ingredients,{item:id,qty:1}]) }}><option value="">Pilih bahan</option>{items.filter(i => i.type === 'Bahan Baku').map(i => <option key={i.id} value={i.id}>{i.name}</option>)}</select></Field>
    {ingredients.map(l => { const i = items.find(x => x.id===l.item); return <div className="line-item recipe-line" key={l.item}><strong>{i?.name}</strong><Field label={`${i?.unit} per unit produk`}><input type="number" min=".001" step="any" required value={l.qty || ''} onChange={e => setIngredients(prev => prev.map(x => x.item===l.item ? {...x,qty:Number(e.target.value)} : x))}/></Field><button className="icon-button" type="button" aria-label={`Hapus ${i?.name}`} onClick={() => setIngredients(prev => prev.filter(x => x.item!==l.item))}><Icon name="close"/></button></div> })}
    <div className="calculation"><div><span>Perkiraan bahan per unit</span><strong>{rupiah(sum(ingredients.map(l => l.qty*(items.find(i=>i.id===l.item)?.cost || 0))))}</strong></div></div>{error && <p role="alert" className="form-error">{error}</p>}<div className="form-footer"><Btn secondary onClick={cancel}>Batal</Btn><Btn type="submit">Simpan Resep</Btn></div>
  </form>
}
