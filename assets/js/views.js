/* ============================================================
 * 一室烟火 · 花园  —  views.js
 * 页面渲染。每个视图返回 HTML 字符串，mount 里接交互。
 * ============================================================ */
(function () {
  'use strict';
  const App = window.App;
  const U = App.util, S = App.score, DB = App.db;
  const ui = (App.uiState = App.uiState || { cultureTab: 'photo', wishFilter: 'all', boardScope: 'all' });

  /* ---------------- 图标 ---------------- */
  const ICO = {
    home: 'M4 11.2 12 4l8 7.2V20a1 1 0 0 1-1 1h-4.6v-6.2H9.6V21H5a1 1 0 0 1-1-1z',
    sun: 'M12 16.6a4.6 4.6 0 1 0 0-9.2 4.6 4.6 0 0 0 0 9.2ZM12 2.4v2M12 19.6v2M2.4 12h2M19.6 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4',
    shield: 'M12 3.2l6.8 2.7v5.3c0 4.1-2.8 7.4-6.8 9.1-4-1.7-6.8-5-6.8-9.1V5.9zM9.3 12.1l2 2 3.5-3.7',
    target: 'M12 20.8a8.8 8.8 0 1 0 0-17.6 8.8 8.8 0 0 0 0 17.6ZM12 16.2a4.2 4.2 0 1 0 0-8.4 4.2 4.2 0 0 0 0 8.4Z',
    image: 'M4 5.6h16v12.8H4zM4 15.2l4.4-4.4 3.4 3.4 3-2.5 4.2 3.8',
    mail: 'M3.6 6.6h16.8v10.8H3.6zM4.2 7.2l7.8 5.8 7.8-5.8',
    flower: 'M12 14.2c2.4 0 4.3-1.7 4.3-3.9S14.4 6.4 12 6.4 7.7 8.1 7.7 10.3s1.9 3.9 4.3 3.9ZM12 14.2V21M12 17.2c-2.4 0-3.8-1.3-3.8-3.3 2.2 0 3.8 1.1 3.8 3.3ZM12 17.2c2.4 0 3.8-1.3 3.8-3.3-2.2 0-3.8 1.1-3.8 3.3Z',
    book: 'M5 4.6h5.4A2.6 2.6 0 0 1 13 7.2V20a2.4 2.4 0 0 0-2.4-2.2H5zM19 4.6h-3.6A2.6 2.6 0 0 0 13 7.2V20a2.4 2.4 0 0 1 2.4-2.2H19z',
    leaf: 'M20 4c0 8-5 13-12 13a5 5 0 0 1-4-1.6C5 8 11 4 20 4ZM4 20c2-6 6-9 12-11',
    drop: 'M12 3.4s5.4 5.6 5.4 9.2a5.4 5.4 0 0 1-10.8 0c0-3.6 5.4-9.2 5.4-9.2Z',
    clock: 'M12 20.6a8.6 8.6 0 1 0 0-17.2 8.6 8.6 0 0 0 0 17.2ZM12 7.4V12l3 1.8',
    spark: 'M12 3.6l1.7 5 5.1 1.6-5.1 1.6-1.7 5-1.7-5-5.1-1.6 5.1-1.6zM18.6 16.4l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z',
    plus: 'M12 5.4v13.2M5.4 12h13.2',
    sync: 'M20 12a8 8 0 0 1-13.6 5.7M4 12a8 8 0 0 1 13.6-5.7M4 17.6V13h4.6M20 6.4V11h-4.6',
    arrow: 'M5 12h13M13 6.6 18.4 12 13 17.4',
    check: 'M5 12.6 9.6 17 19 6.7',
    x: 'M6 6l12 12M18 6 6 18',
    gear: 'M12 15.2a3.2 3.2 0 1 0 0-6.4 3.2 3.2 0 0 0 0 6.4ZM19.4 12a7.4 7.4 0 0 0-.1-1.1l2-1.5-1.9-3.3-2.3 1a7.3 7.3 0 0 0-1.9-1.1L14.8 3.6h-3.6l-.4 2.4a7.3 7.3 0 0 0-1.9 1.1l-2.3-1-1.9 3.3 2 1.5a7.4 7.4 0 0 0 0 2.2l-2 1.5 1.9 3.3 2.3-1a7.3 7.3 0 0 0 1.9 1.1l.4 2.4h3.6l.4-2.4a7.3 7.3 0 0 0 1.9-1.1l2.3 1 1.9-3.3-2-1.5c.1-.4.1-.7.1-1.1Z',
    heart: 'M12 20s-7.4-4.6-7.4-9.6A4.4 4.4 0 0 1 12 7.4a4.4 4.4 0 0 1 7.4 3C19.4 15.4 12 20 12 20Z',
  };
  function icon(name, cls) {
    return `<svg class="ico${cls ? ' ' + cls : ''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICO[name] || ICO.leaf}"/></svg>`;
  }

  /* ---------------- 小组件 ---------------- */
  const H = (App.ui = {
    icon,
    card(inner, cls) { return `<section class="card${cls ? ' ' + cls : ''}">${inner}</section>`; },
    kicker(text) { return `<p class="kicker">${text}</p>`; },
    pill(text, cls) { return `<span class="pill${cls ? ' pill--' + cls : ''}">${text}</span>`; },
    empty(o) {
      return `<div class="empty">${o.icon ? `<div class="empty__ico">${o.icon}</div>` : ''}<h4>${o.title}</h4>${o.desc ? `<p>${o.desc}</p>` : ''}${o.action || ''}</div>`;
    },
    ring(percent, label) {
      return `<div class="ring" style="--p:${U.clamp(Math.round(percent), 0, 100)}"><span>${label}</span></div>`;
    },
    stat(v, label, sub) {
      return `<div class="stat"><div class="stat__v">${v}</div><div class="stat__l">${label}</div>${sub ? `<div class="stat__s">${sub}</div>` : ''}</div>`;
    },
    sectionHead(o) {
      return `<div class="sec-head"><div><p class="kicker">${o.kicker || ''}</p><h2>${o.title}</h2>${o.desc ? `<p class="sec-desc">${o.desc}</p>` : ''}</div>${o.right ? `<div class="sec-head__right">${o.right}</div>` : ''}</div>`;
    },
  });

  const greet = () => {
    const h = new Date().getHours();
    if (h < 5) return '还没睡呀';
    if (h < 9) return '早安';
    if (h < 12) return '上午好';
    if (h < 14) return '午安';
    if (h < 18) return '下午好';
    if (h < 23) return '晚上好';
    return '夜深了';
  };

  /* ============================================================
   * 1. 我的花园
   * ============================================================ */
  const garden = {
    title: '我的花园',
    render() {
      const me = DB.current();
      if (!me) return '';
      const st = DB.stats(me);
      const rs = DB.roomStats();
      const room = rs.room;
      const growth = st.growth;
      const stage = st.stage;
      const seed = U.seedNum(me.id);
      const nxt = stage.next ? stage.next.at : growth;
      const badges = DB.badges(me);
      const got = badges.filter((b) => b.got);
      const t = st.today;

      const tasks = [
        {
          href: '#/wake', ic: 'sun', title: '签下晨光', done: !!t.wake,
          value: t.wake ? t.wake.time : '还没打卡',
        },
        {
          href: '#/safety', ic: 'shield', title: '看一眼安全', done: !!t.check,
          value: t.check ? '看过了' : '十项待查',
        },
        {
          href: '#/goals', ic: 'target', title: '完成一件想的', done: t.goals.length > 0,
          value: t.goals.length ? `${t.goals.length} 件` : '还没记',
        },
        {
          href: '#/culture', ic: 'image', title: '留一张、写一段', done: !!(t.photos.length || t.diary),
          value: [t.photos.length ? `${t.photos.length} 张照片` : '', t.diary ? '1 篇日记' : ''].filter(Boolean).join(' · ') || '还没有',
        },
      ];

      return `
      <div class="page-head">
        <div>
          <p class="kicker">${room.no} · ${greet()} · ${U.shortDate(U.today())} 星期${U.weekday(U.today())}</p>
          <h1>${U.esc(me.name)}的花园<span class="page-head__sub">${U.esc(room.name || room.no)}</span></h1>
          <p class="lede">${U.esc(room.motto || '接受不完美，但一直在变好的路上。')}</p>
        </div>
        <div class="page-head__right">
          ${H.pill(`连续早起 ${st.streak} 天`, 'moss')}
        </div>
      </div>

      <section class="hero">
        <div class="tree-card">
          <div class="tree-card__sky" aria-hidden="true">
            <div class="sky-sun"></div>
            <div class="sky-cloud sky-cloud--a"></div>
            <div class="sky-cloud sky-cloud--b"></div>
            <div class="sky-hill"></div>
          </div>
          <div class="tree-card__stage" id="treeBig">${App.tree.svg(seed, stage.index)}</div>
          <div class="tree-card__caption">
            <span class="stage-seal">${stage.index + 1}</span>
            <div>
              <h2>${stage.cur.name}</h2>
              <p>${stage.cur.desc}</p>
            </div>
          </div>
          <button class="water-btn" data-act="water" title="浇一点水">
            ${icon('drop')}<span>浇水</span>
          </button>
          <div class="tree-card__growth">
            <div class="bar bar--thin"><i style="width:${Math.round(stage.progress * 100)}%"></i></div>
          </div>
        </div>

        <div class="hero__side">
          <section class="card growth-panel">
            <div class="growth-panel__top">
              ${H.ring(stage.progress * 100, stage.index + 1 + '阶')}
              <div>
                <p class="kicker">我的树</p>
                <div class="stage-name">${stage.cur.name}</div>
                <div class="bar bar--thin" style="margin-top:12px"><i style="width:${Math.round(stage.progress * 100)}%"></i></div>
              </div>
            </div>
          </section>

          <section class="card tasks-card">
            <div class="card-title">${icon('spark')}<h3>今天可以做四件事</h3></div>
            ${tasks.map((x) => `
              <a class="task ${x.done ? 'task--done' : ''}" href="${x.href}">
                <span class="task__ic">${icon(x.ic)}</span>
                <span class="task__body"><b>${x.title}</b></span>
                <span class="task__val">${x.done ? icon('check', 'ico--sm') : ''}${U.esc(x.value)}</span>
              </a>`).join('')}
          </section>
        </div>
      </section>

      <section class="room-strip ${rs.members.length > 1 ? '' : 'room-strip--solo'}">
        ${rs.members.length > 1 ? `<div class="room-strip__grove">${App.tree.grove(rs.members.map((m) => {
          const mst = DB.stats(m);
          return { seed: U.seedNum(m.id), stage: mst.stage.index, growth: mst.growth, name: m.name, avatar: m.avatar, mine: m.id === me.id };
        }), { compact: true })}</div>` : ''}
        <div class="room-strip__body">
          <p class="kicker">小屋 · ${U.esc(room.no)}</p>
          <h3>${U.esc(room.name || room.no)}</h3>
          <p class="hint">${rs.count} 个人 · 今天 ${rs.wokeToday.length} 人已起床${rs.checkedToday.length ? '，' + rs.checkedToday.length + ' 人看过安全' : '，还没人看安全'}</p>
        </div>
        <div class="room-strip__stats">
          <a class="btn btn--ghost btn--sm" href="#/board">看看大家的树</a>
        </div>
      </section>

      <div class="grid-2-1">
        <section class="card timeline-card">
          <div class="card-title">${icon('clock')}<h3>最近发生</h3><span class="card-title__aside">成长是一点一点堆起来的</span></div>
          ${st.timeline.length ? `<ul class="timeline">${st.timeline.slice(0, 7).map((x) => {
            const map = {
              wake: { ic: 'sun', label: '晨光签到 ' + (x.time || ''), cls: 'wake' },
              check: { ic: 'shield', label: '安全巡检', cls: 'check' },
              goal: { ic: 'target', label: (S.goal(x.key) || {}).t || '目标', cls: 'goal' },
              diary: { ic: 'book', label: '写了一篇日记', cls: 'diary' },
              photo: { ic: 'image', label: '上传了一张照片', cls: 'photo' },
            }[x.type] || { ic: 'leaf', label: x.type, cls: '' };
            return `<li class="tl-item tl-item--${map.cls}">
              <span class="tl-dot">${icon(map.ic, 'ico--sm')}</span>
              <span class="tl-body"><b>${U.esc(map.label)}</b><i>${U.ago(x.at || Date.now())}</i></span>
            </li>`;
          }).join('')}</ul>` : H.empty({ icon: icon('leaf'), title: '这棵树还没开始长', desc: '明天早点起，或者先去串一趟门。' })}
        </section>

        <section class="card badges-card">
          <div class="card-title">${icon('spark')}<h3>徽章</h3></div>
          <div class="badge-grid">
            ${badges.map((b) => `<div class="badge ${b.got ? 'badge--got' : ''}" title="${U.esc(b.desc)}">
              <span class="badge__ic">${b.icon}</span><b>${b.name}</b><i>${U.esc(b.desc)}</i>
            </div>`).join('')}
          </div>
        </section>
      </div>`;
    },
    mount(el) {
      const me = DB.current();
      if (!me) return;
      const box = U.$('#treeBig svg', el);
      if (box) {
        box.style.animation = 'treePop .9s cubic-bezier(.2,1.2,.3,1) both';
      }
      const water = U.$('[data-act="water"]', el);
      if (water) water.addEventListener('click', (e) => App.water(e.currentTarget));
    },
  };

  /* ============================================================
   * 2. 晨光
   * ============================================================ */
  const wake = {
    title: '晨光',
    render() {
      const me = DB.current();
      const st = DB.stats(me);
      const rs = DB.roomStats();
      const t = st.today;
      const nowHM = U.nowHM();
      const signedHM = t.wake ? t.wake.time : null;
      const markHM = signedHM || nowHM;
      const markTier = S.wake(markHM);
      const nowTier = S.wake(nowHM);
      const myRank = signedHM ? rs.wokeToday.findIndex((m) => m.id === me.id) + 1 : 0;
      const days = [];
      for (let i = 29; i >= 0; i--) days.push({ k: U.addDays(U.today(), -i), rec: me.wake[U.addDays(U.today(), -i)] });

      const posOf = (mins) => {
        const tt = U.clamp((mins - 300) / 360, 0, 1);
        return { x: 220 - 150 * Math.cos(Math.PI * tt), y: 210 - 150 * Math.sin(Math.PI * tt) };
      };
      const sunP = posOf(U.parseHM(markHM) || 360);
      const nowP = posOf(U.parseHM(nowHM) || 360);
      const cx = sunP.x, cy = sunP.y;
      const tierIdx = (mind) => {
        const i = S.WAKE_TIERS.findIndex((x) => mind <= x.until);
        return i < 0 ? S.WAKE_TIERS.length - 1 : i;
      };
      const markIdx = tierIdx(U.parseHM(markHM) || 360);
      const nowInArc = nowHM >= '05:00' && nowHM <= '11:00';

      const marks = [5, 6, 7, 8, 9, 10, 11].map((h) => {
        const p = posOf(h * 60);
        return `<g class="sun-mark"><circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="2.6"/><text x="${p.x.toFixed(1)}" y="${(p.y - 10).toFixed(1)}">${h}:00</text></g>`;
      }).join('');

      return `
      <div class="page-head">
        <div>
          <p class="kicker">晨光 · 起床时间</p>
          <h1>把早晨要回来一点</h1>
          <p class="lede">不是为了比谁早，是让一天从自己手上开始。</p>
        </div>
        <div class="page-head__right">
          ${myRank ? H.pill(`今早第 ${myRank} 个起床`, 'gold') : ''}
          ${H.pill(`连续 ${st.streak} 天`, 'moss')}${H.pill(`最长 ${st.bestStreak} 天`, 'line')}
        </div>
      </div>

      <div class="split">
        <section class="card sun-card">
          <div class="sun-head">
            <span class="kicker">起床时间</span>
            <span class="sun-chip ${signedHM ? 'is-on' : ''}">
              ${signedHM ? `${signedHM} · ${markTier.name}` : `现在 ${nowHM} · 还没签`}
            </span>
          </div>
          <svg class="sun-arc" viewBox="0 0 440 260" aria-hidden="true">
            <defs>
              <linearGradient id="skyArc" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0" stop-color="#F6E3C2"/><stop offset="1" stop-color="#FBF7EE"/>
              </linearGradient>
              <radialGradient id="sunGlow" cx=".5" cy=".5" r=".5">
                <stop offset="0" stop-color="#F0C46C" stop-opacity=".55"/><stop offset="1" stop-color="#F0C46C" stop-opacity="0"/>
              </radialGradient>
            </defs>
            <path d="M70 210a150 150 0 0 1 300 0" fill="url(#skyArc)"/>
            <path d="M70 210a150 150 0 0 1 300 0" fill="none" stroke="rgba(36,42,34,.14)" stroke-dasharray="1 7" stroke-linecap="round"/>
            ${marks}
            <circle cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="42" fill="url(#sunGlow)"/>
            <circle class="sun-now" cx="${cx.toFixed(1)}" cy="${cy.toFixed(1)}" r="13"/>
            <line x1="70" y1="210" x2="370" y2="210" stroke="rgba(36,42,34,.16)" stroke-width="1.2"/>
            ${signedHM && nowInArc ? `<g class="sun-nowdot"><circle cx="${nowP.x.toFixed(1)}" cy="${nowP.y.toFixed(1)}" r="4.5"/><text x="${nowP.x.toFixed(1)}" y="${(nowP.y + 18).toFixed(1)}">现在</text></g>` : ''}
            <text class="sun-now-label" x="${U.clamp(cx, 110, 330).toFixed(1)}" y="${(cy - 24).toFixed(1)}">${signedHM ? '签在 ' + signedHM : '现在 ' + nowHM}</text>
          </svg>

          <form class="wake-form" data-form="wake">
            ${t.wake
              ? `<div class="signed">
                  <div><p class="kicker">今天已签</p><div class="signed__time">${t.wake.time}</div></div>
                  <div class="signed__pts"><p>${t.streak > 1 ? '已经连着 ' + t.streak + ' 天' : '今天的第一次'}</p></div>
                </div>
                ${t.wake.note ? `<p class="hint">「${U.esc(t.wake.note)}」</p>` : ''}`
              : ''}
            <div class="form-grid">
              <label class="field"><span>几点起的床</span><input type="time" name="time" value="${t.wake ? t.wake.time : U.nowHM()}" step="60" required /></label>
              <label class="field"><span>一句心情（可不填）</span><input type="text" name="note" maxlength="24" value="${t.wake ? U.esc(t.wake.note || '') : ''}" placeholder="窗外有雾，买了个热包子" /></label>
            </div>
            <div class="form-actions">
              <button class="btn btn--primary" type="submit">${t.wake ? '重新签一次' : '签下这缕晨光'}</button>
              <span class="hint">${t.wake ? '记录只保留最后一次' : '越早签，叶子越密'}</span>
            </div>
          </form>
        </section>

        <div class="stack">
          <section class="card">
            <div class="card-title">${icon('sun')}<h3>几点起，各有个名字</h3></div>
            <ul class="tier-list">
              ${S.WAKE_TIERS.map((x, i) => {
                const from = i === 0 ? '05:00' : U.fmHM(S.WAKE_TIERS[i - 1].until + 1);
                const to = U.fmHM(Math.min(x.until, 23 * 60 + 59));
                const on = markIdx === i;
                return `<li class="${on ? 'is-now' : ''}"><span class="tier-time">${from}–${to}</span><span class="tier-name">${x.name}</span></li>`;
              }).join('')}
            </ul>
            <p class="hint">连着签，树会长得更快；断一天也不打紧，重新数起就是。</p>
          </section>

          <section class="card">
            <div class="card-title">${icon('clock')}<h3>最近三十天</h3></div>
            <div class="heat">
              ${days.map((d) => {
                const m = d.rec ? U.parseHM(d.rec.time) : null;
                const lvl = m == null ? 0 : m <= 390 ? 4 : m <= 450 ? 3 : m <= 510 ? 2 : 1;
                return `<i class="heat__c" data-lvl="${lvl}" title="${d.k}${d.rec ? ' ' + d.rec.time : ' 缺席'}"></i>`;
              }).join('')}
            </div>
            <div class="heat-legend"><span>更早</span><i data-lvl="4"></i><i data-lvl="3"></i><i data-lvl="2"></i><i data-lvl="1"></i><span>更晚 / 缺席</span></div>
          </section>
        </div>
      </div>

      <div class="split">
        <section class="card">
          <div class="card-title">${icon('leaf')}<h3>这一周的枝头</h3><span class="card-title__aside">点亮的格子表示那天有签</span></div>
          <div class="week-bars">
            ${st.week.map((d) => `<div class="wb ${d.pts ? 'wb--on' : ''}">
              <div class="wb__bar" style="height:${U.clamp(d.pts * 1.6, 4, 100)}%"></div>
              <span class="wb__d">${U.weekday(d.date)}</span>
            </div>`).join('')}
          </div>
        </section>

        <section class="card">
          <div class="card-title">${icon('sun')}<h3>今早的顺序</h3><span class="card-title__aside">${rs.wokeToday.length} / ${rs.count} 人已起</span></div>
          ${rs.wokeToday.length ? `<ul class="order-list">
            ${rs.wokeToday.map((m, i) => `<li class="${m.id === me.id ? 'is-me' : ''}">
              <span class="order-no">${i + 1}</span>
              <span class="order-ava">${m.avatar || '🌿'}</span>
              <span class="order-name">${U.esc(m.name)}${m.id === me.id ? '（我）' : ''}</span>
              <b>${m.wake[U.today()].time}</b>
            </li>`).join('')}
          </ul>` : H.empty({ icon: icon('sun'), title: '今天还没人签', desc: '第一个起床的人，会让整间屋子亮一点。' })}
          <p class="hint">${rs.count - rs.wokeToday.length > 0 ? `还差 ${rs.count - rs.wokeToday.length} 个人。` : '今天全员到齐。'}</p>
        </section>
      </div>`;
    },
    mount(el) {
      const input = U.$('input[name="time"]', el);
      const sun = U.$('.sun-now', el);
      const glow = U.$('circle[fill="url(#sunGlow)"]', el);
      const label = U.$('.sun-now-label', el);
      const chip = U.$('.sun-chip', el);
      if (!input || !sun) return;
      const paint = () => {
        const m = U.parseHM(input.value) || 360;
        const tt = U.clamp((m - 300) / 360, 0, 1);
        const cx = 220 - 150 * Math.cos(Math.PI * tt);
        const cy = 210 - 150 * Math.sin(Math.PI * tt);
        sun.setAttribute('cx', cx.toFixed(1)); sun.setAttribute('cy', cy.toFixed(1));
        if (glow) { glow.setAttribute('cx', cx.toFixed(1)); glow.setAttribute('cy', cy.toFixed(1)); }
        if (label) {
          label.setAttribute('x', U.clamp(cx, 110, 330).toFixed(1));
          label.setAttribute('y', (cy - 24).toFixed(1));
          label.textContent = '签在 ' + input.value;
        }
        if (chip) { chip.textContent = input.value + ' · ' + S.wake(input.value).name; chip.classList.add('is-on'); }
      };
      input.addEventListener('input', paint);
    },
  };

  /* ============================================================
   * 3. 安全巡检
   * ============================================================ */
  const safety = {
    title: '安全巡检',
    render() {
      const me = DB.current();
      const st = DB.stats(me);
      const rs = DB.roomStats();
      const today = st.today.check;
      const checked = new Set(today ? today.keys : []);
      const groups = [];
      S.CHECK_ITEMS.forEach((it) => {
        let g = groups.find((x) => x.name === it.g);
        if (!g) { g = { name: it.g, items: [] }; groups.push(g); }
        g.items.push(it);
      });
      const history = me.checks.slice().sort((a, b) => b.at - a.at).slice(0, 6);
      const rate = today ? today.rate : 0;
      const passed = today ? today.keys.length : 0;

      return `
      <div class="page-head">
        <div>
          <p class="kicker">安全 · 屋里看一圈</p>
          <h1>弯腰看一眼，比说一百遍有用</h1>
          <p class="lede">十件事，一件一件看过去。</p>
        </div>
        <div class="page-head__right">
          ${H.pill(rs.checkedToday.length ? `今天 ${rs.checkedToday.length} 人看过` : '今天还没人看', rs.checkedToday.length ? 'moss' : 'line')}
        </div>
      </div>

      <div class="split split--wide">
        <section class="card check-card">
          <div class="check-head">
            ${H.ring(rate, passed === S.CHECK_ITEMS.length ? '齐了' : passed + '项')}
            <div>
              <h2>${today ? '今天这一圈' : '逐项看一遍'}</h2>
            </div>
          </div>
          <div class="check-groups">
            ${groups.map((g) => `
              <fieldset class="check-group">
                <legend>${g.name}</legend>
                ${g.items.map((it) => `
                  <label class="check-row ${checked.has(it.k) ? 'is-on' : ''}">
                    <input type="checkbox" name="check" value="${it.k}" ${checked.has(it.k) ? 'checked' : ''} />
                    <span class="checkbox">${icon('check', 'ico--sm')}</span>
                    <span class="check-txt"><b>${it.t}</b></span>
                  </label>`).join('')}
              </fieldset>`).join('')}
          </div>
          <label class="field">
            <span>顺手记两句</span>
            <textarea name="note" rows="3" maxlength="160" placeholder="">${today ? U.esc(today.note || '') : ''}</textarea>
          </label>
          <div class="form-actions">
            <button class="btn btn--primary" data-act="check">${today ? '更新今天的巡检' : '提交巡检'}</button>
          </div>
        </section>

        <div class="stack">
          <section class="card">
            <div class="card-title">${icon('clock')}<h3>最近的巡检</h3></div>
            ${history.length ? `<ul class="mini-list">${history.map((c) => `
              <li><span class="mini-list__dot"></span>
                <span><b>${U.shortDate(c.date)} · ${(c.keys || []).length === S.CHECK_ITEMS.length ? '十件都过了' : '看过一圈'}</b></span>
              </li>`).join('')}</ul>` : H.empty({ icon: icon('shield'), title: '还没有记录' })}
          </section>
        </div>
      </div>`;
    },
    mount(el) {
      const form = el;
      const ring = U.$('.ring', el);
      const painted = () => {
        const on = U.$$('input[name="check"]:checked', el).length;
        const p = (on / S.CHECK_ITEMS.length) * 100;
        if (ring) {
          ring.style.setProperty('--p', Math.round(p));
          U.$('span', ring).textContent = on === S.CHECK_ITEMS.length ? '齐了' : on + '项';
        }
      };
      U.$$('input[name="check"]', el).forEach((cb) => cb.addEventListener('change', () => {
        cb.closest('.check-row').classList.toggle('is-on', cb.checked);
        painted();
      }));
    },
  };

  /* ============================================================
   * 4. 目标
   * ============================================================ */
  const goals = {
    title: '目标',
    render() {
      const me = DB.current();
      const st = DB.stats(me);
      const rs = DB.roomStats();
      const today = st.today.goals;
      const todayPts = today.reduce((a, b) => a + b.pts, 0);
      const left = Math.max(0, S.CULTURE.goalCap - todayPts);
      const used = new Set(today.map((x) => x.key));
      const roomGoalCount = rs.members.reduce((a, m) => a + (m.goals || []).filter((g) => g.date === U.today()).length, 0);

      return `
      <div class="page-head">
        <div>
          <p class="kicker">今天 · 做成的事</p>
          <h1>今天想做成哪一件</h1>
          <p class="lede">图书馆、志愿、夜跑、读书会——做完了就来记一笔，树会记得。</p>
        </div>
        <div class="page-head__right">
          ${H.pill(`今天 ${today.length} 件`, 'gold')}
          ${H.pill(`屋里一起 ${roomGoalCount} 件`, 'line')}
        </div>
      </div>

      <div class="split">
        <section class="card">
          <div class="card-title">${icon('target')}<h3>今天做完的</h3></div>
          ${today.length ? `<ul class="goal-done">
            ${today.map((g) => {
              const def = S.goal(g.key) || { t: g.key, icon: '✦' };
              return `<li><span class="goal-done__ic">${def.icon}</span>
                <span><b>${U.esc(def.t)}</b><i>${U.hm(g.at)} 记下</i></span>
                <button class="icon-btn" data-act="goal-remove" data-id="${g.id}" title="撤销">${icon('x', 'ico--sm')}</button>
              </li>`;
            }).join('')}</ul>` : H.empty({ icon: icon('target'), title: '还没有', desc: '挑一件真的做完了的，别挑好看的。' })}
          <div class="hint-bar">一天记 ${S.CULTURE.goalMaxDay} 件就差不多了，剩下的留给明天。</div>
        </section>

        <section class="card">
          <div class="card-title">${icon('clock')}<h3>这一周</h3></div>
          <div class="week-bars week-bars--tall">
            ${st.week.map((d) => `<div class="wb"><div class="wb__bar" style="height:${U.clamp((d.pts / 90) * 100, 3, 100)}%"></div><span class="wb__d">${U.weekday(d.date)}</span></div>`).join('')}
          </div>
          <p class="hint">柱子越高，那天记得越多。</p>
        </section>
      </div>

      <section class="card">
        <div class="card-title">${icon('spark')}<h3>做点什么</h3><span class="card-title__aside">做完了再来记，不是点了就算</span></div>
        <div class="goal-grid">
          ${S.GOALS.map((g) => `<button class="goal-chip ${used.has(g.k) ? 'is-done' : ''}" data-act="goal" data-k="${g.k}" ${left <= 0 ? 'disabled' : ''}>
            <span class="goal-chip__ic">${g.icon}</span>
            <span class="goal-chip__t">${g.t}</span>
            <span class="goal-chip__meta"><em>${g.tag}</em></span>
          </button>`).join('')}
        </div>
      </section>`;
    },
    mount() {},
  };

  /* ============================================================
   * 5. 文化空间
   * ============================================================ */
  const culture = {
    title: '文化空间',
    render() {
      const me = DB.current();
      const rs = DB.roomStats();
      const tab = ui.cultureTab;
      const photos = rs.photos;
      const diaries = rs.diaries;
      const photoLeft = Math.max(0, S.CULTURE.photoMax - me.photos.filter((p) => p.date === U.today()).length);
      const tdy = DB.stats(me).today.diary;

      return `
      <div class="page-head">
        <div>
          <p class="kicker">小屋 · 空间</p>
          <h1>这里发生过什么</h1>
          <p class="lede">照片和日记不是写给谁看的，是以后还能翻出来笑的东西。这一页整间屋子共用。</p>
        </div>
        <div class="page-head__right">
          ${H.pill(`${photos.length} 张照片`, 'line')}${H.pill(`${diaries.length} 篇日记`, 'line')}
        </div>
      </div>

      <div class="tabbar">
        <button class="tab ${tab === 'photo' ? 'is-on' : ''}" data-act="culture-tab" data-tab="photo">${icon('image')}照片墙</button>
        <button class="tab ${tab === 'diary' ? 'is-on' : ''}" data-act="culture-tab" data-tab="diary">${icon('book')}寝室日记</button>
      </div>

      ${tab === 'photo' ? `
        <section class="card">
          <div class="card-title">${icon('image')}<h3>团建与日常</h3><span class="card-title__aside">今天还能传 ${photoLeft} 张</span></div>
          <label class="dropzone" id="dropzone">
            <input type="file" id="photoInput" accept="image/*" multiple hidden />
            ${icon('plus', 'ico--lg')}
            <b>拖照片进来，或者点一下选</b>
            <i>会自动压到 900px，存本机也够轻</i>
          </label>
          ${photos.length ? `<div class="photo-grid">
            ${photos.map((p) => `<figure class="photo" data-act="photo-open" data-id="${p.id}" data-author="${U.esc(p.authorName || '')}">
              <img src="${p.src}" alt="${U.esc(p.caption || '寝室照片')}" loading="lazy" />
              <span class="photo__author">${p.authorAvatar || '🌿'} ${U.esc(p.authorName || '')}</span>
              <figcaption><span>${U.esc(p.caption || '没有说明的照片')}</span><em>${U.shortDate(p.date)}</em></figcaption>
              ${p.authorId === me.id ? `<button class="photo__del" data-act="photo-del" data-id="${p.id}" title="删除">${icon('x', 'ico--sm')}</button>` : ''}
            </figure>`).join('')}
          </div>` : H.empty({ icon: icon('image'), title: '还没有照片', desc: '' })}
        </section>` : `
        <div class="split split--wide">
          <section class="card">
            <div class="card-title">${icon('book')}<h3>${tdy ? '改今天这篇' : '写一篇'}</h3><span class="card-title__aside">${tdy ? '今天已写过 · 再写会替换' : '写给以后的自己'}</span></div>
            <form class="diary-form" data-form="diary">
              <label class="field"><span>标题</span><input name="title" maxlength="24" value="${tdy ? U.esc(tdy.title) : ''}" placeholder="" required /></label>
              <label class="field"><span>今天</span><textarea name="text" rows="6" maxlength="600" placeholder="">${tdy ? U.esc(tdy.text) : ''}</textarea></label>
              <div class="form-grid form-grid--3">
                <label class="field" style="grid-column:span 2"><span>心情</span>
                  <div class="chip-select" data-name="mood">
                    ${['晴', '暖', '忙', '静', '笑', '累但好'].map((m) => `<button type="button" class="chip ${tdy && tdy.mood === m ? 'is-on' : ''}" data-chip="${m}">${m}</button>`).join('')}
                  </div>
                </label>
                <label class="field"><span>天气</span>
                  <select name="weather">${['晴', '阴', '小雨', '风', '雪'].map((w) => `<option ${tdy && tdy.weather === w ? 'selected' : ''}>${w}</option>`).join('')}</select>
                </label>
              </div>
              <div class="form-actions"><button class="btn btn--primary" type="submit">${tdy ? '更新今天这篇' : '收进日记本'}</button></div>
            </form>
          </section>

          <section class="card">
            <div class="card-title">${icon('book')}<h3>日记本</h3><span class="card-title__aside">整间屋子共 ${diaries.length} 篇</span></div>
            ${diaries.length ? `<div class="diary-list">
              ${diaries.slice(0, 12).map((d) => `<article class="diary">
                <header><div><b>${U.esc(d.title)}</b><p>${U.shortDate(d.date)} · ${U.esc(d.weather || '')} · ${U.esc(d.mood || '')}</p></div></header>
                <p>${U.esc(d.text)}</p>
                <footer class="diary__from">${d.authorAvatar || '🌿'} ${U.esc(d.authorName || '')}${d.authorId === me.id ? '（我）' : ''}</footer>
                ${d.authorId === me.id ? `<button class="icon-btn diary__del" data-act="diary-del" data-id="${d.id}" title="删除">${icon('x', 'ico--sm')}</button>` : ''}
              </article>`).join('')}
            </div>` : H.empty({ icon: icon('book'), title: '还没有日记', desc: '第一篇最难写，写 50 字也行。' })}
          </section>
        </div>`}`;
    },
    mount(el) {
      const input = U.$('#photoInput', el);
      const dz = U.$('#dropzone', el);
      if (input) {
        input.addEventListener('change', () => { App.addPhotos(Array.from(input.files || [])); input.value = ''; });
      }
      if (dz) {
        ['dragenter', 'dragover'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add('is-over'); }));
        ['dragleave', 'drop'].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove('is-over'); }));
        dz.addEventListener('drop', (e) => {
          const files = Array.from((e.dataTransfer && e.dataTransfer.files) || []).filter((f) => /^image\//.test(f.type));
          if (files.length) App.addPhotos(files);
        });
      }
      U.$$('.chip-select .chip', el).forEach((c) => c.addEventListener('click', (e) => {
        e.preventDefault();
        const box = c.closest('.chip-select');
        U.$$('.chip', box).forEach((x) => x.classList.remove('is-on'));
        c.classList.add('is-on');
      }));
    },
  };

  /* ============================================================
   * 6. 寄语墙
   * ============================================================ */
  const wishes = {
    title: '寄语',
    render() {
      const me = DB.current();
      const tabs = [
        { k: 'all', t: '全部' }, { k: '给室友', t: '给室友' }, { k: '给自己', t: '给自己' }, { k: '给这栋楼', t: '给这栋楼' },
      ];
      const list = App.messages.list(ui.wishFilter);
      const mineToday = DB.state.messages.filter((m) => m.memberId === me.id && m.date === U.today()).length;
      const rots = [-1.6, 1.2, -0.8, 1.8, -1.1, 0.9];

      return `
      <div class="page-head">
        <div>
          <p class="kicker">寄语 · 留言</p>
          <h1>有些话，写在墙上就好</h1>
          <p class="lede">给室友、给自己、给这栋楼。今天还能留 ${Math.max(0, S.CULTURE.msgMax - mineToday)} 句。</p>
        </div>
        <div class="page-head__right">
          ${H.pill(`${DB.state.messages.length} 句话`, 'line')}
          ${DB.state.messages.length ? `<button class="btn btn--ghost btn--sm" data-act="clear-msgs">清空</button>` : ''}
        </div>
      </div>

      <section class="card wish-composer">
        <form data-form="msg">
          <div class="wish-composer__row">
            <textarea name="text" rows="2" maxlength="140" placeholder=""></textarea>
            <button class="btn btn--primary" type="submit">贴上去</button>
          </div>
          <div class="wish-composer__meta">
            <div class="chip-select" data-name="tag">
              ${['给室友', '给自己', '给这栋楼'].map((t, i) => `<button type="button" class="chip ${i === 0 ? 'is-on' : ''}" data-chip="${t}">${t}</button>`).join('')}
            </div>
            <span class="hint">一天留两句就够，多了也不知道说什么。</span>
          </div>
        </form>
      </section>

      <div class="tabbar tabbar--sm">
        ${tabs.map((t) => `<button class="tab ${ui.wishFilter === t.k ? 'is-on' : ''}" data-act="wish-filter" data-k="${t.k}">${t.t}</button>`).join('')}
      </div>

      ${list.length ? `<div class="wish-wall">
        ${list.map((m, i) => {
          const liked = (m.likes || []).includes(me.id);
          return `<article class="wish" style="--rot:${rots[i % rots.length]}deg">
            <div class="wish__tag">${U.esc(m.tag || '')}</div>
            <p class="wish__text">${U.esc(m.text)}</p>
            <footer>
              <span class="wish__from"><i class="wish__ava">${m.avatar || '🌿'}</i>${U.esc(m.memberName || m.from || '')}</span>
              <span class="wish__actions">
                <button class="like ${liked ? 'is-on' : ''}" data-act="msg-like" data-id="${m.id}">${icon('heart', 'ico--sm')} ${(m.likes || []).length}</button>
                ${m.memberId === me.id ? `<button class="icon-btn" data-act="msg-del" data-id="${m.id}" title="撕下来">${icon('x', 'ico--sm')}</button>` : ''}
              </span>
            </footer>
          </article>`;
        }).join('')}
      </div>` : H.empty({ icon: icon('mail'), title: '墙上还是空的', desc: '第一句话，留给你最想说的那个人。' })}`;
    },
    mount(el) {
      U.$$('.wish .wish__text', el).forEach((p) => {
        if (p.textContent.length > 90) p.classList.add('is-long');
      });
      U.$$('.chip-select .chip', el).forEach((c) => c.addEventListener('click', (e) => {
        e.preventDefault();
        const box = c.closest('.chip-select');
        U.$$('.chip', box).forEach((x) => x.classList.remove('is-on'));
        c.classList.add('is-on');
      }));
    },
  };

  /* ============================================================
   * 7. 我们的小屋（一片树林）
   * ============================================================ */
  const board = {
    title: '我们的小屋',
    render() {
      const me = DB.current();
      const rs = DB.roomStats();
      const room = rs.room;
      const rows = DB.members().map((m) => {
        const st = DB.stats(m);
        return { m, st, growth: st.growth };
      });
      const today = U.today();

      const grove = App.tree.grove(rows.map((x) => ({
        seed: U.seedNum(x.m.id),
        stage: x.st.stage.index,
        growth: x.growth,
        name: x.m.name,
        avatar: x.m.avatar,
        mine: x.m.id === me.id,
      })));

      const feed = [];
      rows.forEach(({ m }) => {
        if (m.wake[today]) feed.push({ at: m.wake[today].at, m, ic: 'sun', text: '起床了，' + m.wake[today].time });
        (m.checks || []).filter((c) => c.date === today).forEach((c) => feed.push({ at: c.at, m, ic: 'shield', text: '把屋里看了一圈' }));
        (m.goals || []).filter((g) => g.date === today).forEach((g) => feed.push({ at: g.at, m, ic: 'target', text: (S.goal(g.key) || {}).t || '做成了一件事' }));
        (m.diaries || []).filter((d) => d.date === today).forEach((d) => feed.push({ at: d.at, m, ic: 'book', text: '写了一篇日记' }));
        (m.photos || []).filter((p) => p.date === today).forEach((p) => feed.push({ at: p.at, m, ic: 'image', text: '传了一张照片' }));
      });
      feed.sort((a, b) => b.at - a.at);

      return `
      <div class="page-head">
        <div>
          <p class="kicker">${U.esc(room.no)} · 我们的小屋</p>
          <h1>${rows.length > 1 ? rows.length + ' 棵树' : '第一棵树'}</h1>
          <p class="lede">树越高，说明这段时间做得越多。不用看数字，看高低就好。</p>
        </div>
        <div class="page-head__right">
          <span class="chip chip--net ${App.api.online ? 'chip--on' : ''}" data-act="sync-now">
            ${icon('sync', 'ico--sm')}${App.api.online ? '已联网' : '本机模式'}
          </span>
          <button class="btn btn--ghost btn--sm" data-act="open-room">${icon('gear', 'ico--sm')}小屋设置</button>
        </div>
      </div>

      <section class="card grove-card">
        <div class="grove-wrap">${grove}</div>
        <div class="grove-facts">
          <span>${rows.length} 个人</span><i></i>
          <span>今天 ${rs.wokeToday.length} 人已经起床</span><i></i>
          <span>${rs.checkedToday.length ? rs.checkedToday.length + ' 人看过安全' : '今天还没人看安全'}</span>
          <span class="grove-facts__right">树长在自己的土里，比高低就好，不用比数字。</span>
        </div>
      </section>

      <div class="split">
        <section class="card">
          <div class="card-title">${icon('sun')}<h3>今天的动静</h3><span class="card-title__aside">${U.shortDate(today)}</span></div>
          ${feed.length ? `<ul class="feed">
            ${feed.slice(0, 8).map((f) => `<li>
              <span class="feed__ava">${f.m.avatar || '🌿'}</span>
              <span class="feed__body"><b>${U.esc(f.m.name)}</b>　${U.esc(f.text)}</span>
              <span class="feed__time">${U.ago(f.at)}</span>
            </li>`).join('')}
          </ul>` : H.empty({ icon: icon('leaf'), title: '今天屋里还很安静', desc: '谁先起来，这里就会先出现一条。' })}
        </section>

        <section class="card">
          <div class="card-title">${icon('home')}<h3>${U.esc(room.name || room.no)}</h3></div>
          <p class="body-text">${U.esc(room.motto || '接受不完美，但一直在变好的路上。')}</p>
          <ul class="plain-list">
            ${rs.members.map((m) => `<li><span class="dot"></span>${U.esc(m.name)}${m.id === me.id ? '（我）' : ''} · 树长到${DB.stats(m).stage.cur.name}</li>`).join('')}
          </ul>
          <div class="sync-row">
            <button class="btn btn--ghost btn--sm" data-act="copy-invite">${icon('mail', 'ico--sm')}把地址发给室友</button>
            <button class="btn btn--ghost btn--sm" data-act="open-room">${icon('gear', 'ico--sm')}小屋设置</button>
          </div>
        </section>
      </div>

      <div class="split">
        <section class="card">
          <div class="card-title">${icon('sync')}<h3>四个人的记录怎么合到一起</h3></div>
          <p class="body-text"><b>联网</b>最省事：在一台电脑上跑 <code>server.js</code>，四个人连同一个 WiFi，打开同一个地址，各记各的，树自动站到同一片地里。<b>本机</b>也行：各自记完，点「导出备份」把 JSON 发给一个人，另一个人「导入备份」，数据会并进来，不会覆盖别人的。</p>
          <div class="sync-row">
            <button class="btn btn--soft" data-act="sync-now">${icon('sync')}立即同步</button>
            <button class="btn btn--ghost" data-act="api-config">${icon('gear')}服务器设置</button>
            <button class="btn btn--ghost" data-act="export-backup">${icon('book')}导出备份</button>
          </div>
          <p class="hint">${App.api.online ? '已连上：' + U.esc(App.api.base) + '　最后同步 ' + (App.api.lastSync ? U.ago(App.api.lastSync) : '刚刚') : '现在只看得到这台设备上的记录。'}</p>
        </section>
        <section class="card">
          <div class="card-title">${icon('spark')}<h3>这片树林怎么读</h3></div>
          <ul class="plain-list">
            <li>树的高度就是这段时间的总量，没有别的数字。</li>
            <li>从种子到开花，叶子、花和果子会跟着长出来。</li>
            <li>排序每天都在变，站在一起看就够了。</li>
            <li>想让自己的树高一点，就去做点事，再回来记一笔。</li>
          </ul>
        </section>
      </div>`;
    },
    mount() {},
  };

  /* ============================================================
   * 8. 怎么算分
   * ============================================================ */
  const rules = {
    title: '怎么算分',
    render() {
      return `
      <div class="page-head">
        <div>
          <p class="kicker">怎么算分</p>
          <h1>这棵树是按什么长的</h1>
          <p class="lede">都是真做过的事。没做，树就不长；哪天真忘了记，也没人扣你分。</p>
        </div>
      </div>

      <section class="card trees-explained">
        <div class="trees-explained__grid">
          <div>
            <p class="kicker">一个人一棵</p>
            <h3>自己的树</h3>
            <p>起床、巡检、做成的目标、留下的照片和日记，都长在你自己的树上。九阶之后开花，谁勤快谁的花先开。</p>
          </div>
          <div class="trees-explained__divider"></div>
          <div>
            <p class="kicker">站在一起</p>
            <h3>小屋的树林</h3>
            <p>「我们的小屋」里，几个人的树站在同一条地平线上。高低一眼就看得出来，不用看数字排第几。</p>
          </div>
        </div>
      </section>

      <div class="split">
        <section class="card">
          <div class="card-title">${icon('sun')}<h3>晨光 · 越早越亮</h3></div>
          <table class="tbl">
            <thead><tr><th>起床</th><th>那会儿叫</th></tr></thead>
            <tbody>
              ${S.WAKE_TIERS.map((x, i) => `<tr><td>${i === 0 ? '05:00' : U.fmHM(S.WAKE_TIERS[i - 1].until + 1)}–${U.fmHM(Math.min(x.until, 1439))}</td><td>${x.name}</td></tr>`).join('')}
            </tbody>
          </table>
          <p class="hint">越早，那天的叶子越密。连着几天都签，树会窜一截。</p>
        </section>

        <section class="card">
          <div class="card-title">${icon('shield')}<h3>安全 · 看一圈</h3></div>
          <p class="body-text">十件事，一件一件看过去。看得越全，这一圈越算数；顺手记两句看到的情况，比只打勾有用。</p>
          <ul class="plain-list">
            ${S.CHECK_ITEMS.map((c) => `<li><span class="dot"></span>${c.t}</li>`).join('')}
          </ul>
        </section>
      </div>

      <section class="card">
        <div class="card-title">${icon('target')}<h3>今天做成的事</h3><span class="card-title__aside">一天记 ${S.CULTURE.goalMaxDay} 件左右</span></div>
        <div class="goal-grid goal-grid--readonly">
          ${S.GOALS.map((g) => `<div class="goal-chip"><span class="goal-chip__ic">${g.icon}</span><span class="goal-chip__t">${g.t}</span><span class="goal-chip__meta"><em>${g.tag}</em></span></div>`).join('')}
        </div>
        <p class="hint">大目标长得多一点，小事长得少一点，但都算数。</p>
      </section>

      <div class="split">
        <section class="card">
          <div class="card-title">${icon('image')}<h3>留下的痕迹</h3></div>
          <ul class="plain-list">
            <li><span class="dot"></span>传照片：一天三张左右，攒起来就是一面墙</li>
            <li><span class="dot"></span>写日记：一天一篇，写长一点更好看</li>
            <li><span class="dot"></span>寄语：想说什么就说什么，一天两句足够</li>
          </ul>
          <p class="hint">照片自动压到 900px 宽，存在你自己的设备或自己跑的那台电脑上。</p>
        </section>

        <section class="card">
          <div class="card-title">${icon('flower')}<h3>九个阶段</h3></div>
          <table class="tbl tbl--compact">
            <tbody>
              ${S.STAGES.map((s, i) => `<tr><td class="num dim">${i + 1}</td><td><b>${s.name}</b></td><td class="dim">${s.desc}</td></tr>`).join('')}
            </tbody>
          </table>
        </section>
      </div>

      <section class="card">
        <div class="card-title">${icon('book')}<h3>分数在这后面</h3></div>
        <p class="body-text">后台是有一套计分的，但它不出现在你眼前——你看到的只是树的高低、叶子密不密、开没开花。哪天没记，树就停在那儿，不会往回缩；第二天接着长就是了。</p>
        <p class="hint">数据和照片都在你自己的设备上（或你自己跑的那台电脑上），没有上传到任何地方。</p>
      </section>`;
    },
    mount() {},
  };

  App.views = { garden, wake, safety, goals, culture, wishes, board, rules };

  /* ---------------- 未登录的落地页 ---------------- */
  App.welcome = function () {
    const members = DB.state.members;
    const room = DB.room();
    return `
    <div class="welcome">
      <div class="welcome__copy">
        <p class="kicker">${U.esc(room.no)} · ${U.esc(room.name || '一室烟火')}</p>
        <h1>一间不完美，<br />但彼此合拍的寝室。</h1>
        <p class="welcome__lede">早起、看一眼插排、去一趟图书馆、拍一张合照——<br />这些小事每天给树浇一点水，一个人的树开花了，<br />四个人的那棵才会开花。</p>
        <div class="welcome__acts">
          <button class="btn btn--primary btn--lg" data-act="open-register">种下我的树</button>
          <button class="btn btn--ghost btn--lg" data-act="open-login">已有账号，登录</button>
        </div>
        <div class="welcome__meta">
          <span>${members.length ? members.length + ' 个人已经在长' : '这间屋子还没有树'}</span><span>·</span><span>每个人一个账号，不需要邮箱</span>
        </div>
      </div>
      <div class="welcome__art">
        <div class="art-sky" aria-hidden="true"><i class="art-sun"></i><i class="art-cloud art-cloud--a"></i><i class="art-cloud art-cloud--b"></i></div>
        <div class="welcome__tree">${App.tree.svg(20261115, 6)}</div>
        <div class="welcome__quote">「接受不完美，但一直在变好的路上。」</div>
      </div>
    </div>`;
  };
})();
