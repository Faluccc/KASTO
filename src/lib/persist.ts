import type { Budget, Item, Order, Recipe, Transaction } from '../data.ts'
import { withOpeningStock } from './records.ts'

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
  /** Tanggal cadangan terakhir dibuat (YYYY-MM-DD). Opsional: data lama tidak punya. */
  lastBackup?: string
}

/** Naikkan bila bentuk data berubah, lalu tambahkan migrasi di parseSaved. */
export const SAVE_VERSION = 2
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
  if (!ok || !validRecords(d)) return null
  const data = d as unknown as SavedData
  // Versi 2: stok awal dicatat sebagai modal (catatan otomatis 'stock'). Data versi 1 dilengkapi di sini.
  if ((parsed.version as number) < 2) data.transactions = withOpeningStock(data.items, data.transactions)
  return { data, savedAt: isText(parsed.savedAt) ? parsed.savedAt as string : '' }
}

/** Kolom wajib yang dipakai perhitungan. Data yang tidak memenuhinya ditolak agar aplikasi tidak macet. */
const has = (v: unknown, texts: string[], numbers: string[] = []) =>
  isObject(v) && texts.every(k => isText(v[k])) && numbers.every(k => isNumber(v[k]))
const optional = (v: Record<string, unknown>, texts: string[], numbers: string[]) =>
  texts.every(k => v[k] === undefined || isText(v[k])) && numbers.every(k => v[k] === undefined || isNumber(v[k]))
const materials = (v: unknown) => isList(v) && (v as unknown[]).every(m => has(m, ['item'], ['qty']))
const validItem = (i: unknown) => has(i, ['id', 'name', 'type', 'category', 'unit'], ['qty', 'min', 'cost'])
  && optional(i as Record<string, unknown>, [], ['price'])
  && isList((i as Record<string, unknown>).moves) && ((i as Record<string, unknown>).moves as unknown[]).every(m => has(m, ['date', 'note'], ['delta']))
const validTransaction = (t: unknown) => {
  if (!has(t, ['id', 'type', 'title', 'date'], ['amount'])) return false
  const r = t as Record<string, unknown>
  return optional(r, ['party', 'channel', 'method', 'category', 'item', 'dueDate', 'flow', 'funding', 'ref'], ['paid', 'qty', 'cost'])
    && (r.auto === undefined || r.auto === 'stock' || r.auto === 'production')
    && (r.lines === undefined || (isList(r.lines) && (r.lines as unknown[]).every(l => has(l, ['item'], ['qty', 'price']))))
    && (r.payments === undefined || (isList(r.payments) && (r.payments as unknown[]).every(x => has(x, ['date'], ['amount']))))
}
const validOrder = (o: unknown) => has(o, ['id', 'date', 'status', 'product', 'recipe'], ['target']) && materials((o as Record<string, unknown>).materials)
  && optional(o as Record<string, unknown>, [], ['good', 'defect', 'waste', 'materialCost', 'labor', 'overhead', 'total'])
function validRecords(d: Record<string, unknown>) {
  const b = d.budget as Record<string, unknown>
  return (d.items as unknown[]).every(validItem)
    && (d.transactions as unknown[]).every(validTransaction)
    && (d.recipes as unknown[]).every(r => has(r, ['id', 'name', 'product']) && materials((r as Record<string, unknown>).ingredients))
    && (d.orders as unknown[]).every(validOrder)
    && (d.partners as unknown[]).every(x => has(x, ['name', 'type']))
    && has(d.business, ['name', 'category', 'type', 'address', 'phone'])
    && has(d.prefs, ['units', 'categories'])
    && isNumber(b.sales) && isObject(b.spending) && Object.values(b.spending).every(isNumber)
    && (d.lastBackup === undefined || isText(d.lastBackup))
}

const DB = 'kasto', STORE = 'state', KEY = 'main', FALLBACK = 'kasto-state'

function openDb(version?: number): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = version ? indexedDB.open(DB, version) : indexedDB.open(DB)
    request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains(STORE)) request.result.createObjectStore(STORE) }
    request.onsuccess = () => {
      const db = request.result
      if (db.objectStoreNames.contains(STORE)) return resolve(db)
      // Database ada tetapi tanpa tempat penyimpanan (misalnya dibuat setengah jalan): naikkan versi untuk membuatnya.
      const next = db.version + 1
      db.close()
      openDb(next).then(resolve, reject)
    }
    request.onerror = () => reject(request.error)
    request.onblocked = () => reject(new Error('blocked'))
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

