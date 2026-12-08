import { useState } from 'react'
import { rupiah, type Transaction } from '../data'
import { isIn, isOut, paid } from '../lib/finance'
import { monthLabel, subDate, sum, units } from '../lib/format'

/** Grafik "Performa Keuangan": pemasukan, pengeluaran, atau laba per kelompok tanggal (maks 7 titik). */
export function Trend({ list, start, end }: { list: Transaction[]; start: string; end: string }) {
  const [series, setSeries] = useState('Semua')
  const [active, setActive] = useState<number | null>(null)
  const days = Math.max(1, Math.round((Date.parse(end) - Date.parse(start)) / 86400000) + 1)
  const count = Math.min(days, 7)
  const ticks = count <= 4 ? Array.from({ length: count }, (_, i) => i) : [0, Math.round((count - 1) / 3), Math.round((count - 1) * 2 / 3), count - 1]
  const buckets = Array.from({ length: count }, (_, i) => {
    const first = subDate(-Math.floor(i * days / count), start)
    const last = subDate(1 - Math.floor((i + 1) * days / count), start)
    const slice = list.filter(t => t.date >= first && t.date <= last)
    const income = sum(slice.filter(isIn).map(paid)), expense = sum(slice.filter(isOut).map(paid))
    return { first, income, expense, profit: income - expense }
  })
  const step = Math.max(250000, Math.ceil(Math.max(...buckets.flatMap(b => [b.income, b.expense, b.profit])) / 1000000) * 250000)
  const bottom = series === 'Laba' ? Math.min(0, Math.floor(Math.min(...buckets.map(b => b.profit)) / step) * step) : 0
  const max = step * 4
  const xx = (i: number) => buckets.length === 1 ? 275 : 9 + (532 / (buckets.length - 1)) * i
  const yy = (v: number) => 130 - ((v - bottom) / (max - bottom)) * 122
  const points = (key: 'income' | 'expense' | 'profit') => buckets.map((b, i) => [xx(i), yy(b[key])])
  const path = (p: number[][]) => p.map(([x, y], i) => {
    if (!i) return `M${x},${y}`
    const [px, py] = p[i - 1], mid = (px + x) / 2
    return `C${mid},${py} ${mid},${y} ${x},${y}`
  }).join(' ')
  const line = points(series === 'Laba' ? 'profit' : series === 'Pengeluaran' ? 'expense' : 'income')
  // Teks alternatif: nilai tiap titik untuk seri yang tampil, agar pembaca layar mendapat isi grafik.
  const valueOf = (b: typeof buckets[number]) => series === 'Laba' ? `laba ${rupiah(b.profit)}` : series === 'Pengeluaran' ? `pengeluaran ${rupiah(b.expense)}` : series === 'Pemasukan' ? `pemasukan ${rupiah(b.income)}` : `pemasukan ${rupiah(b.income)}, pengeluaran ${rupiah(b.expense)}`
  const summary = `Grafik ${series === 'Semua' ? 'pemasukan dan pengeluaran' : series.toLowerCase()} per kelompok tanggal. ${buckets.map(b => `Mulai ${monthLabel(b.first)}: ${valueOf(b)}`).join('. ')}.`
  const mainColor =series === 'Pengeluaran' ? 'var(--color-chart-2)' : 'var(--color-chart-1)'
  return <section className="panel chart-panel">
    <div className="flex flex-wrap items-start justify-between gap-2"><div><h2>Performa Keuangan</h2><p className="subtitle">Pantau arus kas bisnis kamu.</p></div><select className="compact-select" aria-label="Tren keuangan" value={series} onChange={e => { setSeries(e.target.value); setActive(null) }}>{['Semua', 'Pemasukan', 'Pengeluaran', 'Laba'].map(v => <option key={v}>{v}</option>)}</select></div>
    <div className="chart-frame">
      <div className="chart-axis">{[4, 3, 2, 1, 0].map(i => { const value = bottom + (max - bottom) * i / 4; return <span key={i}>{value ? `${units(value / 1000000)} jt` : '0'}</span> })}</div>
      <div className="min-w-0 flex-1">
        <div className="plot">
          <svg viewBox="0 0 550 138" preserveAspectRatio="none" aria-label={summary} role="img">
            <defs><linearGradient id="trend-fill" x1="0" x2="0" y1="0" y2="1" gradientUnits="objectBoundingBox"><stop stopColor={mainColor} stopOpacity=".16"/><stop offset="1" stopColor={mainColor} stopOpacity=".015"/></linearGradient></defs>
            {[8, 38.5, 69, 99.5, 130].map(y => <path key={y} d={`M0 ${y}H550`} stroke="var(--color-line)" strokeDasharray="4 4" vectorEffect="non-scaling-stroke"/>)}
            {line.length > 1 && <path d={`${path(line)} L${line.at(-1)?.[0]},130 L${line[0][0]},130 Z`} fill="url(#trend-fill)"/>}
            {series === 'Semua' && <path d={path(points('expense'))} fill="none" stroke="var(--color-chart-2)" strokeWidth="2" vectorEffect="non-scaling-stroke"/>}
            <path d={path(line)} fill="none" stroke={mainColor} strokeWidth="2.5" vectorEffect="non-scaling-stroke"/>
            {line.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={active === i ? 4 : 2.6} fill="var(--color-surface)" stroke={mainColor} strokeWidth="1.5" vectorEffect="non-scaling-stroke"/>)}
          </svg>
          {active !== null && buckets[active] && <div className="chart-tooltip">{monthLabel(buckets[active].first)} · {rupiah(series === 'Laba' ? buckets[active].profit : series === 'Pengeluaran' ? buckets[active].expense : buckets[active].income)}</div>}
        </div>
        <div className="chart-dates">{ticks.map(i => <button type="button" aria-pressed={active === i} key={buckets[i].first} onClick={() => setActive(active === i ? null : i)}>{monthLabel(buckets[i].first)}</button>)}</div>
      </div>
    </div>
    <div className="legend">{(series === 'Semua' ? ['Pemasukan', 'Pengeluaran'] : [series]).map(v => <span key={v}><i className={v === 'Pengeluaran' ? 'teal-dot' : ''}/>{v}</span>)}</div>
  </section>
}
