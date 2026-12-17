import { useState } from 'react'
import { fitStock } from '../lib/stock'
import { rupiah, today, type Item, type Transaction } from '../data'
import { Icon, itemIcon } from '../components/Icon'
import { Btn, Empty, Field, Search } from '../components/ui'
import { sum, units } from '../lib/format'

/** Form Penjualan, Pembelian, dan Kasir/POS. `kind`: 'sale' | 'purchase' | 'pos'. */
export function Commerce({ kind, items, partners, cancel, save }: { kind: string; items: Item[]; partners: { name: string; type: string }[]; cancel: () => void; save: (entry: Omit<Transaction,'id'>) => void }) {
  const purchase = kind === 'purchase'
  const [rows, setRows] = useState<{ item: string; qty: number; price: number }[]>([])
  const [term, setTerm] = useState('')
  const [tier, setTier] = useState('Konsumen')
  const [payment, setPayment] = useState('Tunai')
  const [discount, setDiscount] = useState(0)
  const [partial, setPartial] = useState(0)
  const [error, setError] = useState('')
  const available = items.filter(i => purchase || i.type !== 'Bahan Baku')
  const priceFor = (i: Item, type: string) => purchase ? Math.round(i.cost) : type === 'Reseller' ? Math.round((i.price || 0) * .9) : i.price || 0
  const add = (id: string) => { const i = items.find(x => x.id === id); if (!i) return; setRows(prev => prev.some(x => x.item === id) ? prev.map(x => x.item === id ? { ...x, qty:x.qty+1 } : x) : [...prev,{ item:id,qty:1,price:priceFor(i,tier) }]) }
  const subtotal = sum(rows.map(l => l.qty * l.price)), total = Math.max(0, subtotal - discount), amountPaid = payment === 'Kredit' ? partial : total
  return <form className="form-stack" onSubmit={e => {
    e.preventDefault(); const f = new FormData(e.currentTarget); const party = String(f.get('party') || '').trim() || 'Pelanggan umum'
    if (!rows.length) return setError('Tambahkan setidaknya satu item.')
    if (rows.some(l => l.qty <= 0 || l.price < 0)) return setError('Periksa jumlah dan harga setiap item.')
    // Jumlah yang diketik dari angka tampilan (17,99 untuk sisa 17,985) dianggap mengambil semua sisa.
    const lines = purchase ? rows : rows.map(l => ({ ...l, qty: fitStock(l.qty, items.find(i => i.id === l.item)?.qty ?? 0) }))
    if (!purchase && lines.some(l => l.qty > (items.find(i => i.id === l.item)?.qty || 0))) return setError('Ada jumlah yang melebihi stok tersedia.')
    if (discount > subtotal || amountPaid > total) return setError('Diskon atau pembayaran melebihi jumlah yang sesuai.')
    const date = String(f.get('date'))
    const dueDate = String(f.get('dueDate') || '')
    if (dueDate && dueDate < date) return setError('Jatuh tempo tidak boleh sebelum tanggal transaksi.')
    save({ type:purchase?'Pembelian':'Penjualan', title:`${purchase?'Pembelian':'Penjualan'} · ${party}`, amount:total, paid:amountPaid, party, date, dueDate: dueDate || undefined, method:payment, channel:String(f.get('channel') || ''), lines, cost:purchase?0:sum(lines.map(l => l.qty * (items.find(i => i.id === l.item)?.cost || 0))) })
  }}>
    {kind === 'pos' ? <><Search value={term} set={setTerm} placeholder="Cari produk POS…"/><div className="pos-grid">{available.filter(i => i.name.toLowerCase().includes(term.toLowerCase())).map(i => <button type="button" key={i.id} onClick={() => add(i.id)}><Icon name={itemIcon(i.type)}/><strong>{i.name}</strong><span>{rupiah(priceFor(i,tier))} · {units(i.qty)} {i.unit}</span></button>)}</div>{!available.some(i => i.name.toLowerCase().includes(term.toLowerCase())) && <Empty title="Produk tidak ditemukan." text="Coba kata kunci lain."/>}</> : <Field label={purchase ? 'Tambahkan barang' : 'Tambahkan produk'}><select value="" onChange={e => add(e.target.value)}><option value="">Pilih item</option>{available.map(i => <option value={i.id} key={i.id}>{i.name} ({units(i.qty)} {i.unit})</option>)}</select></Field>}
    {!purchase && available.length === 0 && <p className="subtitle mt-0">Belum ada produk untuk dijual. Tambahkan dulu lewat Stok → Tambah Item.</p>}
    {rows.map(l => <div className="line-item" key={l.item}><strong>{items.find(i => i.id === l.item)?.name}</strong><Field label="Jumlah"><input type="number" required min=".001" step="any" value={l.qty || ''} onChange={e => setRows(prev => prev.map(x => x.item === l.item ? { ...x, qty: Number(e.target.value) } : x))}/></Field><Field label="Harga (Rp)"><input type="number" required min="0" step="1" readOnly={!purchase} value={l.price} onChange={e => setRows(prev => prev.map(x => x.item === l.item ? { ...x,price:Number(e.target.value) } : x))}/></Field><button className="icon-button" type="button" aria-label={`Hapus ${items.find(i => i.id === l.item)?.name}`} onClick={() => setRows(prev => prev.filter(x => x.item !== l.item))}><Icon name="close" size={17}/></button></div>)}
    {purchase ? <>
    <div className="form-grid"><Field label={purchase ? 'Supplier' : 'Pelanggan'}><input name="party" required={purchase} list="commerce-partners" placeholder={purchase ? 'Nama supplier' : 'Pelanggan umum'}/><datalist id="commerce-partners">{partners.filter(p => p.type === (purchase ? 'Supplier' : 'Reseller')).map((p,i) => <option key={i}>{p.name}</option>)}</datalist></Field><Field label="Tanggal"><input type="date" required name="date" defaultValue={today()}/></Field></div>
    <div className="form-grid">{!purchase && <Field label="Diskon (Rp)"><input type="number" min="0" step="1" value={discount} onChange={e => setDiscount(Number(e.target.value))}/></Field>}<Field label="Pembayaran"><select value={payment} onChange={e => setPayment(e.target.value)}>{['Tunai','Transfer Bank','QRIS','Kredit'].map(x => <option key={x}>{x}</option>)}</select></Field>{payment === 'Kredit' && <Field label="Dibayar sekarang (Rp)"><input type="number" min="0" step="1" value={partial} onChange={e => setPartial(Number(e.target.value))}/></Field>}</div>
    {purchase && payment === 'Kredit' && amountPaid < total && <Field label="Jatuh tempo tagihan"><input name="dueDate" type="date" required/></Field>}
    </> : <>
    <div className="form-grid"><Field label="Pembayaran"><select value={payment} onChange={e => setPayment(e.target.value)}>{['Tunai','Transfer Bank','QRIS','Kredit'].map(x => <option key={x}>{x}</option>)}</select></Field>{payment === 'Kredit' && <Field label="Dibayar sekarang (Rp)"><input type="number" min="0" step="1" value={partial} onChange={e => setPartial(Number(e.target.value))}/></Field>}</div>
    <details className="more-details">
      <summary><span><strong>Detail lainnya</strong><small>Pelanggan, tanggal, jenis harga, diskon{discount > 0 ? ` · diskon ${rupiah(discount)}` : ''}</small></span><Icon name="chevron" size={16}/></summary>
      <div className="form-stack pt-3">
    <div className="form-grid"><Field label={purchase ? 'Supplier' : 'Pelanggan'}><input name="party" required={purchase} list="commerce-partners" placeholder={purchase ? 'Nama supplier' : 'Pelanggan umum'}/><datalist id="commerce-partners">{partners.filter(p => p.type === (purchase ? 'Supplier' : 'Reseller')).map((p,i) => <option key={i}>{p.name}</option>)}</datalist></Field><Field label="Tanggal"><input type="date" required name="date" defaultValue={today()}/></Field></div>
    {!purchase && <div className="form-grid"><Field label="Jenis harga"><select value={tier} onChange={e => { const value = e.target.value; setTier(value); setRows(prev => prev.map(l => ({ ...l,price:priceFor(items.find(i => i.id === l.item)!,value) }))) }}><option>Konsumen</option><option>Reseller</option></select></Field><Field label="Saluran"><select name="channel"><option>Toko</option><option>Online</option><option>Reseller</option></select></Field></div>}
    <Field label="Diskon (Rp)"><input type="number" min="0" step="1" value={discount} onChange={e => setDiscount(Number(e.target.value))}/></Field>
      </div>
    </details></>}
    <div className="calculation"><div><span>Subtotal</span><strong>{rupiah(subtotal)}</strong></div>{discount > 0 && <div><span>Diskon</span><strong>−{rupiah(discount)}</strong></div>}<div><span>Total</span><strong>{rupiah(total)}</strong></div><div><span>Terbayar</span><strong>{rupiah(amountPaid)}</strong></div><div><span>Sisa pembayaran</span><strong>{rupiah(total - amountPaid)}</strong></div></div>{error && <p className="form-error" role="alert">{error}</p>}<div className="form-footer"><Btn secondary onClick={cancel}>Batal</Btn><Btn type="submit" disabled={rows.length === 0}>{purchase ? 'Simpan Pembelian' : 'Simpan Penjualan'}</Btn></div>
  </form>
}
