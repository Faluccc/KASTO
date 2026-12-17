import { useEffect, useState } from 'react'
import { Badge, Brand, Btn, Field } from '../components/ui'
import { startsEmpty } from '../edition'
import { byteSize, serialize, storageEstimate } from '../lib/persist'
import { useApp } from '../state/AppContext'
import { saveRescueCopy } from '../lib/files'
import { monthLabel } from '../lib/format'

const sizeText = (bytes: number) => bytes >= 1e9 ? `${(bytes / 1e9).toLocaleString('id-ID', { maximumFractionDigits: 1 })} GB` : bytes >= 1e6 ? `${(bytes / 1e6).toLocaleString('id-ID', { maximumFractionDigits: 1 })} MB` : `${Math.max(1, Math.round(bytes / 1e3)).toLocaleString('id-ID')} KB`

/** Info penyimpanan: ukuran data usaha, ruang yang dipakai/diizinkan, dan waktu simpan terakhir. */
function StorageInfo() {
  const app = useApp()
  const [estimate, setEstimate] = useState<Awaited<ReturnType<typeof storageEstimate>>>(null)
  useEffect(() => { void storageEstimate().then(setEstimate) }, [app.savedAt])
  const dataSize = byteSize(serialize({ items: app.items, transactions: app.transactions, recipes: app.recipes, orders: app.orders, partners: app.partners, business: app.business, owner: app.owner, opening: app.opening, reserve: app.reserve, budget: app.budget, prefs: app.prefs }))
  const row = (label: string, value: string) => <div className="detail-row"><span>{label}</span><strong>{value}</strong></div>
  return <>
    {row('Tempat penyimpanan', 'Di HP ini')}
    {row('Terakhir disimpan', app.savedAt ? new Date(app.savedAt).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' }) : 'Belum ada perubahan')}
    {row('Ukuran data usaha', `${sizeText(dataSize)} · ${app.transactions.length.toLocaleString('id-ID')} transaksi, ${app.items.length.toLocaleString('id-ID')} item`)}
    {row('Cadangan terakhir', app.lastBackup ? monthLabel(app.lastBackup, true) : 'Belum pernah')}
    {estimate && estimate.quota > 0 && row('Ruang yang boleh dipakai', `${sizeText(estimate.quota)} (terpakai ${sizeText(estimate.usage)})`)}
    <p className="subtitle py-3">Data tersimpan otomatis setiap ada perubahan dan tetap ada walau aplikasi ditutup atau HP dimatikan. Data akan hilang bila aplikasi di-uninstall atau datanya dihapus lewat Pengaturan HP. Belum ada sinkronisasi ke server, jadi buat cadangan secara rutin.</p>
    <Btn secondary icon="download" onClick={() => app.open('backup')}>Cadangan & Pulihkan</Btn>
    {app.saveBlocked && <><p className="subtitle text-danger">Data lama di HP ini tidak bisa dibuka, jadi catatan baru belum disimpan. Simpan salinannya, lalu pulihkan dari file cadangan terakhir.</p><Btn icon="download" onClick={() => void saveRescueCopy().then(app.setNotice, () => app.setNotice('Salinan gagal disimpan.'))}>Simpan Salinan Data Lama</Btn></>}
  </>
}
import type { ModalBuilder } from './helpers'

/** Mitra, profil bisnis, preferensi, profil & akses, sinkronisasi, dan alur awal (onboarding demo). */
export const settingsModals: ModalBuilder = (app, { kind }, { form, row }) => {
  const { business, prefs, owner, online, go, open, done, setNotice, setPartners, setBusiness, setPrefs, setOwner, setOnline, loadSample, startEmpty } = app
  if (kind === 'partner') return ['Tambah Mitra', form(<><Field label="Nama mitra"><input required name="name"/></Field><Field label="Jenis mitra"><select name="type"><option>Supplier</option><option>Reseller</option></select></Field></>, v => { setPartners(prev => [...prev, { name:v('name'), type:v('type') }]); done('Mitra ditambahkan.') })]
  if (kind === 'business' || kind === 'setup') return ['Profil Bisnis', form(<>{kind === 'setup' && <><p className="subtitle">Selamat datang di KASTO. Isi data usahamu dulu; semuanya bisa diubah nanti di Pengaturan.</p><button type="button" className="text-link justify-self-start" onClick={() => open('backup')}>Pindah dari HP lain? Pulihkan dari cadangan</button><Field label="Nama pemilik"><input name="owner" defaultValue={owner} required autoComplete="name" placeholder="Contoh: Rizky Pratama"/></Field></>}<Field label="Nama bisnis"><input name="name" defaultValue={business.name} required/></Field><div className="form-grid"><Field label="Kategori bisnis"><input name="category" defaultValue={business.category} required/></Field><Field label="Jenis bisnis"><select name="type" defaultValue={business.type}>{['Produksi','Perdagangan','Hybrid'].map(x => <option key={x}>{x}</option>)}</select></Field></div><Field label="Alamat bisnis"><textarea name="address" defaultValue={business.address} required/></Field><Field label="Nomor telepon bisnis"><input name="phone" type="tel" defaultValue={business.phone} required/></Field></>, v => { setBusiness({ name:v('name'), category:v('category'), type:v('type'), address:v('address'), phone:v('phone') }); if (kind === 'setup') setOwner(v('owner')); if (kind === 'setup') open('configuration'); else done('Profil bisnis diperbarui.') }, kind === 'setup' ? 'Lanjutkan' : 'Simpan')]
  if (kind === 'preferences' || kind === 'configuration') return [kind === 'configuration' ? 'Konfigurasi Bisnis · 2 dari 2' : 'Preferensi Bisnis', form(<><p className="subtitle">Isi yang kamu perlukan sekarang. Produk, bahan baku, dan stok awal bisa ditambahkan dari menu Stok.</p><Field label="Mata uang"><input readOnly value="Rupiah Indonesia (IDR)"/></Field><Field label="Satuan (pisahkan dengan koma)"><input name="units" required defaultValue={prefs.units}/></Field><Field label="Kategori transaksi (pisahkan dengan koma)"><input name="categories" required defaultValue={prefs.categories}/></Field>{kind === 'configuration' && <><Field label="Saldo kas awal (Rp)"><input name="opening" type="number" min="0" defaultValue={0}/></Field>{!startsEmpty && <p className="subtitle mt-0">Kamu mulai dari awal: data contoh dikosongkan saat disimpan.</p>}<Btn secondary onClick={() => { if (!startsEmpty) startEmpty(0); go('Beranda') }}>Lewati untuk Sekarang</Btn></>}</>, (v,n) => { setPrefs({ units:v('units'), categories:v('categories') }); if (kind === 'configuration') { if (startsEmpty) app.setOpening(n('opening')); else startEmpty(n('opening')); go('Beranda') } done('Preferensi bisnis tersimpan.') })]
  if (kind === 'profile') return ['Profil & Akses', form(<><Field label="Nama lengkap"><input name="name" defaultValue={owner} required/></Field>{row('Peran', 'Pemilik')}{row('Anggota tim & izin', <Badge tone="violet">Belum tersedia</Badge>)}{!startsEmpty && <Btn secondary onClick={() => open('welcome')}>Lihat Alur Akun</Btn>}</>, v => { setOwner(v('name')); done('Profil diperbarui.') })]
  if (kind === 'sync') return ['Penyimpanan Data', <><StorageInfo/>{row('Koneksi internet', <Badge tone={online ? 'mint' : 'amber'}>{online ? 'Online' : 'Offline'}</Badge>)}<p className="subtitle pb-3">KASTO tidak butuh internet untuk mencatat. Internet hanya dipakai saat membagikan laporan.</p><Btn secondary onClick={() => { setOnline(navigator.onLine); setNotice(navigator.onLine ? 'Perangkat terhubung ke internet.' : 'Perangkat sedang offline. Pencatatan tetap tersimpan.') }}>Periksa Koneksi</Btn></>]
  if (kind === 'splash' || kind === 'welcome') return [kind === 'splash' ? 'KASTO' : 'Selamat Datang', <div className="grid justify-items-center gap-4 py-6 text-center"><Brand/><h2>{kind === 'splash' ? 'Catat kas dan stok dengan tenang.' : 'Kelola bisnis lebih mudah, semuanya dalam satu tempat.'}</h2><p className="subtitle">Akun tidak dibuat dan data tidak dikirim ke server.</p>{kind === 'splash' ? <Btn onClick={() => open('welcome')}>Mulai</Btn> : <div className="grid w-full max-w-80 gap-2"><Btn onClick={() => open('setup')}>Mulai dari Awal</Btn>{!startsEmpty && <><Btn secondary onClick={() => { loadSample(); go('Beranda'); setNotice('Ini data contoh usaha keripik. Silakan dicoba.') }}>Coba dengan Data Contoh</Btn><p className="subtitle">Data contoh membantu kamu melihat cara kerja KASTO sebelum mencatat usaha sendiri.</p></>}</div>}</div>]
  return null
}
