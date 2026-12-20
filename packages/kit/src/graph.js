// Realtime line graph (Status → Realtime Graphs style) and a rolling buffer
// to feed it across polls.

import { E, S } from './dom.js';
import { t } from './i18n.js';

/** @typedef {import('./dom.js').Children} Children */

/**
 * Rolling buffer of the last `size` samples. Create it once at module scope,
 * push in load(), read in render().
 */
export class Timeseries {
  /** @param {number} [size] */
  constructor(size = 60) {
    this.size = size;
    /** @type {number[]} */
    this.values = [];
    /** @type {{ total: number, t: number } | null} */
    this.prev = null;
  }

  /** @param {number} v */
  push(v) {
    this.values.push(v);
    if (this.values.length > this.size) this.values.shift();
    return this;
  }

  /**
   * Push the per-second rate derived from a monotonically increasing counter
   * (e.g. total bytes received). Counter resets are ignored.
   * @param {number} total
   * @param {number} [at]  timestamp in ms
   */
  pushCounter(total, at = Date.now()) {
    if (this.prev && at > this.prev.t && total >= this.prev.total) {
      this.push((total - this.prev.total) / ((at - this.prev.t) / 1000));
    }
    this.prev = { total, t: at };
    return this;
  }

  get last() { return this.values.at(-1) ?? null; }
  get peak() { return this.values.length ? Math.max(...this.values) : null; }
  get avg() { return this.values.length ? this.values.reduce((a, b) => a + b, 0) / this.values.length : null; }
}

/** @param {number} [size] */
export const timeseries = (size) => new Timeseries(size);

/**
 * @typedef {object} GraphSeries
 * @property {Children} label
 * @property {number[] | Timeseries} values
 * @property {1 | 2 | 3 | 4} [color]  1 blue, 2 green, 3 yellow, 4 red
 */

/**
 * @typedef {object} GraphOptions
 * @property {number} [height]   px, default 160
 * @property {number} [points]   samples across the x axis, default 60
 * @property {number} [max]      fixed y max (default: nice ceiling of the data)
 * @property {(v: number) => string} [format]  label/legend formatter
 * @property {boolean} [legend]  default true
 */

/** @param {number} v */
function niceCeil(v) {
  if (v <= 0) return 1;
  const exp = 10 ** Math.floor(Math.log10(v));
  for (const m of [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10]) if (m * exp >= v) return m * exp;
  return 10 * exp;
}

/**
 * @param {GraphSeries[]} series
 * @param {GraphOptions} [opts]
 */
export function graph(series, opts = {}) {
  const { height = 160, points = 60, format = (v) => v.toFixed(1), legend = true } = opts;
  const W = 1000, H = height;
  const lists = series.map((s) => (s.values instanceof Timeseries ? s.values.values : s.values).slice(-points));
  const max = opts.max ?? niceCeil(Math.max(0, ...lists.flat()) * 1.1);
  const step = W / Math.max(1, points - 1);
  const y = (/** @type {number} */ v) => H - (Math.min(v, max) / max) * (H - 2) - 1;

  const grid = [1, 2, 3].map((k) => S('line', { class: 'grid', x1: 0, x2: W, y1: (H * k) / 4, y2: (H * k) / 4 }));

  const paths = lists.map((vals, i) => {
    if (vals.length < 2) return null;
    const x0 = W - (vals.length - 1) * step;
    const pts = vals.map((v, j) => `${(x0 + j * step).toFixed(1)},${y(v).toFixed(1)}`);
    return S('path', {
      class: 'series',
      d: `M${x0.toFixed(1)},${H} L${pts.join(' L')} L${W},${H} Z`,
    });
  });

  const labels = [3, 2, 1].map((k) => E('span', {
    class: 'grid-label',
    style: `top:calc(${(100 * (4 - k)) / 4}% - 14px)`,
  }, format((max * k) / 4)));

  return E('div', { class: 'u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-graph' }, [
    E('div', { class: 'u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-graph-plot' }, [
      S('svg', { viewBox: `0 0 ${W} ${H}`, preserveAspectRatio: 'none', height: H, role: 'img' }, [
        ...grid,
        ...paths.map((p, i) => p && S('g', { class: `u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-c${series[i].color ?? i + 1}` }, p)),
      ]),
      labels,
    ]),
    legend ? E('div', { class: 'u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-graph-legend' }, series.map((s, i) => {
      const v = lists[i];
      const last = v.at(-1);
      const avg = v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
      const peak = v.length ? Math.max(...v) : null;
      return E('span', { class: `u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-c${s.color ?? i + 1}` }, [
        E('span', { class: 'swatch' }), E('strong', s.label), ' ',
        last != null ? format(last) : '-',
        E('span', { class: 'stat' }, `${t('avg')} ${avg != null ? format(avg) : '-'} · ${t('peak')} ${peak != null ? format(peak) : '-'}`),
      ]);
    })) : null,
  ]);
}
