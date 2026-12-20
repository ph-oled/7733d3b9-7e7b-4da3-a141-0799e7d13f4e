# API 與設定參考

本文件列出 `@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-vite`、`@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit` 與 `@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-css` 的完整設定項與公開匯出。

## `@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-vite`

預設匯出為 Vite 插件函式 `u7733d3b9_7e7b_4da3-a141-0799e7d13f4e(options?)`（peerDependency：`vite >= 5`），另具名匯出 `buildMenu(spec)`。

插件會自動將 Vite 設為 `appType: 'mpa'` 並依選單設定 `build.rollupOptions.input`。**Vite 設定中的 `base` 必須為 `/` 開頭的絕對路徑**（例如 `'/'` 或 `'/admin/'`），否則初始化時會拋錯。

### 插件選項

| 選項 | 型別 | 預設值 | 行為 |
| --- | --- | --- | --- |
| `menu` | `string \| Record<string, MenuEntry>` | `'src/menu.json'` | 選單設定檔路徑或選單物件；開發模式會監聽 JSON 檔案變更並觸發重載 |
| `brand` | `string` | `'7733d3b9-7e7b-4da3-a141-0799e7d13f4e'` | 頂欄左上角名稱與 `<title>` 後綴 |
| `pagesDir` | `string` | `'src/pages'` | 頁面模組所在目錄 |
| `setup` | `string \| false` | 自動偵測 `src/main.{ts,js,...}` | 在每頁載入前先匯入的模組；設為 `false` 停用 |
| `lang` | `string` | `'en'` | 寫入 `<html lang>` 與 `<body class="lang_...">` |
| `darkmode` | `'auto' \| 'light' \| 'dark'` | `'auto'` | `'auto'` 會注入監聽 `prefers-color-scheme: dark` 的內嵌腳本並同步 `data-darkmode` |
| `footer` | `string \| false` | 內建頁尾 HTML | 頁尾 HTML 字串；設為 `false` 隱藏頁尾 |
| `head` | `string` | `''` | 附加至 `<head>` 的原始 HTML（例如 favicon、meta）；若未含 `rel="icon"`，會自動補上空白 `data:,` icon |
| `strings` | `{ loading?: string; jsRequired?: string }` | `'Loading view…'` / `'JavaScript is required for this interface.'` | JS 執行前即存在於 HTML 內的文字 |

### `menu.json` 規格

鍵名是斜線分隔的路徑（不含開頭或結尾斜線），值為 `MenuEntry` 物件：

| 欄位 | 型別 | 必填 | 行為 |
| --- | --- | --- | --- |
| `title` | `string` | 是 | 選單項目、分頁標籤與頁面 `<h2>` 預設標題 |
| `order` | `number` | 否 | 同層排序權重（預設 `1000`，數字小者在前；相同時依宣告順序） |
| `page` | `string` | 否 | 對應 `pagesDir` 內的模組名（不含副檔名，依序尋找 `.ts`、`.js`、`.mts`、`.mjs`、`.tsx`、`.jsx`）。省略時為分組節點 |
| `description` | `string` | 否 | 顯示在頁面 `<h2>` 下方的 `.cbi-map-descr` 說明文字 |
| `hidden` | `boolean` | 否 | 設為 `true` 時可透過網址存取，但不出現在選單與分頁列 |

層級與路由規則：

- 第 1 層（如 `status`）渲染於頂欄 `#topmenu`；有可見子節點時為下拉選單，無子節點時為單一連結。
- 第 2 層（如 `status/overview`）渲染於下拉清單內。
- 第 3 層起（如 `kit/gallery/buttons`）渲染於頁面上方的 `#tabmenu` 分頁列。
- 每個子節點的父路徑必須在 `menu.json` 中宣告（宣告順序不限），否則建置時報錯。
- 未設 `page` 的分組節點與網站根路徑 `/`，在開發模式會回應 `302` 重導向，在建置產物中輸出跳轉用 `index.html`，導向其底下第一個有 `page` 的子孫節點。

## `@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit`

### 頁面與輪詢

