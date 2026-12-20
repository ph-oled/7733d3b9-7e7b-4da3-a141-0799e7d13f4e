import type { Plugin } from 'vite';

export interface MenuEntry {
  title: string;
  /** Sort key among siblings (lower first). */
  order?: number;
  /** Module name in pagesDir, without extension. Entries without `page` are groups. */
  page?: string;
  /** Shown under the page heading. */
  description?: string;
  /** Reachable by URL but not listed in the menu. */
  hidden?: boolean;
}

export interface U7733d3b9_7e7b_4da3_a141_0799e7d13f4eOptions {
  /** Path to menu.json, or the menu object. Default "src/menu.json". */
  menu?: string | Record<string, MenuEntry>;
  /** Top-left name. Default "7733d3b9-7e7b-4da3-a141-0799e7d13f4e". */
  brand?: string;
  /** Default "src/pages". */
  pagesDir?: string;
  /** Module imported before every page (i18n, global CSS). Default: src/main.{ts,js} if present. */
  setup?: string | false;
  /** <html lang>. Default "en". */
  lang?: string;
  /** Default "auto" (follows the OS, like upstream). */
  darkmode?: 'auto' | 'light' | 'dark';
  /** Footer HTML; false hides it. */
  footer?: string | false;
  /** Extra HTML for <head>. */
  head?: string;
  /** Text that exists before JS runs. */
  strings?: { loading?: string; jsRequired?: string };
}

export default function u7733d3b9_7e7b_4da3_a141_0799e7d13f4e(options?: U7733d3b9_7e7b_4da3_a141_0799e7d13f4eOptions): Plugin;
export function buildMenu(spec: Record<string, MenuEntry>): unknown;
