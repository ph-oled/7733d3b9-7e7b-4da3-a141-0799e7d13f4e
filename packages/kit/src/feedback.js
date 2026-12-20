// Modal dialogs and notifications, same markup as LuCI's ui.showModal()
// and ui.addNotification().

import { E, content } from './dom.js';
import { t } from './i18n.js';

/** @typedef {import('./dom.js').Children} Children */

/** @type {HTMLElement | null} */
let overlay = null;
/** @type {(() => void) | null} */
let onCancel = null;

function ensureOverlay() {
  if (overlay) return overlay;
  overlay = E('div', {
    id: 'modal_overlay',
    tabindex: '-1',
    keydown: (/** @type {KeyboardEvent} */ ev) => { if (ev.key === 'Escape') onCancel?.(); },
  }, E('div', { class: 'modal', role: 'dialog', 'aria-modal': 'true' }));
  document.body.appendChild(overlay);
  return overlay;
}

/**
 * @typedef {object} ModalHandle
 * @property {HTMLElement} el
 * @property {() => void} close
 */

/**
 * Open a modal dialog (replaces any open one).
 * Put buttons in `E('div', { class: 'right' }, [...])` at the end, like LuCI.
 * @param {Children} title
 * @param {Children} children
 * @param {{ onClose?: () => void, className?: string }} [opts]
 * @returns {ModalHandle}
 */
export function modal(title, children, opts = {}) {
  const box = ensureOverlay();
  const dlg = /** @type {HTMLElement} */ (box.firstElementChild);
  dlg.className = ['modal', opts.className].filter(Boolean).join(' ');
  content(dlg, [E('h4', title), children]);

  const close = () => {
    if (onCancel !== close) return;
    onCancel = null;
    document.body.classList.remove('modal-overlay-active');
    opts.onClose?.();
  };
  onCancel = close;

  document.body.classList.add('modal-overlay-active');
  box.scrollTop = 0;
  box.focus();
  const first = /** @type {HTMLElement | null} */ (dlg.querySelector('input:not([type=hidden]), select, textarea'));
  first?.focus();
  return { el: dlg, close };
}

/** Close whatever modal is open. */
export function closeModal() {
  onCancel?.();
}

/**
 * Ask a yes/no question. Resolves true on OK, false on Cancel/Escape.
 * @param {Children} title
 * @param {Children} message
 * @param {{ ok?: Children, cancel?: Children, danger?: boolean }} [opts]
 * @returns {Promise<boolean>}
 */
export function confirm(title, message, opts = {}) {
  return new Promise((resolve) => {
    let answered = false;
    /** @param {boolean} v */
    const answer = (v) => { if (!answered) { answered = true; resolve(v); } };
    const m = modal(title, [
      typeof message === 'string' ? E('p', message) : message,
      E('div', { class: 'right' }, [
        E('button', { class: 'btn', 'data-modal-cancel': '', click: () => { answer(false); m.close(); } }, opts.cancel ?? t('Cancel')),
        ' ',
        E('button', {
          class: ['btn', 'cbi-button', opts.danger ? 'cbi-button-negative' : 'cbi-button-action', 'important'],
          click: () => { answer(true); m.close(); },
        }, opts.ok ?? t('OK')),
      ]),
    ], { onClose: () => answer(false) });
    /** @type {HTMLElement | null} */ (m.el.querySelector('.right > button:last-child'))?.focus();
  });
}

/**
 * @typedef {object} NotifyOptions
 * @property {Children} [title]
 * @property {'warning' | 'error' | 'success' | 'info' | 'notice'} [kind]
 * @property {number} [timeout]  Auto-dismiss after ms.
 */

/**
 * Show a dismissable message at the top of the page.
 * @param {Children} children
 * @param {NotifyOptions} [opts]
 */
export function notify(children, opts = {}) {
  const host = document.getElementById('maincontent') ?? document.body;
  const dismiss = () => {
    msg.classList.add('fade-out');
    setTimeout(() => msg.remove(), 400);
  };
  const msg = E('div', { class: ['alert-message', 'fade-in', opts.kind], style: 'display:flex' }, [
    E('div', { style: 'flex:10' }, [
      opts.title != null ? E('h4', opts.title) : null,
      typeof children === 'string' ? E('p', children) : children,
    ]),
    E('div', { style: 'flex:1 1 auto; display:flex' },
      E('button', { class: 'btn', style: 'margin-left:auto; margin-top:auto', click: dismiss }, t('Dismiss'))),
  ]);
  host.insertBefore(msg, host.firstElementChild);
  if (opts.timeout) setTimeout(dismiss, opts.timeout);
  return { el: msg, dismiss };
}
