import { rupiah, today } from '../data'
import { Btn, DangerZone, Field, Tile } from '../components/ui'
import { ProductionForm } from '../forms/ProductionForm'
import { NEW_PRODUCT, RecipeForm } from '../forms/RecipeForm'
import { sum, units } from '../lib/format'
import { knownUnits, openingStockRecord, productionCostRecord, productionLossRecord } from '../lib/records'
import { ACCOUNTS } from '../lib/finance'
import { averageCost, fitStock, moveItem as move } from '../lib/stock'
import type { ModalBuilder } from './helpers'

/** Resep, rencana produksi, catat hasil, detail produksi dan rincian HPP. */
export const productionModals: ModalBuilder = (app, { kind, id }, { form, row }) => {
  const { items, recipes, orders, prefs, go, open, done, setModal, setError, setNotice, setItems, setRecipes, setOrders, setTransactions } = app
  const order = orders.find(o => o.id === id)
  const unitList = knownUnits(items, prefs.units)
  // 'recipe' = Tambah/Ubah Resep dari layar Produksi. 'recipe-for' = dari form Catat Produksi (id = produk, kosong = produk baru),
  // lalu kembali ke Catat Produksi dengan produk itu terpilih.
  // 'product-new' = tombol Produk Baru di layar Produksi.
  if (kind === 'recipe' || kind === 'recipe-for' || kind === 'product-new') {
    const initial = kind === 'recipe' ? recipes.find(r => r.id === id) : undefined
    const preset = kind === 'product-new' ? NEW_PRODUCT : kind === 'recipe-for' ? id || NEW_PRODUCT : undefined
    return [initial ? 'Ubah Resep' : preset === NEW_PRODUCT ? 'Tambah Produk Baru' : 'Tambah Resep', <><RecipeForm initial={initial} items={items} units={unitList} product={preset} cancel={() => kind === 'recipe-for' ? open('production', id) : setModal(null)} save={(r, product, materials = []) => {
      const added = [...materials, ...(product ? [product] : [])]
      if (added.length) setItems(prev => [...prev, ...added])
      // Stok bahan baru yang sudah ada = modal awal berupa barang.
      const openings = materials.map(m => openingStockRecord(m)).filter(t => t !== null)
      if (openings.length) setTransactions(prev => [...openings, ...prev])
      setRecipes(prev => initial ? prev.map(a => a.id === initial.id ? r : a) : [...prev, r])
      const extra = materials.length ? ` ${materials.length} bahan baru masuk ke Stok.` : ''
      const text = (product ? `Produk ${product.name} dan resepnya tersimpan.` : 'Resep berhasil disimpan.') + extra
      if (kind === 'recipe-for') { open('production', r.product); setNotice(text) } else done(text)
    }}/>{initial && <DangerZone text="Resep dihapus dari daftar. Riwayat produksi yang sudah ada tetap tersimpan."><Btn danger onClick={() => open('delete', `recipe:${initial.id}`)}>Hapus Resep</Btn></DangerZone>}</>]
  }
  if (kind === 'production') return ['Catat Produksi', <ProductionForm items={items} recipes={recipes} initialProduct={id} addRecipe={product => open('recipe-for', product)} cancel={() => setModal(null)} save={o => { const next = { ...o, id: `PRD-${Date.now()}`, date: today(), status: 'Direncanakan' as const }; setOrders(prev => [next, ...prev]); go('Produksi'); setNotice('Rencana produksi berhasil dibuat.') }}/>]
  if (order && ['order','execute','hpp'].includes(kind)) {
    const product = items.find(i => i.id === order.product)
    if (kind === 'execute') return ['Catat Hasil Produksi', form(<><p className="subtitle">Target: {order.target} {product?.unit} · {product?.name}</p>{order.materials.map(m => { const raw = items.find(i => i.id === m.item); return <Field key={m.item} label={`Pemakaian ${raw?.name} (${raw?.unit})`}><input required type="number" min="0" max={Math.ceil((raw?.qty ?? 0) * 100) / 100} step="any" name={m.item} defaultValue={m.qty}/></Field> })}<div className="form-grid">{[['good','Unit bagus'],['defect','Unit cacat'],['waste','Unit terbuang'],['labor','Tenaga kerja (Rp)'],['overhead','Biaya tambahan (Rp)']].map(([key,label]) => <Field key={key} label={label}><input name={key} type="number" min="0" step="1" required defaultValue={key === 'good' ? order.target : 0}/></Field>)}</div><Field label="Upah dan biaya tambahan dibayar dari"><select name="method" defaultValue="Kas Tunai">{ACCOUNTS.map(a => <option key={a}>{a}</option>)}</select></Field><p className="subtitle mt-0">Upah dan biaya tambahan otomatis tercatat sebagai uang keluar dan masuk ke HPP produk. Jangan dicatat lagi di Catat Pengeluaran agar tidak terhitung dua kali.</p></>, (v,n) => {
      const materials = order.materials.map(m => ({ ...m, qty: fitStock(n(m.item), items.find(i => i.id === m.item)?.qty ?? 0) }))
      if (materials.some(m => m.qty > (items.find(i => i.id === m.item)?.qty || 0))) return setError('Stok bahan tidak cukup untuk pemakaian ini.')
      const materialCost = sum(materials.map(m => m.qty * (items.find(i => i.id === m.item)?.cost || 0)))
      const total = materialCost + n('labor') + n('overhead'), good = n('good')
      setItems(prev => prev.map(i => { const m = materials.find(a => a.item === i.id); return m ? move(i,-m.qty,order.id) : i.id === order.product && good ? move(i,good,order.id,today(),averageCost(i, good, total)) : i }))
      const cost = productionCostRecord({ id: order.id, labor: n('labor'), overhead: n('overhead') }, product?.name ?? order.product, v('method') || 'Kas Tunai')
      // Tanpa unit bagus, seluruh biaya batch tidak menjadi persediaan: catat sebagai kerugian produksi.
      const loss = productionLossRecord({ id: order.id, good, total }, product?.name ?? order.product)
      const auto = [cost, loss].filter(t => t !== null)
      if (auto.length) setTransactions(prev => [...auto, ...prev.filter(t => !auto.some(a => a.id === t.id))])
      setOrders(prev => prev.map(o => o.id === id ? { ...o, date: today(), status:'Selesai', materials, materialCost, total, good, defect: n('defect'), waste: n('waste'), labor: n('labor'), overhead: n('overhead') } : o)); open('order', id); setNotice('Produksi selesai. Stok dan HPP sudah diperbarui.')
    }, 'Selesaikan Produksi')]
    return [kind === 'hpp' ? 'Rincian HPP' : 'Detail Produksi', <><div className="flex items-center gap-3 pb-2"><Tile name="factory" tone="mint"/><div><strong>{product?.name}</strong><p className="subtitle">{order.id}</p></div></div>{row('Status', order.status)}{row('Target produksi', order.target)}{order.status === 'Selesai' && <>{row('Unit bagus', order.good)}{row('Unit cacat', order.defect)}{row('Unit terbuang', order.waste)}{row('Output aktual', (order.good || 0) + (order.defect || 0) + (order.waste || 0))}{row('Biaya bahan baku', rupiah(order.materialCost || 0))}{row('Tenaga kerja langsung', rupiah(order.labor || 0))}{row('Overhead produksi', rupiah(order.overhead || 0))}{row('Total biaya produksi', rupiah(order.total || 0))}{row('Biaya per unit bagus', order.good ? rupiah((order.total || 0) / order.good) : '—')}</>}<h3 className="mt-5 font-bold">Pemakaian Bahan</h3>{order.materials.map(m => { const raw = items.find(i => i.id === m.item); return <div key={m.item}>{row(raw?.name || m.item, `${units(m.qty)} ${raw?.unit || ''}`)}</div> })}<div className="flex flex-wrap gap-2 pt-4">{order.status === 'Direncanakan' && <Btn onClick={() => { setOrders(prev => prev.map(o => o.id === id ? { ...o, status:'Berjalan' } : o)); setNotice('Produksi dimulai.') }}>Mulai Produksi</Btn>}{order.status === 'Berjalan' && <Btn onClick={() => open('execute',id)}>Catat Hasil Produksi</Btn>}{order.status === 'Selesai' && kind !== 'hpp' && <Btn onClick={() => open('hpp',id)}>Lihat HPP</Btn>}<Btn secondary onClick={() => go('Produksi')}>Riwayat Produksi</Btn></div>{kind !== 'hpp' && <DangerZone text={order.status === 'Selesai' ? 'Bahan kembali ke stok dan hasil produksi ditarik dari stok.' : 'Rencana ini dihapus. Stok tidak berubah.'}><Btn danger onClick={() => open('delete', `order:${order.id}`)}>Hapus Produksi</Btn></DangerZone>}</>]
  }
  return null
}
