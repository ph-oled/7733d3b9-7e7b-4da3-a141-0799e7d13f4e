// Log viewer, JSON fetch helpers and an SSE push source.

import { E } from './dom.js';

/** @typedef {import('./dom.js').Children} Children */

/**
 * Read-only log view (LuCI's System Log textarea). With follow (default) it
 * sticks to the bottom while the user is at the bottom; scrolling up stops
 * following until they scroll back down.
 * @param {string | string[]} lines
 * @param {{ rows?: number, follow?: boolean }} [opts]
 */
export function logView(lines, opts = {}) {
  const text = Array.isArray(lines) ? lines.join('\n') : lines;
  return E('textarea', {
    class: 'u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-log',
    readonly: true,
    wrap: 'off',
    rows: opts.rows ?? 20,
    spellcheck: 'false',
    'data-u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-scroll': opts.follow === false ? '' : 'bottom',
    value: text,
  });
}

export class HttpError extends Error {
  /**
   * @param {number} status
   * @param {string} message
   * @param {unknown} [body]
   */
  constructor(status, message, body) {
    super(message);
    this.status = status;
    this.body = body;
  }
}

/**
 * fetch() + JSON + useful errors. Non-2xx throws HttpError with the server's
 * `error`/`message`/`detail` field (FastAPI uses `detail`) when present.
 * @template [T=any]
 * @param {string} url
 * @param {RequestInit & { json?: unknown }} [init]
 * @returns {Promise<T>}
 */
export async function fetchJSON(url, init = {}) {
  const { json, ...rest } = init;
  const headers = new Headers(rest.headers);
  headers.set('Accept', 'application/json');
  if (json !== undefined) headers.set('Content-Type', 'application/json');

  const res = await fetch(url, { ...rest, headers, body: json !== undefined ? JSON.stringify(json) : rest.body });
  const type = res.headers.get('Content-Type') ?? '';
  const body = type.includes('json') ? await res.json().catch(() => null) : await res.text();

  if (!res.ok) {
    const b = /** @type {any} */ (body);
    const detail = b && typeof b === 'object' ? (b.error ?? b.message ?? b.detail) : b;
    throw new HttpError(res.status, typeof detail === 'string' && detail ? detail : `${res.status} ${res.statusText}`, body);
  }
  return /** @type {T} */ (body);
}

/**
 * Push source for definePage({ poll: { source } }): every server-sent event
 * triggers a reload. The event payload is ignored — it is a doorbell, the
 * page still loads state through load(), so polling remains the fallback.
 * @param {string} url
 * @param {{ event?: string }} [opts]
 * @returns {import('./page.js').PollSource}
 */
export function sse(url, opts = {}) {
  return (trigger) => {
    const es = new EventSource(url);
    es.addEventListener(opts.event ?? 'message', () => trigger());
    return () => es.close();
  };
}
