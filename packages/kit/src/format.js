// Formatters for the values status pages show all the time.

const IEC = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB'];

/**
 * 1536 → "1.50 KiB"
 * @param {number | null | undefined} n
 * @param {number} [digits]
 */
export function bytes(n, digits = 2) {
  if (n == null || !Number.isFinite(n)) return '-';
  let i = 0;
  let v = Math.abs(n);
  while (v >= 1024 && i < IEC.length - 1) { v /= 1024; i++; }
  return `${n < 0 ? '-' : ''}${i === 0 ? v : v.toFixed(digits)} ${IEC[i]}`;
}

/**
 * Bytes per second → "1.50 KiB/s"
 * @param {number | null | undefined} n
 */
export const rate = (n) => (n == null ? '-' : `${bytes(n)}/s`);

/**
 * Bytes per second → "12.0 Mbit/s"
 * @param {number | null | undefined} n
 */
export function bits(n) {
  if (n == null || !Number.isFinite(n)) return '-';
  const units = ['bit/s', 'kbit/s', 'Mbit/s', 'Gbit/s'];
  let v = n * 8, i = 0;
  while (v >= 1000 && i < units.length - 1) { v /= 1000; i++; }
  return `${v.toFixed(i ? 1 : 0)} ${units[i]}`;
}

/**
 * Seconds → "3d 4h 5m 6s" (LuCI's %t)
 * @param {number | null | undefined} sec
 */
export function duration(sec) {
  if (sec == null || !Number.isFinite(sec)) return '-';
  sec = Math.floor(sec);
  const d = Math.floor(sec / 86400), h = Math.floor(sec / 3600) % 24,
        m = Math.floor(sec / 60) % 60, s = sec % 60;
  return [d && `${d}d`, (d || h) && `${h}h`, (d || h || m) && `${m}m`, `${s}s`].filter(Boolean).join(' ');
}

/**
 * @param {number | null | undefined} v
 * @param {number} [digits]
 */
export const percent = (v, digits = 0) => (v == null ? '-' : `${v.toFixed(digits)}%`);

/**
 * @param {number | null | undefined} v
 * @param {Intl.NumberFormatOptions} [opts]
 */
export const number = (v, opts) => (v == null ? '-' : new Intl.NumberFormat(undefined, opts).format(v));

/**
 * @param {Date | number | string | null | undefined} v
 * @param {Intl.DateTimeFormatOptions} [opts]
 */
export function datetime(v, opts = { dateStyle: 'medium', timeStyle: 'medium' }) {
  if (v == null) return '-';
  const d = v instanceof Date ? v : new Date(typeof v === 'number' && v < 1e12 ? v * 1000 : v);
  return new Intl.DateTimeFormat(undefined, opts).format(d);
}
