import { definePage, section, infoTable, dataTable, cell, tabs, badge, fmt, E } from '@pholed/7733d3b9-7e7b-4da3-a141-0799e7d13f4e-kit';

const disks = [
  { dev: 'nvme0n1', model: 'Samsung 980 Pro', size: 1000204886016, temp: 41, health: 'ok' },
  { dev: 'sda', model: 'WD Red Plus', size: 4000787030016, temp: 36, health: 'ok' },
  { dev: 'sdb', model: 'WD Red Plus', size: 4000787030016, temp: 39, health: 'warn' },
  { dev: 'sdc', model: 'Seagate IronWolf', size: 8001563222016, temp: 44, health: 'ok' },
];

export default definePage({
  render: () => [
    section('鍵值表（infoTable）', infoTable({
      '主機名稱': 'homelab-01',
      '核心': '6.12.8',
      '未知值': null,
    })),

    section('資料表（dataTable）', [
      E('p', '點擊表頭排序（再點一次反向，第三次取消）。排序狀態跨刷新保留。容量欄顯示人類可讀的大小，但按位元組排序。'),
      dataTable(['裝置', '型號', '容量', '溫度', '健康'], disks.map((d) => [
        d.dev,
        d.model,
        cell(d.size, fmt.bytes(d.size)),
        cell(d.temp, `${d.temp} °C`),
        d.health === 'ok' ? badge('良好', 'success') : badge('注意', 'warning'),
      ]), { id: 'demo-disks' }),
    ]),

    section('空表格', dataTable(['名稱', '值'], [], { empty: '目前沒有任何項目' })),

    section('頁內分頁（tabs）', tabs('demo-tabs', [
      { id: 'a', title: '一般', content: E('p', '分頁狀態存在 sessionStorage，刷新頁面後仍停在同一頁。') },
      { id: 'b', title: '進階', content: () => E('p', '傳入函式時，只有目前分頁的內容會被渲染。') },
      { id: 'c', title: '關於', content: infoTable([['元件', 'tabs()'], ['對應 LuCI', 'ul.cbi-tabmenu']]) },
    ])),

    section('可收合區塊', E('p', '右上角的「隱藏」標籤會記住狀態（localStorage），和 LuCI 總覽頁的行為一樣。'), { collapsible: true }),
  ],
});
