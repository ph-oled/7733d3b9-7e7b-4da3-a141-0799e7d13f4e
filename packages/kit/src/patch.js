// Update a container with freshly rendered nodes, touching as little as possible.
//
// For each position:
//   - equal (isEqualNode)            → keep the old node (no flicker, keeps scroll/selection)
//   - different, not "protected"     → replace
//   - different, but protected       → keep the node and descend into its children
//
// A node is protected while the user is interacting with something inside it:
// a focused input/select/textarea, a non-empty text selection, an open
// dropdown, a button that is busy running an action ([data-u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-busy]), or a
// form control whose value differs from what was rendered (edited, not yet
// submitted — call form.reset() after submitting to release it).
// This is what keeps polling from eating the user's typing.
//
// Scroll containers marked with data-u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-scroll keep their scroll position when
// replaced; data-u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-scroll="bottom" follows the tail while the user is at the bottom.
//
// Caveat: a kept (equal) node keeps its old event listeners. That is fine as
// long as handlers only depend on what the node displays, which is the norm.

/** @param {Element} el */
function isEditable(el) {
  return el instanceof HTMLInputElement || el instanceof HTMLTextAreaElement ||
    el instanceof HTMLSelectElement || /** @type {HTMLElement} */ (el).isContentEditable;
}

/**
 * A form control the user changed but that wasn't submitted/reset yet.
 * @param {Element} el
 */
function isDirty(el) {
  if (el instanceof HTMLInputElement) {
    return el.type === 'checkbox' || el.type === 'radio' ? el.checked !== el.defaultChecked : el.value !== el.defaultValue;
  }
  if (el instanceof HTMLTextAreaElement) return !el.readOnly && el.value !== el.defaultValue;
  if (el instanceof HTMLSelectElement) return [...el.options].some((o) => o.selected !== o.defaultSelected);
  return false;
}

/** @param {Node} node */
function isProtected(node) {
  if (!(node instanceof Element)) return false;

  const active = document.activeElement;
  if (active && active !== document.body && node.contains(active) && isEditable(active)) return true;

  const sel = document.getSelection();
  if (sel && !sel.isCollapsed && sel.rangeCount && node.contains(sel.getRangeAt(0).commonAncestorContainer)) return true;

  if (node.matches('[data-u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-busy], .cbi-dropdown[open]') || node.querySelector('[data-u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-busy], .cbi-dropdown[open]')) return true;

  if (isDirty(node) || [...node.querySelectorAll('input, select, textarea')].some(isDirty)) return true;

  return false;
}

/** @param {Node} n @returns {HTMLElement[]} */
function scrollables(n) {
  if (!(n instanceof Element)) return [];
  const els = /** @type {HTMLElement[]} */ ([...n.querySelectorAll('[data-u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-scroll]')]);
  if (n.matches('[data-u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-scroll]')) els.unshift(/** @type {HTMLElement} */ (n));
  return els;
}

/**
 * Replace a node, carrying over the scroll state of every [data-u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-scroll]
 * region inside it (matched by document order). New regions without a
 * counterpart start at the bottom when they follow.
 * @param {ChildNode} oldNode
 * @param {Node} newNode
 */
function replace(oldNode, newNode) {
  const before = scrollables(oldNode).map((el) => ({
    top: el.scrollTop,
    atBottom: el.scrollTop + el.clientHeight >= el.scrollHeight - 4,
  }));
  oldNode.replaceWith(newNode);
  restoreScroll(newNode, before);
}

/**
 * @param {Node} n
 * @param {Array<{ top: number, atBottom: boolean }>} [before]
 */
function restoreScroll(n, before = []) {
  scrollables(n).forEach((el, i) => {
    const follow = el.getAttribute('data-u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-scroll') === 'bottom';
    const prev = before[i];
    if (!prev) { if (follow) el.scrollTop = el.scrollHeight; }
    else el.scrollTop = follow && prev.atBottom ? el.scrollHeight : prev.top;
  });
}

/**
 * @param {ChildNode} oldNode
 * @param {Node} newNode
 */
function patchNode(oldNode, newNode) {
  if (oldNode.isEqualNode(newNode)) return;

  if (!isProtected(oldNode)) {
    replace(oldNode, newNode);
    return;
  }

  // Protected: never replace the focused/dirty control itself; descend into containers.
  if (oldNode === document.activeElement || (oldNode instanceof Element && isDirty(oldNode))) return;
  if (oldNode.nodeName !== newNode.nodeName) return;
  patchChildren(/** @type {Element} */ (oldNode), [...newNode.childNodes]);
}

/**
 * Patch `container`'s children so they match `nodes`.
 * @param {Element} container
 * @param {Node[]} nodes
 */
export function patchChildren(container, nodes) {
  const old = [...container.childNodes];
  const n = Math.max(old.length, nodes.length);
  for (let i = 0; i < n; i++) {
    const o = old[i], nn = nodes[i];
    if (!o) {
      container.appendChild(nn);
      restoreScroll(nn);
    } else if (!nn) {
      if (!isProtected(o)) o.remove();
    } else {
      patchNode(o, nn);
    }
  }
}
