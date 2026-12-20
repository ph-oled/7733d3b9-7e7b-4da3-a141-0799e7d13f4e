// Polling scheduler (LuCI's L.Poll, plus the parts it lacks).
//
// - No overlap: the next run is scheduled only after the previous one settled,
//   so a slow backend never gets a pile of concurrent requests.
// - Hidden tab → paused; visible again → runs once immediately.
// - Errors → exponential backoff (interval · 2^n, capped), indicator turns red
//   with a countdown; clicking it retries now.
// - The header indicator toggles auto refresh on/off for the whole page.

import { indicator, hideIndicator } from './indicator.js';
import { t } from './i18n.js';

const MAX_BACKOFF_MS = 60_000;
const INDICATOR = 'poll-status';

/**
 * @typedef {object} PollTask
 * @property {() => Promise<void>} run       Run now (coalesced with an in-flight run).
 * @property {() => void} remove
 * @property {number} failures
 * @property {unknown} lastError
 */

/** @type {Set<Task>} */
const tasks = new Set();
let enabled = true;
let visible = typeof document === 'undefined' || document.visibilityState !== 'hidden';
/** @type {ReturnType<typeof setInterval> | undefined} */
let ticker;

class Task {
  /**
   * @param {() => unknown} fn
   * @param {number} interval  milliseconds
   */
  constructor(fn, interval) {
    this.fn = fn;
    this.interval = interval;
    this.failures = 0;
    /** @type {unknown} */
    this.lastError = null;
    /** @type {ReturnType<typeof setTimeout> | undefined} */
    this.timer = undefined;
    this.nextAt = 0;
    /** @type {Promise<void> | null} */
    this.inflight = null;
    /** @type {Promise<void> | null} */
    this.followUp = null;
    this.removed = false;
  }

  /** @param {number} delay */
  schedule(delay) {
    clearTimeout(this.timer);
    this.timer = undefined;
    if (!enabled || !visible || this.removed) return;
    this.nextAt = Date.now() + delay;
    this.timer = setTimeout(() => this.run(), delay);
  }

  nextDelay() {
    return this.failures ? Math.min(this.interval * 2 ** this.failures, MAX_BACKOFF_MS) : this.interval;
  }

  /** @returns {Promise<void>} */
  run() {
    clearTimeout(this.timer);
    this.timer = undefined;
    if (this.removed) return Promise.resolve();
    if (this.inflight) {
      // At most one queued follow-up, no matter how many callers ask.
      this.followUp ??= this.inflight.then(() => {
        this.followUp = null;
        return this.run();
      });
      return this.followUp;
    }
    this.inflight = this.exec().finally(() => {
      this.inflight = null;
      if (!this.followUp) this.schedule(this.nextDelay());
      updateIndicator();
    });
    return this.inflight;
  }

  async exec() {
    try {
      await this.fn();
      this.failures = 0;
      this.lastError = null;
    } catch (err) {
      this.failures++;
      this.lastError = err;
      console.warn('[7733d3b9-7e7b-4da3-a141-0799e7d13f4e] poll failed:', err);
    }
  }
}

function failing() {
  return [...tasks].filter((task) => task.failures > 0);
}

function updateIndicator() {
  if (tasks.size === 0) {
    hideIndicator(INDICATOR);
    return;
  }

  const bad = failing();
  if (bad.length && enabled) {
    const next = Math.min(...bad.map((task) => task.nextAt));
    const secs = Math.ceil((next - Date.now()) / 1000);
    const err = bad[0].lastError;
    indicator(INDICATOR, secs > 0 ? t('Connection lost · retry in %ss', secs) : t('Connection lost · retrying…'), {
      style: 'error',
      title: err instanceof Error ? err.message : String(err ?? ''),
      onClick: () => { refreshAll(); },
    });
    ticker ??= setInterval(updateIndicator, 1000);
    return;
  }

  clearInterval(ticker);
  ticker = undefined;
  indicator(INDICATOR, enabled ? t('Auto refresh') : t('Paused'), {
    style: enabled ? 'active' : 'inactive',
    onClick: () => (enabled ? stop() : start()),
  });
}

/**
 * Register a function to be called every `seconds`.
 * The first run happens after one interval unless `immediate` is set.
 * @param {() => unknown} fn
 * @param {number} seconds
 * @param {{ immediate?: boolean }} [opts]
 * @returns {PollTask}
 */
export function add(fn, seconds, opts = {}) {
  const task = new Task(fn, Math.max(0.5, seconds) * 1000);
  tasks.add(task);
  if (opts.immediate) task.run(); else task.schedule(task.interval);
  updateIndicator();
  return {
    run: () => task.run(),
    remove: () => remove(task),
    get failures() { return task.failures; },
    get lastError() { return task.lastError; },
  };
}

/** @param {Task} task */
function remove(task) {
  task.removed = true;
  clearTimeout(task.timer);
  tasks.delete(task);
  updateIndicator();
}

/** Resume auto refresh (runs every task once right away). */
export function start() {
  enabled = true;
  updateIndicator();
  return refreshAll();
}

/** Pause auto refresh. Manual refresh() still works. */
export function stop() {
  enabled = false;
  for (const task of tasks) { clearTimeout(task.timer); task.timer = undefined; }
  updateIndicator();
}

export const active = () => enabled;

/** Run every task now, e.g. right after a button changed backend state. */
export function refreshAll() {
  return Promise.all([...tasks].map((task) => task.run())).then(() => {});
}

if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    visible = document.visibilityState !== 'hidden';
    if (!visible) {
      for (const task of tasks) { clearTimeout(task.timer); task.timer = undefined; }
    } else if (enabled) {
      refreshAll();
    }
  });
}