/** Waktu simpan di dalam teks tersimpan (ISO), untuk memilih salinan yang paling baru. */
const savedTime = (raw: string | null) => { try { const t = raw ? JSON.parse(raw).savedAt : ''; return typeof t === 'string' ? t : '' } catch { return '' } }

/** Pilih salinan terbaru dari dua tempat penyimpanan. */
export function newest(a: string | null, b: string | null) {
  if (!a) return b
  if (!b) return a
  return savedTime(b) > savedTime(a) ? b : a
}

/**
 * Teks tersimpan terakhir. `raw` null berarti belum pernah ada data; `failed` true berarti penyimpanan
 * tidak bisa dibaca sama sekali (jangan dianggap kosong, agar data lama tidak tertimpa).
 */
export async function loadRaw(): Promise<{ raw: string | null; failed: boolean }> {
  let fromDb: string | null = null, dbFailed = !hasIndexedDb(), fromLocal: string | null = null, localFailed = false
  if (!dbFailed) {
    try { const value = await run<unknown>('readonly', s => s.get(KEY)); if (typeof value === 'string') fromDb = value } catch { dbFailed = true }
  }
  try { fromLocal = localStorage.getItem(FALLBACK) } catch { localFailed = true }
  const raw = newest(fromDb, fromLocal)
  return { raw, failed: !raw && dbFailed && localFailed }
}

let queue: Promise<boolean> = Promise.resolve(true)

/** Simpan teks, satu per satu sesuai urutan. Mengembalikan true bila berhasil. */
export function saveRaw(text: string): Promise<boolean> {
  queue = queue.then(async () => {
    if (hasIndexedDb()) {
      try {
        await run('readwrite', s => s.put(text, KEY))
        // Salinan darurat yang lebih lama tidak diperlukan lagi.
        try { if (localStorage.getItem(FALLBACK) !== text) localStorage.removeItem(FALLBACK) } catch { /* abaikan */ }
        return true
      } catch { /* coba cadangan */ }
    }
    try { localStorage.setItem(FALLBACK, text); return true } catch { return false }
  })
  return queue
}

/**
 * Salinan darurat yang ditulis seketika (sinkron) saat aplikasi ditinggalkan atau ditutup, karena
 * penulisan IndexedDB bisa terputus bila aplikasi langsung dihentikan. Saat dibuka, salinan terbaru dipakai.
 */
export function saveNow(text: string) {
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

// Cadangan ke file: isi file sama dengan yang disimpan di perangkat (serialize), jadi bisa dipulihkan
// dengan parseSaved. File bisa dipindah ke HP lain, Google Drive, atau WhatsApp.

export const backupFileName = (date: string) => `KASTO-cadangan-${date}.json`

/** Ringkasan isi cadangan untuk ditampilkan sebelum dipulihkan. */
export const backupSummary = (data: SavedData) => ({
  business: data.business.name || 'Tanpa nama usaha',
  owner: data.owner,
  transactions: data.transactions.length,
  items: data.items.length,
  recipes: data.recipes.length,
  orders: data.orders.length,
  partners: data.partners.length,
})

/** Hari sejak cadangan terakhir (tanggal YYYY-MM-DD), atau null bila belum pernah. */
export function daysSinceBackup(lastBackup: string | undefined, today: string) {
  if (!lastBackup) return null
  return Math.max(0, Math.round((Date.parse(today) - Date.parse(lastBackup)) / 86_400_000))
}

/** Ingatkan mencadangkan bila sudah ada catatan dan belum dicadangkan dalam 7 hari. */
export const BACKUP_REMINDER_DAYS = 7
export function needsBackup(data: Pick<SavedData, 'transactions' | 'items' | 'lastBackup'>, today: string) {
  if (!data.transactions.length && !data.items.length) return false
  const days = daysSinceBackup(data.lastBackup, today)
  return days === null || days >= BACKUP_REMINDER_DAYS
}

/**
 * Pengisian awal belum selesai: data kosong sudah tersimpan (aplikasi ditutup di layar Profil Bisnis),
 * tetapi nama usaha belum diisi dan belum ada catatan apa pun. Edisi usaha membuka Profil Bisnis lagi.
 */
export const needsSetup = (d: Pick<SavedData, 'business' | 'items' | 'transactions'>) =>
  !d.business.name.trim() && !d.items.length && !d.transactions.length
