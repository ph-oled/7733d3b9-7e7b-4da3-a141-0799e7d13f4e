# 後端整合與部署指南

本文件說明如何將 7733d3b9-7e7b-4da3-a141-0799e7d13f4e 前端連接至任意後端服務、配置多語系、嵌入靜態建置產物，以及從上游 `openwrt/luci` 同步樣式表。

## 連接後端

前置條件：後端提供 JSON HTTP API，且前端在開發時透過 Vite 代理或在部署時由同一來源提供 API。

### 方式一：OpenAPI 型別客戶端

`apps/gallery` 採用 `openapi-typescript` 與 `openapi-fetch` 的工作流，適用於 Go（huma）、Rust（utoipa）、Python（FastAPI）等可輸出 OpenAPI 規格的後端，或手寫 `openapi.yaml`。

1. 從 OpenAPI 規格產生型別定義：

```sh
pnpm openapi-typescript openapi.yaml -o src/api/schema.d.ts
```

（在示範應用中可執行 `pnpm --filter @pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-gallery gen:api`。）

2. 建立客戶端與 `must()` 包裝函式（`src/api/index.ts`），將 `{ data, error }` 轉為「回傳資料或拋出例外」，以配合 `definePage().load` 與 `button()` 的錯誤處理：

```ts
import createClient from 'openapi-fetch';
import type { paths } from './schema';

export const api = createClient<paths>({ baseUrl: '/api' });

export async function must<T>(
  req: Promise<{ data?: T; error?: unknown; response: Response }>,
): Promise<T> {
  const { data, error, response } = await req;
  if (error !== undefined || !response.ok) {
    const msg = (error as { error?: string } | undefined)?.error ?? `${response.status} ${response.statusText}`;
    throw new Error(msg);
  }
  return data as T;
}
```

### 方式二：使用內建 `fetchJSON()`

不需要程式碼產生步驟時，可使用 `@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit` 內建的 `fetchJSON()`：

```ts
import { fetchJSON } from '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit';

const status = await fetchJSON<Status>('/api/status');
await fetchJSON('/api/services/caddy/restart', { method: 'POST', json: { force: false } });
```

回應狀態碼非 2xx 時，`fetchJSON()` 會嘗試從回應 JSON 讀取 `error`、`message` 或 `detail` 欄位（相容 FastAPI 預設格式）並拋出 `HttpError`。

## 本地開發代理與子路徑部署

在 `vite.config.ts` 中設定代理，開發期間瀏覽器向 `/api` 發送的請求會轉發至本地後端：

```ts
import { defineConfig } from 'vite';
import u7733d3b9_7e7b_4da3-a141-0799e7d13f4e from '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-vite';

export default defineConfig({
  base: '/admin/', // 必須以 "/" 開頭；所有產生的選單與重導向連結皆會帶上此前綴
  plugins: [u7733d3b9_7e7b_4da3-a141-0799e7d13f4e({ brand: 'my-box' })],
  server: {
    proxy: { '/api': 'http://127.0.0.1:8080' },
  },
});
```

## 生產環境靜態託管

`vite build` 產出的 `dist/` 結構如下：

```text
dist/
├─ index.html                     # 重導向至第一個頁面
├─ status/
│  ├─ index.html                  # 分組重導向至 status/overview/
│  └─ overview/
│     └─ index.html               # 頁面 HTML
└─ assets/                        # 帶雜湊的 JS 與 CSS
```

**靜態檔案伺服器必須支援目錄的 `index.html`**，不要設定 SPA 式的「所有未知路徑回退至根目錄 `/index.html`」規則（否則子頁與 404 會被錯誤重導向）。

### Go（`embed.FS`）

```go
//go:embed dist/*
var uiFS embed.FS

sub, _ := fs.Sub(uiFS, "dist")
mux.Handle("/", http.FileServer(http.FS(sub)))
mux.Handle("/api/", apiHandler)
```

`http.FileServer` 原生會將 `/status/overview` 轉址為 `/status/overview/` 並提供目錄內的 `index.html`。

### FastAPI

將 `StaticFiles` 掛載在所有 `/api` 路由之後並開啟 `html=True`：

```python
from fastapi.staticfiles import StaticFiles

app.mount("/", StaticFiles(directory="dist", html=True), name="ui")
```

### Nginx

```nginx
location /api/ {
    proxy_pass http://127.0.0.1:8080;
}

location / {
    root /var/www/my-box;
    index index.html;
    try_files $uri $uri/ =404;
}
```

若使用 `base: '/admin/'`，將上方 `location /` 改為 `location /admin/` 並搭配 `alias` 指向 `dist/` 目錄即可。

## 多語系設定

語系文字分為兩個時機：JS 執行前的靜態 HTML 文字由 Vite 插件設定，JS 執行後的運行時字串由 `configure()` 設定。

1. 在 `vite.config.ts` 設定 `<html lang>` 與預載文字：

```ts
u7733d3b9_7e7b_4da3-a141-0799e7d13f4e({
  brand: 'my-box',
  lang: 'zh-Hant',
  strings: {
    loading: '正在載入…',
    jsRequired: '此介面需要啟用 JavaScript。',
  },
})
```

2. 在 `src/main.ts` 載入翻譯表（可使用內建 `zh-Hant` 或自訂 `Record<string, string>`，鍵值清單見 [API 與設定參考](api-reference.md#多語系)）：

```ts
import { configure } from '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit';
import zhHant from '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit/messages/zh-Hant';

configure({ messages: zhHant });
```

## 同步上游 LuCI 樣式

`packages/css/vendor/` 內的 `cascade.css` 與 `mobile.css` 不可手動修改，一律從 `openwrt/luci` 的 `themes/luci-theme-bootstrap` 同步；`packages/css/index.css` 由同步腳本自動產生。

從專案根目錄執行：

```sh
pnpm upstream:sync
```

此指令會以 sparse checkout 將 `openwrt/luci` 的 bootstrap 主題拉取至 `./upstream/luci`，複製至 `packages/css/vendor/`，更新 `packages/css/vendor/UPSTREAM.json`（記錄來源 commit 與日期），並重新產生 `packages/css/index.css`。

其他同步選項：

- 指定上游分支、標籤或 commit：`node scripts/fetch-upstream.mjs --ref <ref> && pnpm --filter @pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-css sync`
- 使用本機既有的 `luci` 倉庫：`pnpm --filter @pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-css sync /path/to/luci`

同步完成後，請在淺色與深色模式下分別於 `pnpm dev` 與 `pnpm build && pnpm preview` 中檢查 `apps/gallery`，確認 `packages/css/src/extras.css` 與上游樣式沒有衝突。
