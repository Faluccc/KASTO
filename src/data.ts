export type Movement = { date: string; delta: number; note: string }
export type Item = { id: string; name: string; type: string; category: string; unit: string; qty: number; min: number; cost: number; price?: number; moves: Movement[] }
type Line = { item: string; qty: number; price: number }
/** Jenis pendanaan (hanya untuk flow 'financing'): pinjaman, setoran modal pemilik, atau prive. */
export type Funding = 'loan' | 'equity' | 'drawing'
/** Anggaran bulanan: target penjualan dan batas pengeluaran per kategori (Rp per bulan). */
export type Budget = { sales: number; spending: Record<string, number> }
export type Transaction = { id: string; type: string; title: string; amount: number; date: string; paid?: number; party?: string; channel?: string; method?: string; category?: string; item?: string; qty?: number; cost?: number; lines?: Line[]; dueDate?: string; flow?: 'operation' | 'capex' | 'financing'; funding?: Funding; payments?: { date: string; amount: number }[]
  /**
   * Catatan otomatis. 'stock': nilai barang dari Stok (stok awal, rusak, dipakai sendiri, selisih hitung), tanpa uang keluar/masuk.
   * 'production': upah dan biaya produksi yang sudah masuk HPP produk, jadi bukan beban operasional. `ref` = id item atau produksi asalnya.
   */
  auto?: 'stock' | 'production'; ref?: string }
type Material = { item: string; qty: number }
export type Recipe = { id: string; name: string; product: string; ingredients: Material[] }
export type Order = {
  id: string; date: string; status: 'Direncanakan' | 'Berjalan' | 'Selesai'; product: string; recipe: string; target: number; materials: Material[];
  good?: number; defect?: number; waste?: number; materialCost?: number; labor?: number; overhead?: number; total?: number
}
const idr = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })
export const rupiah = (amount: number) => `${amount < 0 ? '−' : ''}Rp${idr.format(Math.abs(amount))}`
export function today(daysAgo = 0) {
  const d = new Date()
  d.setDate(d.getDate() - daysAgo)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
export const initialItems: Item[] = [
  { id:'P01', name:'Keripik Pisang Original', type:'Produk Jadi', category:'Keripik', unit:'pcs', qty:120, min:20, cost:6500, price:12500, moves:[{ date:today(6), delta:120, note:'Stok awal demo' }] },
  { id:'B01', name:'Pisang Kepok', type:'Bahan Baku', category:'Bahan utama', unit:'kg', qty:4, min:8, cost:12000, moves:[{ date:today(5), delta:-6, note:'Pemakaian batch mingguan' }] },
  { id:'B02', name:'Minyak Goreng', type:'Bahan Baku', category:'Bahan utama', unit:'liter', qty:3, min:5, cost:17500, moves:[{ date:today(4), delta:-2, note:'Pemakaian batch mingguan' }] },
  { id:'P02', name:'Keripik Singkong Balado', type:'Produk Jadi', category:'Keripik', unit:'pcs', qty:8, min:15, cost:5700, price:12000, moves:[{ date:today(1), delta:-12, note:'Penjualan toko' }] },
  { id:'B03', name:'Gula Pasir', type:'Bahan Baku', category:'Bumbu', unit:'kg', qty:18, min:4, cost:16000, moves:[] },
  { id:'P03', name:'Kacang Bawang', type:'Produk Jadi', category:'Kacang', unit:'pcs', qty:64, min:12, cost:8100, price:16000, moves:[] },
  { id:'D01', name:'Sambal Ikan Bilis', type:'Barang Dagang', category:'Oleh-oleh', unit:'pcs', qty:32, min:8, cost:17000, price:24000, moves:[] },
]
const weeks: [number, number, number][] = [[28,1750000,750000],[24,2300000,950000],[20,2000000,720000],[15,3150000,1390000],[11,2750000,1120000],[6,3350000,1700000],[2,3800000,1425000]]
const buyers = ['Kedai Bintang', 'Toko Oleh-Oleh Batam', 'Warung Pelangi', 'Koperasi Marina', 'Kedai Nusa', 'Toko Serba Rasa', 'Toko Oleh-Oleh Batam']
export const initialTransactions: Transaction[] = [
  { id:'PJL-0087', title:'Penjualan · Toko Oleh-Oleh Batam', type:'Penjualan', amount:625000, date:today(), party:'Toko Oleh-Oleh Batam', channel:'Reseller', method:'Transfer Bank', cost:325000, lines:[{ item:'P01', qty:50, price:12500 }] },
  { id:'PBL-0061', title:'Pembelian bahan baku', type:'Pembelian', amount:450000, date:today(), party:'UD Sumber Pangan', method:'Tunai', lines:[{ item:'B01', qty:25, price:12000 }, { item:'B02', qty:10, price:15000 }] },
  { id:'TRX-0126', title:'Biaya pengiriman pesanan', type:'Pengeluaran', amount:95000, date:today(1), method:'Kas Tunai', category:'Operasional' },
  ...weeks.flatMap(([day, amount, expense], i): Transaction[] => {
    const sku = ['P01','P02','P03','D01'][i%4]
    return [{ id:`PJL-00${71+i}`, title:`Penjualan · ${buyers[i]}`, type:'Penjualan', amount, date:today(day), party:buyers[i], channel:['Toko','Reseller','Online'][i%3], method:i===4?'Kredit':'Transfer Bank', paid:i===4?amount-450000:amount, item:sku, qty:Math.floor(amount/14000), cost:Math.round(amount*.49) },
      { id:`TRX-00${93+i}`, title:i%2?'Pembelian persediaan':'Biaya operasional toko', type:i%2?'Pembelian':'Pengeluaran', amount:expense, date:today(day), method:i===3?'Kredit':'Tunai', paid:i===3?expense-260000:expense, party:i%2?'UD Sumber Pangan':undefined, category:i%2?'Bahan baku':'Operasional' }]
  }),
  { id:'PJL-0063', title:'Penjualan periode sebelumnya', type:'Penjualan', amount:17230000, paid:17230000, cost:7930000, date:today(35), party:'Konsinyasi Batam', channel:'Reseller', method:'Transfer Bank' },
  { id:'PBL-0050', title:'Pembelian persediaan periode sebelumnya', type:'Pembelian', amount:5200000, date:today(35), party:'UD Sumber Pangan', method:'Transfer Bank' },
  { id:'TRX-0082', title:'Operasional periode sebelumnya', type:'Pengeluaran', amount:4425000, date:today(37), category:'Operasional', method:'Tunai' },
].sort((a,b) => b.date.localeCompare(a.date))
