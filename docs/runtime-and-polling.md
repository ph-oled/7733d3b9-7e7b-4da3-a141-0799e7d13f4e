# 運行機制與輪詢模型

本文件說明 `@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit` 的頁面生命週期、DOM 局部修補、互動保護規則、輪詢排程與跨刷新狀態保存。所有行為均不依賴外部框架。

## 頁面生命週期

`@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-vite` 為 `menu.json` 中每個帶有 `page` 的節點產生一份 HTML（包含頂欄 `#topmenu`、分頁列 `#tabmenu`、標題 `#u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-title` 與內容容器 `#u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-body`），並在虛擬入口模組中依序執行：

1. 若專案存在 `setup` 模組（預設為 `src/main.{ts,js}`），先載入該模組。
2. 呼叫 `mount(page, { path, title })`，其中 `ctx.params` 自動帶入目前網址的 `URLSearchParams`。
3. 若頁面定義提供 `title`，覆寫 `#u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-title`。
4. 執行 `load(ctx)`，成功後以回傳資料呼叫 `render(data, ctx)`，並將回傳節點修補進 `#u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-body`。
5. 若設有 `poll`，啟動定期輪詢與可選的推送來源。

`load()` 與 `render()` 的職責分離如下：

- `load(ctx)` 負責取得資料，並可更新模組頂層緩衝區（例如 `timeseries(60)`）。拋出例外即視為本次載入失敗。
- `render(data, ctx)` 是純函式，只讀取參數資料與持久化 UI 狀態，回傳 DOM 節點或節點陣列；頁面程式碼不要自行修改 `#u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-body`。

手動觸發更新有兩個函式：

- `refresh()`：重新執行一次 `load()` 與 `render()`，常用於動作完成後同步後端狀態（`button()` 預設在處理函式結束後自動呼叫）。
- `rerender()`：不發送請求，使用上一次 `load()` 的資料重新執行 `render()`，用於篩選條件、排序或分頁切換等純介面變更。

### 載入失敗的降級行為

- 首次載入失敗（尚無舊資料）：在內容區顯示 `.alert-message.error` 錯誤區塊與「重試」按鈕；若有啟用輪詢，背景仍會按退避節奏持續重試。
- 後續輪詢失敗（已有舊資料）：保留畫面上原有的內容，並為 `#u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-body` 加上 `.u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-stale`（透明度降至 `0.6`），直到下一次載入成功後移除。

## DOM 局部修補與互動保護

每次 `render()` 回傳新的節點清單後，`patchChildren()` 會逐位比對現有子節點與新節點：

1. 若 `oldNode.isEqualNode(newNode)` 為真，保留舊節點不動，避免畫面閃爍與捲動跳動。
2. 若不相同且舊節點不受保護，以新節點替換。
3. 若不相同但舊節點受保護，保留該節點本身；若非目前焦點或已編輯控制項且標籤名稱相同，則遞迴修補其子節點。

`E()` 會將表單控制項的 `value`、`checked`、`selected` 寫為 HTML 屬性（`textarea` 的 `value` 寫為文字內容），確保重新渲染後的節點可透過 `isEqualNode()` 比對一致。

### 保護規則

只要節點本身或其內部符合下列任一條件，修補器就不會替換該節點：

- 含有焦點中的可編輯控制項（`input`、`textarea`、`select` 或 `contentEditable` 元素）。
- 含有非空的文字選取區段（使用者正在複製內容）。
- 符合或包含 `[data-u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-busy]`（`button()` 在非同步動作執行期間自動標記）或開啟中的 `.cbi-dropdown[open]`。
- 含有已編輯但尚未送出重設的表單控制項（目前值與 `defaultValue`、`defaultChecked` 或 `defaultSelected` 不一致）。

**表單送出後應呼叫 `form.reset()`**：否則控制項會維持已修改狀態，持續受到保護，導致後續輪詢無法更新該區塊內的表單欄位。

### 捲動位置保留

任何帶有 `data-u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-scroll` 屬性的元素在節點替換時會按文件順序承接原本的 `scrollTop`：

