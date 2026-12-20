import { definePage, section, button, modal, closeModal, confirm, notify, field, textInput, readForm, E } from '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit';

export default definePage({
  render: () => [
    section('彈窗', E('p', [
      button('開啟彈窗', () => {
        modal('重新命名', [
          E('p', '彈窗內容可以是任何節點。按 Esc 或「取消」關閉。'),
          field('新名稱', textInput('new-name', 'homelab-01')),
          E('div', { class: 'right' }, [
            E('button', { class: 'btn', click: closeModal }, '取消'), ' ',
            button('儲存', async () => {
              const v = readForm(document.querySelector('.modal')!);
              await new Promise((r) => setTimeout(r, 800));
              closeModal();
              notify(`已改名為 ${v['new-name']}`, { kind: 'success', timeout: 3000 });
            }, { kind: 'save', important: true, refresh: false }),
          ]),
        ]);
      }, { kind: 'action', refresh: false }),
      ' ',
      button('確認對話框', async () => {
        const ok = await confirm('刪除快照', '確定要刪除「nightly-2026-12-18」嗎？此操作無法復原。', { danger: true, ok: '刪除' });
        notify(ok ? '你選擇了刪除' : '你取消了', { kind: ok ? 'warning' : 'info', timeout: 3000 });
      }, { kind: 'negative', refresh: false }),
    ])),

    section('通知', [
      E('p', '通知出現在頁面頂部，可手動關閉，也可以設定自動消失。'),
      E('p', (['success', 'info', 'notice', 'warning', 'error'] as const).flatMap((kind) => [
        button(kind, () => { notify(`這是一則 ${kind} 通知`, { kind, title: kind === 'error' ? '出錯了' : undefined, timeout: 5000 }); }, { refresh: false }),
        ' ',
      ])),
    ]),

    section('靜態提示（.alert-message）', [
      E('div', { class: 'alert-message warning' }, [E('h4', '尚未設定密碼'), E('p', '這是直接寫 markup 的提示塊，和 LuCI 首頁的警告一樣。')]),
      E('div', { class: 'alert-message notice' }, E('p', 'notice 樣式')),
      E('div', { class: 'alert-message error' }, E('p', 'error 樣式')),
    ]),
  ],
});
