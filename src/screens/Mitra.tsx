import { PageHead } from '../components/lists'
import { Btn, Empty, Search, Tile } from '../components/ui'
import { useApp } from '../state/AppContext'

export function Mitra() {
  const { partners, open, query, setQuery, filter, setFilter, matching } = useApp()
  return <><PageHead title="Mitra Bisnis" text="Kelola daftar supplier dan reseller." action={<Btn icon="plus" onClick={() => open('partner')}>Tambah Mitra</Btn>}/><section className="panel"><div className="toolbar"><Search value={query} set={setQuery} placeholder="Cari mitra…"/><select aria-label="Jenis mitra" value={filter} onChange={e => setFilter(e.target.value)}>{['Semua','Supplier','Reseller'].map(x => <option key={x}>{x}</option>)}</select></div>{partners.filter(p => matching(p.name) && (filter === 'Semua' || p.type === filter)).map((p,i) => <div key={i} className="record"><Tile name="users" tone="blue"/><span className="record-text"><strong>{p.name}</strong><small>{p.type}</small></span></div>)}{!partners.some(p => matching(p.name) && (filter === 'Semua' || p.type === filter)) && <Empty title="Mitra tidak ditemukan." text="Ubah pencarian atau tambahkan mitra baru."/>}</section></>
}
