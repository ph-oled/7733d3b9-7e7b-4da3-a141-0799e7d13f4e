// A pretend backend for the gallery, implementing openapi.yaml.
// Runs inside the Vite dev/preview server. Replace it with your real service
// by deleting mockBackend() from vite.config.ts and adding server.proxy.

import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';

const GiB = 1024 ** 3;
const MiB = 1024 ** 2;
const now = () => Date.now();
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const walk = (v: number, step: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v + rnd(-step, step)));

type Status = 'running' | 'stopped' | 'failed';
interface Service { name: string; description: string; status: Status; pid: number | null; since: number | null; enabled: boolean }
interface Proc { pid: number; user: string; command: string; cpu: number; mem: number }
interface LogLine { seq: number; time: number; level: 'debug' | 'info' | 'warn' | 'error'; source: string; message: string }

const bootedAt = now() - (3 * 86400 + 4 * 3600 + 17 * 60) * 1000;
let nextPid = 3100;

const state = {
  fault: false,
  load: [0.42, 0.37, 0.31],
  memUsed: 0.46,
  rx: 18_400_000_000,
  tx: 2_900_000_000,
  rxRate: 2.4 * MiB,
  txRate: 380 * 1024,
  lastTick: now(),
  services: [
    { name: 'nginx', description: '反向代理與靜態檔案', status: 'running', enabled: true },
    { name: 'postgres', description: 'PostgreSQL 16 資料庫', status: 'running', enabled: true },
    { name: 'syncthing', description: '檔案同步', status: 'running', enabled: true },
    { name: 'backup-agent', description: '夜間備份（02:30）', status: 'stopped', enabled: true },
    { name: 'jellyfin', description: '媒體伺服器', status: 'failed', enabled: false },
    { name: 'mqtt', description: 'Mosquitto MQTT broker', status: 'running', enabled: true },
  ].map((s) => ({ ...s, pid: s.status === 'running' ? nextPid++ : null, since: Math.floor(bootedAt / 1000) })) as Service[],
  procs: [] as Proc[],
  logs: [] as LogLine[],
  logSeq: 1,
};

const baseProcs: Array<[string, string]> = [
  ['root', '/sbin/init'], ['root', '/usr/lib/systemd/systemd-journald'], ['root', '/usr/sbin/sshd -D'],
  ['root', '/usr/sbin/cron -f'], ['message+', '/usr/bin/dbus-daemon --system'], ['root', '/usr/sbin/chronyd'],
  ['www-data', 'nginx: worker process'], ['www-data', 'nginx: worker process'], ['root', 'nginx: master process /usr/sbin/nginx'],
  ['postgres', 'postgres: checkpointer'], ['postgres', 'postgres: walwriter'], ['postgres', '/usr/lib/postgresql/16/bin/postgres -D /var/lib/postgresql/16/main'],
  ['syncthing', '/usr/bin/syncthing serve --no-browser'], ['mosquitto', '/usr/sbin/mosquitto -c /etc/mosquitto/mosquitto.conf'],
  ['root', '/usr/sbin/smartd -n'], ['root', '[kworker/u8:2-events_unbound]'], ['root', '[ksoftirqd/0]'], ['nobody', '/usr/bin/node_exporter'],
];
state.procs = baseProcs.map(([user, command], i) => ({ pid: i < 6 ? i + 1 : 400 + i * 37, user, command, cpu: rnd(0, 2), mem: rnd(0.1, 3) }));