- `data-u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-scroll=""`：保持原捲動位置。
- `data-u-7733d3b9-7e7b-4da3-a141-0799e7d13f4e-scroll="bottom"`（`logView()` 預設值）：若替換前捲軸位於底部 4 px 以內，替換後自動捲至最底；使用者往上捲閱讀舊紀錄時則停在原處，捲回底部後恢復跟隨。

### 已知取捨：保留節點沿用舊事件監聽器

當 `isEqualNode()` 判定節點內容一致而保留舊節點時，該節點上綁定的事件監聽器也會沿用上一次渲染的版本。因此事件處理函式應只依賴節點自身呈現的值，或讀取模組層／`getState()` 中的狀態，不要在閉包中捕獲未反映於 DOM 的過期變數。

## 輪詢排程與推送來源

在 `definePage()` 中設定 `poll` 即可啟用自動刷新：

```ts
export default definePage({
  load: () => fetchJSON('/api/status'),
  render: (s) => [/* ... */],
  poll: 5, // 每 5 秒一次（下限為 0.5 秒）
});
```

排程器（`poll.js`）具備以下行為：

- 不重疊執行：前一次 `load()` 結束（成功或失敗）後才排程下一次計時，後端回應慢也不會堆積並行請求。多次同時呼叫 `refresh()` 會合併為至多一次待執行的後續請求。
- 分頁隱藏時暫停：監聽 `visibilitychange`；分頁切到背景時清除計時器，切回前景且自動刷新開啟時立刻執行一次。
- 失敗指數退避：連續失敗 `n` 次後，下次間隔為 `min(interval * 2^n, 60 秒)`。右上角指示燈（`#indicators`）轉為紅色並逐秒倒數，滑鼠懸停顯示錯誤訊息，點擊立即重試。
- 頂欄開關：正常狀態下點擊右上角「自動刷新／已暫停」標籤可切換全局輪詢開關。暫停期間手動呼叫 `refresh()` 仍會生效。

### 搭配 SSE 推送

若後端支援 Server-Sent Events，可將 `poll` 改為物件形式並接入 `sse()`：

```ts
import { definePage, sse, fetchJSON } from '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit';

export default definePage({
  load: () => fetchJSON('/api/events-snapshot'),
  render: (data) => [/* ... */],
  poll: {
    source: sse('/api/events', { event: 'update' }),
    interval: 60, // 可省略，提供 source 時預設為 60 秒備援輪詢
  },
});
```

`sse()` 採用門鈴模式：收到事件時忽略事件內容，只觸發一次 `load()`。頁面只需維護單一資料載入路徑，連線中斷時仍有低頻輪詢作為備援。若需接入 WebSocket 或其他推送機制，可傳入符合 `(trigger: () => void) => (void | (() => void))` 簽章的自訂 `source` 函式。

## 跨刷新 UI 狀態

需要跨輪詢保留的介面狀態（排序欄位、篩選字串、目前分頁、收合區塊）應透過 `getState()` 與 `setState()` 持久化。下一次輪詢觸發 `render()` 時會依此重建相同結構，避免 DOM 狀態在刷新後遺失。

儲存空間與鍵值規則如下：

- 所有鍵值皆自動加上 `7733d3b9-7e7b-4da3-a141-0799e7d13f4e:` 前綴並以 JSON 序列化；傳入 `null` 或 `undefined` 會刪除該鍵。
- 內建預製件的保存位置：`section(..., { collapsible: true })` 存於 `localStorage`（跨工作階段記住）；`tabs()` 與 `dataTable()` 的排序狀態存於 `sessionStorage`。
- 瀏覽器處於無痕模式或受限沙箱導致 Storage 不可用時，讀寫會靜默回退為傳入的預設值，不拋出例外。

自訂篩選欄的典型寫法（參考 `apps/gallery/src/pages/processes.ts`）：

```ts
const FILTER = 'processes:filter';

// render() 內部：
const filter = getState('session', FILTER, '');
textInput('filter', filter, {
  input: (ev: Event) => {
    setState('session', FILTER, (ev.target as HTMLInputElement).value || null);
    rerender();
  },
});
```
