/**
 * Jembatan ke aplikasi Android (android/app/.../MainActivity.java). Hanya ada saat KASTO berjalan
 * sebagai APK; di browser biasa `nativeApp` bernilai undefined dan aplikasi memakai cara web.
 */
type KastoAndroid = {
  saveFile(name: string, mime: string, base64: string): string
  canShareFiles(): boolean
  shareFile(name: string, mime: string, base64: string, text: string): boolean
  shareText(title: string, text: string): void
}

export const nativeApp = (globalThis as { KastoAndroid?: KastoAndroid }).KastoAndroid

/** Isi file sebagai base64 (tanpa awalan data:). */
export async function toBase64(blob: Blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  let text = ''
  for (let i = 0; i < bytes.length; i += 0x8000) text += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(text)
}
