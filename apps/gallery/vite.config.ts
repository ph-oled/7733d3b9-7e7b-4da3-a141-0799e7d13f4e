import { defineConfig } from 'vite';
import u7733d3b9_7e7b_4da3_a141_0799e7d13f4e from '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-vite';
import { mockBackend } from './mock/backend.ts';

export default defineConfig({
  plugins: [
    u7733d3b9_7e7b_4da3_a141_0799e7d13f4e({
      brand: 'homelab-01',
      menu: 'src/menu.json',
      lang: 'zh-Hant',
      strings: { loading: '正在載入…', jsRequired: '此介面需要啟用 JavaScript。' },
    }),
    // Pretend backend at /api. With a real backend, remove this and use:
    //   server: { proxy: { '/api': 'http://127.0.0.1:8080' } }
    mockBackend('/api'),
  ],
});
