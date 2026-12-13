/* ============================================================
 * 一室烟火 · 花园  —  core.js
 * 数据、账号、计分、同步。无依赖，file:// 直接可用。
 * ============================================================ */
(function () {
  'use strict';

  const App = (window.App = window.App || {});
  const KEY = 'hyhy.roomgarden.v1';
  const API_KEY = 'hyhy.roomgarden.api';

  /* ---------------- 工具 ---------------- */
  const U = (App.util = {
    $: (s, r) => (r || document).querySelector(s),
    $$: (s, r) => Array.from((r || document).querySelectorAll(s)),
    uid(prefix) {
      return (prefix || 'id') + '_' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
    },
    esc(s) {
      return String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    },
    pad(n) { return String(n).padStart(2, '0'); },
    dateKey(d) {
      d = d || new Date();
      return d.getFullYear() + '-' + U.pad(d.getMonth() + 1) + '-' + U.pad(d.getDate());
    },
    today() { return U.dateKey(new Date()); },
    addDays(key, n) {
      const d = new Date(key + 'T12:00:00');
      d.setDate(d.getDate() + n);
      return U.dateKey(d);
    },
    weekday(key) { return '日一二三四五六'[new Date(key + 'T12:00:00').getDay()]; },
    shortDate(key) { const p = key.split('-'); return +p[1] + '月' + +p[2] + '日'; },
    hm(ts) { const d = new Date(ts); return U.pad(d.getHours()) + ':' + U.pad(d.getMinutes()); },
    parseHM(str) { const m = /^(\d{1,2}):(\d{2})$/.exec(str || ''); return m ? +m[1] * 60 + +m[2] : null; },
    fmHM(mins) { return U.pad(Math.floor(mins / 60)) + ':' + U.pad(mins % 60); },
    nowHM() { const d = new Date(); return U.pad(d.getHours()) + ':' + U.pad(d.getMinutes()); },
    clamp(v, a, b) { return Math.max(a, Math.min(b, v)); },
    hash(str) {
      // 轻量哈希，仅用于本机演示级口令，不是加密方案
      let h1 = 0x811c9dc5, h2 = 0x1000193;
      for (let i = 0; i < str.length; i++) {
        const c = str.charCodeAt(i);
        h1 = (h1 ^ c) >>> 0; h1 = Math.imul(h1, 16777619) >>> 0;
        h2 = (h2 + c * (i + 7)) >>> 0; h2 = Math.imul(h2, 2654435761) >>> 0;
      }
      return (h1.toString(16) + h2.toString(16)).padStart(16, '0');
    },
    seedNum(str) {
      let h = 2166136261;
      for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
      return h >>> 0;
    },
    ago(ts) {
      const s = Math.max(1, Math.floor((Date.now() - ts) / 1000));
      if (s < 60) return '刚刚';
      if (s < 3600) return Math.floor(s / 60) + ' 分钟前';
      if (s < 86400) return Math.floor(s / 3600) + ' 小时前';
      if (s < 86400 * 7) return Math.floor(s / 86400) + ' 天前';
      const d = new Date(ts);
      return (d.getMonth() + 1) + '月' + d.getDate() + '日';
    },
    debounce(fn, wait) {
      let t; return function (...a) { clearTimeout(t); t = setTimeout(() => fn.apply(this, a), wait); };
    },
    download(name, text) {
      const blob = new Blob([text], { type: 'application/json;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = name; a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    },
    readFile(file) {
      return new Promise((res, rej) => {
        const fr = new FileReader();
        fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsText(file, 'utf-8');
      });
    },
    compressImage(file, maxW, quality) {
      maxW = maxW || 900; quality = quality || 0.7;
      return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(file);
        const img = new Image();
        img.onload = () => {
          let w = img.naturalWidth, h = img.naturalHeight;
          const scale = Math.min(1, maxW / w);
          w = Math.round(w * scale); h = Math.round(h * scale);
          const cv = document.createElement('canvas');
          cv.width = w; cv.height = h;
          const ctx = cv.getContext('2d');
          ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
          ctx.drawImage(img, 0, 0, w, h);
          URL.revokeObjectURL(url);
          resolve(cv.toDataURL('image/jpeg', quality));
        };
        img.onerror = (e) => { URL.revokeObjectURL(url); reject(e); };
        img.src = url;
      });
    },
    bytes(n) {
      if (n < 1024) return n + ' B';
      if (n < 1048576) return (n / 1024).toFixed(0) + ' KB';
      return (n / 1048576).toFixed(1) + ' MB';
    },
  });

  /* ---------------- 计分规则 ---------------- */
  const WAKE_TIERS = [
    { until: 5 * 60 + 59, pts: 15, name: '星子还没走' },
    { until: 6 * 60 + 29, pts: 15, name: '破晓' },
    { until: 6 * 60 + 59, pts: 13, name: '晨光' },
    { until: 7 * 60 + 29, pts: 11, name: '好早' },
    { until: 7 * 60 + 59, pts: 9, name: '尚早' },
    { until: 8 * 60 + 29, pts: 7, name: '不慌' },
    { until: 8 * 60 + 59, pts: 5, name: '有点晚' },
    { until: 9 * 60 + 29, pts: 3, name: '踩线' },
    { until: 24 * 60, pts: 1, name: '自然醒' },
  ];

  const CHECK_ITEMS = [
    { k: 'load', g: '用电安全', t: '插排没有串接，总功率不超载', d: '一个插排只带小功率设备，不接第二个插排。' },
    { k: 'power', g: '用电安全', t: '没有违规大功率电器', d: '热得快、电炉、电饭锅、卷发棒之类一律不在寝室出现。' },
    { k: 'wire', g: '用电安全', t: '电线无破损，插座不发烫', d: '摸一下插头与插排表面，发热、发黄就是隐患。' },
    { k: 'idle', g: '用电安全', t: '不用时已经拔掉插头', d: '充电器、台灯、吹风机，人走断电。' },
    { k: 'battery', g: '用电安全', t: '没有电动车电池在室内充电或存放', d: '这条没得商量，楼道里充。' },
    { k: 'fire', g: '环境与通道', t: '阳台、桌面没有可燃物堆积', d: '纸箱、旧书、塑料袋堆在插座旁最危险。' },
    { k: 'exit', g: '环境与通道', t: '门口与通道畅通，没堆杂物', d: '消防通道和安全出口任何时候都不占。' },
    { k: 'exit2', g: '环境与通道', t: '知道灭火器位置，会开安全门', d: '知道最近的灭火器和疏散路线在哪。' },
    { k: 'clean', g: '环境与通道', t: '床铺、地面、卫生间整洁', d: '本周的卫生轮值真的落地了。' },
    { k: 'lock', g: '环境与通道', t: '门窗门锁完好，离寝断水断电', d: '最后走的人负责回头看一眼。' },
  ];

  const GOALS = [
    { k: 'lib', t: '去图书馆自习', pts: 8, icon: '📖', tag: '学风' },
    { k: 'vol', t: '参加志愿活动', pts: 10, icon: '🤝', tag: '公益' },
    { k: 'run', t: '运动打卡 / 夜跑', pts: 5, icon: '🏃', tag: '文体' },
    { k: 'read', t: '开一场寝室读书会', pts: 6, icon: '🕯️', tag: '内建' },
    { k: 'cook', t: '一起做一顿饭 / 煮一杯热饮', pts: 4, icon: '☕', tag: '烟火' },
    { k: 'craft', t: '手工 / 旧物改造', pts: 6, icon: '🪡', tag: '劳动' },
    { k: 'study', t: '集体自习或互相讲题', pts: 6, icon: '🖊️', tag: '学风' },
    { k: 'club', t: '参加社团 / 文体活动', pts: 6, icon: '🎬', tag: '文体' },
    { k: 'talk', t: '一次认真的长谈', pts: 6, icon: '🌙', tag: '内建' },
    { k: 'help', t: '帮室友做一件小事', pts: 4, icon: '🍊', tag: '内建' },
    { k: 'visit', t: '接待一次来访 / 走访', pts: 5, icon: '🚪', tag: '公约' },
    { k: 'clean', t: '集体大扫除', pts: 7, icon: '🧹', tag: '公约' },
  ];

  const STAGES = [
    { at: 0, key: 'seed', name: '一捧种子', desc: '还没破土，但已经把期待埋好了。' },
    { at: 1, key: 'sprout', name: '破土', desc: '第一片嫩叶顶开了土。' },
    { at: 160, key: 'bud', name: '抽芽', desc: '枝叶开始认得这间屋子的光。' },
    { at: 300, key: 'sapling', name: '小苗', desc: '风一吹会晃，但站得住了。' },
    { at: 480, key: 'young', name: '小树', desc: '开始有树的形状了。' },
    { at: 700, key: 'lush', name: '枝繁', desc: '叶子和日子一起变密。' },
    { at: 950, key: 'bloom', name: '开花', desc: '有花开了，室友都来看。' },
    { at: 1250, key: 'fruit', name: '结果', desc: '结果子的树，会把甜分给路过的人。' },
    { at: 1600, key: 'glow', name: '满树星火', desc: '夜里也亮着，像这间寝室一样。' },
  ];

  const CULTURE = { photo: 5, photoMax: 3, diary: 6, diaryLong: 2, msg: 2, msgMax: 2, goalCap: 30, goalMaxDay: 5 };

  const S = (App.score = {
    WAKE_TIERS, CHECK_ITEMS, GOALS, STAGES, CULTURE,

    wake(timeStr) {
      const m = U.parseHM(timeStr);
      if (m == null) return { pts: 0, name: '—' };
      const tier = WAKE_TIERS.find((t) => m <= t.until) || WAKE_TIERS[WAKE_TIERS.length - 1];
      return { pts: tier.pts, name: tier.name, mins: m };
    },
    streakBonus(streak) { return U.clamp((streak - 1) * 2, 0, 10); },

    check(checkedKeys, noteLen) {
      const count = (checkedKeys || []).length;
      const rate = Math.round((count / CHECK_ITEMS.length) * 100);
      const base = Math.round((count / CHECK_ITEMS.length) * 10);
      const allBonus = count === CHECK_ITEMS.length ? 4 : 0;
      const noteBonus = (noteLen || 0) >= 20 ? 2 : 0;
      return { pts: base + allBonus + noteBonus, rate, base, allBonus, noteBonus, count };
    },

    goal(key) { return GOALS.find((g) => g.k === key) || null; },

    stage(growth, scale) {
      scale = scale || 1;
      const at = (i) => Math.round(STAGES[i].at * scale);
      let i = 0;
      for (let k = 0; k < STAGES.length; k++) if (growth >= at(k)) i = k;
      const cur = Object.assign({}, STAGES[i], { at: at(i) });
      const next = STAGES[i + 1] ? Object.assign({}, STAGES[i + 1], { at: at(i + 1) }) : null;
      return {
        index: i, cur, next,
        progress: next ? U.clamp((growth - cur.at) / (next.at - cur.at), 0, 1) : 1,
      };
    },
  });

/* ---------------- 状态 ---------------- */
const DB = (App.db = { state: null, lastSaveError: 0 });
const ROOM_DEFAULT = { no: '梅园6舍505', name: '一室烟火', motto: '接受不完美，但一直在变好的路上' };
const ROOM_SCALE = 2.5; // 小屋合种树的门槛 = 个人门槛 × 2.5（约四个人一起长八天开花）
S.ROOM_SCALE = ROOM_SCALE;

function blank() {
  return {
    v: 2,
    session: { memberId: null },
    room: Object.assign({}, ROOM_DEFAULT),
    members: [],
    messages: [],
    meta: { createdAt: Date.now() },
  };
}

/** 兼容上一版「一间寝室一个账号」的数据：把寝室记录迁移成成员 */
function normalize(st) {
  if (!st || typeof st !== 'object') return blank();
  if (Array.isArray(st.rooms) && !Array.isArray(st.members)) {
    const first = st.rooms.find((r) => !r.sample) || st.rooms[0] || {};
    st.members = st.rooms.filter((r) => !r.sample).map((r) => ({
      id: r.id,
      name: r.name || r.roomNo || '室友',
      avatar: r.avatar || '🌿',
      motto: r.motto || '',
      pwdHash: r.pwdHash || '',
      createdAt: r.createdAt || Date.now(),
      updatedAt: r.updatedAt || Date.now(),
      wake: r.wake || {},
      checks: r.checks || [],
      goals: r.goals || [],
      diaries: (r.diaries || []).map((d) => Object.assign({}, d, { authorId: r.id })),
      photos: (r.photos || []).map((p) => Object.assign({}, p, { authorId: r.id })),
    }));
    st.room = Object.assign({}, ROOM_DEFAULT, {
      no: first.roomNo || ROOM_DEFAULT.no,
      name: first.roomName || ROOM_DEFAULT.name,
      motto: first.motto || ROOM_DEFAULT.motto,
    });
    if (st.session && st.session.roomId) st.session = { memberId: st.session.roomId };
    delete st.rooms;
    st.v = 2;
  }
  if (!Array.isArray(st.members)) st.members = [];
  if (!Array.isArray(st.messages)) st.messages = [];
  if (!st.session || typeof st.session !== 'object') st.session = { memberId: null };
  if (typeof st.session.memberId === 'undefined' && st.session.roomId) st.session.memberId = st.session.roomId;
  if (!st.room || typeof st.room !== 'object') st.room = Object.assign({}, ROOM_DEFAULT);
  st.room = Object.assign({}, ROOM_DEFAULT, st.room);
  st.messages.forEach((m) => {
    if (m.roomId && !m.memberId) m.memberId = m.roomId;
    m.likes = Array.isArray(m.likes) ? m.likes : [];
  });
  // 旧版本自带的示例寄语，一律清掉
  st.messages = st.messages.filter((m) => !m.sample);
  st.members.forEach((m) => {
    m.wake = m.wake || {}; m.checks = m.checks || []; m.goals = m.goals || [];
    m.diaries = m.diaries || []; m.photos = m.photos || [];
  });
  return st;
}

DB.load = function () {
  let raw = null;
  try { raw = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { raw = null; }
  const legacy = !!(raw && (raw.rooms || raw.v !== 2)); // normalize 会就地改动 raw，先记下来
  DB.state = normalize(raw);
  if (legacy) DB.save();
  return DB.state;
};

DB.save = function () {
  try {
    localStorage.setItem(KEY, JSON.stringify(DB.state));
    DB.lastSaveError = 0;
    return true;
  } catch (e) {
    if (Date.now() - DB.lastSaveError > 4000) {
      DB.lastSaveError = Date.now();
      App.toast && App.toast('本机存储满了，旧照片可以删几张，或用「联网模式」保存。', 'warn', 5200);
    }
    return false;
  }
};

DB.member = function (id) {
  const st = DB.state;
  return (st && st.members.find((m) => m.id === id)) || null;
};
DB.current = function () { return DB.state ? DB.member(DB.state.session.memberId) : null; };
DB.members = function () {
  return (DB.state ? DB.state.members : []).slice().sort((a, b) => DB.growth(b) - DB.growth(a));
};
DB.room = function () { return DB.state ? DB.state.room : Object.assign({}, ROOM_DEFAULT); };

function newMemberObj(p) {
  return {
    id: U.uid('mb'),
    name: p.name,
    avatar: p.avatar || '🌿',
    motto: p.motto || '',
    pwdHash: p.pwdHash || '',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    wake: {},
    checks: [],
    goals: [],
    diaries: [],
    photos: [],
  };
}

DB.register = function ({ name, pwd, avatar, motto }) {
  const st = DB.state;
  const nm = String(name || '').trim();
  if (nm.length < 1) return { ok: false, msg: '先给自己起个名字，室友要认得出。' };
  if (nm.length > 8) return { ok: false, msg: '名字短一点，8 个字以内。' };
  if (!pwd || pwd.length < 4) return { ok: false, msg: '口令至少 4 位，方便记。' };
  if (st.members.some((m) => m.name === nm)) return { ok: false, msg: '这个名字已经被用了，换一个，或者直接登录。' };
  const m = newMemberObj({ name: nm, avatar, motto, pwdHash: U.hash(nm + '::' + pwd) });
  st.members.push(m);
  st.session.memberId = m.id;
  DB.save();
  return { ok: true, member: m };
};

DB.login = function (name, pwd) {
  const st = DB.state;
  const nm = String(name || '').trim();
  const m = st.members.find((x) => x.name === nm);
  if (!m) return { ok: false, notFound: true, msg: '这间屋子里还没有这个名字，先种一棵吧。' };
  if (!m.pwdHash) return { ok: false, remote: true, member: m };
  if (m.pwdHash !== U.hash(nm + '::' + pwd)) return { ok: false, msg: '口令不对，再想想。' };
  st.session.memberId = m.id;
  DB.save();
  return { ok: true, member: m };
};

DB.logout = function () {
  DB.state.session.memberId = null;
  DB.save();
};

DB.touch = function (m) {
  if (m) m.updatedAt = Date.now();
  DB.save();
  App.api.pushSoon();
};

/** 改名字 / 改口令：必须验当前口令，然后重算哈希 */
DB.changeCredentials = function (m, { currentPwd, newName, newPwd }) {
  if (m.pwdHash && m.pwdHash !== U.hash(m.name + '::' + currentPwd)) return { ok: false, msg: '当前口令不对。' };
  const nm = String(newName || m.name).trim();
  if (!nm) return { ok: false, msg: '名字不能空着。' };
  if (nm !== m.name && DB.state.members.some((x) => x.id !== m.id && x.name === nm)) return { ok: false, msg: '这个名字被占了。' };
  const pwd = newPwd || currentPwd;
  if (!pwd || pwd.length < 4) return { ok: false, msg: '口令至少 4 位。' };
  m.name = nm;
  m.pwdHash = U.hash(nm + '::' + pwd);
  m.updatedAt = Date.now();
  DB.save();
  return { ok: true };
};

/* ---------------- 派生数据 ---------------- */
DB.growth = function (m) {
  if (!m) return 0;
  let g = 0;
  Object.keys(m.wake || {}).forEach((k) => { g += (m.wake[k].pts || 0); });
  (m.checks || []).forEach((c) => { g += c.pts || 0; });
  (m.goals || []).forEach((c) => { g += c.pts || 0; });
  (m.diaries || []).forEach((c) => { g += c.pts || 0; });
  (m.photos || []).forEach((c) => { g += c.pts || 0; });
  const today = U.today();
  const allMsgs = (DB.state && DB.state.messages) || [];
  const msgs = allMsgs.filter((x) => x.memberId === m.id && x.date === today);
  g += Math.min(CULTURE.msgMax, msgs.length) * CULTURE.msg;
  return g;
};

DB.streak = function (m) {
  if (!m || !m.wake) return 0;
  let start = U.today();
  if (!m.wake[start]) start = U.addDays(start, -1);
  let n = 0;
  while (m.wake[start] && n < 400) { n++; start = U.addDays(start, -1); }
  return n;
};

DB.bestStreak = function (m) {
  const keys = Object.keys((m && m.wake) || {}).sort();
  let best = 0, cur = 0, prev = null;
  keys.forEach((k) => { cur = prev && U.addDays(prev, 1) === k ? cur + 1 : 1; best = Math.max(best, cur); prev = k; });
  return best;
};

DB.dayPts = function (m, dayKey) {
  if (!m) return 0;
  let g = 0;
  if (m.wake[dayKey]) g += m.wake[dayKey].pts || 0;
  ['checks', 'goals', 'diaries', 'photos'].forEach((f) => {
    (m[f] || []).forEach((x) => { if (x.date === dayKey) g += x.pts || 0; });
  });
  if (dayKey === U.today()) {
    const msgs = ((DB.state && DB.state.messages) || []).filter((x) => x.memberId === m.id && x.date === dayKey);
    g += Math.min(CULTURE.msgMax, msgs.length) * CULTURE.msg;
  }
  return g;
};

DB.stats = function (m) {
  const growth = DB.growth(m);
  const stage = S.stage(growth);
  const today = U.today();
  const week = [];
  for (let i = 6; i >= 0; i--) { const k = U.addDays(today, -i); week.push({ date: k, pts: DB.dayPts(m, k) }); }
  const all = [];
  (m.checks || []).forEach((c) => all.push({ type: 'check', at: c.at, pts: c.pts, date: c.date }));
  (m.goals || []).forEach((c) => all.push({ type: 'goal', at: c.at, pts: c.pts, date: c.date, key: c.key }));
  (m.diaries || []).forEach((c) => all.push({ type: 'diary', at: c.at, pts: c.pts, date: c.date }));
  (m.photos || []).forEach((c) => all.push({ type: 'photo', at: c.at, pts: c.pts, date: c.date }));
  Object.keys(m.wake || {}).forEach((k) => all.push({ type: 'wake', at: m.wake[k].at, pts: m.wake[k].pts, date: k, time: m.wake[k].time }));
  all.sort((a, b) => (b.at || 0) - (a.at || 0));
  const c = { wake: 0, check: 0, goal: 0, diary: 0, photo: 0 };
  all.forEach((x) => { c[x.type] = (c[x.type] || 0) + 1; });
  return {
    growth, stage, streak: DB.streak(m), bestStreak: DB.bestStreak(m),
    todayPts: DB.dayPts(m, today), week,
    today: {
      wake: m.wake[today] || null,
      check: (m.checks || []).filter((x) => x.date === today)[0] || null,
      goals: (m.goals || []).filter((x) => x.date === today),
      photos: (m.photos || []).filter((x) => x.date === today),
      diary: (m.diaries || []).filter((x) => x.date === today)[0] || null,
      msgs: ((DB.state && DB.state.messages) || []).filter((x) => x.memberId === m.id && x.date === today),
    },
    counts: c, timeline: all,
  };
};

/** 小屋的合计：一棵合种的树 */
DB.roomStats = function () {
  const members = DB.state ? DB.state.members : [];
  const today = U.today();
  const msgList = (DB.state && DB.state.messages) || [];
  const growth = members.reduce((a, m) => a + DB.growth(m), 0);
  const wokeToday = members.filter((m) => m.wake[today]).sort((a, b) => U.parseHM(a.wake[today].time) - U.parseHM(b.wake[today].time));
  const checkedToday = members.filter((m) => (m.checks || []).some((x) => x.date === today));
  const photoAll = [], diaryAll = [];
  members.forEach((m) => {
    (m.photos || []).forEach((p) => photoAll.push(Object.assign({}, p, { authorId: m.id, authorName: m.name, authorAvatar: m.avatar })));
    (m.diaries || []).forEach((d) => diaryAll.push(Object.assign({}, d, { authorId: m.id, authorName: m.name, authorAvatar: m.avatar })));
  });
  photoAll.sort((a, b) => b.at - a.at);
  diaryAll.sort((a, b) => b.at - a.at);
  return {
    room: DB.room(),
    members,
    count: members.length,
    growth,
    stage: S.stage(growth, ROOM_SCALE),
    todayPts: members.reduce((a, m) => a + DB.dayPts(m, today), 0),
    wokeToday,
    checkedToday,
    photos: photoAll,
    diaries: diaryAll,
    messages: msgList,
    totals: {
      wake: members.reduce((a, m) => a + Object.keys(m.wake).length, 0),
      check: members.reduce((a, m) => a + (m.checks || []).length, 0),
      goal: members.reduce((a, m) => a + (m.goals || []).length, 0),
      photo: photoAll.length,
      diary: diaryAll.length,
      msg: msgList.length,
    },
  };
};

const BADGES = (App.badges = [
  { k: 'dawn', name: '破晓者', icon: '🌅', desc: '在 6:00 前签下一次晨光', test: (m) => Object.keys(m.wake).some((k) => U.parseHM(m.wake[k].time) < 360) },
  { k: 'streak7', name: '从不赖床', icon: '⏰', desc: '连续早起 7 天', test: (m) => DB.streak(m) >= 7 || DB.bestStreak(m) >= 7 },
  { k: 'safety5', name: '安全守护', icon: '🧯', desc: '累计 5 次满项巡检', test: (m) => m.checks.filter((c) => (c.keys || []).length >= CHECK_ITEMS.length).length >= 5 },
  { k: 'lib10', name: '书香门第', icon: '📚', desc: '图书馆自习累计 10 次', test: (m) => m.goals.filter((g) => g.key === 'lib').length >= 10 },
  { k: 'vol3', name: '热心肠', icon: '🤝', desc: '参加 3 次志愿活动', test: (m) => m.goals.filter((g) => g.key === 'vol').length >= 3 },
  { k: 'diary7', name: '记日子的人', icon: '🖋️', desc: '写下 7 篇寝室日记', test: (m) => m.diaries.length >= 7 },
  { k: 'photo9', name: '生活家', icon: '📷', desc: '上传 9 张团建照片', test: (m) => m.photos.length >= 9 },
  { k: 'wish5', name: '留话的人', icon: '💌', desc: '在寄语墙上留下 5 句话', test: (m) => ((DB.state && DB.state.messages) || []).filter((x) => x.memberId === m.id).length >= 5 },
  { k: 'bloom', name: '开花的树', icon: '🌸', desc: '自己的树养到「开花」', test: (m) => DB.growth(m) >= 950 },
  { k: 'allround', name: '五边形', icon: '✦', desc: '四种记录都不少于 5 条', test: (m) => m.checks.length >= 5 && m.goals.length >= 5 && m.diaries.length >= 5 && m.photos.length >= 5 },
]);

DB.badges = function (m) {
  return BADGES.map((b) => { let got = false; try { got = !!b.test(m); } catch (e) { got = false; } return Object.assign({ got }, b); });
};

/* ---------------- 同步层（局域网服务器 / 本机） ---------------- */
const API = (App.api = {
  base: null, online: false, lastSync: 0, busy: false, listeners: [],
  manualBase() { try { return localStorage.getItem(API_KEY) || ''; } catch (e) { return ''; } },
  setManualBase(b) { try { b ? localStorage.setItem(API_KEY, b) : localStorage.removeItem(API_KEY); } catch (e) {} },

  candidates() {
    const out = [];
    const manual = API.manualBase();
    if (manual) out.push(manual.replace(/\/$/, ''));
    if (/^https?:/.test(location.protocol)) out.push(location.origin);
    out.push('http://127.0.0.1:8787');
    return Array.from(new Set(out));
  },

  async fetchJSON(path, opts, ms) {
    const ctl = new AbortController();
    const timer = setTimeout(() => ctl.abort(), ms || 4000);
    try {
      const res = await fetch(API.base + path, Object.assign({ signal: ctl.signal, headers: { 'Content-Type': 'application/json' } }, opts));
      if (!res.ok) throw new Error('HTTP ' + res.status);
      return await res.json();
    } finally { clearTimeout(timer); }
  },

  async detect() {
    if (API.detecting) return API.detecting;
    API.detecting = (async () => {
      for (const base of API.candidates()) {
        try {
          const ctl = new AbortController();
          const t = setTimeout(() => ctl.abort(), 1200);
          const res = await fetch(base + '/api/ping', { signal: ctl.signal });
          clearTimeout(t);
          if (!res.ok) continue;
          const j = await res.json();
          if (j && j.ok) { API.base = base; API.online = true; API.emit(); return true; }
        } catch (e) { /* 试下一个 */ }
      }
      API.online = false; API.emit();
      return false;
    })();
    return API.detecting;
  },

  emit() { API.listeners.forEach((f) => { try { f(API); } catch (e) {} }); },
  onChange(fn) { API.listeners.push(fn); },

  async pull() {
    if (!API.online) return false;
    try {
      const j = await API.fetchJSON('/api/state');
      if (!j || !j.ok) return false;
      API.merge(j);
      API.lastSync = Date.now();
      API.emit();
      return true;
    } catch (e) { API.online = false; API.emit(); return false; }
  },

  merge(remote) {
    const st = DB.state;
    const remoteMembers = remote.members || remote.rooms || [];
    remoteMembers.forEach((rm) => {
      if (!rm || !rm.id) return;
      const local = st.members.find((m) => m.id === rm.id);
      if (!local) { st.members.push(rm); return; }
      if ((rm.updatedAt || 0) > (local.updatedAt || 0)) {
        const pwdHash = local.pwdHash;
        Object.assign(local, rm);
        if (!local.pwdHash) local.pwdHash = pwdHash;
      }
    });
    (remote.messages || []).forEach((rm) => {
      if (!rm || !rm.id) return;
      const local = st.messages.find((m) => m.id === rm.id);
      if (!local) st.messages.push(rm);
      else local.likes = rm.likes || local.likes;
    });
    if (remote.room && remote.room.updatedAt && (!st.room.updatedAt || remote.room.updatedAt > st.room.updatedAt)) {
      st.room = Object.assign({}, st.room, remote.room);
    }
    DB.save();
  },

  publicMember(m) {
    const c = Object.assign({}, m);
    delete c.pwdHash;
    return c;
  },

  async pushMember(m) {
    if (!API.online || !m) return false;
    try {
      await API.fetchJSON('/api/member', { method: 'POST', body: JSON.stringify({ member: m }) }, 12000);
      API.lastSync = Date.now();
      return true;
    } catch (e) { return false; }
  },

  pushSoon: U.debounce(() => {
    const m = DB.current();
    if (m && API.online) API.pushMember(m);
  }, 900),

  async pushRoom(room) {
    if (!API.online || !room) return false;
    try { await API.fetchJSON('/api/room', { method: 'POST', body: JSON.stringify({ room }) }, 6000); return true; } catch (e) { return false; }
  },

  async auth(name, pwdHash) {
    if (!API.online) return null;
    try {
      return await API.fetchJSON('/api/auth', { method: 'POST', body: JSON.stringify({ name, pwdHash }) }, 6000);
    } catch (e) { return null; }
  },

  async pushMessage(m) {
    if (!API.online) return false;
    try { await API.fetchJSON('/api/message', { method: 'POST', body: JSON.stringify({ message: m }) }, 8000); return true; } catch (e) { return false; }
  },

  async likeMessage(id, memberId) {
    if (!API.online) return false;
    try {
      const j = await API.fetchJSON('/api/like', { method: 'POST', body: JSON.stringify({ id, memberId }) }, 8000);
      const m = DB.state.messages.find((x) => x.id === id);
      if (m && j && j.likes) { m.likes = j.likes; DB.save(); }
      return true;
    } catch (e) { return false; }
  },

  async clearMessages() {
    if (!API.online) return false;
    try { await API.fetchJSON('/api/messages/clear', { method: 'POST', body: '{}' }, 8000); return true; } catch (e) { return false; }
  },

  async syncAll() {
    if (!API.online) { const ok = await API.detect(); if (!ok) return false; }
    const st = DB.state;
    for (const m of st.members) await API.pushMember(m);
    await API.pushRoom(st.room);
    await API.pull();
    return true;
  },
});

/* ---------------- 消息（寄语墙） ---------------- */
App.messages = {
  list(filter) {
    let arr = (DB.state.messages || []).slice();
    if (filter && filter !== 'all') arr = arr.filter((m) => m.tag === filter);
    return arr.sort((a, b) => (b.at || 0) - (a.at || 0));
  },
  add({ text, tag }) {
    const me = DB.current();
    if (!me) return { ok: false, msg: '先登录。' };
    text = String(text || '').trim();
    if (!text) return { ok: false, msg: '写点什么吧，一句话也行。' };
    if (text.length > 140) return { ok: false, msg: '140 字以内就好。' };
    const today = U.today();
    const mine = DB.state.messages.filter((m) => m.memberId === me.id && m.date === today);
    if (mine.length >= CULTURE.msgMax) return { ok: false, msg: '今天已经留下 ' + CULTURE.msgMax + ' 句话了，明天再说。' };
    const m = {
      id: U.uid('msg'), memberId: me.id, memberName: me.name, avatar: me.avatar,
      text, tag: tag || '给自己', at: Date.now(), date: today, likes: [],
    };
    DB.state.messages.push(m);
    DB.touch(me);
    API.pushMessage(m);
    return { ok: true, msg: m };
  },
  like(id) {
    const me = DB.current();
    if (!me) return false;
    const m = DB.state.messages.find((x) => x.id === id);
    if (!m) return false;
    m.likes = m.likes || [];
    const i = m.likes.indexOf(me.id);
    if (i >= 0) m.likes.splice(i, 1); else m.likes.push(me.id);
    DB.save();
    API.likeMessage(id, me.id);
    return true;
  },
  remove(id) {
    const me = DB.current();
    const st = DB.state;
    const m = st.messages.find((x) => x.id === id);
    if (!m || !me || m.memberId !== me.id) return false;
    st.messages = st.messages.filter((x) => x.id !== id);
    DB.save();
    return true;
  },
  clearAll() {
    const st = DB.state;
    if (!st || !st.messages.length) return false;
    st.messages = [];
    DB.save();
    API.clearMessages();
    return true;
  },
};
})();

