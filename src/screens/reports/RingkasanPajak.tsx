import { Icon } from '../../components/Icon'
import { ReportNote } from '../../components/report'
import { Btn } from '../../components/ui'
import { useApp } from '../../state/AppContext'

/**
 * Tempat laporan Ringkasan Pajak UMKM.
 * SENGAJA BELUM MENGHITUNG APA PUN: perhitungan pajak menunggu acuan aturan terkini dari DJP
 * dari pemilik proyek. Jangan menambah tarif, batas omzet, atau rumus di sini atau di finance.ts
 * sebelum acuan itu diberikan dan dicatat di CLAUDE.md.
 */
export function RingkasanPajak() {
  const { go } = useApp()
  return <div className="report-stack">
    <section className="panel padded report-summary" aria-labelledby="tax-soon">
      <span className="tax-soon-icon" aria-hidden="true"><Icon name="calc" size={22}/></span>
      <h2 id="tax-soon">Segera hadir</h2>
      <p className="health-sentence">Ringkasan pajak UMKM sedang disiapkan. Angkanya baru akan ditampilkan setelah aturan terbaru dari Direktorat Jenderal Pajak (DJP) dipastikan, agar tidak keliru.</p>
      <ReportNote>Sementara ini, KASTO tidak menghitung pajak. Untuk kewajiban pajak usahamu, cek situs resmi DJP (pajak.go.id) atau tanyakan ke kantor pajak terdekat.</ReportNote>
    </section>
    <section className="panel padded" aria-labelledby="tax-data">
      <h2 id="tax-data">Data yang sudah tercatat</h2>
      <p className="subtitle">Ringkasan nanti memakai data yang sudah ada di laporan lain. Kamu bisa memeriksanya dari sekarang.</p>
      <div className="mt-3 grid gap-2">
        <Btn secondary icon="cart" onClick={() => go('Laporan Penjualan')}>Lihat Laporan Penjualan</Btn>
        <Btn secondary icon="chart" onClick={() => go('Laba Rugi')}>Lihat Laba Rugi</Btn>
      </div>
    </section>
  </div>
}
