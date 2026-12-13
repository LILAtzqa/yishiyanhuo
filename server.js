#!/usr/bin/env node
/* ============================================================
 * 一室烟火 · 花园  —  server.js
 * 零依赖的局域网小服务：托管页面 + 一间屋子的共享看板。
 * 用法：node server.js [--port 8787]
 * ============================================================ */
'use strict';

const http = require('http');
const fs = require('fs');
const path = require('path');
const os = require('os');

const ROOT = __dirname;
const DATA_DIR = path.join(ROOT, 'data');
const STORE = path.join(DATA_DIR, 'store.json');
const MAX_BODY = 14 * 1024 * 1024; // 14MB，够放压缩后的照片

const argv = process.argv.slice(2);
const portArg = argv.indexOf('--port');
const PORT = Number(process.env.PORT || (portArg >= 0 ? argv[portArg + 1] : 0) || 8787);

/* ---------------- 存储 ---------------- */
let db = { v: 2, room: null, members: {}, messages: {}, updatedAt: Date.now() };

try {
  if (fs.existsSync(STORE)) {
    const raw = JSON.parse(fs.readFileSync(STORE, 'utf8'));
    if (raw && raw.members) db = Object.assign(db, raw);
    else if (raw && raw.rooms) {
      // 从上一版（一间寝室一个账号）迁移
      db.members = raw.rooms;
      db.room = { no: '梅园6舍505', name: '一室烟火', motto: '接受不完美，但一直在变好的路上' };
    }
  }
} catch (e) {
  console.warn('[warn] 数据文件读不出来，先用空的：', e.message);
}

let writeTimer = null;
function save() {
  if (writeTimer) return;
  writeTimer = setTimeout(() => {
    writeTimer = null;
    try {
      fs.mkdirSync(DATA_DIR, { recursive: true });
      const tmp = STORE + '.tmp';
      fs.writeFileSync(tmp, JSON.stringify(db), 'utf8');
      fs.renameSync(tmp, STORE);
    } catch (e) {
      console.warn('[warn] 写盘失败：', e.message);
    }
  }, 200);
}

const publicMember = (m) => {
  const c = Object.assign({}, m);
  delete c.pwdHash;
  return c;
};

/* ---------------- 静态文件 ---------------- */
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.md': 'text/markdown; charset=utf-8',
};

function serveStatic(req, res, pathname) {
  let rel = decodeURIComponent(pathname.split('?')[0]);
  if (rel === '/' || rel === '') rel = '/index.html';
  const file = path.normalize(path.join(ROOT, rel));
  if (!file.startsWith(ROOT) || file.includes(path.sep + 'data' + path.sep) || file === STORE) {
    res.writeHead(403).end('403');
    return;
  }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }).end('404 · 这里没有东西。');
      return;
    }
    const ext = path.extname(file).toLowerCase();
    const cache = ext === '.html' ? 'no-cache' : 'public, max-age=60';
    res.writeHead(200, {
      'Content-Type': MIME[ext] || 'application/octet-stream',
      'Content-Length': st.size,
      'Cache-Control': cache,
    });
    fs.createReadStream(file).pipe(res);
  });
}

/* ---------------- 请求体 ---------------- */
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0;
    const chunks = [];
    req.on('data', (c) => {
      size += c.length;
      if (size > MAX_BODY) { reject(new Error('too large')); req.destroy(); return; }
      chunks.push(c);
    });
    req.on('end', () => {
      if (!chunks.length) return resolve({});
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
      catch (e) { reject(e); }
    });
    req.on('error', reject);
  });
}

function json(res, code, body) {
  const text = JSON.stringify(body);
  res.writeHead(code, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(text),
    'Cache-Control': 'no-store',
  });
  res.end(text);
}

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
};

