import type { ReactNode } from 'react'

const glyphs: Record<string, ReactNode> = {
  logo: <><path d="m4 8 8-4 8 4-8 4-8-4Z"/><path d="m4 12 8 4 8-4M4 16l8 4 8-4"/></>,
  home: <><path d="m3 10 9-7 9 7v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1Z"/><path d="M9 21v-7h6v7"/></>,
  arrows: <><path d="M3 7h17m-4-4 4 4-4 4M21 17H4m4-4-4 4 4 4"/></>,
  box: <><path d="m12 3 9 5v8l-9 5-9-5V8l9-5ZM3 8l9 5 9-5m-9 5v8M7.5 5.5l9 5"/></>,
  factory: <><path d="M3 21V10l6 4V8l6 4V3h4l2 18H3Z"/><path d="M7 18h.01m5 0h.01m5 0h.01"/></>,
  chart: <><path d="M3 3v18h18M8 16v-4m5 4V8m5 8V5"/></>,
  cart: <><path d="M2 3h3l3 13h11l3-9H6"/><circle cx="9" cy="21" r="1"/><circle cx="18" cy="21" r="1"/></>,
  bag: <><rect x="4" y="7" width="16" height="14" rx="2"/><path d="M9 10V6a3 3 0 0 1 6 0v4"/></>,
  calc: <><rect x="5" y="3" width="14" height="18" rx="2"/><path d="M8 7h8m-7 4h.01m3 0h.01m3 0h.01m-6 4h.01m3 0h.01m3 0h.01m-6 3h.01m3 0h.01m3 0h.01"/></>,
  users: <><circle cx="9" cy="8" r="3"/><path d="M3 20v-2a4 4 0 0 1 4-4h4a4 4 0 0 1 4 4v2M16 5a3 3 0 0 1 0 6m2 3a4 4 0 0 1 3 4v2"/></>,
  settings: <><circle cx="12" cy="12" r="3"/><path d="m10 3-.7 2.3-2 .9L5 5l-2 3 1.6 1.8v2.4L3 14l2 3 2.3-.9 2 1L10 20h4l.7-2.9 2-1 2.3.9 2-3-1.6-1.8V9.8L21 8l-2-3-2.3 1.2-2-.9L14 3Z"/></>,
  chevron: <path d="m9 18 6-6-6-6"/>, down: <path d="m6 9 6 6 6-6"/>, back: <path d="m14 18-6-6 6-6"/>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/></>,
  bell: <><path d="M18 8a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9m-8 12a2 2 0 0 0 4 0"/></>,
  wallet: <><rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 8V6l14-3v2m4 6h-6a2.5 2.5 0 0 0 0 5h6m-5-2.5h.01"/></>,
  incoming: <path d="M17 7 7 17M7 7v10h10"/>, outgoing: <path d="M7 17 17 7M7 7h10v10"/>,
  trend: <path d="m3 17 6-6 4 4 7-8m-5 0h5v5"/>, plus: <path d="M12 5v14M5 12h14"/>,
  receipt: <><path d="M5 3l2 2 2-2 3 2 3-2 2 2 2-2v18l-2-2-2 2-3-2-3 2-2-2-2 2V3Z"/><path d="M9 9h6m-6 4h6"/></>,
  alert: <><path d="M10.3 4.5 2.7 18a1.5 1.5 0 0 0 1.3 2.2h16a1.5 1.5 0 0 0 1.3-2.2L13.7 4.5a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 3h.01"/></>,
  arrow: <path d="M4 12h15m-6-6 6 6-6 6"/>, search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></>,
  close: <path d="m6 6 12 12M18 6 6 18"/>, check: <path d="m5 12 4 4L19 6"/>, more: <><circle cx="5" cy="12" r="1"/><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/></>,
  store: <><path d="M3 9l2-5h14l2 5v2a3 3 0 0 1-5 2 3 3 0 0 1-4 0 3 3 0 0 1-4 0 3 3 0 0 1-5-2V9Zm2 5v6h14v-6M10 20v-4h4v4M3 9h18"/></>,
  eye: <><path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/></>,
  cloud: <><path d="M6 18h12a4 4 0 1 0-.6-8 6 6 0 0 0-11.5 1A3.5 3.5 0 0 0 6 18Z"/></>,
  // Jenis persediaan: daun = bahan baku, kotak = produk jadi, label harga = barang dagang
  trendDown: <path d="m3 7 6 6 4-4 7 8m-5 0h5v-5"/>,
  filter:<path d="M4 6h16M7 12h10m-7 6h4"/>,
  info: <><circle cx="12" cy="12" r="9"/><path d="M12 11v5m0-8h.01"/></>,
  offline: <><path d="M6 18h12a4 4 0 0 0 1.5-7.7M14.5 5.2A6 6 0 0 0 5.9 11 3.5 3.5 0 0 0 6 18"/><path d="m3 3 18 18"/></>,
  leaf:<><path d="M5 20c0-9 6-15 15-15 0 9-6 15-15 15Z"/><path d="M5 20 14 11"/></>,
  tag: <><path d="M3 11.5V4a1 1 0 0 1 1-1h7.5L21 12.5 12.5 21 3 11.5Z"/><circle cx="7.5" cy="7.5" r="1.5"/></>,
  share: <><circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.5m-7.6 6.9 7.6 4.5"/></>,
  download: <><path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 20h14"/></>,
  message: <><path d="M4 5h16v11H9l-5 4V5Z"/><path d="M8 9.5h8M8 12.5h5"/></>,
  trash: <><path d="M4 7h16M9 7V4h6v3m-9 0 1 13a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1l1-13"/><path d="M10 11v6m4-6v6"/></>,}

/** Ikon untuk jenis persediaan, agar Bahan Baku, Produk Jadi, dan Barang Dagang bisa dibedakan tanpa warna. */
export const itemIcon = (type: string) => (type === 'Bahan Baku' ? 'leaf' : type === 'Barang Dagang' ? 'tag' : 'box')

export function Icon({ name, size = 20 }: { name: string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="shrink-0">{glyphs[name] || glyphs.box}</svg>
}
