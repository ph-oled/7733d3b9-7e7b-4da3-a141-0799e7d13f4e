// System → Actions: one-off forms (not configuration) plus a debug switch
// that makes the mock backend fail, to show the stale/backoff behaviour.
import {
  definePage, section, field, textInput, select, checkbox, button, pageActions,
  readForm, notify, badge, E,
} from '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit';
import { api, must } from '../api';

async function wake(ev: MouseEvent) {
  const form = (ev.currentTarget as HTMLElement).closest('form')!;
  const v = readForm(form);
  const res = await must(api.POST('/actions/wol', {
    body: { mac: String(v.mac), iface: String(v.iface), broadcast: !!v.broadcast },
  }));
  notify(res.message, { kind: 'success', timeout: 4000 });
  form.reset(); // releases the edited fields so polling may re-render them
}

export default definePage({
  load: () => must(api.GET('/debug/fault')),

  render: (fault) => [
    E('form', { submit: (ev: Event) => ev.preventDefault() }, section('網路喚醒（Wake-on-LAN）', [
      field('MAC 位址', textInput('mac', '', { placeholder: 'aa:bb:cc:dd:ee:ff' }), {
        description: '要喚醒的裝置網卡位址。',
      }),
      field('介面', select('iface', [['br-lan', 'br-lan（區域網路）'], ['eth1', 'eth1（儲存網段）']], 'br-lan')),
      field('廣播', checkbox('broadcast', true, '傳送到廣播位址')),
      pageActions(button('送出喚醒封包', wake, { kind: 'apply', refresh: false })),
    ], {
      description: '欄位內容在你編輯時不會被自動刷新覆蓋；送出後表單會重設。',
    })),

    section('除錯：模擬後端故障', [
      field('目前狀態', fault.enabled ? badge('故障中', 'danger') : badge('正常', 'success')),
      field('', button(fault.enabled ? '恢復後端' : '開始模擬故障', async () => {
        await must(api.PUT('/debug/fault', { body: { enabled: !fault.enabled } }));
      }, { kind: fault.enabled ? 'positive' : 'negative' }), {
        description: '開啟後，其他頁面的請求會返回 503：內容變灰但保留舊資料，右上角指示燈轉紅並倒數重試，間隔逐次加倍（上限 60 秒）。',
      }),
    ]),
  ],

  poll: 5,
});
