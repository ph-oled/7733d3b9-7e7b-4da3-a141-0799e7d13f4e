# Instructions for coding agents

7733d3b9-7e7b-4da3-a141-0799e7d13f4e = the luci-theme-bootstrap look + LuCI's page/prefab conventions,
for state-driven web UIs built as static sites with Vite. No OpenWrt, no UCI,
no config engine. Read README.md for the user-facing picture.

## Layout

```
packages/css/    upstream stylesheet (vendor/, Apache-2.0) + src/extras.css → index.css
packages/kit/    runtime: E(), patcher, poll, definePage, prefabs (plain JS + JSDoc)
packages/vite/   plugin: menu.json + src/pages/* → one HTML per page
apps/gallery/    demo app + mock backend (openapi.yaml)
scripts/         fetch-upstream.mjs
```

## Commands

```
pnpm install            also generates packages/kit/types and packages/css/index.css
pnpm dev                gallery dev server (mock backend at /api)
pnpm build              kit types + gallery production build
pnpm typecheck          tsc over kit (checkJs) and gallery
pnpm upstream:sync      fetch openwrt/luci and re-vendor the CSS
pnpm --filter @pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-gallery gen:api   regenerate src/api/schema.d.ts after editing openapi.yaml
```

Before saying a change works: `pnpm typecheck` and `pnpm build` must pass.
For visual or interaction changes, check the gallery under both `pnpm dev` and
the production build/preview, in light and dark mode. If you could not run
something, say so; never claim a check that did not run.

## Rules

**CSS**
- Never edit `packages/css/vendor/*` or `packages/css/index.css` by hand. Vendor
  files change only through `pnpm upstream:sync`; index.css is generated.
- Additions go in `packages/css/src/extras.css`, use only upstream variables
  (`--primary-color-high`, `--text-color-medium`, …) so dark mode keeps
  working, and are prefixed `u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-` unless they extend an upstream class
  (e.g. `.label.danger`).

**Markup**
- Prefabs must emit the same DOM LuCI emits, so the upstream stylesheet applies
  unchanged. Before adding or changing one, find how LuCI renders it
  (`git -C upstream/luci sparse-checkout add modules/luci-base/htdocs modules/luci-mod-status/htdocs`,
  then read `ui.js` / the status views). Reuse upstream class names; do not invent
  parallel ones.
- Do not copy LuCI JavaScript into this repo. Reimplement. Only the vendor CSS
  is Apache-2.0; everything else is MIT and must stay that way (see NOTICE).

**Runtime model** (packages/kit)
- `load()` fetches and may update module-level buffers (e.g. `Timeseries`);
  `render(data)` is pure. Pages never mutate `#u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-body` directly.
- UI state that must survive a re-render (tab, sort, collapsed, filters) lives
  in `state.js` (`getState`/`setState`), and the widget calls `relayout()` /
  `rerender()`. If state lived only in the DOM, the next poll would undo it.
- The patcher compares with `isEqualNode`, so `E()` writes form state as
  attributes (`value`, `checked`, `selected`). Keep it that way.
- Anything the user is interacting with must be protected from replacement
  (see `isProtected` in patch.js: focus, selection, `[data-u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-busy]`, dirty
  form controls, open dropdowns). New interactive prefabs either fit those
  rules or extend them, and are checked manually in the gallery.
- Scroll regions opt in with `data-u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-scroll` (`"bottom"` = follow tail).
- The kit has zero runtime dependencies and stays small. User-visible kit
  strings go through `t()`; add the key to `i18n.js` defaults and
  `messages/zh-Hant.js`.
- Public API changes: update JSDoc types, README, and a gallery demo page.

**Vite plugin**
- Test changes in both `pnpm dev` and `pnpm build`/preview; dev requests carry
  query strings (`?direct`, `?t=`) that build does not.
- `base` must be an absolute path; generated links include it.

**Gallery**
- Every prefab has a demo under `apps/gallery/src/pages/kit-*.ts`; behaviour
  (polling, protection, actions) is checked manually in the gallery.
- The mock backend implements `apps/gallery/openapi.yaml`; keep them in sync.

## Git

- Never push, publish to npm, or open a pull request unless the human approved
  that specific step.
- Follow Google Small CL practices: keep each commit small, self-contained, and
  focused on one logical change (separate refactors from behavior changes).
- Commit messages follow Google CL description style:
  - First line: short, imperative summary of what is being done (<= 72 chars,
    no trailing period), self-contained in `git log --oneline`, e.g.
    `Keep table sort state across rerenders`.
  - Body (after a blank line, wrapped at 72 chars): explain why the change is
    needed, key context or trade-offs, and anything intentionally deferred to
    follow-up commits. Omit only for trivial, self-explanatory changes.
