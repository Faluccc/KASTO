import { Icon } from '../components/Icon'
import { PageHead } from '../components/lists'
import { Tile } from '../components/ui'
import { useApp } from '../state/AppContext'
import { startsEmpty } from '../edition'

export function Pengaturan() {
  const { open } = useApp()
  return <><PageHead title="Pengaturan" text="Sesuaikan KASTO dengan cara kamu menjalankan bisnis."/><div className="report-grid">{[['Profil Bisnis', 'store', 'business'], ['Preferensi Bisnis', 'settings', 'preferences'], ['Profil & Akses', 'users', 'profile'], ['Penyimpanan Data', 'cloud', 'sync'], ['Cadangan & Pulihkan', 'download', 'backup'], ...(startsEmpty ? [] : [['Alur Awal Aplikasi', 'logo', 'splash']])].map(([label, icon, kind]) => <button className="panel report-tile" key={kind} onClick={() => open(kind)}><Tile name={icon} tone="violet"/><strong>{label}</strong><Icon name="chevron" size={17}/></button>)}</div></>
}
