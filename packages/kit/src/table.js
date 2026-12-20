// Data table, as produced by LuCI's ui.Table: header row with sortable
// columns, zebra rows, data-title on cells for the mobile stylesheet, and a
// placeholder row when empty. Sort state survives re-renders.

import { E } from './dom.js';
import { getState, setState, pageKey } from './state.js';
import { relayout } from './layout.js';
import { t } from './i18n.js';

/** @typedef {import('./dom.js').Children} Children */

/**
 * @typedef {object} Column
 * @property {Children} title
 * @property {string} [class]       Extra class on th and td (e.g. 'center', 'nowrap').
 * @property {boolean} [sortable]   Default true (false for action columns).
 * @property {boolean} [actions]    Right-aligned button column, never sorted.
 */

const CELL = Symbol('cell');

/**
 * @typedef {{ [CELL]: true, raw: string | number, display: Children }} Cell
 */

/**
 * A cell that displays `display` but sorts by `raw` (e.g. bytes vs "1.2 MiB").
 * @param {string | number} raw
 * @param {Children} display
 * @returns {Cell}
 */
export const cell = (raw, display) => ({ [CELL]: true, raw, display });

/** @param {any} v @returns {v is Cell} */
const isCell = (v) => v != null && typeof v === 'object' && CELL in v;

/** @param {any} v */
function sortKey(v) {
  if (isCell(v)) return v.raw;
  if (typeof v === 'number') return v;
  if (v instanceof Node) return v.textContent ?? '';
  if (Array.isArray(v)) return v.map((x) => (x instanceof Node ? x.textContent : String(x ?? ''))).join('');
  return String(v ?? '');
}

const collator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });
/** @param {any} a @param {any} b */
const compare = (a, b) => (typeof a === 'number' && typeof b === 'number' ? a - b : collator.compare(String(a), String(b)));

/**
 * @typedef {object} TableOptions
 * @property {string} [id]           Key for sort state (defaults to the column titles).
 * @property {Children} [empty]      Placeholder when there are no rows.
 * @property {boolean} [sortable]    Default true.
 * @property {[number, boolean]} [defaultSort]  [columnIndex, descending]
 */

/**
 * @param {Array<Children | Column>} columns
 * @param {Array<Array<Children | Cell>>} rows
 * @param {TableOptions} [opts]
 */
export function dataTable(columns, rows, opts = {}) {
  /** @type {Column[]} */
  const cols = columns.map((c) =>
    c != null && typeof c === 'object' && !(c instanceof Node) && !Array.isArray(c) && 'title' in c
      ? /** @type {Column} */ (c)
      : { title: /** @type {Children} */ (c) });
  const id = opts.id ?? cols.map((c) => String(c.title)).join('|');
  const key = `sort:${pageKey(id)}`;

  const build = () => {
    /** @type {[number, boolean] | null} */
    const sort = getState('session', key, opts.defaultSort ?? null);
    const canSort = (/** @type {Column} */ c) => opts.sortable !== false && c.sortable !== false && !c.actions;

    let data = rows;
    if (sort && cols[sort[0]] && canSort(cols[sort[0]])) {
      const [i, desc] = sort;
      data = [...rows].sort((a, b) => (desc ? -1 : 1) * compare(sortKey(a[i]), sortKey(b[i])));
    }

    const head = E('tr', { class: 'tr table-titles' }, cols.map((c, i) => E('th', {
      class: ['th', c.class, c.actions && 'cbi-section-actions'],
      'data-sortable-row': canSort(c) ? 'true' : null,
      'data-sort-direction': sort && sort[0] === i ? (sort[1] ? 'desc' : 'asc') : null,
      click: canSort(c) ? (/** @type {Event} */ ev) => {
        const next = sort && sort[0] === i ? (sort[1] ? null : [i, true]) : [i, false];
        setState('session', key, next);
        relayout(/** @type {Element} */ (/** @type {Element} */ (ev.currentTarget).closest('table')), build);
      } : null,
    }, c.title)));

    const body = data.length
      ? data.map((row, n) => E('tr', { class: ['tr', `cbi-rowstyle-${(n % 2) + 1}`] }, cols.map((c, i) => {
          const v = row[i];
          return E('td', {
            class: ['td', c.class, c.actions && 'cbi-section-actions'],
            'data-title': typeof c.title === 'string' && c.title ? c.title : null,
          }, c.actions
            // upstream CSS lays out `td.cbi-section-actions > div` as a right-aligned flex row
            ? E('div', isCell(v) ? v.display : /** @type {Children} */ (v))
            : isCell(v) ? v.display : /** @type {Children} */ (v));
        })))
      : [E('tr', { class: 'tr placeholder' }, E('td', { class: 'td' }, E('em', opts.empty ?? t('No data'))))];

    return E('table', { class: 'table', 'data-table': id }, [head, body]);
  };

  return build();
}
