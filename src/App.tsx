import { Icon } from './components/Icon'
import { Brand, Dialog } from './components/ui'
import { fullScreenModals, modalContent } from './modals'
import { reportNames } from './navigation'
import { Screen } from './screens/Screen'
import { AppContext, useKastoState } from './state/AppContext'

/** Kerangka aplikasi: top bar, layar aktif, navigasi bawah, modal, dan toast. */
export default function App() {
  const app = useKastoState()
  const { page, modal, setModal, notice, setNotice, undo, runUndo, open, go, periodText, finance, nav, online } = app
  const { low } = finance
  // Tunggu data tersimpan selesai dibaca agar data contoh/kosong tidak sempat tampil.
  if (!app.loaded) return <div className="app-shell" aria-busy="true"/>
  const detail = modalContent(app)
  const inReport = reportNames.includes(page)
  const auxiliary = !nav.main.some(([label]) => label === page)
  const toast = notice && <div className="toast" role="status"><Icon name="check" size={19}/><span>{notice}</span>{undo && <button className="toast-action" onClick={runUndo}>Urungkan</button>}<button className="icon-button" aria-label="Tutup pesan" onClick={() => setNotice('')}><Icon name="close" size={17}/></button></div>
  return <AppContext.Provider value={app}><div className={`app-shell${page === 'Beranda' ? ' has-fab' : ''}`}>
    <header className="topbar">
      <Brand/>
      <div className="top-actions">
        <button className="icon-button" onClick={() => open('period')} aria-label={`Pilih periode, ${periodText}`}><Icon name="calendar"/></button>
        <button className="icon-button bell" aria-label={`Notifikasi, ${low.length} stok rendah`} onClick={() => open('notifications')}><Icon name="bell"/>{low.length > 0 && <i/>}</button>
        <button className="icon-button" aria-label="Menu lainnya" onClick={() => open('more')}><Icon name="more"/></button>
      </div>
    </header>
    {!online && <div className="offline-bar" role="status"><Icon name="offline" size={18}/><span><strong>Offline.</strong> Kamu tetap bisa mencatat; data tersimpan di HP ini.</span></div>}
    <main className="main-content" id="main-content">
      {auxiliary && <button className="text-link section-back" onClick={() => inReport ? go('Laporan') : open('more')}><Icon name="back" size={17}/>{inReport ? 'Semua Laporan' : 'Menu KASTO'}</button>}
      <Screen page={page}/>
    </main>
    {page === 'Beranda' && <button className="fab" onClick={() => open('add')}><Icon name="plus" size={20}/>Catat</button>}
    <nav className="bottom-nav" aria-label="Navigasi utama">{nav.main.map(([label, icon]) => <button key={label} aria-current={page === label ? 'page' : inReport && label === 'Laporan' ? 'location' : undefined} onClick={() => go(label)}><span><Icon name={icon} size={21}/></span>{label}</button>)}</nav>
    {modal && detail ? <Dialog key={`${modal.kind}-${modal.id || ''}`} title={String(detail[0])} full={fullScreenModals.includes(modal.kind)} close={() => setModal(null)} feedback={toast}>{detail[1]}</Dialog> : toast}
  </div></AppContext.Provider>
}
