import { nativeApp, toBase64 } from './native'

/**
 * Menyimpan dan membagikan file (laporan, cadangan). Di aplikasi Android lewat jembatan KastoAndroid
 * (file masuk ke Download/KASTO); di browser lewat unduhan dan Web Share API.
 */

/** Simpan file lewat unduhan browser. */
function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob)
  const link = Object.assign(document.createElement('a'), { href: url, download: name })
  document.body.append(link); link.click(); link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

/** Apakah perangkat bisa membagikan file, misalnya ke WhatsApp atau Google Drive. */
export function canShareFiles() {
  if (nativeApp) return nativeApp.canShareFiles()
  return typeof navigator.canShare === 'function' && navigator.canShare({ files: [new File([''], 'cek.pdf', { type: 'application/pdf' })] })
}

/** Simpan file. Mengembalikan pesan untuk pengguna; melempar galat bila gagal. */
export async function saveFile(file: File) {
  if (nativeApp) {
    const message = nativeApp.saveFile(file.name, file.type, await toBase64(file))
    if (!message) throw new Error('save')
    return message
  }
  download(file, file.name)
  return `${file.name} diunduh. Cari di folder Unduhan.`
}

/** Bagikan file. Mengembalikan pesan untuk pengguna; melempar galat bila gagal atau dibatalkan. */
export async function shareFile(file: File, title: string, text: string) {
  if (nativeApp) {
    if (!nativeApp.shareFile(file.name, file.type, await toBase64(file), text)) throw new Error('share')
    return 'Pilih aplikasi untuk membagikan. File juga tersimpan di Download/KASTO.'
  }
  await navigator.share({ files: [file], title, text })
  return 'File dibagikan.'
}

/** Pengguna menutup lembar bagikan: bukan galat. */
export const cancelled = (e: unknown) => e instanceof DOMException && e.name === 'AbortError'

/**
 * Simpan salinan mentah data yang ada di perangkat, apa pun isinya, sebagai file .json.
 * Dipakai saat data tidak bisa dibuka (layar galat atau data tersimpan tidak terbaca) agar tidak hilang.
 */
export async function saveRescueCopy() {
  const { loadRaw } = await import('./persist')
  const { raw } = await loadRaw()
  if (!raw) throw new Error('empty')
  const d = new Date(), date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
  return saveFile(new File([raw], `KASTO-salinan-darurat-${date}.json`, { type: 'application/json' }))
}
