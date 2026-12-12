import type { AppState } from '../state/AppContext'
import { modalHelpers, type ModalResult } from './helpers'
import { backupModals } from './backup'
import { menuModals } from './menu'
import { productionModals } from './production'
import { removeModals } from './remove'
import { settingsModals } from './settings'
import { stockModals } from './stock'
import { transactionModals } from './transactions'

const builders = [backupModals, removeModals, transactionModals, menuModals, stockModals, productionModals, settingsModals]

/** Modal yang tampil layar penuh (bukan bottom sheet). */
export const fullScreenModals = ['splash','welcome','register','login','forgot','setup','configuration','pos']

/** Judul dan isi modal yang sedang terbuka, atau null bila tidak ada / data tidak ditemukan. */
export function modalContent(app: AppState): ModalResult | null {
  const { modal } = app
  if (!modal) return null
  const helpers = modalHelpers(app)
  for (const build of builders) {
    const result = build(app, modal, helpers)
    if (result) return result
  }
  return null
}