| 函式 / 物件 | 簽章 | 行為 |
| --- | --- | --- |
| `definePage` | `definePage<T>({ title?, load?, render, poll? })` | 定義頁面模組並提供從 `load()` 到 `render()` 的型別推導 |
| `mount` | `mount(def, ctx?)` | 將頁面掛載至 `#u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-body`（由 Vite 插件呼叫，一般不需手動呼叫） |
| `refresh` | `refresh(): Promise<void>` | 立即重新執行 `load()` 並更新畫面 |
| `rerender` | `rerender(): void` | 使用上一次 `load()` 的資料重新執行 `render()` |
| `poll.add` | `poll.add(fn, seconds, { immediate? })` | 註冊背景輪詢任務（間隔下限 0.5 秒），回傳 `{ run, remove, failures, lastError }` |
| `poll.start` / `poll.stop` | `poll.start(): Promise<void>` / `poll.stop(): void` | 恢復（並立即執行一次）或暫停全域自動刷新 |
| `poll.active` | `poll.active(): boolean` | 回傳目前是否啟用自動刷新 |
| `poll.refreshAll` | `poll.refreshAll(): Promise<void>` | 立即執行所有已註冊的輪詢任務 |

### DOM 建構

| 函式 | 簽章 | 行為 |
| --- | --- | --- |
| `E` | `E(tag, attrs?, children?)` / `E(children[], extra?)` | 建立 HTML 元素或 `DocumentFragment`。屬性值為函式時呼叫 `addEventListener`；`false`/`null`/`undefined` 略過；`true` 寫入空屬性；`class` 接受字串或陣列；`style` 接受字串或物件（支援 CSS 變數） |
| `S` | `S(tag, attrs?, children?)` | 在 SVG 命名空間下建立元素，屬性規則同 `E()` |
| `content` | `content(node, children)` | 清空 `node` 子節點並填入 `children`，回傳 `node` |
| `toNodes` | `toNodes(children): Node[]` | 將巢狀 `Children` 展平為 `Node[]` |
| `appendChildren` | `appendChildren(parent, children)` | 將 `children` 附加至 `parent` |
| `$` / `$$` | `$(sel, root?)` / `$$(sel, root?)` | `querySelector` 與轉成陣列的 `querySelectorAll` |

### 版面與結構預製件

| 函式 | 簽章 | 產生的結構與行為 |
| --- | --- | --- |
| `section` | `section(title, children, { description?, collapsible?, id? })` | `.cbi-section` + `h3`。`title` 可為 `null` 省略標題；`collapsible: true` 在標題右側加入隱藏／顯示標籤並存於 `localStorage` |
| `infoTable` | `infoTable(rows)` | 兩欄鍵值表 `table.table`（左欄寬 33%）；`rows` 可為 `[label, value][]` 或純物件，`null`/`undefined` 顯示為 `-` |
| `field` | `field(label, control, { description?, id? })` | `.cbi-value` 表單列（左側 `<label class="cbi-value-title">`，右側控制項與可選 `.cbi-value-description`） |
| `tabs` | `tabs(id, panes)` | 頁內 `ul.cbi-tabmenu`。每個 pane 為 `{ id, title, content }`；`content` 為函式時僅在啟用該分頁時呼叫。選中分頁存於 `sessionStorage` |
| `pageActions` | `pageActions(...children)` | `.cbi-page-actions` 頁底右側操作列 |
| `toolbar` / `spacer` | `toolbar(...children)` / `spacer()` | 表格或日誌上方的水平工具列與彈性間距 |
| `spinner` | `spinner(text?)` | `<em class="spinning">`，預設文字為 `t('Loading view…')` |
| `relayout` | `relayout(el, rebuild)` | 供自訂元件在 UI 狀態變更時呼叫：位於主頁內呼叫 `rerender()`，否則（如彈窗內）替換元件本身 |

### 控制項與表單

