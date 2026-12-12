import type { Budget, Item, Order, Recipe, Transaction } from '../data.ts'

/**
 * Penyimpanan data di perangkat agar catatan tetap ada setelah aplikasi ditutup.
 * Data disimpan sebagai satu dokumen JSON di IndexedDB (cadangan: localStorage bila IndexedDB tidak ada).
 * Fungsi serialize/parseSaved murni dan teruji; fungsi IndexedDB hanya membaca/menulis.
 */
export type Partner = { name: string; type: string }
export type Business = { name: string; category: string; type: string; address: string; phone: string }
export type Prefs = { units: string; categories: string }

/** Semua data usaha yang disimpan. Tampilan (halaman, filter, periode) tidak disimpan. */
export type SavedData = {
  items: Item[]; transactions: Transaction[]; recipes: Recipe[]; orders: Order[]; partners: Partner[]
  business: Business; owner: string; opening: number; reserve: number; budget: Budget; prefs: Prefs
}

/** Naikkan bila bentuk data berubah, lalu tambahkan migrasi di parseSaved. */
export const SAVE_VERSION = 1
type Envelope = { version: number; savedAt: string; data: SavedData }

export function serialize(data: SavedData, savedAt = new Date().toISOString()) {
  return JSON.stringify({ version: SAVE_VERSION, savedAt, data } satisfies Envelope)
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const isList = (v: unknown) => Array.isArray(v)
const isText = (v: unknown) => typeof v === 'string'
const isNumber = (v: unknown) => typeof v === 'number' && Number.isFinite(v)

/**
 * Baca data tersimpan. Mengembalikan null bila kosong, rusak, atau dari versi yang lebih baru
 * (agar aplikasi lama tidak menimpa data versi baru dengan bentuk yang salah).
 */
export function parseSaved(raw: string | null | undefined): { data: SavedData; savedAt: string } | null {
  if (!raw) return null
  let parsed: unknown
  try { parsed = JSON.parse(raw) } catch { return null }
  if (!isObject(parsed) || !isNumber(parsed.version) || (parsed.version as number) > SAVE_VERSION || !isObject(parsed.data)) return null
  const d = parsed.data
  const ok = isList(d.items) && isList(d.transactions) && isList(d.recipes) && isList(d.orders) && isList(d.partners)
    && isObject(d.business) && isText(d.owner) && isNumber(d.opening) && isNumber(d.reserve) && isObject(d.budget) && isObject(d.prefs)
  if (!ok) return null
  return { data: d as unknown as SavedData, savedAt: isText(parsed.savedAt) ? parsed.savedAt as string : '' }
}

const DB = 'kasto', STORE = 'state', KEY = 'main', FALLBACK = 'kasto-state'

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB, 1)
    request.onupgradeneeded = () => request.result.createObjectStore(STORE)
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return openDb().then(db => new Promise<T>((resolve, reject) => {
    const tx = db.transaction(STORE, mode), request = work(tx.objectStore(STORE))
    tx.oncomplete = () => { db.close(); resolve(request.result) }
    tx.onerror = tx.onabort = () => { db.close(); reject(tx.error ?? request.error) }
  }))
}

const hasIndexedDb = () => typeof indexedDB !== 'undefined'

/** Teks tersimpan terakhir, atau null. */
export async function loadRaw(): Promise<string | null> {
  if (hasIndexedDb()) {
    try { const value = await run<unknown>('readonly', s => s.get(KEY)); if (typeof value === 'string') return value } catch { /* coba cadangan */ }
  }
  try { return localStorage.getItem(FALLBACK) } catch { return null }
}

/** Simpan teks. Mengembalikan true bila berhasil. */
export async function saveRaw(text: string): Promise<boolean> {
  if (hasIndexedDb()) {
    try { await run('readwrite', s => s.put(text, KEY)); return true } catch { /* coba cadangan */ }
  }
  try { localStorage.setItem(FALLBACK, text); return true } catch { return false }
}

/** Minta browser/WebView agar data tidak dihapus otomatis saat ruang penyimpanan HP menipis. */
export async function requestPersistence() {
  try { return await navigator.storage?.persist?.() ?? false } catch { return false }
}

/** Ruang yang terpakai dan batas yang diizinkan untuk aplikasi ini (byte), bila tersedia. */
export async function storageEstimate(): Promise<{ usage: number; quota: number; persisted: boolean } | null> {
  try {
    const estimate = await navigator.storage?.estimate?.()
    if (!estimate) return null
    return { usage: estimate.usage ?? 0, quota: estimate.quota ?? 0, persisted: await navigator.storage.persisted?.() ?? false }
  } catch { return null }
}

/** Ukuran teks dalam byte (UTF-8). */
export const byteSize = (text: string) => new TextEncoder().encode(text).length
