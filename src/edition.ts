/**
 * Edisi aplikasi, dipilih saat build lewat `--mode`:
 * - `demo` (bawaan, termasuk `pnpm dev`): berisi data contoh usaha keripik.
 * - `usaha` (`vite build --mode usaha`): benar-benar kosong untuk dipakai sungguhan, mulai dari isian profil bisnis.
 * Kedua edisi menyimpan data di perangkat (src/lib/persist.ts).
 */
export const EDITION: 'demo' | 'usaha' = import.meta.env.MODE === 'usaha' ? 'usaha' : 'demo'
export const startsEmpty = EDITION === 'usaha'
