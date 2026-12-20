// @pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-vite — menu.json + src/pages/*.{js,ts} → a static multi-page site
// with the luci-theme-bootstrap page frame. No framework, one HTML per page.

import { existsSync, readFileSync } from 'node:fs';
import { join, resolve, isAbsolute } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildMenu, renderTopMenu, renderTabMenu, urlOf, escapeHtml } from './menu.js';

const PAGE_PREFIX = '/__7733d3b9-7e7b-4da3-a141-0799e7d13f4e/page/';
const STYLE_URL = '/__7733d3b9-7e7b-4da3-a141-0799e7d13f4e/style.css';
const VIRTUAL = '\u0000' + '7733d3b9-7e7b-4da3-a141-0799e7d13f4e-page:';
const EXTS = ['.ts', '.js', '.mts', '.mjs', '.tsx', '.jsx'];

/** @typedef {import('./menu.js').MenuEntry} MenuEntry */
/** @typedef {import('./menu.js').MenuNode} MenuNode */

/**
 * @typedef {object} U7733d3b9_7e7b_4da3_a141_0799e7d13f4eOptions
 * @property {string | Record<string, MenuEntry>} [menu]  Path to menu.json or the object itself. Default "src/menu.json".
 * @property {string} [brand]       Top-left name. Default "7733d3b9-7e7b-4da3-a141-0799e7d13f4e".
 * @property {string} [pagesDir]    Default "src/pages".
 * @property {string | false} [setup]  Module imported before every page (i18n, global CSS). Default: src/main.{ts,js} if present.
 * @property {string} [lang]        <html lang>. Default "en".
 * @property {'auto' | 'light' | 'dark'} [darkmode]  Default "auto" (follows the OS, like upstream).
 * @property {string | false} [footer]  Footer HTML. false hides the footer.
 * @property {string} [head]        Extra HTML for <head> (favicons, meta…).
 * @property {{ loading?: string, jsRequired?: string }} [strings]  Text that exists before JS runs.
 */

/** @param {string} p */
const fileUrlToPath = (p) => fileURLToPath(p);

/**
 * @param {U7733d3b9_7e7b_4da3_a141_0799e7d13f4eOptions} [options]
 * @returns {import('vite').Plugin}
 */
