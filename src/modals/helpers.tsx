import type { ReactNode } from 'react'
import { today } from '../data'
import { Btn, Field } from '../components/ui'
import type { AppState, FormReader, Modal } from '../state/AppContext'

/** Hasil satu modal: [judul, isi]. */
export type ModalResult = [string, ReactNode]
/** Penyusun modal: kembalikan hasil jika `modal.kind` miliknya, atau null. */
export type ModalBuilder = (app: AppState, modal: Modal, h: ModalHelpers) => ModalResult | null

export type ModalHelpers = ReturnType<typeof modalHelpers>

export function modalHelpers(app: AppState) {
  const fieldsFooter = (label = 'Simpan', disabled = false) => <div className="form-footer"><Btn secondary onClick={() => app.setModal(null)}>Batal</Btn><Btn type="submit" disabled={disabled}>{label}</Btn></div>
  /** Form standar modal: isi, pesan galat, lalu tombol Batal + simpan. */
  const form = (children: ReactNode, submit: FormReader, label?: string) => <form className="form-stack" onSubmit={e => app.onForm(e, submit)}>{children}{app.error && <p className="form-error" role="alert">{app.error}</p>}{fieldsFooter(label)}</form>
  const row = (label: string, val: ReactNode) => <div className="detail-row"><span>{label}</span><strong>{val}</strong></div>
  const dateField = <Field label="Tanggal"><input required type="date" name="date" defaultValue={today()}/></Field>
  return { form, row, dateField }
}
