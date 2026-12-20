// Tiny DOM builder with LuCI's E() semantics.
//
//   E('div', { class: 'cbi-section', click: fn }, [ 'text', E('b', 'bold') ])
//   E('p', 'just children')          // attrs may be omitted
//   E([], [a, b])                    // DocumentFragment
//
// Attribute rules:
//   function value      → addEventListener(name, fn)       (LuCI style: { click: fn })
//   null/undefined/false → skipped
//   true                → empty attribute
//   class: string|array, style: string|object
//   everything else     → setAttribute(name, String(value))
//
// Form state is written as *attributes* (value/checked/selected), not only as
// properties, so freshly rendered trees compare equal with isEqualNode() and
// the patcher can leave unchanged blocks alone.

/** @typedef {Node | string | number | bigint | boolean | null | undefined | ChildList} Children */
/** @typedef {ReadonlyArray<any>} ChildList  Nested arrays of Children. */
/** @typedef {Record<string, any>} Attrs */

const SVG_NS = 'http://www.w3.org/2000/svg';

/** @param {any} v @returns {v is Attrs} */
function isAttrs(v) {
  return v != null && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Node);
}

/**
 * @param {ParentNode} parent
 * @param {Children} children
 */
export function appendChildren(parent, children) {
  if (children == null || children === false || children === true) return parent;
  if (Array.isArray(children)) {
    for (const c of children) appendChildren(parent, c);
  } else if (children instanceof Node) {
    parent.appendChild(children);
  } else {
    parent.appendChild(document.createTextNode(String(children)));
  }
  return parent;
}

/**
 * @param {Element} el
 * @param {Attrs} attrs
 */
function applyAttrs(el, attrs) {
  for (const [key, val] of Object.entries(attrs)) {
    if (val == null || val === false) continue;

    if (typeof val === 'function') {
      el.addEventListener(key, val);
    } else if (key === 'class') {
      const cls = Array.isArray(val) ? val.filter(Boolean).join(' ') : String(val);
      if (cls) el.setAttribute('class', cls);
    } else if (key === 'style' && typeof val === 'object') {
      const style = /** @type {HTMLElement} */ (el).style;
      for (const [p, v] of Object.entries(val)) {
        if (v == null || v === false) continue;
        if (p.startsWith('--') || p.includes('-')) style.setProperty(p, String(v));
        else /** @type {any} */ (style)[p] = v;
      }
    } else if (key === 'value' && el instanceof HTMLTextAreaElement) {
      el.textContent = String(val);
    } else if (val === true) {
      el.setAttribute(key, '');
    } else {
      el.setAttribute(key, String(val));
    }
  }
}

/**
 * @param {string} tag
 * @param {Attrs | Children} [attrs]
 * @param {Children} [children]
 * @param {string} [ns]
 */
function build(tag, attrs, children, ns) {
  const el = ns ? document.createElementNS(ns, tag) : document.createElement(tag);
  /** @type {Attrs | null} */
  const a = isAttrs(attrs) ? attrs : null;
  if (a) applyAttrs(el, a);
  else children = /** @type {Children} */ (attrs);
  appendChildren(el, children);

  // <select value="x">: mark the matching option, like a server-rendered page would.
  if (el instanceof HTMLSelectElement && a && a.value != null) {
    for (const o of el.options) if (o.value === String(a.value)) o.setAttribute('selected', '');
  }
  return el;
}

/**
 * Create an HTML element (or a fragment when `tag` is an array).
 * @overload
 * @param {Children[]} tag
 * @param {Children} [children]
 * @returns {DocumentFragment}
 */
/**
 * @overload
 * @param {string} tag
 * @param {Attrs | Children} [attrs]
 * @param {Children} [children]
 * @returns {HTMLElement}
 */
/**
 * @param {string | Children[]} tag
 * @param {Attrs | Children} [attrs]
 * @param {Children} [children]
 * @returns {HTMLElement | DocumentFragment}
 */
export function E(tag, attrs, children) {
  if (Array.isArray(tag)) {
    return /** @type {DocumentFragment} */ (appendChildren(document.createDocumentFragment(), [tag, /** @type {Children} */ (attrs)]));
  }
  return /** @type {HTMLElement} */ (build(tag, attrs, children));
}

/**
 * Create an SVG element.
 * @param {string} tag
 * @param {Attrs | Children} [attrs]
 * @param {Children} [children]
 * @returns {SVGElement}
 */
export function S(tag, attrs, children) {
  return /** @type {SVGElement} */ (build(tag, attrs, children, SVG_NS));
}

/**
 * Replace all children of `node`.
 * @param {Element} node
 * @param {Children} children
 */
export function content(node, children) {
  node.replaceChildren();
  appendChildren(node, children);
  return node;
}

/**
 * Flatten render output into a flat list of nodes.
 * @param {Children} children
 * @returns {Node[]}
 */
export function toNodes(children) {
  const frag = appendChildren(document.createDocumentFragment(), children);
  return [...frag.childNodes];
}

/** @param {string} sel @param {ParentNode} [root] */
export const $ = (sel, root = document) => root.querySelector(sel);
/** @param {string} sel @param {ParentNode} [root] */
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