const logTemplates: Array<[LogLine['level'], string, string]> = [
  ['info', 'nginx', '192.168.1.%d - "GET /api/health HTTP/1.1" 200 17'],
  ['info', 'nginx', '192.168.1.%d - "GET /media/library HTTP/2.0" 200 48211'],
  ['info', 'syncthing', 'Completed initial scan of folder "photos" (%d files)'],
  ['debug', 'mqtt', 'Received PUBLISH from sensor-%d (d0, q0, r0, m0, \'home/temp\', ... (4 bytes))'],
  ['info', 'postgres', 'checkpoint complete: wrote %d buffers (0.4%)'],
  ['warn', 'kernel', 'eth0: link speed changed to 1000Mbps/Full (retry %d)'],
  ['warn', 'backup-agent', 'snapshot took %ds, longer than expected'],
  ['error', 'jellyfin', 'Failed to bind port 8096: address already in use (attempt %d)'],
  ['info', 'sshd', 'Accepted publickey for admin from 192.168.1.%d port 52114 ssh2'],
];

function log(level: LogLine['level'], source: string, message: string, at = now()) {
  state.logs.push({ seq: state.logSeq++, time: at, level, source, message });
  if (state.logs.length > 500) state.logs.splice(0, state.logs.length - 500);
}

function randomLog(at?: number) {
  const [level, source, tpl] = logTemplates[Math.floor(Math.random() * logTemplates.length)];
  log(level, source, tpl.replace('%d', String(Math.floor(rnd(2, 250)))), at);
}

for (let i = 60; i > 0; i--) randomLog(now() - i * 4000);

// Advance the simulation by the time elapsed since the last request.
function tick() {
  const t = now();
  const dt = (t - state.lastTick) / 1000;
  state.lastTick = t;
  if (dt <= 0) return;

  state.load = state.load.map((v, i) => walk(v, 0.08 / (i + 1), 0.02, 3.5));
  state.memUsed = walk(state.memUsed, 0.01, 0.3, 0.85);
  state.rxRate = walk(state.rxRate, 0.8 * MiB, 50 * 1024, 12 * MiB);
  state.txRate = walk(state.txRate, 200 * 1024, 10 * 1024, 4 * MiB);
  state.rx += Math.round(state.rxRate * dt);
  state.tx += Math.round(state.txRate * dt);
  for (const p of state.procs) {
    p.cpu = Math.max(0, walk(p.cpu, 0.8, 0, 35));
    p.mem = Math.max(0.1, walk(p.mem, 0.05, 0.1, 12));
  }
  const lines = Math.floor(dt / 1.5 + Math.random());
  for (let i = 0; i < Math.min(lines, 20); i++) randomLog(t - (lines - i) * 100);
}

function send(res: ServerResponse, status: number, body?: unknown) {
  if (body === undefined) {
    res.writeHead(status).end();
    return;
  }
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(body));
}

async function readBody(req: IncomingMessage): Promise<any> {
  const chunks: Buffer[] = [];
  for await (const c of req) chunks.push(c as Buffer);
  const raw = Buffer.concat(chunks).toString('utf8');
  return raw ? JSON.parse(raw) : {};
}