/* ---------------- 服务 ---------------- */
const server = http.createServer(async (req, res) => {
  Object.entries(CORS).forEach(([k, v]) => res.setHeader(k, v));

  if (req.method === 'OPTIONS') { res.writeHead(204).end(); return; }

  const url = new URL(req.url, 'http://' + (req.headers.host || 'localhost'));
  const p = url.pathname;

  try {
    if (p === '/api/ping') {
      json(res, 200, {
        ok: true, app: 'room-garden', v: 2,
        members: Object.keys(db.members).length,
        messages: Object.keys(db.messages).length,
        room: db.room || null,
        updatedAt: db.updatedAt,
        name: '一室烟火 · 花园',
      });
      return;
    }

    if (p === '/api/state' && req.method === 'GET') {
      const members = Object.values(db.members).map(publicMember).sort((a, b) => (b.updatedAt || 0) - (a.updatedAt || 0));
      json(res, 200, { ok: true, updatedAt: db.updatedAt, room: db.room, members, messages: Object.values(db.messages) });
      return;
    }

    /* 跨设备登录：按名字找，比对口令哈希 */
    if (p === '/api/auth' && req.method === 'POST') {
      const b = await readBody(req);
      const m = Object.values(db.members).find((x) => x.name === String(b.name || '').trim());
      if (!m) return json(res, 200, { ok: false, msg: '服务器上还没有这个名字。' });
      if (m.pwdHash && m.pwdHash !== b.pwdHash) return json(res, 200, { ok: false, msg: '口令不对。' });
      return json(res, 200, { ok: true, member: publicMember(m) });
    }

    /* 上传/更新一个成员 */
    if (p === '/api/member' && req.method === 'POST') {
      const b = await readBody(req);
      const m = b.member;
      if (!m || !m.id) return json(res, 400, { ok: false, msg: '缺少成员数据。' });
      const old = db.members[m.id];
      const next = Object.assign({}, old || {}, m);
      next.updatedAt = Math.max(Number(m.updatedAt) || 0, Number(old && old.updatedAt) || 0, Date.now());
      if (!next.pwdHash && old && old.pwdHash) next.pwdHash = old.pwdHash;
      delete next.sample;
      db.members[m.id] = next;
      db.updatedAt = Date.now();
      save();
      return json(res, 200, { ok: true, updatedAt: next.updatedAt });
    }

    /* 小屋信息 */
    if (p === '/api/room' && req.method === 'POST') {
      const b = await readBody(req);
      if (!b.room) return json(res, 400, { ok: false, msg: '缺少小屋信息。' });
      db.room = Object.assign({}, b.room, { updatedAt: Date.now() });
      db.updatedAt = Date.now();
      save();
      return json(res, 200, { ok: true });
    }

    if (p === '/api/message' && req.method === 'POST') {
      const b = await readBody(req);
      const m = b.message;
      if (!m || !m.id) return json(res, 400, { ok: false, msg: '缺少内容。' });
      db.messages[m.id] = Object.assign({}, m, { likes: Array.isArray(m.likes) ? m.likes : [] });
      db.updatedAt = Date.now();
      save();
      return json(res, 200, { ok: true });
    }

    if (p === '/api/messages/clear' && req.method === 'POST') {
      db.messages = {};
      db.updatedAt = Date.now();
      save();
      return json(res, 200, { ok: true });
    }

    if (p === '/api/like' && req.method === 'POST') {
      const b = await readBody(req);
      const m = db.messages[b.id];
      if (!m) return json(res, 404, { ok: false, msg: '这句话不在了。' });
      m.likes = Array.isArray(m.likes) ? m.likes : [];
      const who = b.memberId || b.roomId;
      const i = m.likes.indexOf(who);
      if (i >= 0) m.likes.splice(i, 1); else if (who) m.likes.push(who);
      save();
      return json(res, 200, { ok: true, likes: m.likes });
    }

    if (req.method === 'GET') return serveStatic(req, res, p);

    json(res, 404, { ok: false, msg: '没有这个接口。' });
  } catch (e) {
    json(res, 400, { ok: false, msg: e.message === 'too large' ? '上传的东西太大了。' : '请求看不懂：' + e.message });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  const nets = os.networkInterfaces();
  const ips = [];
  Object.values(nets).forEach((list) => (list || []).forEach((n) => {
    if (n.family === 'IPv4' && !n.internal) ips.push(n.address);
  }));
  const line = '─'.repeat(56);
  console.log('\n' + line);
  console.log('  一室烟火 · 花园　' + ((db.room && db.room.no) || '梅园6舍505') + ' 的局域网服务已启动');
  console.log(line);
  console.log('  本机：   http://127.0.0.1:' + PORT);
  ips.forEach((ip) => console.log('  同一 WiFi： http://' + ip + ':' + PORT));
  console.log(line);
  console.log('  把「同一 WiFi」那一行发到群里，大家打开就是同一片树林。');
  console.log('  数据保存在：data/store.json（可随时备份）');
  console.log('  按 Ctrl + C 结束。\n');
});

process.on('SIGINT', () => {
  try {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    fs.writeFileSync(STORE, JSON.stringify(db), 'utf8');
  } catch (e) {}
  console.log('\n保存好了，再见。');
  process.exit(0);
});
