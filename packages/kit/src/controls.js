// Buttons, badges, progress bars and plain form controls.

import { E } from './dom.js';
import { refresh } from './page.js';
import { notify } from './feedback.js';
import { bytes as fmtBytes } from './format.js';
import { t } from './i18n.js';

/** @typedef {import('./dom.js').Children} Children */

/**
 * LuCI button kinds. positive/save = green, action/apply/edit = blue,
 * negative/remove/reset = red, neutral = grey.
 * @typedef {'positive' | 'negative' | 'action' | 'neutral' | 'apply' | 'save' | 'reset' | 'remove' | 'add' | 'edit' | 'reload' | 'link'} ButtonKind
 */

/**
 * @typedef {object} ButtonOptions
 * @property {ButtonKind} [kind]        Default 'neutral'.
 * @property {boolean} [important]      Solid, emphasised style.
 * @property {boolean} [refresh]        Reload page data after onClick resolves (default true).
 * @property {string} [title]
 * @property {boolean} [disabled]
 * @property {'button' | 'submit' | 'reset'} [type]
 */

/**
 * A button. If onClick returns a promise the button spins and is disabled
 * until it settles; errors become a notification; afterwards the page data
 * is refreshed so the UI shows the new backend state immediately.
 * @param {Children} label
 * @param {(ev: MouseEvent) => unknown} [onClick]
 * @param {ButtonOptions} [opts]
 */
export function button(label, onClick, opts = {}) {
  const { kind = 'neutral', important, refresh: reload = true, title, disabled, type = 'button' } = opts;
  return E('button', {
    class: ['btn', 'cbi-button', `cbi-button-${kind}`, important && 'important'],
    type, title, disabled,
    click: onClick && (async (/** @type {MouseEvent} */ ev) => {
      const el = /** @type {HTMLButtonElement} */ (ev.currentTarget);
      el.setAttribute('data-u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-busy', '');
      el.classList.add('spinning');
      el.disabled = true;
      try {
        await onClick(ev);
        if (reload) await refresh();
      } catch (err) {
        notify(E('p', t('Request failed: %s', err instanceof Error ? err.message : String(err))), { kind: 'error', timeout: 8000 });
      } finally {
        el.removeAttribute('data-u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-busy');
        el.classList.remove('spinning');
        el.disabled = !!disabled;
        el.blur();
      }
    }),
  }, label);
}

/**
 * Small uppercase label. kind: important/notice = blue, success = green,
 * warning = yellow, danger = red, none = grey.
 * @param {Children} text
 * @param {'important' | 'notice' | 'success' | 'warning' | 'danger'} [kind]
 * @param {{ title?: string }} [opts]
 */
export const badge = (text, kind, opts = {}) => E('span', { class: ['label', kind], title: opts.title }, text);

/**
 * Progress bar with its caption above it (memory/storage bars on Overview).
 * format: 'bytes' → "12.0 MiB / 64.0 MiB (19%)", 'percent' → "19%", or a function.
 * @param {number | null | undefined} value
 * @param {number | null | undefined} max
 * @param {{ format?: 'bytes' | 'percent' | 'plain' | ((value: number, max: number, pct: number) => string) }} [opts]
 */
export function progress(value, max, opts = {}) {
  if (value == null || !max) return E('span', '-');
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const f = opts.format ?? 'plain';
  const caption =
    typeof f === 'function' ? f(value, max, pct)
    : f === 'bytes' ? `${fmtBytes(value)} / ${fmtBytes(max)} (${Math.round(pct)}%)`
    : f === 'percent' ? `${Math.round(pct)}%`
    : `${value} / ${max} (${Math.round(pct)}%)`;
  return E('div', { class: 'cbi-progressbar', title: caption }, E('div', { style: `width:${pct.toFixed(1)}%` }));
}

/**
 * @param {string} name
 * @param {string | number | null} [value]
 * @param {Record<string, any>} [attrs]  e.g. { placeholder, type: 'number' }
 */
export const textInput = (name, value, attrs = {}) =>
  E('input', { class: 'cbi-input-text', type: 'text', name, id: name, value: value ?? undefined, ...attrs });

/**
 * @param {string} name
 * @param {Array<string | [string, Children]>} options
 * @param {string | null} [value]
 * @param {Record<string, any>} [attrs]
 */
export const select = (name, options, value, attrs = {}) =>
  E('select', { class: 'cbi-input-select', name, id: name, value: value ?? undefined, ...attrs },
    options.map((o) => (Array.isArray(o) ? E('option', { value: o[0] }, o[1]) : E('option', { value: o }, o))));

/**
 * @param {string} name
 * @param {boolean} [checked]
 * @param {Children} [label]
 */
export const checkbox = (name, checked, label) =>
  E('label', {}, [E('input', { type: 'checkbox', name, id: name, value: '1', checked: !!checked }), label != null ? [' ', label] : null]);

/**
 * Read a form (or any container) into a plain object. Checkboxes become booleans.
 * @param {HTMLFormElement | Element} root
 * @returns {Record<string, string | boolean>}
 */
export function readForm(root) {
  /** @type {Record<string, string | boolean>} */
  const out = {};
  for (const el of root.querySelectorAll('input[name], select[name], textarea[name]')) {
    const c = /** @type {HTMLInputElement} */ (el);
    if (c.type === 'checkbox') out[c.name] = c.checked;
    else if (c.type === 'radio') { if (c.checked) out[c.name] = c.value; }
    else out[c.name] = c.value;
  }
  return out;
}
