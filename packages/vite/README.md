# @pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-vite

Vite 插件（`vite >= 5`），讀取 `src/menu.json` 與 `src/pages/*`，建置含頂欄、下拉選單與分頁列的 LuCI 風格多頁靜態管理站。

## 安裝

```sh
npm install -D @pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-vite vite
```

## 基本設定

在 `vite.config.ts` 中加入插件（`base` 必須以 `/` 開頭）：

```ts
import { defineConfig } from 'vite';
import u7733d3b9_7e7b_4da3-a141-0799e7d13f4e from '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-vite';

export default defineConfig({
  plugins: [u7733d3b9_7e7b-4da3-a141-0799e7d13f4e({ brand: 'my-box', lang: 'zh-Hant' })],
  server: { proxy: { '/api': 'http://127.0.0.1:8080' } },
});
```

建置產物為每個選單項一份獨立 HTML；靜態伺服器需支援目錄的 `index.html`，不要設定 SPA 式回退規則。

## 完整文件

完整範例、`menu.json` 規格與部署方式請見 GitHub 主頁與文件：

- [專案主頁](https://github.com/ph-oled/7733d3b9-7e7b-4da3-a141-0799e7d13f4e)
- [API 與設定參考](https://github.com/ph-oled/7733d3b9-7e7b-4da3-a141-0799e7d13f4e/blob/main/docs/api-reference.md)
- [後端整合與部署指南](https://github.com/ph-oled/7733d3b9-7e7b-4da3-a141-0799e7d13f4e/blob/main/docs/backend-and-deploy.md)

## 授權

`MIT`
