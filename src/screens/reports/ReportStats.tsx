import { Stats } from '../../components/lists'

/** Ringkasan angka laporan: kartu di halaman penuh, daftar baris di mode ringkas. */
export function ReportStats({ entries, embedded }: { entries: [string, string][]; embedded: boolean }) {
  return !embedded ? <Stats entries={entries}/> : <dl className="panel mb-3 px-3">{entries.map(([label, value], i) => <div className={`detail-row last:border-b-0 ${i === entries.length - 1 ? 'font-semibold' : ''}`} key={label}><dt className="min-w-0 text-muted">{label}</dt><dd className="min-w-0 text-right font-semibold tabular-nums">{value}</dd></div>)}</dl>
}
