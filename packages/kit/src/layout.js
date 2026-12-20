// Structural prefabs: sections, key/value tables, form rows, tabs, action bars.
// Markup mirrors what LuCI's own views produce, so cascade.css styles it as-is.

import { E } from './dom.js';
import { getState, setState, pageKey } from './state.js';
import { rerender, inPage } from './page.js';
import { t } from './i18n.js';

/** @typedef {import('./dom.js').Children} Children */

/**
 * Re-render after a UI-state change: the whole page if `el` is part of it,
 * otherwise (inside a modal etc.) just swap the widget.
 * @param {Element} el
 * @param {() => Node} rebuild
 */
export function relayout(el, rebuild) {
  if (inPage(el)) rerender();
  else el.replaceWith(rebuild());
}

/**
 * @typedef {object} SectionOptions
 * @property {Children} [description]
 * @property {boolean} [collapsible]  Adds a Hide/Show toggle; state is remembered per browser.
 * @property {string} [id]            Key for the collapsed state (defaults to the title).
 */

/**
 * A titled block: `div.cbi-section > h3 + content`.
 * @param {Children} title
 * @param {Children} children
 * @param {SectionOptions} [opts]
 * @returns {HTMLElement}
 */
export function section(title, children, opts = {}) {
  const build = () => {
    const key = `section:${pageKey(opts.id ?? String(title))}`;
    const hidden = !!opts.collapsible && getState('local', key, false);

    const heading = opts.collapsible
      ? E('div', { class: 'cbi-title' }, E('h3', [
          E('span', title),
          E('span', {
            class: hidden ? 'label notice' : 'label',
            role: 'button',
            tabindex: '0',
            click: (/** @type {Event} */ ev) => {
              setState('local', key, hidden ? null : true);
              relayout(/** @type {Element} */ (/** @type {Element} */ (ev.currentTarget).closest('.cbi-section')), build);
            },
          }, hidden ? t('Show') : t('Hide')),
        ]))
      : title == null ? null : E('h3', title);

    return E('div', { class: 'cbi-section' }, [
      heading,
      opts.description != null ? E('div', { class: 'cbi-section-descr' }, opts.description) : null,
      hidden ? null : E('div', { class: 'cbi-section-node' }, children),
    ]);
  };
  return build();
}

/**
 * Two-column key/value table (Status → Overview style).
 * Accepts `[[label, value], …]` or a plain object. null values render as "-".
 * @param {Array<ReadonlyArray<Children>> | Record<string, Children>} rows
 */
export function infoTable(rows) {
  const list = Array.isArray(rows) ? rows : Object.entries(rows);
  return E('table', { class: 'table' }, list.map(([k, v]) =>
    E('tr', { class: 'tr' }, [
      E('td', { class: 'td left', width: '33%' }, k),
      E('td', { class: 'td left' }, v ?? '-'),
    ])));
}

/**
 * One form row: label on the left, control + description on the right.
 * @param {Children} label
 * @param {Children} control
 * @param {{ description?: Children, id?: string }} [opts]
 */
export function field(label, control, opts = {}) {
  const id = opts.id ?? (control instanceof Element ? control.id || undefined : undefined);
  if (opts.id && control instanceof Element && !control.id) control.id = opts.id;
  return E('div', { class: 'cbi-value' }, [
    E('label', { class: 'cbi-value-title', for: id }, label),
    E('div', { class: 'cbi-value-field' }, [
      control,
      opts.description != null ? E('div', { class: 'cbi-value-description' }, opts.description) : null,
    ]),
  ]);
}

/**
 * Bottom-right action bar (Save / Apply / Reset row in LuCI).
 * @param {...Children} children
 */
export const pageActions = (...children) => E('div', { class: 'cbi-page-actions' }, children);

/**
 * Horizontal row of controls above a table or log; put spacer() between groups.
 * @param {...Children} children
 */
export const toolbar = (...children) => E('div', { class: 'u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-toolbar' }, children);
export const spacer = () => E('span', { class: 'u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-spacer' });

/**
 * Inline "spinning" text, e.g. spinner('Collecting data…').
 * @param {Children} [text]
 */
export const spinner = (text) => E('em', { class: 'spinning' }, text ?? t('Loading view…'));

/**
 * @typedef {object} TabPane
 * @property {string} id
 * @property {Children} title
 * @property {Children | (() => Children)} content  A function is only called for the active tab.
 */

/**
 * In-page tabs (`ul.cbi-tabmenu` + panes). The selected tab survives re-renders.
 * @param {string} id
 * @param {TabPane[]} panes
 */
export function tabs(id, panes) {
  const build = () => {
    const key = `tab:${pageKey(id)}`;
    const stored = getState('session', key, panes[0]?.id);
    const active = panes.some((p) => p.id === stored) ? stored : panes[0]?.id;

    return E('div', { class: 'u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-tabs', 'data-tabs': id }, [
      E('ul', { class: 'cbi-tabmenu' }, panes.map((p) =>
        E('li', { class: p.id === active ? 'cbi-tab' : 'cbi-tab-disabled', 'data-tab': p.id },
          E('a', {
            href: '#',
            click: (/** @type {Event} */ ev) => {
              ev.preventDefault();
              setState('session', key, p.id);
              relayout(/** @type {Element} */ (/** @type {Element} */ (ev.currentTarget).closest('.u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-tabs')), build);
            },
          }, p.title)))),
      E('div', {}, panes.map((p) => E('div', {
        'data-tab': p.id,
        'data-tab-title': typeof p.title === 'string' ? p.title : p.id,
        'data-tab-active': p.id === active ? 'true' : null,
      }, p.id === active || typeof p.content !== 'function'
        ? (typeof p.content === 'function' ? p.content() : p.content)
        : null))),
    ]);
  };
  return build();
}
