// Status → System log: follows the tail like LuCI's syslog page, with a level
// filter. Scroll up to read — the view stops following until you scroll back.
import {
  definePage, section, toolbar, spacer, select, button, confirm, logView,
  getState, setState, rerender, E,
} from '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit';
import { api, must, type Schemas } from '../api';

const LEVEL = 'logs:level';
const ORDER = ['debug', 'info', 'warn', 'error'] as const;

const line = (l: Schemas['LogLine']) =>
  `${new Date(l.time).toLocaleTimeString()} ${l.level.toUpperCase().padEnd(5)} ${l.source}: ${l.message}`;

export default definePage({
  load: () => must(api.GET('/logs')),

  render(lines) {
    const min = getState('session', LEVEL, 'debug') as (typeof ORDER)[number];
    const shown = lines.filter((l) => ORDER.indexOf(l.level) >= ORDER.indexOf(min));

    return [
      toolbar(
        E('label', { for: 'level' }, '最低等級'),
        select('level', [['debug', '全部'], ['info', 'info 以上'], ['warn', 'warn 以上'], ['error', '只看 error']], min, {
          change: (ev: Event) => {
            setState('session', LEVEL, (ev.target as HTMLSelectElement).value);
            (ev.target as HTMLSelectElement).blur();
            rerender();
          },
        }),
        spacer(),
        button('清空日誌', async () => {
          if (await confirm('清空日誌', '這會刪除後端目前保留的所有日誌行。', { danger: true, ok: '清空' }))
            await must(api.DELETE('/logs'));
        }, { kind: 'negative' }),
      ),
      section(null, logView(shown.map(line), { rows: 24 })),
    ];
  },

  poll: 2,
});
