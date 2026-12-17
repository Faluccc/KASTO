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

/** Selisih jumlah yang dianggap sama: layar membulatkan jumlah ke 2 desimal (17,985 tampil 17,99). */
const SAME = 0.005 + 1e-9
/** Jumlah sama dengan angka yang tampil di layar. */
export const sameQty = (a: number, b: number) => Math.abs(a - b) < SAME
/**
 * Jumlah keluar yang diketik dari angka tampilan: bila sedikit di atas sisa stok karena pembulatan
 * (mengetik 17,99 untuk sisa 17,985), dianggap mengambil semua sisa.
 */
export const fitStock = (amount: number, qty: number) => (amount > qty && amount - qty < SAME ? qty : amount)
