import type { ReactNode } from 'react'
import { rupiah, today } from '../data'
import { autoRecordsOf, itemDeleteBlocker, itemUsage, itemsWithoutOrder, itemsWithoutTransaction, reinsert, restoreItems } from '../lib/records'
import { units } from '../lib/format'
import type { ModalBuilder } from './helpers'

/**
 * Konfirmasi hapus untuk transaksi, produksi, item, resep, dan mitra (modal `delete`, id `jenis:kunci`).
 * Efek ke stok dihitung di lib/records.ts. Setiap penghapusan bisa dibatalkan lewat Urungkan di toast.
 */
export const removeModals: ModalBuilder = (app, { kind, id }, { form }) => {
  if (kind !== 'delete' || !id) return null
  const { items, transactions, orders, recipes, partners, setItems, setTransactions, setOrders, setRecipes, setPartners, setError, doneUndoable } = app
  const [entity, ...rest] = id.split(':'), key = rest.join(':')
  const confirm = (title: string, body: ReactNode, label: string, run: () => void) => [title, form(body, run, label, true)] as [string, ReactNode]

  if (entity === 'tx') {
    const t = transactions.find(x => x.id === key)
    if (!t) return null
    if (t.auto) return ['Catatan otomatis', <><p><strong>{t.title}</strong> · {rupiah(t.amount)}</p><p className="subtitle">{t.auto === 'production' ? 'Catatan ini dibuat otomatis dari upah dan biaya produksi. Hapus produksinya bila ingin membatalkan.' : 'Catatan ini dibuat otomatis dari perubahan stok, tanpa uang masuk atau keluar. Untuk membetulkannya, catat Tambah Stok atau Stok Keluar dengan alasan Koreksi hitung.'}</p></>]
    const effect = t.type === 'Penjualan' ? 'Barang yang terjual dikembalikan ke stok. Pastikan uang pelanggan sudah dikembalikan bila perlu.'
      : t.type === 'Pembelian' ? 'Barang dari pembelian ini ditarik dari stok.'
      : 'Saldo kas dan laporan dihitung ulang tanpa transaksi ini.'
    return confirm('Hapus Transaksi?', <><p><strong>{t.title}</strong> · {rupiah(t.amount)}</p><p className="subtitle">{effect} Riwayat pembayarannya ikut terhapus.</p></>, 'Hapus Transaksi', () => {
      const result = itemsWithoutTransaction(items, t, today())
      if ('error' in result) return setError(result.error)
      const touched = items.filter(i => result.items.find(n => n.id === i.id) !== i)
      const position = transactions.findIndex(x => x.id === t.id)
      setItems(result.items)
      setTransactions(prev => prev.filter(x => x.id !== t.id))
      doneUndoable('Transaksi dihapus.', () => {
        setItems(prev => restoreItems(prev, touched))
        setTransactions(prev => reinsert(prev, t, position, x => x.id === t.id))
      })
    })
  }

  if (entity === 'order') {
    const o = orders.find(x => x.id === key)
    if (!o) return null
    const name = items.find(i => i.id === o.product)?.name ?? o.product
    return confirm('Hapus Produksi?', <><p><strong>{name}</strong> · {o.id}</p><p className="subtitle">{o.status === 'Selesai' ? `Bahan baku dikembalikan ke stok dan ${units(o.good || 0)} unit hasil produksi ditarik dari stok. Laporan HPP tidak lagi memuat batch ini.` : 'Rencana produksi ini dihapus. Stok tidak berubah.'}</p></>, 'Hapus Produksi', () => {
      const result = itemsWithoutOrder(items, o, today())
      if ('error' in result) return setError(result.error)
      const touched = items.filter(i => result.items.find(n => n.id === i.id) !== i)
      const position = orders.findIndex(x => x.id === o.id)
      const linked = autoRecordsOf(transactions, o.id)
      setItems(result.items)
      setOrders(prev => prev.filter(x => x.id !== o.id))
      if (linked.length) setTransactions(prev => prev.filter(t => !linked.includes(t)))
      app.go('Produksi')
      doneUndoable('Produksi dihapus.', () => {
        setItems(prev => restoreItems(prev, touched))
        if (linked.length) setTransactions(prev => [...linked.filter(t => !prev.some(p => p.id === t.id)), ...prev])
        setOrders(prev => reinsert(prev, o, position, x => x.id === o.id))
      })
    })
  }

  if (entity === 'item') {
    const item = items.find(i => i.id === key)
    if (!item) return null
    const usage = itemUsage(item.id, { transactions, recipes, orders })
    const blocker = itemDeleteBlocker(usage)
    if (blocker) return ['Item belum bisa dihapus', <><p><strong>{item.name}</strong></p><p className="subtitle">{blocker}</p><p className="subtitle">Kalau item ini tidak dijual lagi, biarkan saja di daftar. Stok yang tersisa bisa dinolkan lewat Catat Penyesuaian.</p></>]
    return confirm('Hapus Item?', <><p><strong>{item.name}</strong> · {item.id}</p><p className="subtitle">{item.qty > 0 ? `Stok ${units(item.qty)} ${item.unit} senilai ${rupiah(item.qty * item.cost)} ikut hilang dari daftar Stok dan Neraca. ` : ''}{usage.ownRecipes.length ? `Resepnya (${usage.ownRecipes.map(r => r.name).join(', ')}) ikut terhapus.` : ''}</p></>, 'Hapus Item', () => {
      const position = items.findIndex(i => i.id === item.id)
      const ownRecipes = usage.ownRecipes
      const linked = autoRecordsOf(transactions, item.id)
      if (linked.length) setTransactions(prev => prev.filter(t => !linked.includes(t)))
      setItems(prev => prev.filter(i => i.id !== item.id))
      setRecipes(prev => prev.filter(r => r.product !== item.id))
      app.go('Stok')
      doneUndoable('Item dihapus.', () => {
        setItems(prev => reinsert(prev, item, position, i => i.id === item.id))
        if (linked.length) setTransactions(prev => [...linked.filter(t => !prev.some(p => p.id === t.id)), ...prev])
        setRecipes(prev => [...prev, ...ownRecipes.filter(r => !prev.some(p => p.id === r.id))])
      })
    })
  }

  if (entity === 'recipe') {
    const r = recipes.find(x => x.id === key)
    if (!r) return null
    return confirm('Hapus Resep?', <><p><strong>{r.name}</strong></p><p className="subtitle">Produk dan riwayat produksinya tetap ada. Produk ini perlu resep baru sebelum diproduksi lagi.</p></>, 'Hapus Resep', () => {
      const position = recipes.findIndex(x => x.id === r.id)
      setRecipes(prev => prev.filter(x => x.id !== r.id))
      doneUndoable('Resep dihapus.', () => setRecipes(prev => reinsert(prev, r, position, x => x.id === r.id)))
    })
  }

  if (entity === 'partner') {
    const position = Number(key), p = partners[position]
    if (!p) return null
    return confirm('Hapus Mitra?', <><p><strong>{p.name}</strong> · {p.type}</p><p className="subtitle">Transaksi lama dengan mitra ini tetap ada dan tetap memakai namanya.</p></>, 'Hapus Mitra', () => {
      setPartners(prev => prev.filter((_, i) => i !== position))
      doneUndoable('Mitra dihapus.', () => setPartners(prev => reinsert(prev, p, position, x => x === p)))
    })
  }
  return null
}
