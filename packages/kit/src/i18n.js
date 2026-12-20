// Minimal string table. Kit strings default to English (like LuCI);
// call configure({ messages }) once in src/main.js to translate them.
//
//   import { configure } from '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit';
//   import zhHant from '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit/messages/zh-Hant';
//   configure({ messages: zhHant });

/** @type {Record<string, string>} */
export const defaults = {
  'Loading view…': 'Loading view…',
  'Auto refresh': 'Auto refresh',
  'Paused': 'Paused',
  'Connection lost · retry in %ss': 'Connection lost · retry in %ss',
  'Connection lost · retrying…': 'Connection lost · retrying…',
  'Failed to load this page': 'Failed to load this page',
  'Retry': 'Retry',
  'Dismiss': 'Dismiss',
  'Cancel': 'Cancel',
  'OK': 'OK',
  'Close': 'Close',
  'Hide': 'Hide',
  'Show': 'Show',
  'No data': 'No data',
  'Request failed: %s': 'Request failed: %s',
  'avg': 'avg',
  'peak': 'peak',
};

let table = { ...defaults };

/** @param {Record<string, string>} messages */
export function setMessages(messages) {
  table = { ...defaults, ...messages };
}

/**
 * Translate `key`, replacing each `%s` with the next argument.
 * @param {string} key
 * @param {...any} args
 */
export function t(key, ...args) {
  let i = 0;
  return (table[key] ?? key).replace(/%s/g, () => String(args[i++] ?? ''));
}
