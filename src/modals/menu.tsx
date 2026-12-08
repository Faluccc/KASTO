import { Icon } from '../components/Icon'
import { Avatar, Empty, Tile } from '../components/ui'
import { units } from '../lib/format'
import { businessNav } from '../navigation'
import type { ModalBuilder } from './helpers'

/** Menu KASTO (overflow) dan Notifikasi. */
export const menuModals: ModalBuilder = (app, { kind }) => {
  const { business, owner, finance, go, open } = app
  const { low } = finance
  if (kind === 'more') return ['Menu KASTO', <>
    <button className="record" onClick={() => open('business')}><Tile name="store" tone="violet"/><span className="record-text"><strong>{business.name}</strong><small>{business.category}</small></span><Icon name="chevron" size={16}/></button>
    {([...businessNav, ['Piutang','incoming'], ['Pengaturan','settings']]).map(([label, icon]) => <button className="record" key={label} onClick={() => go(label)}><Tile name={icon} tone="violet"/><span className="record-text"><strong>{label}</strong></span><Icon name="chevron" size={16}/></button>)}
    <button className="record" onClick={() => open('profile')}><Avatar name={owner}/><span className="record-text"><strong>{owner}</strong><small>Pemilik Bisnis</small></span><Icon name="chevron" size={16}/></button>
  </>]
  if (kind === 'notifications') return ['Notifikasi', low.length ? low.map(i => <button className="record" key={i.id} onClick={() => open('item-detail', i.id)}><Tile name="alert" tone="amber"/><span className="record-text"><strong>{i.name} hampir habis</strong><small>Tersisa {units(i.qty)} {i.unit} · Minimum {units(i.min)} {i.unit}</small></span><Icon name="chevron" size={16}/></button>) : <Empty title="Tidak ada notifikasi baru." text="Peringatan stok akan muncul di sini."/>]
  return null
}