export default function u7733d3b9_7e7b_4da3_a141_0799e7d13f4e(options = {}) {
  const opts = {
    menu: 'src/menu.json',
    brand: '7733d3b9-7e7b-4da3-a141-0799e7d13f4e',
    pagesDir: 'src/pages',
    lang: 'en',
    darkmode: 'auto',
    footer: 'Powered by 7733d3b9-7e7b-4da3-a141-0799e7d13f4e · theme from <a href="https://github.com/openwrt/luci" target="_blank" rel="noreferrer">LuCI</a>',
    head: '',
    ...options,
    strings: { loading: 'Loading view…', jsRequired: 'JavaScript is required for this interface.', ...options.strings },
  };

  let root = process.cwd();
  let base = '/';
  /** @type {import('./menu.js').Menu} */
  let menu;
  /** @type {string | null} */
  let menuFile = null;
  /** @type {Map<string, string>} html id → menu path */
  const htmlIds = new Map();

  function loadMenu() {
    /** @type {Record<string, MenuEntry>} */
    let spec;
    if (typeof opts.menu === 'string') {
      menuFile = isAbsolute(opts.menu) ? opts.menu : resolve(root, opts.menu);
      if (!existsSync(menuFile)) throw new Error(`[7733d3b9-7e7b-4da3-a141-0799e7d13f4e] menu file not found: ${menuFile}`);
      spec = JSON.parse(readFileSync(menuFile, 'utf8'));
    } else {
      spec = opts.menu;
    }
    menu = buildMenu(spec);
    htmlIds.clear();
    for (const p of menu.pages) htmlIds.set(resolve(root, p.path, 'index.html'), p.path);
    for (const p of menu.pages) pageFile(p); // fail early on a missing module
  }

  /** @param {MenuNode} node */
  function pageFile(node) {
    const dir = resolve(root, opts.pagesDir);
    for (const ext of EXTS) {
      const f = join(dir, `${node.page}${ext}`);
      if (existsSync(f)) return f;
    }
    throw new Error(`[7733d3b9-7e7b-4da3-a141-0799e7d13f4e] menu "${node.path}": page module "${node.page}" not found in ${dir}`);
  }

  function setupFile() {
    if (opts.setup === false) return null;
    if (typeof opts.setup === 'string') return resolve(root, opts.setup);
    for (const ext of EXTS) {
      const f = resolve(root, `src/main${ext}`);
      if (existsSync(f)) return f;
    }
    return null;
  }

  /** @param {MenuNode} node */
  function pageHtml(node) {
    const dark = opts.darkmode === 'auto' ? '' : ` data-darkmode="${opts.darkmode === 'dark'}"`;
    const autoDark = opts.darkmode !== 'auto' ? '' : `
    <script>
      (function () {
        var mq = window.matchMedia('(prefers-color-scheme: dark)'), r = document.documentElement;
        var set = function (m) { r.setAttribute('data-darkmode', m.matches); };
        mq.addEventListener('change', set); set(mq);
      })();
    </script>`;

    return `<!DOCTYPE html>
<html lang="${escapeHtml(opts.lang)}"${dark}>
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="darkreader-lock">
    <title>${escapeHtml(node.title)} | ${escapeHtml(opts.brand)}</title>${autoDark}
    <link rel="stylesheet" href="${STYLE_URL}">
    ${/rel=["']?icon/.test(opts.head) ? '' : '<link rel="icon" href="data:,">'}
    ${opts.head}
  </head>
  <body class="lang_${escapeHtml(opts.lang)}" data-page="${escapeHtml(node.path.replace(/\//g, '-'))}">
    <header>
      <a class="brand" href="${escapeHtml(base)}">${escapeHtml(opts.brand)}</a>
      <ul class="nav" id="topmenu">${renderTopMenu(menu, node, base)}</ul>
      <div id="indicators" class="pull-right"></div>
    </header>
    <div id="maincontent" class="container">
      <noscript><div class="alert-message warning"><p>${escapeHtml(opts.strings.jsRequired)}</p></div></noscript>
      <div id="tabmenu">${renderTabMenu(menu, node, base)}</div>
      <div id="view">
        <h2 name="content" id="u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-title">${escapeHtml(node.title)}</h2>
        ${node.description ? `<div class="cbi-map-descr">${escapeHtml(node.description)}</div>` : ''}
        <div id="u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-body"><div class="spinning">${escapeHtml(opts.strings.loading)}</div></div>
      </div>
    </div>
    ${opts.footer === false ? '' : `<footer><span>${opts.footer}</span></footer>`}
    <script type="module" src="${PAGE_PREFIX}${node.path}.js"></script>
  </body>
</html>
`;
  }

  /** @param {string} target */
  const redirectHtml = (target) => `<!DOCTYPE html>
<meta charset="utf-8">
<meta http-equiv="refresh" content="0; url=${escapeHtml(target)}">
<script>location.replace(${JSON.stringify(target)} + location.search)</script>
<a href="${escapeHtml(target)}">${escapeHtml(target)}</a>
`;

  const home = () => {
    const first = menu.firstPage(menu.root);
    return first ? `${base}${first.path}/` : null;
  };

  /**
   * @param {import('vite').Rollup.PluginContext} ctx
   * @param {string} spec
   */
  async function resolveFromRoot(ctx, spec) {
    const r = await ctx.resolve(spec, join(root, 'index.html'), { skipSelf: true });
    if (r) return r.id;
    return fileUrlToPath(import.meta.resolve(spec));
  }

  return {
    name: '7733d3b9-7e7b-4da3-a141-0799e7d13f4e',

    config(userConfig) {
      root = userConfig.root ? resolve(userConfig.root) : process.cwd();
      loadMenu();
      /** @type {Record<string, string>} */
      const input = {};
      for (const [id, path] of htmlIds) input[path.replace(/\//g, '-')] = id;
      return { appType: 'mpa', build: { rollupOptions: { input } } };
    },

    configResolved(config) {
      root = config.root;
      base = config.base.endsWith('/') ? config.base : `${config.base}/`;
      if (!base.startsWith('/')) throw new Error('[7733d3b9-7e7b-4da3-a141-0799e7d13f4e] `base` must be an absolute path such as "/" or "/admin/"');
    },

    async resolveId(id) {
      if (htmlIds.has(id)) return id;
      // Dev requests carry queries (?direct for <link> CSS, ?t= on HMR); keep them.
      const [bare, query] = id.split('?', 2);
      if (bare.startsWith(PAGE_PREFIX)) return VIRTUAL + bare.slice(PAGE_PREFIX.length).replace(/\.js$/, '');
      if (bare === STYLE_URL) return (await resolveFromRoot(this, '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-css')) + (query ? `?${query}` : '');
      return null;
    },

    async load(id) {
      const path = htmlIds.get(id);
      if (path != null) return pageHtml(/** @type {MenuNode} */ (menu.byPath.get(path)));

      if (id.startsWith(VIRTUAL)) {
        const node = menu.byPath.get(id.slice(VIRTUAL.length));
        if (!node?.page) throw new Error(`[7733d3b9-7e7b-4da3-a141-0799e7d13f4e] unknown page ${id.slice(VIRTUAL.length)}`);
        const kit = await resolveFromRoot(this, '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit');
        const setup = setupFile();
        return [
          setup ? `import ${JSON.stringify(setup)};` : '',
          `import { mount } from ${JSON.stringify(kit)};`,
          `import page from ${JSON.stringify(pageFile(node))};`,
          `mount(page, ${JSON.stringify({ path: node.path, title: node.title })});`,
        ].join('\n');
      }
      return null;
    },

    configureServer(server) {
      if (menuFile) {
        server.watcher.add(menuFile);
        server.watcher.on('change', (f) => {
          if (resolve(f) !== menuFile) return;
          try {
            loadMenu();
            server.ws.send({ type: 'full-reload' });
          } catch (e) {
            server.config.logger.error(String(e));
          }
        });
      }

      // Registered directly (not returned), so it runs before Vite's own HTML handling.
      server.middlewares.use(async (req, res, next) => {
        try {
          const url = new URL(req.url ?? '/', 'http://localhost');
          const pathname = decodeURIComponent(url.pathname);
          if (!pathname.startsWith(base) && `${pathname}/` !== base) return next();

          const rel = pathname.slice(base.length).replace(/\/(index\.html)?$/, '').replace(/^\//, '');
          const node = menu.byPath.get(rel);

          if (node?.page) {
            if (!pathname.endsWith('/') && !pathname.endsWith('.html')) {
              res.writeHead(302, { Location: `${pathname}/${url.search}` });
              return res.end();
            }
            const html = await server.transformIndexHtml(`${base}${rel}/index.html`, pageHtml(node), req.originalUrl);
            res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-cache' });
            return res.end(html);
          }

          const target = rel === '' ? home() : menu.redirects.has(rel) ? `${base}${menu.redirects.get(rel)}/` : null;
          if (target) {
            res.writeHead(302, { Location: target + url.search });
            return res.end();
          }
        } catch (e) {
          return next(e);
        }
        next();
      });
    },

    generateBundle() {
      // Static redirects for "/" and menu groups, so every menu URL resolves.
      const emitted = new Set();
      const emit = (/** @type {string} */ rel, /** @type {string | null} */ target) => {
        if (!target || emitted.has(rel)) return;
        emitted.add(rel);
        this.emitFile({ type: 'asset', fileName: rel ? `${rel}/index.html` : 'index.html', source: redirectHtml(target) });
      };
      emit('', home());
      for (const [from, to] of menu.redirects) if (from) emit(from, `${base}${to}/`);
    },
  };
}

export { buildMenu } from './menu.js';
