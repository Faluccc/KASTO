import { Icon } from '../components/Icon'
import { FilterChips, PageHead } from '../components/lists'
import { Btn, Empty, Search, Tile } from '../components/ui'
import { useApp } from '../state/AppContext'

export function Mitra() {
  const { partners, open, query, setQuery, filter, setFilter, matching } = useApp()
  return <><PageHead title="Mitra Bisnis" text="Kelola daftar supplier dan reseller." action={<Btn icon="plus" onClick={() => open('partner')}>Tambah Mitra</Btn>}/><section className="panel"><div className="toolbar"><Search value={query} set={setQuery} placeholder="Cari mitra…"/><FilterChips label="Jenis mitra" options={['Semua', 'Supplier', 'Reseller']} value={filter} set={setFilter}/></div>{partners.map((p, i) => [p, i] as const).filter(([p]) => matching(p.name) && (filter === 'Semua' || p.type === filter)).map(([p, i]) => <div key={i} className="record"><Tile name="users" tone="blue"/><span className="record-text"><strong>{p.name}</strong><small>{p.type}</small></span><button type="button" className="icon-button" aria-label={`Hapus mitra ${p.name}`} onClick={() => open('delete', `partner:${i}`)}><Icon name="trash" size={18}/></button></div>)}{!partners.some(p => matching(p.name) && (filter === 'Semua' || p.type === filter)) && <Empty title="Mitra tidak ditemukan." text="Ubah pencarian atau tambahkan mitra baru."/>}</section></>
}
