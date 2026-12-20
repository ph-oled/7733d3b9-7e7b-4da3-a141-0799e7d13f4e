# @pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-css

從 `openwrt/luci` 同步的 `luci-theme-bootstrap` 樣式表與補充樣式，可不搭配 OpenWrt 或 JavaScript 單獨使用。

## 安裝

```sh
npm install @pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-css
```

## 使用方式

```ts
import '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-css';
```

另提供以下匯出路徑：

- `@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-css/extras.css`：僅本專案補充的元件樣式（折線圖、工具列、日誌框、`.label.danger`）。
- `@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-css/vendor/*`：上游原始 `cascade.css`、`mobile.css` 與 `UPSTREAM.json`。

深色模式透過 `<html data-darkmode="true">` 切換。

## 完整文件

套件定位、範例與完整 API 請見 GitHub 主頁與文件：

- [專案主頁](https://github.com/ph-oled/7733d3b9-7e7b-4da3-a141-0799e7d13f4e)
- [樣式匯出與慣例](https://github.com/ph-oled/7733d3b9-7e7b-4da3-a141-0799e7d13f4e/blob/main/docs/api-reference.md)

## 授權

`MIT AND Apache-2.0`（`vendor/` 內檔案原樣複製自 `openwrt/luci`，採 Apache-2.0 授權；詳見 `NOTICE` 與 `LICENSE-Apache-2.0`）。
