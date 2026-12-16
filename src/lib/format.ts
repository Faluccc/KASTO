import { today } from '../data.ts'

export const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

export const units = (value: number) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(value)

const oneDecimal = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 1 })
const whole = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 })

/**
 * Rupiah ringkas untuk kartu ringkasan: "Rp 3,8 jt", "Rp 1,2 M", "Rp 1 T", "Rp 950 rb".
 * Di bawah seribu ditulis penuh. Nilai lengkap tetap ditampilkan lewat `rupiah()` di tempat lain.
 */
export const compactRupiah = (amount: number) => {
  const sign = amount < 0 ? '−' : ''
  const abs = Math.abs(amount)
  // Batas dicek setelah pembulatan agar 999.950 menjadi "Rp 1 jt", bukan "Rp 1.000 rb".
  if (Math.round(abs / 1e8) >= 10_000) return `${sign}Rp ${oneDecimal.format(abs / 1e12)} T`
  if (Math.round(abs / 1e5) >= 10_000) return `${sign}Rp ${oneDecimal.format(abs / 1e9)} M`
  if (Math.round(abs / 1e3) >= 1_000) return `${sign}Rp ${oneDecimal.format(abs / 1e6)} jt`
  if (abs >= 1e3) return `${sign}Rp ${whole.format(abs / 1e3)} rb`
  return `${sign}Rp ${whole.format(abs)}`
}

/** Persen dengan satu desimal, misalnya "30,1%"; tanda pisah bila tidak ada nilai. */
export const percentText = (value: number | null) => (value === null ? '—' : `${oneDecimal.format(value)}%`)

export const monthLabel = (date: string, year = false) =>
  new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', ...(year && { year: 'numeric' }) }).format(new Date(`${date}T12:00:00`))

/** Nama bulan dari 'YYYY-MM': "Juni 2026", atau "Jun" bila `short`. */
export const monthName = (month: string, short = false) =>
  new Intl.DateTimeFormat('id-ID', short ? { month: 'short' } : { month: 'long', year: 'numeric' }).format(new Date(`${month}-15T12:00:00`))

/** Pilihan cepat periode: [label, mulai, akhir], dihitung dari `now`. */
export const periodPresets = (now = today()): [string, string, string][] => {
  const monthStart = `${now.slice(0, 7)}-01`
  const lastMonthEnd = subDate(1, monthStart)
  return [
    ['7 hari terakhir', subDate(6, now), now],
    ['30 hari terakhir', subDate(29, now), now],
    ['Bulan ini', monthStart, now],
    ['Bulan lalu', `${lastMonthEnd.slice(0, 7)}-01`, lastMonthEnd],
  ]
}

/** Tanggal `n` hari sebelum `from` (nilai negatif = hari setelahnya), format YYYY-MM-DD. */
export const subDate = (n: number, from = today()) => {
  const d = new Date(`${from}T12:00:00`)
  d.setDate(d.getDate() - n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
