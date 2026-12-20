#!/usr/bin/env node
// Sparse-clone (or update) openwrt/luci into ./upstream/luci.
// Only the bootstrap theme is checked out; that is all 7733d3b9-7e7b-4da3-a141-0799e7d13f4e syncs.
//
//   node scripts/fetch-upstream.mjs            # track master
//   node scripts/fetch-upstream.mjs --ref <sha|branch|tag>

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dest = join(root, 'upstream', 'luci');
const repo = 'https://github.com/openwrt/luci.git';
const refIdx = process.argv.indexOf('--ref');
const ref = refIdx > 0 ? process.argv[refIdx + 1] : 'master';
const paths = ['themes/luci-theme-bootstrap'];

const git = (args, cwd = dest) =>
  execFileSync('git', args, { cwd, stdio: ['ignore', 'pipe', 'inherit'] }).toString().trim();

if (!existsSync(join(dest, '.git'))) {
  mkdirSync(dirname(dest), { recursive: true });
  console.log(`cloning ${repo} …`);
  git(['clone', '--filter=blob:none', '--no-checkout', '--depth', '1', '--branch', 'master', repo, dest], root);
  git(['sparse-checkout', 'set', ...paths]);
}

git(['fetch', '--depth', '1', 'origin', ref]);
git(['checkout', '--detach', 'FETCH_HEAD']);

console.log(`upstream/luci @ ${git(['log', '-1', '--format=%H %cs'])}`);
