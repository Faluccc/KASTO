import { today, type Item, type Order, type Recipe, type Transaction } from '../data.ts'
import { moveItem } from './stock.ts'

// Menambah produk baru dan menghapus catatan (transaksi, produksi, item) beserta efeknya ke stok.
// Semua fungsi murni: mengembalikan data baru, atau pesan galat bila tidak bisa dihapus.

/** SKU berikutnya untuk awalan tertentu, mis. P01, P02 → P03. */
export function nextSku(items: Item[], prefix: string) {
  const used = items.map(i => i.id).filter(id => id.startsWith(prefix)).map(id => Number(id.slice(prefix.length))).filter(Number.isFinite)
  let n = Math.max(0, ...used) + 1
  while (items.some(i => i.id === `${prefix}${String(n).padStart(2, '0')}`)) n++
  return `${prefix}${String(n).padStart(2, '0')}`
}

/** Produk jadi baru tanpa stok. Biayanya terisi saat produksi pertama selesai. */
export function newProduct(items: Item[], fields: { name: string; unit: string; price?: number; category?: string }): Item {
  return { id: nextSku(items, 'P'), name: fields.name, type: 'Produk Jadi', category: fields.category || 'Produk', unit: fields.unit, qty: 0, min: 0, cost: 0, ...(fields.price ? { price: fields.price } : {}), moves: [] }
}

/**
 * Bahan baku baru yang diisi sendiri (nama, satuan bebas, harga per satuan, stok awal opsional).
 * `items` harus memuat juga bahan baru yang belum disimpan di form yang sama, agar SKU tidak bentrok.
 */
export function newMaterial(items: Item[], fields: { name: string; unit: string; cost: number; qty?: number; category?: string }, date = today()): Item {
  const qty = fields.qty && fields.qty > 0 ? fields.qty : 0
  return { id: nextSku(items, 'B'), name: fields.name.trim(), type: 'Bahan Baku', category: fields.category || 'Bahan', unit: fields.unit.trim(), qty, min: 0, cost: Math.max(0, fields.cost), moves: qty ? [{ date, delta: qty, note: 'Stok awal' }] : [] }
}

/** Nama sudah dipakai item lain (tanpa beda huruf besar/kecil dan spasi di ujung). */
export const nameTaken = (items: Item[], name: string) => items.some(i => i.name.trim().toLocaleLowerCase('id') === name.trim().toLocaleLowerCase('id'))

/** Satuan yang dikenal: dari preferensi dan dari item yang sudah ada, tanpa duplikat. Dipakai sebagai saran, bukan batasan. */
export const knownUnits = (items: Item[], prefs: string) => [...new Set([...prefs.split(','), ...items.map(i => i.unit)].map(u => u.trim()).filter(Boolean))]

/** Baris barang dari transaksi (rincian, atau item tunggal pada data lama). */
export function stockLines(t: Transaction) {
  if (t.lines?.length) return t.lines
  return t.item && t.qty ? [{ item: t.item, qty: t.qty, price: 0 }] : []
}

/**
 * Stok setelah transaksi dihapus. Penjualan: barang kembali ke stok.
 * Pembelian: barang ditarik dari stok dan biaya rata-rata dihitung mundur.
 * Gagal bila barang dari pembelian itu sudah terpakai.
 */
export function itemsWithoutTransaction(items: Item[], t: Transaction, date?: string): { items: Item[] } | { error: string } {
  const lines = stockLines(t)
  const sale = t.type === 'Penjualan', purchase = t.type === 'Pembelian'
  if (!lines.length || (!sale && !purchase)) return { items }
  if (purchase) {
    const short = lines.map(l => items.find(i => i.id === l.item)).find((i, n) => i && i.qty < lines[n].qty)
    if (short) return { error: `Stok ${short.name} tinggal ${short.qty} ${short.unit}, lebih sedikit dari jumlah pembelian ini. Catat penyesuaian stok dulu bila barangnya memang sudah terpakai.` }
  }
  const note = `Hapus ${t.id}`
  return {
    items: items.map(i => {
      const l = lines.find(a => a.item === i.id)
      if (!l) return i
      if (sale) return moveItem(i, l.qty, note, date)
      const left = i.qty - l.qty
      const cost = left > 0 ? Math.max(0, (i.qty * i.cost - l.qty * l.price) / left) : i.cost
      return moveItem(i, -l.qty, note, date, cost)
    }),
  }
}

/**
 * Stok setelah produksi dihapus. Produksi yang belum selesai tidak mengubah stok.
 * Produksi selesai: bahan kembali, unit bagus ditarik, dan biaya rata-rata produk dihitung mundur.
 */
