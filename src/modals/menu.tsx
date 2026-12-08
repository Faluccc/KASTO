import { Icon } from '../components/Icon'
import { Avatar, Btn, Empty, Tile } from '../components/ui'
import { glossary } from '../glossary'
import { units } from '../lib/format'
import type { ModalBuilder } from './helpers'

/** Menu KASTO (overflow), penjelasan istilah, dan Notifikasi. */
export const menuModals: ModalBuilder = (app, { kind, id }) => {
  const { business, owner, finance, go, open, nav, setModal } = app
  const { low } = finance
  if (kind === 'more') return ['Menu KASTO', <>
    <button className="record" onClick={() => open('business')}><Tile name="store" tone="violet"/><span className="record-text"><strong>{business.name}</strong><small>{business.category}</small></span><Icon name="chevron" size={16}/></button>
    {nav.more.map(([label, icon]) => <button className="record" key={label} onClick={() => go(label)}><Tile name={icon} tone="violet"/><span className="record-text"><strong>{label}</strong></span><Icon name="chevron" size={16}/></button>)}
    <button className="record" onClick={() => open('profile')}><Avatar name={owner}/><span className="record-text"><strong>{owner}</strong><small>Pemilik Bisnis</small></span><Icon name="chevron" size={16}/></button>
  </>]
  if (kind === 'term' && id && glossary[id]) return [`Apa itu ${id}?`, <div className="grid gap-4"><p className="text-body leading-relaxed">{glossary[id]}</p><Btn secondary onClick={() => setModal(null)}>Mengerti</Btn></div>]
  if (kind === 'notifications') return ['Notifikasi', low.length ? low.map(i => <button className="record" key={i.id} onClick={() => open('item-detail', i.id)}><Tile name="alert" tone="amber"/><span className="record-text"><strong>{i.name} hampir habis</strong><small>Tersisa {units(i.qty)} {i.unit} · Minimum {units(i.min)} {i.unit}</small></span><Icon name="chevron" size={16}/></button>) : <Empty title="Tidak ada notifikasi baru." text="Peringatan stok akan muncul di sini."/>]
  return null
}