| 函式 | 簽章 | 行為 |
| --- | --- | --- |
| `button` | `button(label, onClick?, opts?)` | `.btn.cbi-button.cbi-button-<kind>`。`kind` 可選 `'positive' \| 'negative' \| 'action' \| 'neutral' \| 'apply' \| 'save' \| 'reset' \| 'remove' \| 'add' \| 'edit' \| 'reload' \| 'link'`（預設 `'neutral'`）；另有 `important`、`refresh`（預設 `true`）、`title`、`disabled`、`type`（預設 `'button'`）。執行非同步 `onClick` 期間自動標記保護、轉圈並停用；拋錯時彈出 8 秒錯誤通知；成功後依 `refresh` 重新載入頁面 |
| `badge` | `badge(text, kind?, { title? })` | `<span class="label ...">`。`kind` 可選 `'important' \| 'notice' \| 'success' \| 'warning' \| 'danger'`，省略為灰色 |
| `progress` | `progress(value, max, { format? })` | `.cbi-progressbar`。`format` 可為 `'plain'`（預設）、`'bytes'`、`'percent'` 或 `(value, max, pct) => string`。`value == null` 或 `!max` 時渲染 `-` |
| `textInput` | `textInput(name, value?, attrs?)` | `<input class="cbi-input-text" type="text">`，自動填入 `name` 與 `id` |
| `select` | `select(name, options, value?, attrs?)` | `<select class="cbi-input-select">`。`options` 元素可為字串或 `[value, label]`；符合 `value` 的 `<option>` 會寫上 `selected` 屬性 |
| `checkbox` | `checkbox(name, checked?, label?)` | 包在 `<label>` 內的核取方塊（`value="1"`） |
| `readForm` | `readForm(root): Record<string, string \| boolean>` | 收集容器內所有具 `name` 的 `input`/`select`/`textarea` 值；`checkbox` 轉為布林值，`radio` 僅收集已勾選項 |

### 資料表

| 函式 | 簽章 | 行為 |
| --- | --- | --- |
| `dataTable` | `dataTable(columns, rows, opts?)` | 產出含排序表頭、斑馬紋、空資料列與手機版 `data-title` 的 `table.table`。欄位可為字串／節點或 `{ title, class?, sortable?, actions? }`；`opts` 支援 `id`、`empty`、`sortable`（預設 `true`）、`defaultSort: [colIndex, desc]`。點擊表頭依序切換升冪、降冪、取消，排序狀態存於 `sessionStorage` |
| `cell` | `cell(raw, display)` | 為資料表儲存格指定獨立排序鍵 `raw`（數值或字串）與顯示內容 `display`（例如按位元組數排序、顯示 `fmt.bytes()`） |

### 彈窗、通知與頂欄指示燈

| 函式 | 簽章 | 行為 |
| --- | --- | --- |
| `modal` | `modal(title, children, { onClose?, className? })` | 開啟或替換全頁彈窗（`#modal_overlay > .modal`），按 `Escape` 關閉；自動將焦點移至第一個表單欄位。回傳 `{ el, close }` |
| `closeModal` | `closeModal(): void` | 關閉目前開啟的彈窗 |
| `confirm` | `confirm(title, message, { ok?, cancel?, danger? })` | 確認對話框，回傳 `Promise<boolean>`（取消或按 `Escape` 解析為 `false`） |
| `notify` | `notify(children, { title?, kind?, timeout? })` | 在 `#maincontent` 頂部插入可手動關閉的 `.alert-message` 通知。`kind` 可選 `'warning' \| 'error' \| 'success' \| 'info' \| 'notice'`；`timeout` 為自動消失毫秒數。回傳 `{ el, dismiss }` |
| `indicator` | `indicator(id, label, { style?, onClick?, title? })` | 在頂欄 `#indicators` 建立或更新指示標籤（依 `id` 字典序排列）。`style` 可選 `'active'`（預設）、`'inactive'`、`'error'` |
| `hideIndicator` | `hideIndicator(id)` | 移除指定 `id` 的頂欄指示標籤 |

### 即時折線圖與時間序列

| 函式 / 類別 | 簽章 | 行為 |
| --- | --- | --- |
| `timeseries` / `Timeseries` | `timeseries(size = 60)` | 建立固定長度的滾動數值緩衝區。方法：`push(v)`、`pushCounter(total, at?)`（將遞增計數器換算為每秒速率，自動忽略計數器歸零）；屬性：`values`、`last`、`peak`、`avg` |
| `graph` | `graph(series, opts?)` | 渲染 SVG 折線圖與圖例。`series` 元素為 `{ label, values: number[] \| Timeseries, color?: 1 \| 2 \| 3 \| 4 }`（1 藍、2 綠、3 黃、4 紅）；`opts` 支援 `height`（預設 `160`）、`points`（預設 `60`）、`max`（預設自動向上取整）、`format`（預設保留一位小數）、`legend`（預設 `true`，顯示最新、平均與峰值） |

### 日誌、網路與推送

