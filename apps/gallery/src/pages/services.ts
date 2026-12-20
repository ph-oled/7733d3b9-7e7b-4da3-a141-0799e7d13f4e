// System → Services: status badges + context-dependent action buttons.
// Every button awaits the backend call, then the page reloads automatically.
import { definePage, section, dataTable, badge, button, confirm, notify, cell, fmt } from '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit';
import { api, must, type Schemas } from '../api';

type Service = Schemas['Service'];

const STATUS = {
  running: () => badge('運行中', 'success'),
  stopped: () => badge('已停止'),
  failed: () => badge('失敗', 'danger'),
} as const;

async function control(svc: Service, action: 'start' | 'stop' | 'restart') {
  await must(api.POST('/services/{name}/{action}', { params: { path: { name: svc.name, action } } }));
  notify(`${svc.name} 已${{ start: '啟動', stop: '停止', restart: '重啟' }[action]}`, { kind: 'success', timeout: 3000 });
}

function actions(svc: Service) {
  if (svc.status === 'running') {
    return [
      button('重啟', () => control(svc, 'restart'), { kind: 'action' }), ' ',
      button('停止', async () => {
        if (await confirm(`停止 ${svc.name}`, `停止後，依賴 ${svc.name} 的功能將無法使用。`, { danger: true, ok: '停止' }))
          await control(svc, 'stop');
      }, { kind: 'negative' }),
    ];
  }
  return [button('啟動', () => control(svc, 'start'), { kind: 'positive' })];
}

export default definePage({
  load: () => must(api.GET('/services')),

  render: (services) => [
    section(null, dataTable(
      ['服務', '說明', '狀態', 'PID', '狀態持續', '開機啟動', { title: '', actions: true }],
      services.map((s) => [
        s.name,
        s.description,
        cell(s.status, STATUS[s.status]()),
        s.pid ?? '-',
        cell(s.since ?? 0, s.since ? fmt.duration(Date.now() / 1000 - s.since) : '-'),
        s.enabled ? '是' : '否',
        actions(s),
      ]),
      { id: 'services' },
    )),
  ],

  poll: 5,
});
