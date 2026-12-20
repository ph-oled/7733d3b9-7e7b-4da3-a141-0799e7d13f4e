// Page lifecycle: load() → render(data) → patch into #u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-body → poll.
//
//   export default definePage({
//     load: () => fetch('/api/status').then(r => r.json()),
//     render: (s) => [ section('System', infoTable([...])) ],
//     poll: 5,
//   });
//
// The Vite plugin generates each page's HTML (header, menu, title, spinner)
// and an entry that calls mount(page, ctx). You normally never call mount().

import { E, toNodes } from './dom.js';
import { patchChildren } from './patch.js';
import * as poll from './poll.js';
import { t } from './i18n.js';

/** @typedef {import('./dom.js').Children} Children */

/**
 * @typedef {object} PageContext
 * @property {string} path        Menu path, e.g. "status/overview"
 * @property {string} title       Menu title
 * @property {URLSearchParams} params
 */

/**
 * A push source: call `trigger()` whenever the backend says something changed.
 * Return a cleanup function.
 * @typedef {(trigger: () => void) => (void | (() => void))} PollSource
 */

/**
 * @typedef {object} PollOptions
 * @property {number} [interval]  Seconds between runs (default 5, or 60 as a safety net when `source` is set).
 * @property {PollSource} [source]
 */

/**
 * @template T
 * @typedef {object} PageDef
 * @property {string} [title]  Overrides the menu title in the page heading.
 * @property {(ctx: PageContext) => Promise<T> | T} [load]
 *   Fetch state. Runs on mount and on every poll. Throwing marks the page stale.
 * @property {(data: T, ctx: PageContext) => Children} render
 *   Pure function of data (+ UI state). Called after every load and on rerender().
 * @property {number | PollOptions | false} [poll]  Seconds, or options. Omit/false for no polling.
 */

/**
 * Identity helper that gives you type inference from load() to render().
 * @template T
 * @param {PageDef<T>} def
 * @returns {PageDef<T>}
 */
export function definePage(def) {
  return def;
}

/**
 * @typedef {object} Mounted
 * @property {PageDef<any>} def
 * @property {PageContext} ctx
 * @property {HTMLElement} body
 * @property {any} data
 * @property {boolean} hasData
 * @property {() => Promise<void>} update
 * @property {import('./poll.js').PollTask | null} task
 */

/** @type {Mounted | null} */
let current = null;

/** @param {Mounted} page */
function draw(page) {
  patchChildren(page.body, toNodes(page.def.render(page.data, page.ctx)));
}

/**
 * @param {HTMLElement} body
 * @param {unknown} err
 * @param {() => void} retry
 */
function showError(body, err, retry) {
  const msg = err instanceof Error ? err.message : String(err);
  patchChildren(body, [
    E('div', { class: 'alert-message error' }, [
      E('h4', t('Failed to load this page')),
      E('p', msg),
      E('div', { class: 'right' }, E('button', { class: 'btn', click: retry }, t('Retry'))),
    ]),
  ]);
}

/**
 * @param {PageDef<any>} def
 * @param {Partial<PageContext>} [ctx]
 */
export async function mount(def, ctx = {}) {
  const body = document.getElementById('u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-body') ?? document.body;
  const fullCtx = { path: '', title: '', ...ctx, params: new URLSearchParams(location.search) };

  if (def.title) {
    const h = document.getElementById('u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-title');
    if (h) h.textContent = def.title;
  }

  /** @type {Mounted} */
  const page = {
    def, ctx: fullCtx, body, data: undefined, hasData: false, task: null,
    async update() {
      try {
        const data = def.load ? await def.load(fullCtx) : undefined;
        page.data = data;
        page.hasData = true;
        draw(page);
        body.classList.remove('u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-stale');
      } catch (err) {
        if (page.hasData) body.classList.add('u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-stale');
        else showError(body, err, () => { refresh(); });
        throw err;
      }
    },
  };
  current = page;

  try {
    await page.update();
  } catch {
    /* error already shown; polling (if any) keeps retrying */
  }

  if (def.poll) {
    const opts = typeof def.poll === 'number' ? { interval: def.poll } : def.poll;
    const interval = opts.interval ?? (opts.source ? 60 : 5);
    page.task = poll.add(() => page.update(), interval);
    opts.source?.(() => { page.task?.run(); });
  }
}

/** Reload data now (e.g. after an action changed backend state). */
export function refresh() {
  if (!current) return Promise.resolve();
  return current.task ? current.task.run() : current.update().catch(() => {});
}

/** Re-render from the last loaded data (after UI-only state changed). */
export function rerender() {
  if (current?.hasData) draw(current);
}

/**
 * True when `el` belongs to the current page body (vs. a modal etc.).
 * @param {Element} el
 */
export const inPage = (el) => !!current && current.body.contains(el);
