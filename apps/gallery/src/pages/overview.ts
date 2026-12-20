// Status → Overview, modelled on LuCI's own overview page.
import { definePage, section, infoTable, progress, graph, timeseries, fmt } from '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit';
import { api, must } from '../api';

// Rolling buffers live at module scope so they survive between polls.
// load() feeds them; render() only reads.
const rx = timeseries(60);
const tx = timeseries(60);

export default definePage({
  async load() {
    const s = await must(api.GET('/status'));
    rx.pushCounter(s.network.rx_bytes);
    tx.pushCounter(s.network.tx_bytes);
    return s;
  },

  render: ({ system, memory, swap, storage }) => [
    section('系統', infoTable([
      ['主機名稱', system.hostname],
      ['型號', system.model],
      ['架構', system.arch],
      ['韌體版本', system.version],
      ['核心版本', system.kernel],
      ['本地時間', fmt.datetime(system.localtime)],
      ['運行時間', fmt.duration(system.uptime)],
      ['平均負載', system.load.map((v) => v.toFixed(2)).join(', ')],
    ]), { collapsible: true }),

    section('記憶體', infoTable([
      ['可用總數', progress(memory.available, memory.total, { format: 'bytes' })],
      ['已使用', progress(memory.total - memory.available, memory.total, { format: 'bytes' })],
      ['已緩衝', progress(memory.buffered, memory.total, { format: 'bytes' })],
      ['已快取', progress(memory.cached, memory.total, { format: 'bytes' })],
      ['交換空間可用', progress(swap.free, swap.total, { format: 'bytes' })],
    ]), { collapsible: true }),

    section('儲存空間', infoTable(
      storage.map((d) => [d.mount, progress(d.used, d.total, { format: 'bytes' })]),
    ), { collapsible: true }),

    section('網路流量', graph([
      { label: '下行', values: rx, color: 1 },
      { label: '上行', values: tx, color: 2 },
    ], { format: fmt.rate, points: 60 }), {
      collapsible: true,
      description: '每 3 秒取樣一次，顯示最近 3 分鐘。',
    }),
  ],

  poll: 3,
});