| 函式 / 類別 | 簽章 | 行為 |
| --- | --- | --- |
| `logView` | `logView(lines, { rows?, follow? })` | 唯讀等寬日誌框（預設 `rows: 20`、`follow: true`）。`lines` 接受字串或字串陣列 |
| `fetchJSON` | `fetchJSON<T>(url, init?)` | 封裝 `fetch()`，支援 `init.json` 自動序列化與設定標頭；非 2xx 回應會讀取回應 JSON 中的 `error`、`message` 或 `detail` 欄位並拋出 `HttpError` |
| `HttpError` | `new HttpError(status, message, body?)` | `Error` 子類，附帶 HTTP `status` 與原始 `body` |
| `sse` | `sse(url, { event? })` | 建立供 `definePage({ poll: { source } })` 使用的 `EventSource` 推送來源，預設監聽 `'message'` 事件 |

### 狀態保存

| 函式 | 簽章 | 行為 |
| --- | --- | --- |
| `getState` | `getState('session' \| 'local', key, fallback)` | 讀取帶 `7733d3b9-7e7b-4da3-a141-0799e7d13f4e:` 前綴的 JSON 狀態，不存在或不可用時回傳 `fallback` |
| `setState` | `setState('session' \| 'local', key, value)` | 寫入狀態；`value` 為 `null` 或 `undefined` 時移除該鍵 |

### 格式化（`fmt`）

所有格式化函式在輸入為 `null`、`undefined` 或非有限數時回傳 `'-'`。

| 函式 | 範例輸入 | 輸出 |
| --- | --- | --- |
| `fmt.bytes(n, digits = 2)` | `1536` | `'1.50 KiB'`（IEC 二進位單位，B 至 PiB） |
| `fmt.rate(n)` | `1536` | `'1.50 KiB/s'` |
| `fmt.bits(n)` | `1500000` | `'12.0 Mbit/s'`（輸入為每秒位元組數，十進位 bit/s 至 Gbit/s） |
| `fmt.duration(sec)` | `273906` | `'3d 4h 5m 6s'` |
| `fmt.percent(v, digits = 0)` | `73.4, 1` | `'73.4%'` |
| `fmt.number(v, intlOpts?)` | `12345` | 依瀏覽器語系格式化數值 |
| `fmt.datetime(v, intlOpts?)` | `Date \| Unix 秒 \| Unix 毫秒 \| ISO 字串` | 依瀏覽器語系格式化日期時間（數值小於 `1e12` 視為秒） |

### 多語系

| 匯出 | 簽章 | 行為 |
| --- | --- | --- |
| `configure` | `configure({ messages })` | 在 `src/main.ts` 呼叫，覆寫內建字串表（未列出的鍵保留英文預設值） |
| `t` | `t(key, ...args)` | 查表並依序替換字串中的 `%s` 佔位符 |
| 內建語系包 | `import zhHant from '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit/messages/zh-Hant'` | 繁體中文翻譯表 |

內建可翻譯鍵值共 17 個：`Loading view…`、`Auto refresh`、`Paused`、`Connection lost · retry in %ss`、`Connection lost · retrying…`、`Failed to load this page`、`Retry`、`Dismiss`、`Cancel`、`OK`、`Close`、`Hide`、`Show`、`No data`、`Request failed: %s`、`avg`、`peak`。

## `@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-css`

### 匯出路徑

- `@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-css`（與 `./index.css`）：完整合併樣式表，依序包含 `vendor/cascade.css`、包裹於 `@media only screen and (max-device-width: 854px)` 的 `vendor/mobile.css`，以及 `src/extras.css`。
- `@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-css/extras.css`：僅本專案補充的元件樣式（折線圖、工具列、日誌框、`.label.danger`、過期狀態與錯誤指示燈）。
- `@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-css/vendor/*`：上游原始檔案 `cascade.css`、`mobile.css` 與同步紀錄 `UPSTREAM.json`。

### 樣式慣例

- 深色模式由 `<html data-darkmode="true">` 觸發，使用 `@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-vite` 時會依 `darkmode` 選項自動處理；單獨引入 CSS 時需自行設定該屬性。
- 若需為應用新增自訂樣式，建議在 `src/main.ts` 匯入 CSS 並沿用上游顏色與字體變數（如 `--primary-color-high`、`--text-color-medium`、`--border-color-medium`、`--background-color-high`、`--font-mono`），以維持淺色與深色模式一致。