async function handle(req: IncomingMessage, res: ServerResponse) {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const path = url.pathname;
  const method = req.method ?? 'GET';
  let m: RegExpMatchArray | null;

  // Latency so spinners are visible.
  await new Promise((r) => setTimeout(r, rnd(60, 220)));

  if (path === '/debug/fault') {
    if (method === 'PUT') state.fault = !!(await readBody(req)).enabled;
    return send(res, 200, { enabled: state.fault });
  }

  if (state.fault) return send(res, 503, { error: 'backend unavailable (simulated outage)' });

  tick();

  if (path === '/status' && method === 'GET') {
    const total = 2 * GiB;
    const used = Math.round(total * state.memUsed);
    return send(res, 200, {
      system: {
        hostname: 'homelab-01',
        model: 'Mock Board v2 (gallery)',
        arch: 'x86_64',
        kernel: '6.12.8',
        version: 'gallery 0.1.0',
        localtime: Math.floor(now() / 1000),
        uptime: Math.floor((now() - bootedAt) / 1000),
        load: state.load.map((v) => Math.round(v * 100) / 100),
      },
      memory: { total, available: total - used, buffered: 96 * MiB, cached: Math.round(total * 0.18) },
      swap: { total: 1 * GiB, free: Math.round(0.93 * GiB) },
      storage: [
        { mount: '/', total: 32 * GiB, used: Math.round(11.4 * GiB) },
        { mount: '/srv/media', total: 4096 * GiB, used: Math.round(3130 * GiB) },
      ],
      network: { rx_bytes: state.rx, tx_bytes: state.tx },
    });
  }

  if (path === '/services' && method === 'GET') return send(res, 200, state.services);

  if ((m = path.match(/^\/services\/([^/]+)\/(start|stop|restart)$/)) && method === 'POST') {
    const svc = state.services.find((s) => s.name === m![1]);
    if (!svc) return send(res, 404, { error: `no such service: ${m[1]}` });
    const action = m[2];
    if (action === 'start' && svc.status === 'running') return send(res, 409, { error: `${svc.name} is already running` });
    if (action === 'stop' && svc.status !== 'running') return send(res, 409, { error: `${svc.name} is not running` });
    await new Promise((r) => setTimeout(r, 600));
    if (svc.name === 'jellyfin' && action !== 'stop') {
      svc.status = 'failed';
      svc.pid = null;
      log('error', svc.name, 'Failed to bind port 8096: address already in use');
      return send(res, 409, { error: 'jellyfin failed to start: port 8096 already in use' });
    }
    svc.status = action === 'stop' ? 'stopped' : 'running';
    svc.pid = svc.status === 'running' ? nextPid++ : null;
    svc.since = Math.floor(now() / 1000);
    log('info', 'systemd', `${action === 'stop' ? 'Stopped' : 'Started'} ${svc.name}.service`);
    return send(res, 200, svc);
  }

  if (path === '/processes' && method === 'GET') {
    return send(res, 200, state.procs.map((p) => ({ ...p, cpu: Math.round(p.cpu * 10) / 10, mem: Math.round(p.mem * 10) / 10 })));
  }

  if ((m = path.match(/^\/processes\/(\d+)\/signal$/)) && method === 'POST') {
    const pid = Number(m[1]);
    const idx = state.procs.findIndex((p) => p.pid === pid);
    if (idx < 0) return send(res, 404, { error: `no such process: ${pid}` });
    const { signal } = await readBody(req);
    log('info', 'kernel', `sent signal ${signal} to pid ${pid}`);
    if (signal === 9 || signal === 15) state.procs.splice(idx, 1);
    return send(res, 204);
  }

  if (path === '/logs' && method === 'GET') return send(res, 200, state.logs);
  if (path === '/logs' && method === 'DELETE') {
    state.logs = [];
    return send(res, 204);
  }

  if (path === '/actions/wol' && method === 'POST') {
    const { mac, iface, broadcast } = await readBody(req);
    if (!/^([0-9A-Fa-f]{2}:){5}[0-9A-Fa-f]{2}$/.test(mac ?? '')) return send(res, 400, { error: `invalid MAC address: ${mac || '(empty)'}` });
    log('info', 'etherwake', `magic packet for ${mac} sent on ${iface}${broadcast ? ' (broadcast)' : ''}`);
    return send(res, 200, { message: `已透過 ${iface} 送出喚醒封包到 ${mac}` });
  }

  return send(res, 404, { error: `no route: ${method} ${path}` });
}

export function mockBackend(prefix = '/api'): Plugin {
  const middleware = (req: IncomingMessage, res: ServerResponse, next: (err?: unknown) => void) => {
    if (!req.url?.startsWith(`${prefix}/`)) return next();
    req.url = req.url.slice(prefix.length);
    handle(req, res).catch((e) => send(res, 500, { error: String(e) }));
  };
  return {
    name: 'gallery-mock-backend',
    configureServer: (server) => { server.middlewares.use(middleware); },
    configurePreviewServer: (server) => { server.middlewares.use(middleware); },
  };
}
