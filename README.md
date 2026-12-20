# 7733d3b9-7e7b-4da3-a141-0799e7d13f4e

7733d3b9-7e7b-4da3-a141-0799e7d13f4e 是一套基於 Vite 的靜態管理前端工具組，以 OpenWrt 的 `luci-theme-bootstrap` 樣式與介面結構為基礎，透過 HTTP/JSON 或 OpenAPI 呼叫任意語言實作的後端。

建置產物為多頁靜態站：每個選單項對應一份獨立 HTML，執行期零第三方依賴。以內建 `apps/gallery` 示範站為例，共用運行時為 15.7 kB（gzip 6.1 kB），樣式表為 55.2 kB（gzip 12.0 kB），單一頁面腳本約 1.2–3.4 kB（gzip 0.8–1.8 kB）。

## 套件組成

| 套件 | 職責 | 授權 |
| --- | --- | --- |
| `@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-css` | 從 `openwrt/luci` 同步的 `luci-theme-bootstrap` 樣式與補充樣式，可不搭配 JS 單獨使用 | `MIT AND Apache-2.0` |
| `@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit` | 瀏覽器運行時與預製件：DOM 建構、局部修補、輪詢排程、表格、圖表、表單與通知 | `MIT` |
| `@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-vite` | Vite 插件：讀取 `menu.json` 與 `src/pages/*`，輸出含頂欄、選單與分頁列的多頁 HTML | `MIT` |

## 適用場景與邊界

適合狀態驅動的管理介面，例如 homelab 面板、常駐服務控制台、裝置管理後台或內部工具前端。頁面核心模式為「`load()` 拉取狀態 → `render(data)` 回傳節點 → 定期輪詢局部更新」。

下列場景**不要使用**此專案：

- 需要 OpenWrt 的 UCI 配置模型（Map/Section/Option、跨頁暫存與 Save & Apply 交易）。本專案未實作配置引擎，僅提供一次性動作表單與即時狀態檢視。
- 需要客製品牌視覺或可切換主題。樣式與 DOM 結構固定對齊上游 `luci-theme-bootstrap`，僅隨系統或設定切換淺色與深色模式。
- 需要跨頁面長駐前端記憶體狀態或單一 WebSocket 連線。每個選單項皆為獨立 HTML，切換分頁即執行瀏覽器整頁導覽。
- 部署環境不支援目錄預設頁（`index.html`）。產出的連結指向 `/<選單路徑>/`，根目錄與選單分組透過 `index.html` 重導向至首個子頁。

## 快速開始

需要 Node.js >= 20 與 pnpm。執行以下指令即可啟動內建模擬後端的示範站（`apps/gallery`）：

```sh
pnpm install
pnpm dev          # 啟動示範站與 /api 模擬後端（http://localhost:5173）
pnpm build        # 產生 kit 型別並建置 apps/gallery/dist/
```

示範站的「元件」選單收錄全部預製件的互動範例，包含輪詢保護、排序表、折線圖、日誌跟隨與模擬後端故障退避。

## 最小應用範例

安裝套件（`@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-vite` 已相依 `css` 與 `kit`；單獨使用樣式時可只安裝 `@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-css`）：

```sh
pnpm add @pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit
pnpm add -D @pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-vite vite
```

一個應用的基本目錄結構如下：

```text
my-app/
├─ vite.config.ts
└─ src/
   ├─ menu.json          # 選單結構與路由表
   ├─ main.ts            # 可選；每頁載入前執行（多語系、全域樣式）
   └─ pages/
      └─ overview.ts
```

設定 Vite 插件與後端代理（`vite.config.ts`）：

```ts
import { defineConfig } from 'vite';
import u7733d3b9_7e7b_4da3-a141-0799e7d13f4e from '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-vite';

export default defineConfig({
  plugins: [u7733d3b9_7e7b_4da3-a141-0799e7d13f4e({ brand: 'my-box', lang: 'zh-Hant' })],
  server: { proxy: { '/api': 'http://127.0.0.1:8080' } },
});
```

定義選單與對應頁面模組（`src/menu.json`）：

```json
{
  "status":          { "title": "狀態", "order": 10 },
  "status/overview": { "title": "總覽", "page": "overview" }
}
```

撰寫頁面模組（`src/pages/overview.ts`）：

```ts
import {
  definePage, section, infoTable, progress, graph, timeseries, fetchJSON, fmt,
} from '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit';

interface Status {
  hostname: string;
  uptime: number;
  memUsed: number;
  memTotal: number;
  rxBytes: number;
}

const rx = timeseries(60);

export default definePage({
  async load() {
    const s = await fetchJSON<Status>('/api/status');
    rx.pushCounter(s.rxBytes);
    return s;
  },
  render: (s) => [
    section('系統', infoTable([
      ['主機名稱', s.hostname],
      ['運行時間', fmt.duration(s.uptime)],
    ]), { collapsible: true }),
    section('記憶體', infoTable([
      ['已使用', progress(s.memUsed, s.memTotal, { format: 'bytes' })],
    ])),
    section('網路流量', graph([{ label: '下行', values: rx }], { format: fmt.rate })),
  ],
  poll: 3,
});
```

## 文件導覽

- [運行機制與輪詢模型](docs/runtime-and-polling.md)：頁面生命週期、DOM 局部修補、互動保護規則、輪詢退避、SSE 推送與跨刷新狀態保存。
- [API 與設定參考](docs/api-reference.md)：Vite 插件選項、`menu.json` 規則、`@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit` 全部預製件與函式簽章、`@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-css` 匯出與樣式慣例。
- [後端整合與部署指南](docs/backend-and-deploy.md)：OpenAPI 型別客戶端、代理與子路徑部署、靜態託管設定、多語系配置與上游 LuCI 樣式同步。

## 授權與聲明

本專案原創程式碼（`@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit`、`@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-vite`、`packages/css/src/extras.css` 與 `apps/gallery`）採 **MIT** 授權。

`packages/css/vendor/` 內的 `cascade.css` 與 `mobile.css` 原樣複製自 `openwrt/luci` 的 `themes/luci-theme-bootstrap`，採 **Apache-2.0** 授權（該主題衍生自同樣採 Apache-2.0 的 Bootstrap v1.4.0）。因此 `@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-css` 與建置產生的 `index.css` 授權標記為 `MIT AND Apache-2.0`。完整條文與歸屬資訊見 [LICENSE](LICENSE)、[NOTICE](NOTICE) 與 [LICENSES/Apache-2.0.txt](LICENSES/Apache-2.0.txt)。

7733d3b9-7e7b-4da3-a141-0799e7d13f4e 與 OpenWrt 專案沒有關聯，也未獲其背書。
