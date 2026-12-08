import { today } from '../data.ts'

export const sum = (values: number[]) => values.reduce((a, b) => a + b, 0)

export const units = (value: number) => new Intl.NumberFormat('id-ID', { maximumFractionDigits: 2 }).format(value)

export const monthLabel = (date: string, year = false) =>
  new Intl.DateTimeFormat('id-ID', { day: 'numeric', month: 'short', ...(year && { year: 'numeric' }) }).format(new Date(`${date}T12:00:00`))

/** Tanggal `n` hari sebelum `from` (nilai negatif = hari setelahnya), format YYYY-MM-DD. */
export const subDate = (n: number, from = today()) => {
  const d = new Date(`${from}T12:00:00`)
  d.setDate(d.getDate() - n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
