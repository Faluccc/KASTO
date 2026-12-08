import { today, type Item } from '../data.ts'

/**
 * Catat pergerakan stok: ubah jumlah (dibulatkan 4 desimal), set biaya per satuan,
 * dan tambahkan riwayat di urutan teratas.
 */
export const moveItem = (item: Item, delta: number, note: string, date = today(), cost = item.cost): Item => ({
  ...item,
  qty: Math.round((item.qty + delta) * 10000) / 10000,
  cost,
  moves: [{ date, delta, note }, ...item.moves],
})

/** Biaya rata-rata tertimbang setelah menambah `qty` unit dengan nilai total `value`. */
export const averageCost = (item: Item, qty: number, value: number) => (item.qty * item.cost + value) / (item.qty + qty)
