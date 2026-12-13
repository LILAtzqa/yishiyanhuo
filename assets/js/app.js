/* ============================================================
 * 一室烟火 · 花园  —  app.js
 * 外壳、路由、交互、庆祝、同步。一间屋子，一人一号，一人一树。
 * ============================================================ */
(function () {
  'use strict';
  const App = window.App;
  const U = App.util, DB = App.db, S = App.score;

  const ROUTES = ['garden', 'wake', 'safety', 'goals', 'culture', 'wishes', 'board', 'rules'];
  const NAV = [
    { k: 'garden', label: '我的花园', icon: 'home' },
    { k: 'wake', label: '晨光', icon: 'sun' },
    { k: 'safety', label: '安全巡检', icon: 'shield' },
    { k: 'goals', label: '目标', icon: 'target' },
    { k: 'culture', label: '小屋空间', icon: 'image' },
    { k: 'wishes', label: '寄语墙', icon: 'mail' },
    { k: 'board', label: '我们的小屋', icon: 'flower' },
    { k: 'rules', label: '怎么算分', icon: 'book' },
  ];

  const route = () => {
    const h = (location.hash || '').replace(/^#\/?/, '').split('?')[0];
    return ROUTES.includes(h) ? h : 'garden';
  };

  /* ---------------- 提示 ---------------- */
  App.toast = function (msg, type, ms) {
    const root = U.$('#toastRoot');
    if (!root) return;
    const key = String(msg).replace(/<[^>]+>/g, '');
    const dup = Array.from(root.children).find((el) => el.dataset.key === key);
    if (dup) {
      clearTimeout(dup._timer);
      dup._timer = setTimeout(() => { dup.classList.remove('is-in'); setTimeout(() => dup.remove(), 400); }, ms || 3200);
      return;
    }
    while (root.children.length >= 3) root.firstElementChild.remove();
    const el = document.createElement('div');
    el.className = 'toast' + (type ? ' toast--' + type : '');
    el.dataset.key = key;
    el.innerHTML = (type === 'point' ? '<span class="toast__dot"></span>' : '') + '<span>' + msg + '</span>';
    root.appendChild(el);
    requestAnimationFrame(() => el.classList.add('is-in'));
    el._timer = setTimeout(() => {
      el.classList.remove('is-in');
      setTimeout(() => el.remove(), 400);
    }, ms || 3200);
  };

  /* ---------------- 庆祝 ---------------- */
  App.celebrate = function (kind) {
    const root = U.$('#petalRoot');
    if (!root) return;
    const colors = ['#E9A9A0', '#F3D6A6', '#A9C6A0', '#DCC3B4', '#EFE1C4', '#C7D9C3'];
    const n = kind === 'big' ? 46 : 22;
    for (let i = 0; i < n; i++) {
      const p = document.createElement('i');
      p.className = 'petal';
      p.style.left = Math.random() * 100 + 'vw';
      p.style.background = colors[(Math.random() * colors.length) | 0];
      p.style.animationDelay = Math.random() * 0.9 + 's';
      p.style.animationDuration = 2.4 + Math.random() * 2 + 's';
      p.style.setProperty('--dx', (Math.random() - 0.5) * 220 + 'px');
      p.style.setProperty('--rot', Math.random() * 640 + 'deg');
      p.style.width = 6 + Math.random() * 7 + 'px';
      p.style.height = 4 + Math.random() * 6 + 'px';
      root.appendChild(p);
      setTimeout(() => p.remove(), 5200);
    }
  };

  App.stageUp = function (idx, who) {
    const st = S.STAGES[idx];
    if (!st) return;
    App.celebrate('big');
    App.toast('<b>『' + st.name + '』</b>　' + st.desc, 'grow', 6000);
    if (who) setTimeout(() => App.toast(who + '　的树长到了第 ' + (idx + 1) + ' 阶。', null, 4000), 1200);
  };

  App.water = function (btn) {
    const rect = btn.getBoundingClientRect();
    const layer = document.createElement('div');
    layer.className = 'droplets';
    layer.style.left = rect.left + rect.width / 2 + 'px';
    layer.style.top = rect.top + 'px';
    for (let i = 0; i < 7; i++) {
      const d = document.createElement('i');
      d.style.setProperty('--x', (Math.random() - 0.5) * 70 + 'px');
      d.style.setProperty('--d', Math.random() * 0.25 + 's');
      layer.appendChild(d);
    }
    document.body.appendChild(layer);
    setTimeout(() => layer.remove(), 1200);
    const lines = ['树喝了点水，叶子动了一下。', '土是湿的，明天会长得更好看。', '浇水不算分，但树知道。', '有人在的时候，它长得快一点。'];
    App.toast(lines[(Math.random() * lines.length) | 0]);
  };

  /* ---------------- 弹层 ---------------- */
  App.closeModal = function () {
    const root = U.$('#modalRoot');
    if (!root) return;
    root.classList.remove('is-open');
    root.setAttribute('aria-hidden', 'true');
    root.innerHTML = '';
    document.body.classList.remove('is-locked');
  };

  App.modal = function (o) {
    const root = U.$('#modalRoot');
    root.innerHTML = `
      <div class="modal-backdrop" data-mclose></div>
      <div class="modal ${o.className || ''}" role="dialog" aria-modal="true" aria-label="${U.esc(o.title || '窗口')}">
        <header class="modal__head">
          <div><p class="kicker">${o.kicker || ''}</p><h3>${o.title || ''}</h3></div>
          <button class="icon-btn" data-mclose title="关闭">${App.ui.icon('x')}</button>
        </header>
        <div class="modal__body">${o.body || ''}</div>
        ${o.buttons && o.buttons.length ? `<footer class="modal__foot">${o.buttons.map((b, i) => `<button class="btn ${b.kind || 'btn--ghost'}" data-mbtn="${i}">${b.label}</button>`).join('')}</footer>` : ''}
      </div>`;
    root.classList.add('is-open');
    root.setAttribute('aria-hidden', 'false');
    document.body.classList.add('is-locked');
    U.$$('[data-mclose]', root).forEach((b) => b.addEventListener('click', App.closeModal));
    (o.buttons || []).forEach((b, i) => {
      const btn = U.$('[data-mbtn="' + i + '"]', root);
      if (btn) btn.addEventListener('click', () => b.onClick && b.onClick(root));
    });
    if (o.onMount) o.onMount(root);
    return root;
  };

  const errBox = (id) => `<p class="form-err" id="${id}"></p>`;

  function avatarPicker(selected) {
    const list = ['🌿', '🌸', '🍊', '🌙', '🪴', '☕', '📚', '🐈', '🌻', '🍃'];
    return `<div class="avatar-picker" data-picker>${list.map((a) => `<button type="button" class="ava ${a === selected ? 'is-on' : ''}" data-ava="${a}">${a}</button>`).join('')}</div>`;
  }
  function bindAvatar(root, form) {
    const hidden = U.$('[name="avatar"]', form) || U.$('[name="avatar"]', root);
    U.$$('.avatar-picker .ava', root).forEach((b) => b.addEventListener('click', () => {
      U.$$('.avatar-picker .ava', root).forEach((x) => x.classList.remove('is-on'));
      b.classList.add('is-on');
      if (hidden) hidden.value = b.dataset.ava;
    }));
  }

  /* ---------------- 注册 / 登录 / 资料 ---------------- */
  function openRegister() {
    const room = DB.room();
    App.modal({
      kicker: '开始养一棵树',
      title: '在' + room.no + '种一棵',
      body: `
        <form class="stack-form" data-form="register">
          <label class="field"><span>你的名字</span><input name="name" maxlength="8" placeholder="室友怎么叫你" autocomplete="off" required /><i>这间屋子里的名字，室友要认得出</i></label>
          <label class="field"><span>口令</span><input name="pwd" type="password" minlength="4" maxlength="24" placeholder="4 位以上，自己记得住就行" autocomplete="new-password" required /></label>
          <label class="field"><span>一句话（可不填）</span><input name="motto" maxlength="24" placeholder="" /></label>
          <div class="field"><span>挑一个记号</span><input type="hidden" name="avatar" value="🌿" />${avatarPicker('🌿')}</div>
          ${errBox('regErr')}
          <div class="form-actions"><button class="btn btn--primary btn--lg" type="submit">埋下这颗种子</button></div>
          <p class="hint">账号只属于你自己，记在这台设备上；联网模式下换台手机也能登录。</p>
        </form>`,
      onMount(root) { bindAvatar(root, U.$('form[data-form="register"]', root)); },
    });
    setTimeout(() => { const i = U.$('input[name="name"]'); if (i) i.focus(); }, 60);
  }

  function openLogin() {
    App.modal({
      kicker: '回到你的树',
      title: '登录',
      body: `
        <form class="stack-form" data-form="login">
          <label class="field"><span>名字</span><input name="name" maxlength="8" placeholder="你注册时的名字" autocomplete="off" required /></label>
          <label class="field"><span>口令</span><input name="pwd" type="password" maxlength="24" autocomplete="current-password" required /></label>
          ${errBox('loginErr')}
          <div class="form-actions"><button class="btn btn--primary btn--lg" type="submit">进园子</button></div>
        </form>`,
    });
    setTimeout(() => { const i = U.$('input[name="name"]'); if (i) i.focus(); }, 60);
  }

  function openProfile() {
    const me = DB.current();
    if (!me) return;
    App.modal({
      kicker: '这个账号',
      title: '我的资料',
      body: `
        <form class="stack-form" data-form="profile">
          <label class="field"><span>名字</span><input name="name" value="${U.esc(me.name)}" maxlength="8" required /></label>
          <label class="field"><span>一句话</span><input name="motto" value="${U.esc(me.motto || '')}" maxlength="24" placeholder="写给自己看的" /></label>
          <div class="field"><span>记号</span><input type="hidden" name="avatar" value="${me.avatar || '🌿'}" />${avatarPicker(me.avatar || '🌿')}</div>
          <label class="field"><span>当前口令 <em>改名字或改口令时必填</em></span><input name="currentPwd" type="password" maxlength="24" placeholder="只改头像可以不填" /></label>
          <label class="field"><span>新口令（可不填）</span><input name="newPwd" type="password" maxlength="24" placeholder="不想改就空着" /></label>
          ${errBox('profileErr')}
          <div class="form-actions"><button class="btn btn--primary" type="submit">保存</button></div>
        </form>`,
      onMount(root) { bindAvatar(root, U.$('form[data-form="profile"]', root)); },
    });
  }

  function openRoomSettings() {
    const room = DB.room();
    App.modal({
      kicker: '这间屋子',
      title: '小屋设置',
      body: `
        <form class="stack-form" data-form="room">
          <label class="field"><span>门牌</span><input name="no" value="${U.esc(room.no)}" maxlength="16" required /></label>
          <label class="field"><span>小屋名</span><input name="name" value="${U.esc(room.name || '')}" maxlength="12" placeholder="" /></label>
          <label class="field"><span>室训</span><input name="motto" value="${U.esc(room.motto || '')}" maxlength="40" placeholder="" /></label>
          <div class="form-actions"><button class="btn btn--primary" type="submit">保存</button></div>
          <p class="hint">谁都能改，改完所有登录这台设备的人都看得到。</p>
        </form>`,
    });
  }

  /* ---------------- 账号菜单 ---------------- */
  function toggleAcctMenu(force) {
    const menu = U.$('#acctMenu');
    if (!menu) return;
    const open = force != null ? force : !menu.classList.contains('is-open');
    menu.classList.toggle('is-open', open);
  }

  /* ---------------- 数据备份 / 服务器 ---------------- */
  function exportBackup() {
    const payload = { app: 'room-garden', version: 2, exportedAt: new Date().toISOString(), state: DB.state };
    U.download('505花园备份-' + DB.current().name + '-' + U.today() + '.json', JSON.stringify(payload, null, 2));
    App.toast('备份已下载，收好。', 'ok');
  }

  function importBackup() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = 'application/json,.json';
    input.addEventListener('change', async () => {
      const f = input.files && input.files[0];
      if (!f) return;
      try {
        const txt = await U.readFile(f);
        const json = JSON.parse(txt);
        const st = json.state || json;
        const members = st.members || st.rooms || [];
        if (!Array.isArray(members)) throw new Error('bad');
        let added = 0, updated = 0;
        members.forEach((m) => {
          if (!m || !m.id) return;
          const local = DB.state.members.find((x) => x.id === m.id);
          if (!local) { DB.state.members.push(m); added++; }
          else if ((m.updatedAt || 0) > (local.updatedAt || 0)) {
            const keep = local.pwdHash;
            Object.assign(local, m);
            if (!local.pwdHash) local.pwdHash = keep;
            updated++;
          }
        });
        (st.messages || []).forEach((m) => {
          if (m && m.id && !DB.state.messages.some((x) => x.id === m.id)) DB.state.messages.push(m);
        });
        if (st.room && st.room.no) DB.state.room = Object.assign({}, DB.state.room, st.room);
        DB.save();
        App.render();
        App.toast('并进来了：新室友 ' + added + ' 位，更新 ' + updated + ' 位。', 'ok', 4200);
      } catch (e) {
        App.toast('这个文件读不出来，换个试试。', 'warn');
      }
    });
    input.click();
  }

  /* 导出一份「讲故事用的素材」 */
  function exportStory() {
    const me = DB.current();
    if (!me) return;
    const st = DB.stats(me);
    const rs = DB.roomStats();
    const badges = DB.badges(me).filter((b) => b.got);
    const msgs = (DB.state.messages || []).filter((m) => m.memberId === me.id);
    const lines = [];
    lines.push('# ' + rs.room.no + ' · ' + me.name + '的成长记录');
    lines.push('');
    lines.push('- 小屋：' + (rs.room.name || rs.room.no) + (rs.room.motto ? '（' + rs.room.motto + '）' : ''));
    lines.push('- 我的树：第 ' + (st.stage.index + 1) + ' 阶「' + st.stage.cur.name + '」');
    lines.push('- 连续早起：' + st.streak + ' 天（最长 ' + st.bestStreak + ' 天）');
    lines.push('- 我的记录：晨光 ' + st.counts.wake + ' 次 · 巡检 ' + st.counts.check + ' 次 · 目标 ' + st.counts.goal + ' 件 · 照片 ' + st.counts.photo + ' 张 · 日记 ' + st.counts.diary + ' 篇 · 寄语 ' + msgs.length + ' 句');
    if (badges.length) lines.push('- 徽章：' + badges.map((b) => b.name).join('、'));
    lines.push('- 小屋合计：' + rs.growth + ' 点，第 ' + (rs.stage.index + 1) + ' 阶「' + rs.stage.cur.name + '」，' + rs.count + ' 个人');
    lines.push('');
    lines.push('## 时间线');
    lines.push('');
    st.timeline.slice(0, 24).forEach((x) => {
      const d = new Date(x.at || Date.now());
      const when = (d.getMonth() + 1) + '月' + d.getDate() + '日 ' + U.pad(d.getHours()) + ':' + U.pad(d.getMinutes());
      let what = x.type;
      if (x.type === 'wake') what = '晨光签到 ' + (x.time || '') + '（+' + x.pts + '）';
      if (x.type === 'check') what = '安全巡检（+' + x.pts + '）';
      if (x.type === 'goal') what = '完成：' + ((S.goal(x.key) || {}).t || '目标') + '（+' + x.pts + '）';
      if (x.type === 'diary') what = '写了一篇日记（+' + x.pts + '）';
      if (x.type === 'photo') what = '上传了一张照片（+' + x.pts + '）';
      lines.push('- ' + when + '　' + what);
    });
    const ds = (me.diaries || []).slice().sort((a, b) => b.at - a.at).slice(0, 3);
    if (ds.length) {
      lines.push('');
      lines.push('## 日记节选');
      ds.forEach((d) => { lines.push(''); lines.push('**' + d.title + '**（' + U.shortDate(d.date) + ' ' + (d.weather || '') + '）'); lines.push(''); lines.push('> ' + String(d.text).replace(/\n/g, '\n> ')); });
    }
    if (msgs.length) {
      lines.push('');
      lines.push('## 我留下的寄语');
      msgs.slice(0, 6).forEach((m) => lines.push('- 「' + m.text + '」'));
    }
    const roomDiaries = rs.diaries.slice(0, 3);
    if (roomDiaries.length) {
      lines.push('');
      lines.push('## 小屋的日记（大家写的）');
      roomDiaries.forEach((d) => lines.push('- ' + U.shortDate(d.date) + '　' + d.authorName + '：' + d.title + '——' + String(d.text).slice(0, 60) + '…'));
    }
    lines.push('');
    lines.push('---');
    lines.push('由「一室烟火 · 花园」生成于 ' + U.today() + '。');
    U.download(me.name + '-记录.md', lines.join('\n'));
    App.toast('记录已下载。', 'ok');
  }

  function openApiConfig() {
    App.modal({
      kicker: '联网',
      title: '服务器设置',
      body: `
        <form class="stack-form" data-form="api">
          <label class="field"><span>服务器地址</span><input name="base" value="${U.esc(App.api.base || App.api.manualBase() || '')}" placeholder="" autocomplete="off" /><i>找一台电脑跑起 <code>server.js</code>，把地址填这里。几个人连同一个 WiFi，各记各的，树自动站到一块儿。留空则只用本机。</i></label>
          <div class="form-actions"><button class="btn btn--primary" type="submit">保存并测试</button></div>
          <p class="hint" id="apiTest">当前：${App.api.online ? '已连上 ' + U.esc(App.api.base) : '本机模式'}</p>
        </form>`,
    });
  }

  /* ---------------- 数据动作 ---------------- */
  function afterChange(member, beforeStage) {
    DB.save();
    App.api.pushSoon();
    const after = S.stage(DB.growth(member)).index;
    render();
    if (beforeStage != null && after > beforeStage) setTimeout(() => App.stageUp(after), 260);
  }

  function findPhoto(id) {
    const st = DB.state;
    for (const m of st.members) {
      const p = (m.photos || []).find((x) => x.id === id);
      if (p) return { photo: p, owner: m };
    }
    return null;
  }

  App.addPhotos = async function (files) {
    const me = DB.current();
    if (!me || !files.length) return;
    const today = U.today();
    const used = me.photos.filter((p) => p.date === today).length;
    const left = Math.max(0, S.CULTURE.photoMax - used);
    if (!left) { App.toast('今天已经传了 ' + S.CULTURE.photoMax + ' 张，明天再传吧。', 'warn'); return; }
    const take = files.slice(0, left);
    if (files.length > left) App.toast('今天最多 ' + S.CULTURE.photoMax + ' 张，先传前 ' + left + ' 张。', 'warn');
    const before = S.stage(DB.growth(me)).index;
    let n = 0;
    for (const f of take) {
      try {
        App.toast('正在把照片压小……', null, 1600);
        const src = await U.compressImage(f, 900, 0.72);
        me.photos.push({ id: U.uid('ph'), src, caption: '', date: today, at: Date.now(), pts: S.CULTURE.photo });
        n++;
      } catch (e) { /* 跳过读不了的 */ }
    }
    if (!n) { App.toast('这张照片读不出来。', 'warn'); return; }
    afterChange(me, before);
    App.toast('照片挂上墙了。', 'point');
  };

  function removePhoto(id) {
    const found = findPhoto(id);
    const me = DB.current();
    if (!found || found.owner.id !== me.id) { App.toast('只能删自己传的照片。', 'warn'); return; }
    found.owner.photos = found.owner.photos.filter((p) => p.id !== id);
    afterChange(found.owner);
    App.closeModal();
    App.toast('照片收起来了。');
  }

  function openPhoto(id) {
    const found = findPhoto(id);
    if (!found) return;
    const me = DB.current();
    const p = found.photo;
    const mine = found.owner.id === me.id;
    App.modal({
      className: 'modal--wide',
      kicker: U.shortDate(p.date) + ' · ' + found.owner.name + ' 传的',
      title: p.caption || '这张照片',
      body: `<img class="lightbox-img" src="${p.src}" alt="寝室照片" />
        <label class="field"><span>一句说明</span><input name="caption" maxlength="40" value="${U.esc(p.caption || '')}" placeholder="那天谁在笑" ${mine ? '' : 'readonly'} /></label>`,
      buttons: mine
        ? [
            { label: '删除', kind: 'btn--ghost', onClick: () => { if (confirm('删掉这张照片？')) removePhoto(id); } },
            { label: '保存说明', kind: 'btn--primary', onClick: (root) => {
              p.caption = U.$('input[name="caption"]', root).value.trim();
              DB.save(); App.api.pushSoon(); App.closeModal(); render(); App.toast('说明写好了。');
            } },
          ]
        : [{ label: '关掉', kind: 'btn--primary', onClick: () => App.closeModal() }],
    });
  }

  /* ---------------- 表单处理 ---------------- */
  const FORMS = {
    wake(form) {
      const me = DB.current();
      const before = S.stage(DB.growth(me)).index;
      const input = U.$('input[name="time"]', form);
      const time = input ? input.value : U.nowHM();
      if (U.parseHM(time) == null) { App.toast('时间没填对。', 'warn'); return; }
      const noteEl = U.$('input[name="note"]', form);
      const today = U.today();
      me.wake[today] = { time, pts: 0, at: Date.now(), note: noteEl ? noteEl.value.trim() : (me.wake[today] ? me.wake[today].note : '') };
      const streak = DB.streak(me);
      const tier = S.wake(time);
      const bonus = S.streakBonus(streak);
      me.wake[today].pts = tier.pts + bonus;
      afterChange(me, before);
      const rs = DB.roomStats();
      const rank = rs.wokeToday.findIndex((m) => m.id === me.id) + 1;
      App.toast('签到成功 · ' + time + '「' + tier.name + '」' + (streak > 1 ? ' · 连着 ' + streak + ' 天' : '') + (rank ? ' · 今早第 ' + rank + ' 个' : ''), 'point', 4200);
    },

    diary(form) {
      const me = DB.current();
      const before = S.stage(DB.growth(me)).index;
      const title = form.title.value.trim();
      const text = form.text.value.trim();
      if (!title) { App.toast('给今天起个标题吧。', 'warn'); return; }
      if (!text) { App.toast('写一句也行，别空着。', 'warn'); return; }
      const mood = (U.$('.chip-select .is-on', form) || {}).dataset;
      const pts = S.CULTURE.diary + (text.length >= 50 ? S.CULTURE.diaryLong : 0);
      const today = U.today();
      me.diaries = me.diaries.filter((d) => d.date !== today);
      me.diaries.push({
        id: U.uid('diary'), date: today, at: Date.now(), title, text,
        mood: mood ? mood.chip : '静', weather: form.weather.value, pts,
      });
      afterChange(me, before);
      App.toast('收进日记本了，整间屋子都看得到。', 'point');
    },

    msg(form) {
      const text = form.text.value.trim();
      const tag = (U.$('.chip-select .is-on', form) || {}).dataset;
      const res = App.messages.add({ text, tag: tag ? tag.chip : '给自己' });
      if (!res.ok) { App.toast(res.msg, 'warn'); return; }
      render();
      App.toast('贴上去了。', 'ok');
      App.celebrate();
    },

    register(form) {
      const res = DB.register({
        name: form.name.value,
        pwd: form.pwd.value,
        avatar: form.avatar.value || '🌿',
        motto: form.motto.value.trim(),
      });
      if (!res.ok) { const e = U.$('#regErr'); if (e) e.textContent = res.msg; return; }
      App.closeModal();
      boot(true);
      // 刚注册就推一次，别等到下一次打卡
      if (App.api.online) { App.api.pushMember(res.member); App.api.pushRoom(DB.room()); }
      App.celebrate('big');
      App.toast('种子埋好了。今天先签个到吧。', 'ok', 4200);
      setTimeout(() => { if (location.hash !== '#/wake') location.hash = '#/wake'; }, 700);
    },

    login(form) {
      const name = form.name.value.trim();
      const pwd = form.pwd.value;
      const fail = (msg) => { const e = U.$('#loginErr'); if (e) e.textContent = msg; };
      const finish = (m) => {
        App.closeModal();
        boot(true);
        if (App.api.online) App.api.pushMember(m);
        App.toast('欢迎回来，' + m.name + '。', 'ok');
      };
      const res = DB.login(name, pwd);
      if (res.ok) { finish(res.member); return; }
      if (!res.remote && !res.notFound) { fail(res.msg || '登录失败。'); return; }
      if (!App.api.online) { fail(res.msg + '　连上 server.js 之后就能跨设备登录。'); return; }
      App.api.auth(name, U.hash(name + '::' + pwd)).then((r) => {
        if (!r || !r.ok) { fail((r && r.msg) || '服务器没有认出这个名字。'); return; }
        let m = DB.member(r.member.id) || DB.state.members.find((x) => x.name === name);
        if (!m) { m = r.member; DB.state.members.push(m); }
        m.pwdHash = U.hash(name + '::' + pwd);
        DB.state.session.memberId = m.id;
        DB.save();
        finish(m);
      });
    },

    profile(form) {
      const me = DB.current();
      const newName = form.name.value.trim();
      const newPwd = form.newPwd.value;
      const needPwd = newName !== me.name || !!newPwd;
      if (needPwd) {
        const res = DB.changeCredentials(me, { currentPwd: form.currentPwd.value, newName, newPwd });
        if (!res.ok) { const e = U.$('#profileErr'); if (e) e.textContent = res.msg; return; }
      }
      me.motto = form.motto.value.trim();
      me.avatar = form.avatar.value || me.avatar;
      DB.touch(me);
      App.closeModal();
      render();
      App.toast('资料更新了。', 'ok');
    },

    room(form) {
      const room = DB.room();
      room.no = form.no.value.trim() || room.no;
      room.name = form.name.value.trim();
      room.motto = form.motto.value.trim();
      room.updatedAt = Date.now();
      DB.save();
      App.api.pushRoom(room);
      App.closeModal();
      render();
      App.toast('小屋信息更新了。', 'ok');
    },

    api(form) {
      const base = form.base.value.trim();
      App.api.setManualBase(base);
      App.api.online = false;
      App.api.base = null;
      App.api.detect().then((ok) => {
        const p = U.$('#apiTest');
        if (p) p.textContent = ok ? '连上了：' + App.api.base : '没连上，检查一下地址和防火墙。';
        renderTopbar();
        App.toast(ok ? '已联网，看板会同步。' : '没连上，先用本机模式吧。', ok ? 'ok' : 'warn');
        if (ok) App.api.syncAll().then(() => render());
      });
    },
  };

  /* ---------------- 全局事件 ---------------- */
  const ACTIONS = {
    'open-register': openRegister,
    'open-login': openLogin,
    'open-profile': () => { toggleAcctMenu(false); openProfile(); },
    'open-room': () => { toggleAcctMenu(false); openRoomSettings(); },
    'export-backup': () => { toggleAcctMenu(false); exportBackup(); },
    'export-story': () => exportStory(),
    'import-backup': () => { toggleAcctMenu(false); importBackup(); },
    'api-config': () => { toggleAcctMenu(false); openApiConfig(); },
    'logout': () => {
      toggleAcctMenu(false);
      DB.logout();
      boot(true);
      App.toast('树留在这里，随时回来。');
    },
    'acct-menu': () => toggleAcctMenu(),
    'water': (el) => App.water(el),
    'culture-tab': (el) => { App.uiState.cultureTab = el.dataset.tab; render(); },
    'wish-filter': (el) => { App.uiState.wishFilter = el.dataset.k; render(); },
    'copy-invite': async () => {
      const url = App.api.online ? App.api.base : location.href;
      try {
        await navigator.clipboard.writeText(url);
        App.toast('地址复制好了，发到群里就行。', 'ok');
      } catch (e) {
        App.modal({
          kicker: '发给室友',
          title: '把这个地址给 TA',
          body: `<p class="body-text" style="word-break:break-all">${U.esc(url)}</p>
            <p class="hint">本机模式下这个地址只对这台电脑有效。想让四个人实时同步，先在一台电脑上跑起 <code>server.js</code>，再把局域网地址发出去。</p>`,
          buttons: [{ label: '知道了', kind: 'btn--primary', onClick: () => App.closeModal() }],
        });
      }
    },
    'sync-now': async () => {
      App.toast('正在敲门……', null, 1200);
      const ok = await App.api.detect();
      if (!ok) { App.toast('这附近没有找到服务器，先按本机模式玩。', 'warn', 4200); renderTopbar(); return; }
      await App.api.syncAll();
      render();
      App.toast('同步好了 · 小屋里有 ' + DB.state.members.length + ' 个人。', 'ok');
    },
    'photo-open': (el) => openPhoto(el.dataset.id),
    'photo-del': (el) => { if (confirm('删掉这张照片？')) removePhoto(el.dataset.id); },
    'goal': (el) => {
      const me = DB.current();
      const key = el.dataset.k;
      const def = S.goal(key);
      const today = DB.stats(me).today;
      const ptsToday = today.goals.reduce((a, b) => a + b.pts, 0);
      if (today.goals.length >= S.CULTURE.goalMaxDay) { App.toast('今天已经记满 ' + S.CULTURE.goalMaxDay + ' 件了，做不完不如少记。', 'warn'); return; }
      if (ptsToday + def.pts > S.CULTURE.goalCap) { App.toast('今天的目标分拿满了，剩下的算送给自己的。', 'warn'); return; }
      if (today.goals.some((g) => g.key === key)) { App.toast('这件今天记过了。', 'warn'); return; }
      const before = S.stage(DB.growth(me)).index;
      me.goals.push({ id: U.uid('goal'), date: U.today(), at: Date.now(), key, pts: def.pts, note: '' });
      afterChange(me, before);
      App.toast('「' + def.t + '」记下了。', 'point');
      App.celebrate();
    },
    'goal-remove': (el) => {
      const me = DB.current();
      const i = me.goals.findIndex((g) => g.id === el.dataset.id);
      if (i >= 0) { me.goals.splice(i, 1); afterChange(me); App.toast('撤销了。'); }
    },
    'check': () => {
      const me = DB.current();
      const form = U.$('.check-card', U.$('#view'));
      if (!form) return;
      const keys = U.$$('input[name="check"]:checked', form).map((i) => i.value);
      const note = (U.$('textarea[name="note"]', form) || {}).value || '';
      const c = S.check(keys, note.trim().length);
      const before = S.stage(DB.growth(me)).index;
      const today = U.today();
      me.checks = me.checks.filter((x) => x.date !== today);
      me.checks.push({ id: U.uid('chk'), date: today, at: Date.now(), keys, note: note.trim(), pts: c.pts, rate: c.rate });
      afterChange(me, before);
      App.toast('巡检记下了' + (c.allBonus ? '，十件都过了' : ''), 'point', 4200);
    },
    'msg-like': (el) => { App.messages.like(el.dataset.id); render(); },
    'msg-del': (el) => { if (confirm('把这句撕下来？')) { App.messages.remove(el.dataset.id); render(); } },
    'clear-msgs': () => {
      if (!confirm('把墙上的话全部撕掉？')) return;
      App.messages.clearAll();
      render();
      App.toast('墙清空了。');
    },
    'diary-del': (el) => {
      const me = DB.current();
      if (!confirm('删掉这篇日记？')) return;
      me.diaries = me.diaries.filter((d) => d.id !== el.dataset.id);
      afterChange(me);
      App.toast('删掉了。');
    },
  };

  document.addEventListener('click', (e) => {
    const el = e.target.closest('[data-act]');
    if (el) {
      const fn = ACTIONS[el.dataset.act];
      if (fn) { e.preventDefault(); fn(el); return; }
    }
    if (!e.target.closest('#acctMenu') && !e.target.closest('[data-act="acct-menu"]')) toggleAcctMenu(false);
  });

  document.addEventListener('submit', (e) => {
    const form = e.target.closest('form[data-form]');
    if (!form) return;
    e.preventDefault();
    const fn = FORMS[form.dataset.form];
    if (fn) fn(form);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { App.closeModal(); toggleAcctMenu(false); }
  });

  /* ---------------- 外壳 ---------------- */
  function renderTopbar() {
    const top = U.$('#topbar');
    if (!top) return;
    const me = DB.current();
    const room = DB.room();
    const online = App.api.online;
    top.innerHTML = `
      <div class="topbar__inner">
        <a class="brand" href="#/garden" aria-label="回到我的花园">
          <span class="brand__seal">烟</span>
          <span class="brand__name">一室烟火<i>${U.esc(room.no)}</i></span>
        </a>
        <div class="topbar__right">
          <button class="net-chip ${online ? 'is-on' : ''}" data-act="sync-now" title="${online ? '已连上 ' + U.esc(App.api.base || '') : '本机模式，点一下试试找服务器'}">
            ${App.ui.icon('sync', 'ico--sm')}<span>${online ? '已联网' : '本机模式'}</span><i class="net-dot"></i>
          </button>
          ${!me ? `
            <button class="btn btn--ghost btn--sm" data-act="open-login">登录</button>
            <button class="btn btn--primary btn--sm" data-act="open-register">种一棵树</button>` : ''}
          ${me ? `
            <button class="acct-btn" data-act="acct-menu" aria-haspopup="true">
              <span class="acct-avatar">${me.avatar || '🌿'}</span>
              <span class="acct-meta"><b>${U.esc(me.name)}</b><i>${U.esc(room.name || room.no)}</i></span>
              <svg class="caret" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.4" stroke-linecap="round"/></svg>
            </button>
            <div class="acct-menu" id="acctMenu">
              <button data-act="open-profile">${App.ui.icon('gear', 'ico--sm')}我的资料</button>
              <button data-act="open-room">${App.ui.icon('home', 'ico--sm')}小屋设置</button>
              <button data-act="export-backup">${App.ui.icon('book', 'ico--sm')}导出备份</button>
              <button data-act="export-story">${App.ui.icon('leaf', 'ico--sm')}导出记录（Markdown）</button>
              <button data-act="import-backup">${App.ui.icon('sync', 'ico--sm')}导入备份（合并）</button>
              <button data-act="logout">${App.ui.icon('arrow', 'ico--sm')}退出这个账号</button>
              <p class="acct-menu__hint">账号只属于你个人。换手机就导出再导入，或者连同一个服务器。</p>
            </div>` : ''}
        </div>
      </div>`;
  }

  function renderRail() {
    const rail = U.$('#rail');
    if (!rail) return;
    const me = DB.current();
    const active = route();
    if (!me) { rail.innerHTML = ''; return; }
    const st = DB.stats(me);
    const todayCount = (st.today.wake ? 1 : 0) + (st.today.check ? 1 : 0) + st.today.goals.length + (st.today.diary ? 1 : 0) + st.today.photos.length;
    rail.innerHTML = `
      <nav class="nav" aria-label="主导航">
        ${NAV.map((n) => `<a class="nav__item ${n.k === active ? 'is-on' : ''}" href="#/${n.k}">
          ${App.ui.icon(n.icon)}<span>${n.label}</span>
        </a>`).join('')}
      </nav>
      <div class="rail-card">
        <div class="rail-card__top"><span class="rail-card__ava">${me.avatar || '🌿'}</span>
          <div><b>${U.esc(st.stage.cur.name)}</b><i>第 ${st.stage.index + 1} 阶 · ${U.esc(me.name)}</i></div>
        </div>
        <div class="bar bar--thin"><i style="width:${Math.round(st.stage.progress * 100)}%"></i></div>
        <div class="rail-card__nums"><span>${st.stage.next ? '再长一阵就' + st.stage.next.name : '最高一阶'}</span><span>${todayCount ? '今天记了 ' + todayCount + ' 件' : '今天还空着'}</span></div>
      </div>
      <p class="rail-foot">梅园6舍505<br/>一室烟火，共赴探索</p>`;
  }

  /* ---------------- 渲染 ---------------- */
  function render(opts) {
    const me = DB.current();
    document.body.classList.toggle('is-authed', !!me);
    renderTopbar();
    renderRail();
    const view = U.$('#view');
    if (!view) return;
    if (!me) {
      view.innerHTML = App.welcome();
      view.className = 'main main--welcome';
      return;
    }
    view.className = 'main';
    const r = route();
    const v = App.views[r];
    view.innerHTML = v.render();
    if (v.mount) v.mount(view);
    if (opts && opts.scroll !== false) window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function boot(silent) {
    DB.load();
    render();
    if (!silent) {
      App.api.detect().then(() => {
        renderTopbar();
        if (App.api.online) App.api.syncAll().then(() => { if (route() === 'board') render({ scroll: false }); });
      });
    }
  }

  window.addEventListener('hashchange', () => {
    if (!DB.current()) { location.hash = ''; return; }
    render();
  });

  setInterval(async () => {
    if (!App.api.online || !DB.current()) return;
    const before = JSON.stringify((DB.state.members || []).map((m) => m.updatedAt));
    await App.api.pull();
    const after = JSON.stringify((DB.state.members || []).map((m) => m.updatedAt));
    if (before !== after && route() === 'board') render({ scroll: false });
    renderTopbar();
  }, 25000);

  App.render = render;
  App.boot = boot;

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => boot());
  else boot();
})();
