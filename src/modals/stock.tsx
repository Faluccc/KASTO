import { rupiah, today, type Item } from '../data'
import { itemIcon } from '../components/Icon'
import { Badge, Btn, DangerZone, Field, Tile } from '../components/ui'
import { monthLabel, units } from '../lib/format'
import { moveItem as move, sameQty } from '../lib/stock'
import { knownUnits, nameTaken, nextSku, openingStockRecord, stockAdjustment } from '../lib/records'
import { UnitInput } from '../forms/RecipeForm'
import { StockForm } from '../forms/StockForm'
import { producesGoods } from '../navigation'
import type { ModalBuilder } from './helpers'

/** Tambah/edit item, detail item, stok masuk/keluar/penyesuaian. */
export const stockModals: ModalBuilder = (app, { kind, id }, { form, row }) => {
  const { items, prefs, business, open, done, setError, setNotice, setItems, setTransactions } = app
  /** Simpan catatan nilai barang (tanpa uang) bila ada. */
  const record = (t: ReturnType<typeof stockAdjustment>) => { if (t) setTransactions(prev => [t, ...prev]) }
  const item = items.find(i => i.id === id)
  if (kind === 'item') return [item ? 'Ubah Item' : 'Tambah Item', form(<><Field label="Nama item"><input name="name" required defaultValue={item?.name} placeholder="Contoh: Keripik Pisang Original"/></Field><div className="form-grid"><Field label={item ? 'SKU' : 'SKU (opsional)'}><input name="sku" readOnly={!!item} defaultValue={item?.id} placeholder="Kosongkan agar dibuat otomatis"/></Field><Field label="Kategori (opsional)"><input name="category" defaultValue={item?.category} placeholder="Contoh: Camilan"/></Field><Field label="Jenis persediaan"><select name="type" defaultValue={item?.type}>{['Produk Jadi','Bahan Baku','Barang Dagang'].map(x => <option key={x}>{x}</option>)}</select></Field><Field label="Satuan"><UnitInput name="unit" units={knownUnits(items, prefs.units)} defaultValue={item?.unit}/></Field>{!item && <Field label="Jumlah awal"><input name="qty" type="number" min="0" step="any" defaultValue="0" required/></Field>}<Field label="Biaya per satuan (Rp)"><input name="cost" type="number" min="0" step="1" required defaultValue={item?.cost}/></Field><Field label="Stok minimum"><input name="min" type="number" min="0" step="any" defaultValue={item?.min ?? 0} required/></Field><Field label="Harga jual (Rp, opsional)"><input name="price" type="number" min="0" step="1" defaultValue={item?.price}/></Field></div></>, (v,n) => {
    const sku = item?.id ?? (v('sku').toUpperCase() || nextSku(items, ({ 'Produk Jadi': 'P', 'Bahan Baku': 'B', 'Barang Dagang': 'D' } as Record<string, string>)[v('type')] ?? 'I'))
    if (!item && items.some(i => i.id === sku)) return setError('SKU sudah digunakan. Masukkan kode yang berbeda atau kosongkan.')
    if (items.some(i => i.id !== item?.id && nameTaken([i], v('name')))) return setError('Nama item ini sudah ada. Pakai nama lain.')
    const next: Item = { id: sku, name: v('name'), type: v('type'), category: v('category') || 'Lainnya', unit: v('unit'), qty: item?.qty ?? n('qty'), cost: n('cost'), min: n('min'), price: n('price'), moves: item?.moves ?? (n('qty') ? [{ date: today(), delta: n('qty'), note: 'Stok awal' }] : []) }
    setItems(prev => item ? prev.map(i => i.id === item.id ? next : i) : [...prev, next]); if (!item) record(openingStockRecord(next)); done(item ? 'Item berhasil diperbarui.' : 'Item berhasil ditambahkan.')
  })]
  if (kind === 'item-detail' && item) return [item.name, <><div className="flex items-center gap-3 pb-2"><Tile name={itemIcon(item.type)} tone="violet"/><Badge tone={item.qty <= item.min ? 'amber' : 'mint'}>{item.qty <= item.min ? 'Stok rendah' : 'Stok aman'}</Badge></div>{row('SKU', item.id)}{row('Jenis', item.type)}{row('Stok tersedia', `${units(item.qty)} ${item.unit}`)}{row('Stok minimum', `${units(item.min)} ${item.unit}`)}{row('Biaya rata-rata', rupiah(item.cost))}<div className="flex flex-wrap gap-2 py-4">{[['Catat Stok Masuk','in'],['Catat Stok Keluar','out'],['Catat Penyesuaian','adjust']].map(([label, action]) => <Btn key={action} secondary onClick={() => open(action, item.id)}>{label}</Btn>)}<Btn secondary onClick={() => open('item', item.id)}>Ubah Item</Btn></div><h3 className="font-bold">Riwayat Pergerakan</h3>{item.moves.length ? item.moves.map((m,i) => <div key={i}>{row(`${m.note} · ${monthLabel(m.date)}`, `${m.delta >= 0 ? '+' : ''}${units(m.delta)} ${item.unit}`)}</div>) : <p className="subtitle">Belum ada pergerakan stok.</p>}<DangerZone text="Item dihapus dari daftar Stok. Item yang sudah tercatat di transaksi atau produksi tidak bisa dihapus."><Btn danger onClick={() => open('delete', `item:${item.id}`)}>Hapus Item</Btn></DangerZone></>]
  if (kind === 'stock-in' || kind === 'stock-out' || ((kind === 'in' || kind === 'out') && item)) {
    const mode = kind === 'stock-in' || kind === 'in' ? 'in' : 'out'
    const back = () => item ? open('item-detail', item.id) : app.setModal(null)
    const categories = [...new Set(items.map(i => i.category).filter(c => c && c !== 'Lainnya'))].sort((a, b) => a.localeCompare(b, 'id'))
    return [mode === 'in' ? 'Tambah Stok' : 'Stok Keluar', <StockForm key={kind + (id ?? '')} mode={mode} items={items} units={[...new Set([...knownUnits(items, prefs.units), 'pcs', 'bungkus', 'kg', 'gram', 'liter', 'botol', 'pack'])].slice(0, 10)} categories={categories} produces={producesGoods(business.type)} initial={item?.id} cancel={back} purchase={() => open('purchase')}
      move={(target, delta, note) => { const it = items.find(i => i.id === target); if (it) record(stockAdjustment(it, delta, note)); setItems(prev => prev.map(i => i.id === target ? move(i, delta, note) : i)); if (item) { setNotice('Stok berhasil diperbarui.'); open('item-detail', item.id) } else done('Stok berhasil diperbarui.') }}
      create={(made, recipe) => { setItems(prev => [...prev, made]); record(openingStockRecord(made)); if (recipe) { setNotice(`${made.name} ditambahkan. Sekarang isi resepnya.`); open('recipe-for', made.id) } else done(`${made.name} ditambahkan ke stok.`) }}/>]
  }
  if (kind === 'adjust' && item) return ['Catat Penyesuaian Stok', form(<><p className="subtitle">{item.name} · Tersedia {units(item.qty)} {item.unit}</p><Field label={`Jumlah stok aktual (${item.unit})`}><input name="qty" type="number" step="any" min="0" required/></Field><Field label="Alasan"><input name="note" required placeholder="Contoh: Hasil hitung fisik"/></Field></>, (v,n) => { if (sameQty(n('qty'), item.qty)) { setNotice('Stok sudah sesuai, tidak ada yang diubah.'); return open('item-detail', item.id) } const delta = n('qty') - item.qty; if (item.qty + delta < 0) return setError('Jumlah keluar melebihi stok yang tersedia.'); record(stockAdjustment(item, delta, 'Koreksi hitung')); setItems(prev => prev.map(i => i.id === id ? move(i, delta, v('note')) : i)); setNotice('Stok berhasil diperbarui.'); open('item-detail', id) })]
  return null
}
