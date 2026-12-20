import { definePage, section, button, badge, progress, spinner, field, textInput, select, checkbox, E } from '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit';

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const demo = () => wait(1500);

const kinds = ['positive', 'action', 'negative', 'neutral', 'apply', 'save', 'reset', 'remove', 'add', 'edit'] as const;

export default definePage({
  render: () => [
    section('按鈕', [
      E('p', '點擊任一按鈕：返回 Promise 的處理函式執行期間，按鈕會轉圈並停用。'),
      E('p', kinds.flatMap((k) => [button(k, demo, { kind: k, refresh: false }), ' '])),
      E('p', [
        button('important action', demo, { kind: 'action', important: true, refresh: false }), ' ',
        button('important positive', demo, { kind: 'positive', important: true, refresh: false }), ' ',
        button('important negative', demo, { kind: 'negative', important: true, refresh: false }), ' ',
        button('disabled', undefined, { disabled: true }),
      ]),
      E('pre', `button('重啟', () => api.POST('/services/x/restart'), { kind: 'action' })`),
    ]),

    section('標籤', [
      E('p', [badge('default'), badge('important', 'important'), badge('notice', 'notice'),
        badge('success', 'success'), badge('warning', 'warning'), badge('danger', 'danger')]),
    ]),

    section('進度條', [
      field('位元組', progress(805306368, 2147483648, { format: 'bytes' })),
      field('百分比', progress(73, 100, { format: 'percent' })),
      field('自訂', progress(3, 8, { format: (v, m) => `${v} / ${m} 個工作完成` })),
    ]),

    section('載入中', [E('p', spinner('正在收集資料…'))]),

    section('表單列（.cbi-value）', [
      field('主機名稱', textInput('demo-host', 'homelab-01'), { description: '標籤在左、控制項在右，說明在下方。' }),
      field('模式', select('demo-mode', [['a', '自動'], ['m', '手動']], 'a')),
      field('選項', checkbox('demo-check', true, '啟用某功能')),
    ]),
  ],
});
