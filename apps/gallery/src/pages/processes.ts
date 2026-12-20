// Status → Processes: sortable table, per-row actions, and a filter box that
// keeps working while the table refreshes underneath it.
import {
  definePage, section, toolbar, spacer, textInput, dataTable, cell, button, confirm,
  getState, setState, rerender, E, fmt,
} from '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit';
import { api, must } from '../api';

const FILTER = 'processes:filter';

async function signal(pid: number, sig: 1 | 9 | 15) {
  await must(api.POST('/processes/{pid}/signal', { params: { path: { pid } }, body: { signal: sig } }));
}

export default definePage({
  load: () => must(api.GET('/processes')),

  render(procs) {
    const filter = getState('session', FILTER, '');
    const shown = filter ? procs.filter((p) => `${p.command} ${p.user} ${p.pid}`.toLowerCase().includes(filter.toLowerCase())) : procs;

    return [
      toolbar(
        textInput('filter', filter, {
          placeholder: '篩選指令、使用者或 PID…',
          style: 'width:20em',
          input: (ev: Event) => {
            setState('session', FILTER, (ev.target as HTMLInputElement).value || null);
            rerender();
          },
        }),
        spacer(),
        E('small', `共 ${procs.length} 個，顯示 ${shown.length} 個`),
      ),

      section(null, dataTable(
        ['PID', '使用者', '指令', 'CPU (%)', '記憶體 (%)', { title: '', actions: true }],
        shown.map((p) => [
          p.pid,
          p.user,
          E('span', { style: 'word-break:break-word' }, p.command),
          cell(p.cpu, fmt.percent(p.cpu, 1)),
          cell(p.mem, fmt.percent(p.mem, 1)),
          [
            button('掛起', () => signal(p.pid, 1), { kind: 'action' }), ' ',
            button('終止', () => signal(p.pid, 15), { kind: 'negative' }), ' ',
            button('強制結束', async () => {
              if (await confirm('強制結束進程', `確定要向 PID ${p.pid}（${p.command}）發送 SIGKILL 嗎？`, { danger: true, ok: '強制結束' }))
                await signal(p.pid, 9);
            }, { kind: 'negative' }),
          ],
        ]),
        { id: 'processes', empty: filter ? '沒有符合篩選條件的進程' : '沒有進程資訊', defaultSort: [3, true] },
      )),
    ];
  },

  poll: 5,
});