export function itemsWithoutOrder(items: Item[], order: Order, date?: string): { items: Item[] } | { error: string } {
  if (order.status !== 'Selesai') return { items }
  const good = order.good || 0
  const product = items.find(i => i.id === order.product)
  if (product && product.qty < good) return { error: `Stok ${product.name} tinggal ${product.qty} ${product.unit}, lebih sedikit dari hasil produksi ini (${good}). Sebagian sudah terjual, jadi produksi ini tidak bisa dihapus.` }
  const note = `Hapus ${order.id}`
  return {
    items: items.map(i => {
      const m = order.materials.find(a => a.item === i.id)
      if (m) return moveItem(i, m.qty, note, date)
      if (i.id !== order.product || !good) return i
      const left = i.qty - good
      const cost = left > 0 ? Math.max(0, (i.qty * i.cost - (order.total || 0)) / left) : i.cost
      return moveItem(i, -good, note, date, cost)
    }),
  }
}

/** Di mana saja item dipakai. Item yang sudah tercatat di transaksi atau produksi tidak boleh dihapus. */
export function itemUsage(id: string, data: { transactions: Transaction[]; recipes: Recipe[]; orders: Order[] }) {
  return {
    transactions: data.transactions.filter(t => stockLines(t).some(l => l.item === id)).length,
    orders: data.orders.filter(o => o.product === id || o.materials.some(m => m.item === id)).length,
    /** Resep untuk produk ini: ikut terhapus bersama itemnya. */
    ownRecipes: data.recipes.filter(r => r.product === id),
    /** Resep produk lain yang memakai item ini sebagai bahan. */
    ingredientOf: data.recipes.filter(r => r.product !== id && r.ingredients.some(m => m.item === id)),
  }
}

/** Alasan item tidak boleh dihapus, atau null bila boleh. */
export function itemDeleteBlocker(usage: ReturnType<typeof itemUsage>) {
  if (usage.transactions) return `Item ini tercatat di ${usage.transactions} transaksi. Hapus transaksinya dulu agar laporan tetap cocok.`
  if (usage.orders) return `Item ini tercatat di ${usage.orders} produksi. Hapus produksinya dulu agar laporan tetap cocok.`
  if (usage.ingredientOf.length) return `Item ini dipakai sebagai bahan di ${usage.ingredientOf.map(r => r.name).join(', ')}. Ubah resep itu dulu.`
  return null
}

/** Kembalikan entri ke posisi semula bila belum ada (untuk Urungkan). */
export function reinsert<T>(list: T[], entry: T, position: number, same: (a: T) => boolean) {
  if (list.some(same)) return list
  const at = Math.max(0, Math.min(position, list.length))
  return [...list.slice(0, at), entry, ...list.slice(at)]
}

/** Kembalikan item yang berubah ke keadaan sebelum dihapus (untuk Urungkan). */
export function restoreItems(list: Item[], before: Item[]) {
  const byId = new Map(before.map(i => [i.id, i]))
  return list.map(i => byId.get(i.id) ?? i)
}

/** Awalan SKU per jenis persediaan. */
export const skuPrefix = (type: string) => ({ 'Produk Jadi': 'P', 'Bahan Baku': 'B', 'Barang Dagang': 'D' } as Record<string, string>)[type] ?? 'I'

/**
 * Barang baru dari form Tambah Stok: SKU otomatis per jenis, stok awal tercatat sebagai pergerakan.
 * Harga jual hanya untuk Produk Jadi dan Barang Dagang.
 */
export function newStockItem(items: Item[], f: { name: string; type: string; unit: string; cost: number; price?: number; qty?: number; category?: string; min?: number }, date = today()): Item {
  const qty = f.qty && f.qty > 0 ? f.qty : 0
  const sells = f.type !== 'Bahan Baku'
  return {
    id: nextSku(items, skuPrefix(f.type)), name: f.name.trim(), type: f.type, category: f.category?.trim() || 'Lainnya', unit: f.unit.trim(),
    qty, min: Math.max(0, f.min ?? 0), cost: Math.max(0, f.cost), ...(sells && f.price ? { price: f.price } : {}),
    moves: qty ? [{ date, delta: qty, note: 'Stok awal' }] : [],
  }
}

/** Cari barang menurut nama atau SKU (tanpa beda huruf besar/kecil), urut: awalan nama dulu, lalu abjad. */
export function findItems(items: Item[], term: string) {
  const t = term.trim().toLocaleLowerCase('id')
  const name = (i: Item) => i.name.toLocaleLowerCase('id')
  const hits = t ? items.filter(i => name(i).includes(t) || i.id.toLocaleLowerCase('id').includes(t)) : items
  return [...hits].sort((a, b) => Number(!!t && !name(a).startsWith(t)) - Number(!!t && !name(b).startsWith(t)) || a.name.localeCompare(b.name, 'id'))
}

// ---------- Catatan nilai barang dari Stok ----------

/** Alasan stok masuk/keluar di form Stok. "Koreksi hitung" juga dipakai Catat Penyesuaian Stok. */
export const STOCK_IN_REASONS = ['Stok awal', 'Bonus atau hadiah', 'Koreksi hitung']
export const STOCK_OUT_REASONS = ['Rusak', 'Kedaluwarsa', 'Hilang', 'Dipakai sendiri', 'Koreksi hitung']

