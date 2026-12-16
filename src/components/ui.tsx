import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Icon } from './Icon'
import { rupiah } from '../data'

// Komponen dasar yang dipakai di semua layar dan modal.

export function Badge({ children, tone = 'mint' }: { children: ReactNode; tone?: string }) { return <span className={`badge ${tone}`}>{children}</span> }

export function Tile({ name, tone }: { name: string; tone: string }) { return <span className={`icon-tile ${tone}`}><Icon name={name} /></span> }

export function Empty({ title, text }: { title: string; text: string }) { return <div className="grid justify-items-center gap-2 py-10 text-center"><Tile name="box" tone="violet"/><strong>{title}</strong><p className="text-body text-muted">{text}</p></div> }

/** Tombol. Default = aksi utama. `secondary` = aksi biasa. `danger` = aksi berisiko (batalkan/hapus), garis merah. */
export function Btn({ children, onClick, icon, secondary, danger, type = 'button', disabled }: { children: ReactNode; onClick?: () => void; icon?: string; secondary?: boolean; danger?: boolean; type?: 'button' | 'submit'; disabled?: boolean }) {
  return <button type={type} onClick={onClick} disabled={disabled} className={danger ? 'btn btn-danger' : secondary ? 'btn btn-secondary' : 'btn btn-primary'}>{icon && <Icon name={icon} size={17}/>} {children}</button>
}

/** Area aksi berisiko: dipisah di bawah dengan garis, dengan penjelasan singkat. */
export function DangerZone({ text, children }: { text: string; children: ReactNode }) {
  return <div className="danger-zone"><p>{text}</p>{children}</div>
}

/**
 * Kolom form berlabel. Kolom uang (label memuat "Rp") menampilkan nominal berformat di bawahnya saat
 * diketik, misalnya 1500000 → "Rp1.500.000", agar salah ketik jumlah nol mudah terlihat.
 */
export function Field({ label, children }: { label: string; children: ReactNode }) {
  const money = /\bRp\b/.test(label)
  const ref = useRef<HTMLLabelElement>(null)
  const [amount, setAmount] = useState(0)
  // Dibaca setiap render agar nilai yang diisi otomatis (misalnya harga dari daftar produk) juga tampil.
  useEffect(() => {
    if (!money) return
    const value = Number(ref.current?.querySelector('input')?.value || 0)
    if (value !== amount) setAmount(value)
  })
  return <label ref={ref} className="field" onInput={money ? e => setAmount(Number((e.target as HTMLInputElement).value || 0)) : undefined}>
    <span>{label}</span>{children}
    {money && amount >= 1000 && <small className="field-amount">{rupiah(amount)}</small>}
  </label>
}

export function Dialog({ title, close, full, children, feedback }: { title: string; close: () => void; full?: boolean; children: ReactNode; feedback: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  // Fokus kembali ke tombol yang membuka lembar ini setelah ditutup, agar pengguna keyboard dan
  // pembaca layar tidak kehilangan posisi. Lembar yang membuka lembar lain meneruskan pembuka yang sama.
  useEffect(() => {
    const d = ref.current, opener = document.activeElement as HTMLElement | null
    d?.showModal()
    return () => { d?.close(); if (opener?.isConnected && !opener.closest('dialog')) opener.focus() }
  }, [])
  return <dialog ref={ref} className={`dialog${full ? ' dialog-full' : ''}`} aria-labelledby="modal-heading" onCancel={e => { e.preventDefault(); close() }} onClick={e => { if (e.target === e.currentTarget) close() }}>
    <header className="dialog-header"><h2 id="modal-heading">{title}</h2><button className="icon-button" aria-label="Tutup" autoFocus onClick={close}><Icon name="close"/></button></header>
    <div className="dialog-body">{children}</div>{feedback}
  </dialog>
}

export function Brand() { return <div className="brand"><span><Icon name="logo" size={25}/></span><div><strong>KASTO</strong><small>KAS DAN STOK</small></div></div> }

export function Avatar({ name }: { name: string }) { return <span className="avatar">{name.split(' ').slice(0,2).map(n => n[0]).join('').toUpperCase()}</span> }

export function Search({ value, set, placeholder }: { value: string; set: (v: string) => void; placeholder: string }) { return <label className="search"><Icon name="search" size={18}/><input type="search" aria-label={placeholder} placeholder={placeholder} value={value} onChange={e => set(e.target.value)}/></label> }

export function Password({ label, name }: { label: string; name: string }) { const [show, setShow] = useState(false); return <Field label={label}><span className="password"><input name={name} type={show ? 'text' : 'password'} minLength={8} required placeholder="Minimal 8 karakter"/><button type="button" className="icon-button" aria-label={`${show ? 'Sembunyikan' : 'Tampilkan'} ${label.toLowerCase()}`} aria-pressed={show} onClick={() => setShow(!show)}><Icon name="eye" size={19}/></button></span></Field> }
