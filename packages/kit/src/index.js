// @pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit — LuCI-flavoured prefabs for state-driven pages.

import { setMessages } from './i18n.js';

export { E, S, content, toNodes, appendChildren, $, $$ } from './dom.js';
export { definePage, mount, refresh, rerender } from './page.js';
export { section, infoTable, field, pageActions, toolbar, spacer, spinner, tabs, relayout } from './layout.js';
export { button, badge, progress, textInput, select, checkbox, readForm } from './controls.js';
export { dataTable, cell } from './table.js';
export { modal, closeModal, confirm, notify } from './feedback.js';
export { graph, timeseries, Timeseries } from './graph.js';
export { logView, fetchJSON, HttpError, sse } from './misc.js';
export { indicator, hideIndicator } from './indicator.js';
export { getState, setState } from './state.js';
export { t } from './i18n.js';
export * as poll from './poll.js';
export * as fmt from './format.js';

/**
 * Global settings. Call once from src/main.js.
 * @param {{ messages?: Record<string, string> }} opts
 */
export function configure(opts) {
  if (opts.messages) setMessages(opts.messages);
}