/**
 * Catatan nilai (tanpa uang) untuk perubahan stok di luar jual/beli/produksi, dinilai dengan biaya per satuan item:
 * - Stok awal → setoran modal berupa persediaan (ekuitas).
 * - Dipakai sendiri → prive.
 * - Rusak, kedaluwarsa, hilang, alasan lain yang mengurangi → beban "Kerugian persediaan".
 * - Koreksi hitung → "Selisih stok opname" (beban bila kurang, pendapatan lain bila lebih).
 * - Bonus atau hadiah, alasan lain yang menambah → pendapatan lain "Bonus barang".
 * Null bila nilainya nol (jumlah 0 atau biaya 0).
 */
export function stockAdjustment(item: Item, delta: number, reason: string, date = today(), id = `ADJ-${Date.now()}-${item.id}`): Transaction | null {
  const value = Math.round(Math.abs(delta) * item.cost)
  if (!value) return null
  const label = reason.trim() || (delta > 0 ? 'Stok masuk' : 'Stok keluar')
  const base = { id, date, amount: value, paid: value, auto: 'stock' as const, ref: item.id, title: `${label} · ${item.name} ${Math.round(Math.abs(delta) * 10000) / 10000} ${item.unit}` }
  const r = label.toLocaleLowerCase('id')
  if (delta > 0 && r.startsWith('stok awal')) return { ...base, type: 'Pemasukan', flow: 'financing', funding: 'equity', category: 'Modal persediaan' }
  if (delta < 0 && r === 'dipakai sendiri') return { ...base, type: 'Pengeluaran', flow: 'financing', funding: 'drawing', category: 'Prive barang' }
  if (r === 'koreksi hitung') return { ...base, type: delta > 0 ? 'Pemasukan' : 'Pengeluaran', flow: 'operation', category: 'Selisih stok opname' }
  return delta > 0 ? { ...base, type: 'Pemasukan', flow: 'operation', category: 'Bonus barang' } : { ...base, type: 'Pengeluaran', flow: 'operation', category: 'Kerugian persediaan' }
}

/** Catatan modal untuk stok awal item baru (dari riwayat "Stok awal"), atau null bila tidak ada stok awal bernilai. */
export const openingStockRecord = (item: Item, id?: string) => {
  const opening = item.moves.find(m => m.delta > 0 && m.note.toLocaleLowerCase('id').startsWith('stok awal'))
  return opening ? stockAdjustment(item, opening.delta, 'Stok awal', opening.date, id) : null
}

/**
 * Upah dan biaya tambahan produksi sebagai uang keluar. Nilainya sudah masuk HPP produk, jadi
 * di Laba Rugi tidak dihitung sebagai beban operasional (tidak terhitung dua kali), tetapi tetap mengurangi kas.
 */
export function productionCostRecord(order: { id: string; labor?: number; overhead?: number }, productName: string, method: string, date = today()): Transaction | null {
  const amount = (order.labor || 0) + (order.overhead || 0)
  if (!amount) return null
  return { id: `PRC-${order.id}`, type: 'Pengeluaran', flow: 'operation', category: 'Biaya produksi', title: `Upah & biaya produksi · ${productName}`, amount, paid: amount, date, method, auto: 'production', ref: order.id }
}

/**
 * Produksi tanpa satu pun unit bagus: bahan yang terpakai dan upah/biaya tambahan tidak menjadi persediaan,
 * jadi seluruh biayanya dicatat sebagai beban "Kerugian produksi" (tanpa uang; upahnya sudah tercatat sebagai uang keluar).
 */
export function productionLossRecord(order: { id: string; good?: number; total?: number }, productName: string, date = today()): Transaction | null {
  const amount = Math.round(order.total || 0)
  if ((order.good || 0) > 0 || !amount) return null
  return { id: `LOSS-${order.id}`, type: 'Pengeluaran', flow: 'operation', category: 'Kerugian produksi', title: `Produksi gagal · ${productName}`, amount, paid: amount, date, auto: 'stock', ref: order.id }
}

/** Catatan otomatis yang ikut terhapus bersama item atau produksinya. */
export const autoRecordsOf = (transactions: Transaction[], ref: string) => transactions.filter(t => t.auto && t.ref === ref)

/**
 * Tambahkan catatan modal untuk stok awal yang belum punya catatan otomatis (data versi 1 dan data contoh).
 * Nilainya memakai biaya per satuan item saat ini.
 */
export function withOpeningStock(items: Item[], transactions: Transaction[]): Transaction[] {
  const added = items.filter(i => !transactions.some(t => t.auto === 'stock' && t.ref === i.id)).map(i => openingStockRecord(i, `OPN-${i.id}`)).filter(t => t !== null)
  return added.length ? [...transactions, ...added] : transactions
}
