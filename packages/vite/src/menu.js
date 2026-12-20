// menu.json → tree, page list, redirects and nav markup.
//
// {
//   "status":            { "title": "Status", "order": 10 },
//   "status/overview":   { "title": "Overview", "page": "overview" },
//   "status/x":          { "title": "X" },                 ← group: redirects to first child
//   "status/x/one":      { "title": "One", "page": "one" } ← 3rd level = tabs under the header
// }
//
// Level 1 = top menu (dropdown when it has children), level 2 = dropdown
// items, level 3+ = tab rows above the page, same as luci-theme-bootstrap.

/**
 * @typedef {object} MenuEntry
 * @property {string} title
 * @property {number} [order]
 * @property {string} [page]         Module name in pagesDir (without extension).
 * @property {string} [description]  Shown under the page heading.
 * @property {boolean} [hidden]      Reachable by URL, not listed in the menu.
 */

/**
 * @typedef {object} MenuNode
 * @property {string} name
 * @property {string} path
 * @property {string} title
 * @property {number} order
 * @property {number} index
 * @property {string} [page]
 * @property {string} [description]
 * @property {boolean} [hidden]
 * @property {MenuNode[]} children
 * @property {MenuNode | null} parent
 */

export const escapeHtml = (/** @type {unknown} */ s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c);

/**
 * @param {Record<string, MenuEntry>} spec
 */
export function buildMenu(spec) {
  /** @type {MenuNode} */
  const root = { name: '', path: '', title: '', order: 0, index: 0, children: [], parent: null };
  /** @type {Map<string, MenuNode>} */
  const byPath = new Map([['', root]]);

  const keys = Object.keys(spec).map((k) => k.replace(/^\/+|\/+$/g, ''));
  // Parents first, so "a/b" can be declared before "a".
  keys.sort((a, b) => a.split('/').length - b.split('/').length);

  keys.forEach((path) => {
    const entry = spec[path] ?? spec[`/${path}`] ?? spec[`${path}/`];
    const parentPath = path.includes('/') ? path.slice(0, path.lastIndexOf('/')) : '';
    const parent = byPath.get(parentPath);
    if (!parent) throw new Error(`[7733d3b9-7e7b-4da3-a141-0799e7d13f4e] menu: "${path}" has no parent entry "${parentPath}"`);
    /** @type {MenuNode} */
    const node = {
      name: path.slice(path.lastIndexOf('/') + 1),
      path,
      title: entry.title ?? path,
      order: entry.order ?? 1000,
      index: Object.keys(spec).indexOf(path),
      page: entry.page,
      description: entry.description,
      hidden: entry.hidden,
      children: [],
      parent,
    };
    parent.children.push(node);
    byPath.set(path, node);
  });

  for (const n of byPath.values()) n.children.sort((a, b) => a.order - b.order || a.index - b.index);

  /** @type {MenuNode[]} */
  const pages = [];
  /** @type {Map<string, string>} path → target path */
  const redirects = new Map();

  /** @param {MenuNode} n @returns {MenuNode | null} */
  const firstPage = (n) => {
    if (n.page) return n;
    for (const c of n.children) {
      const p = firstPage(c);
      if (p) return p;
    }
    return null;
  };

  for (const n of byPath.values()) {
    if (n.page) pages.push(n);
    else {
      const target = firstPage(n);
      if (target) redirects.set(n.path, target.path);
    }
  }

  return { root, byPath, pages, redirects, firstPage };
}

/** @typedef {ReturnType<typeof buildMenu>} Menu */

/**
 * @param {Menu} menu
 * @param {MenuNode} n
 * @param {string} base
 */
export function urlOf(menu, n, base) {
  const target = n.page ? n : menu.firstPage(n);
  return target ? `${base}${target.path}/` : '#';
}

/** @param {MenuNode} n */
const visible = (n) => n.children.filter((c) => !c.hidden);

/**
 * Top menu (#topmenu) markup for the page at `current`.
 * @param {Menu} menu
 * @param {MenuNode} current
 * @param {string} base
 */
export function renderTopMenu(menu, current, base) {
  const isIn = (/** @type {MenuNode} */ n) => current.path === n.path || current.path.startsWith(`${n.path}/`);
  return visible(menu.root).map((top) => {
    const kids = visible(top);
    if (!kids.length) {
      return `<li class="${isIn(top) ? 'active' : ''}"><a href="${escapeHtml(urlOf(menu, top, base))}">${escapeHtml(top.title)}</a></li>`;
    }
    const items = kids.map((c) =>
      `<li class="${isIn(c) ? 'active' : ''}"><a href="${escapeHtml(urlOf(menu, c, base))}">${escapeHtml(c.title)}</a></li>`).join('');
    return `<li class="dropdown${isIn(top) ? ' active' : ''}"><a class="menu" href="#">${escapeHtml(top.title)}</a><ul class="dropdown-menu">${items}</ul></li>`;
  }).join('');
}

/**
 * Tab rows (#tabmenu) for level 3 and deeper.
 * @param {Menu} menu
 * @param {MenuNode} current
 * @param {string} base
 */
export function renderTabMenu(menu, current, base) {
  /** @type {MenuNode[]} */
  const chain = [];
  for (let n = /** @type {MenuNode | null} */ (current); n && n.path; n = n.parent) chain.unshift(n);

  const rows = [];
  for (let level = 2; level < chain.length; level++) {
    const parent = chain[level - 1];
    const active = chain[level];
    const lis = visible(parent).map((c) =>
      `<li class="tabmenu-item-${escapeHtml(c.name)}${c === active ? ' active' : ''}"><a href="${escapeHtml(urlOf(menu, c, base))}">${escapeHtml(c.title)}</a></li>`);
    if (lis.length) rows.push(`<ul class="tabs">${lis.join('')}</ul>`);
  }
  return rows.join('');
}
