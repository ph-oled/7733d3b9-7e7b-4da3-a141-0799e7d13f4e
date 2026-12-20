# @pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit

零執行期依賴的瀏覽器運行時與 LuCI 風格預製件，用於以「`load()` 拉取狀態 → `render(data)` 回傳節點 → 定期輪詢局部修補」模式撰寫狀態驅動管理頁面。

## 安裝

```sh
npm install @pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit
```

## 最小範例

```ts
import { definePage, section, infoTable, fetchJSON, fmt } from '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit';

export default definePage({
  load: () => fetchJSON<{ hostname: string; uptime: number }>('/api/status'),
  render: (s) => section('系統', infoTable([
    ['主機名稱', s.hostname],
    ['運行時間', fmt.duration(s.uptime)],
  ])),
  poll: 5,
});
```

搭配內建繁體中文語系包：

```ts
import { configure } from '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit';
import zhHant from '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit/messages/zh-Hant';

configure({ messages: zhHant });
```

## 完整文件

完整範例、互動保護規則與全部預製件簽章請見 GitHub 主頁與文件：

- [專案主頁](https://github.com/ph-oled/7733d3b9-7e7b-4da3-a141-0799e7d13f4e)
- [運行機制與輪詢模型](https://github.com/ph-oled/7733d3b9-7e7b-4da3-a141-0799e7d13f4e/blob/main/docs/runtime-and-polling.md)
- [API 與設定參考](https://github.com/ph-oled/7733d3b9-7e7b-4da3-a141-0799e7d13f4e/blob/main/docs/api-reference.md)

## 授權

`MIT`
