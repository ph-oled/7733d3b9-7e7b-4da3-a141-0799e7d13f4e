// Header indicators: the small labels in the top-right corner (#indicators),
// same markup as LuCI's ui.showIndicator().

/**
 * @typedef {object} IndicatorOptions
 * @property {'active' | 'inactive' | 'error'} [style]
 * @property {(ev: MouseEvent) => void} [onClick]
 * @property {string} [title]
 */

/** @type {WeakMap<HTMLElement, (ev: MouseEvent) => void>} */
const handlers = new WeakMap();

/**
 * Show or update an indicator. Indicators are ordered by id.
 * @param {string} id
 * @param {string} label
 * @param {IndicatorOptions} [opts]
 */
export function indicator(id, label, opts = {}) {
  const box = document.getElementById('indicators');
  if (!box) return null;

  let el = /** @type {HTMLElement | null} */ (box.querySelector(`[data-indicator="${CSS.escape(id)}"]`));
  if (!el) {
    el = document.createElement('span');
    el.setAttribute('data-indicator', id);
    el.addEventListener('click', (ev) => handlers.get(/** @type {HTMLElement} */ (el))?.(ev));
    const before = [...box.children].find((c) => (c.getAttribute('data-indicator') ?? '') > id) ?? null;
    box.insertBefore(el, before);
  }

  el.textContent = label;
  el.setAttribute('data-style', opts.style ?? 'active');
  if (opts.title) el.title = opts.title; else el.removeAttribute('title');
  if (opts.onClick) {
    handlers.set(el, opts.onClick);
    el.setAttribute('data-clickable', 'true');
    el.setAttribute('role', 'button');
  } else {
    handlers.delete(el);
    el.removeAttribute('data-clickable');
    el.removeAttribute('role');
  }
  return el;
}

/** @param {string} id */
export function hideIndicator(id) {
  document.querySelector(`#indicators [data-indicator="${CSS.escape(id)}"]`)?.remove();
}
