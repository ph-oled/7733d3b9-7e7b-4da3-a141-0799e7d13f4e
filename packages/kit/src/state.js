// UI state that must survive re-renders (active tab, sort column, collapsed
// sections) lives here, not in the DOM. A re-render then reproduces the same
// DOM, the patcher sees "equal" and leaves it alone.

const PREFIX = '7733d3b9-7e7b-4da3-a141-0799e7d13f4e:';

/**
 * @template T
 * @typedef {T extends string ? string : T extends number ? number : T extends boolean ? boolean : T} Widen
 */

/**
 * @template T
 * @param {'session' | 'local'} where
 * @param {string} key
 * @param {T} fallback
 * @returns {Widen<T>}
 */
export function getState(where, key, fallback) {
  try {
    const raw = (where === 'local' ? localStorage : sessionStorage).getItem(PREFIX + key);
    return /** @type {any} */ (raw == null ? fallback : JSON.parse(raw));
  } catch {
    return /** @type {any} */ (fallback);
  }
}

/**
 * @param {'session' | 'local'} where
 * @param {string} key
 * @param {unknown} value
 */
export function setState(where, key, value) {
  try {
    const store = where === 'local' ? localStorage : sessionStorage;
    if (value == null) store.removeItem(PREFIX + key);
    else store.setItem(PREFIX + key, JSON.stringify(value));
  } catch {
    /* storage unavailable (private mode, sandbox) — state just won't persist */
  }
}

/** Scope keys to the current page so two pages can reuse ids. */
export const pageKey = (/** @type {string} */ id) => `${location.pathname}#${id}`;
