/* ============================================================
 * 一室烟火 · 花园  —  tree.js
 * 用种子随机数画一棵每天都不一样的树。九个阶段。
 * 分三层：枝条 → 水彩团块（体积）→ 叶/花/果（质感）。
 * ============================================================ */
(function () {
  'use strict';
  const App = window.App;
  const r2 = (v) => Math.round(v * 10) / 10;
  const DEG = 180 / Math.PI;

  function mulberry32(a) {
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), 1 | t);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const ART = {
    seed: { depth: 0, len: 0, leaf: 0, blob: 0, bR: 0, flower: 0, fruit: 0, glow: 0 },
    sprout: { depth: 2, len: 21, leaf: 9, blob: 1, bR: 9, flower: 0, fruit: 0, glow: 0 },
    bud: { depth: 3, len: 34, leaf: 22, blob: 4, bR: 12, flower: 0, fruit: 0, glow: 0 },
    sapling: { depth: 4, len: 44, leaf: 48, blob: 7, bR: 14, flower: 0, fruit: 0, glow: 0 },
    young: { depth: 4, len: 58, leaf: 88, blob: 10, bR: 16, flower: 0, fruit: 0, glow: 0 },
    lush: { depth: 5, len: 68, leaf: 156, blob: 15, bR: 18, flower: 0, fruit: 0, glow: 0 },
    bloom: { depth: 5, len: 70, leaf: 160, blob: 17, bR: 19, flower: 18, fruit: 0, glow: 0 },
    fruit: { depth: 5, len: 72, leaf: 160, blob: 17, bR: 19, flower: 9, fruit: 12, glow: 0 },
    glow: { depth: 6, len: 62, leaf: 180, blob: 14, bR: 18, flower: 16, fruit: 13, glow: 18 },
  };

  // 镜头：树小的时候凑近一点看，长大以后往后退
  const CAMERA = { seed: 1.62, sprout: 1.7, bud: 1.55, sapling: 1.32, young: 1.12, lush: 1.02, bloom: 1, fruit: 0.98, glow: 0.95 };

  const LEAF_COLORS = ['#3F6B47', '#4F7D51', '#61925C', '#77A36A', '#8FB67A', '#A6C48E'];
  const LEAF_SHAPE = 'M0 0C3.8 -3, 10 -2.7, 13 0C10 2.7, 3.8 3, 0 0Z';
  const BLOB_GRADS = ['cg1', 'cg2', 'cg3', 'cg4'];

  function build(seed, stageIndex, opts) {
    opts = opts || {};
    const stage = App.score.STAGES[stageIndex] || App.score.STAGES[0];
    const cfg = ART[stage.key] || ART.seed;
    const rand = mulberry32(seed * 2654435761 + stageIndex * 97);
    const out = {
      branches: [], twigs: [], leaves: [], blobs: [], flowers: [], fruits: [], fireflies: [], tips: [],
      bbox: { x0: 1e9, y0: 1e9, x1: -1e9, y1: -1e9 },
    };
    const bx = 200, by = 374;
    const maxDepth = cfg.depth;
    const lite = opts.lite ? 0.5 : 1;

    const mark = (x, y) => {
      const b = out.bbox;
      if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x;
      if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y;
    };

    function branch(x, y, ang, len, depth) {
      const x2 = x + Math.cos(ang) * len;
      const y2 = y + Math.sin(ang) * len;
      const w = Math.max(0.9, 1.1 + depth * 1.5);
      out.branches.push({ x1: r2(x), y1: r2(y), x2: r2(x2), y2: r2(y2), w: r2(w), depth });
      mark(x2, y2);

      if (depth <= 1) {
        out.tips.push({ x: x2, y: y2, a: ang });
        return;
      }
      const kids = depth >= 3 ? (rand() > 0.58 ? 3 : 2) : 2;
      const spread = 0.5 + rand() * 0.22;
      for (let i = 0; i < kids; i++) {
        const t = kids === 1 ? 0.5 : i / (kids - 1);
        const dir = (t - 0.5) * 2;
        let a = ang + dir * spread + (rand() - 0.5) * 0.2;
        // 轻轻往上带，避免枝条趴下去
        a += (-Math.PI / 2 - a) * 0.08;
        const l = len * (0.72 + rand() * 0.12);
        branch(x2, y2, a, l, depth - 1);
      }
    }

    if (maxDepth > 0) branch(bx, by, -Math.PI / 2 + (rand() - 0.5) * 0.14, cfg.len, maxDepth);

    // 末梢小枝：让轮廓毛一点
    out.tips.forEach((tp) => {
      const n = maxDepth >= 4 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const a = tp.a + (rand() - 0.5) * 1.6;
        const l = 5 + rand() * 8;
        out.twigs.push({ x1: r2(tp.x), y1: r2(tp.y), x2: r2(tp.x + Math.cos(a) * l), y2: r2(tp.y + Math.sin(a) * l) });
        mark(tp.x + Math.cos(a) * l, tp.y + Math.sin(a) * l);
      }
    });

    // 水彩团块：树冠的体积
    if (cfg.blob && out.tips.length) {
      const cx = out.tips.reduce((a, t) => a + t.x, 0) / out.tips.length;
      const cy = out.tips.reduce((a, t) => a + t.y, 0) / out.tips.length;
      const nb = Math.round(cfg.blob * (opts.lite ? 0.6 : 1));
      for (let i = 0; i < nb; i++) {
        const tp = out.tips[(rand() * out.tips.length) | 0];
        const mix = 0.72 + rand() * 0.28;
        const x = tp.x * mix + cx * (1 - mix) + (rand() - 0.5) * 24;
        const y = tp.y * mix + cy * (1 - mix) + (rand() - 0.5) * 20;
        const r = cfg.bR * (0.72 + rand() * 0.6);
        out.blobs.push({ x: r2(x), y: r2(y), r: r2(r), g: BLOB_GRADS[(rand() * BLOB_GRADS.length) | 0], o: r2(0.42 + rand() * 0.32) });
        mark(x - r, y - r); mark(x + r, y + r);
      }
    }

    // 叶
    if (out.tips.length && cfg.leaf) {
      const per = Math.max(1, Math.round((cfg.leaf * lite) / out.tips.length));
      out.tips.forEach((tp) => {
        for (let i = 0; i < per; i++) {
          const ang = tp.a + (rand() - 0.5) * 3.2;
          const dist = rand() * (8 + cfg.len * 0.28);
          const x = tp.x + Math.cos(ang) * dist;
          const y = tp.y + Math.sin(ang) * dist;
          out.leaves.push({
            x: r2(x), y: r2(y),
            a: r2(ang * DEG + 90 + (rand() - 0.5) * 60),
            s: r2(0.85 + rand() * 0.8),
            c: LEAF_COLORS[(rand() * LEAF_COLORS.length) | 0],
            t: rand(),
          });
          mark(x, y);
        }
      });
      // 内部的散叶，填补空隙
      if (cfg.leaf > 60) {
        for (let i = 0; i < cfg.leaf * 0.18 * lite; i++) {
          const tp = out.tips[(rand() * out.tips.length) | 0];
          const x = tp.x + (rand() - 0.5) * 46;
          const y = tp.y + (rand() - 0.5) * 38;
          out.leaves.push({ x: r2(x), y: r2(y), a: r2(rand() * 360), s: r2(0.5 + rand() * 0.55), c: LEAF_COLORS[(rand() * LEAF_COLORS.length) | 0], t: rand() });
        }
      }
    }

    // 花
    if (cfg.flower && out.tips.length) {
      const shuffled = out.tips.slice().sort(() => rand() - 0.5);
      const n = Math.min(shuffled.length, Math.round(cfg.flower * (opts.lite ? 0.5 : 1)) + 2);
      for (let i = 0; i < n; i++) {
        const tp = shuffled[i % shuffled.length];
        out.flowers.push({
          x: r2(tp.x + (rand() - 0.5) * 18), y: r2(tp.y + (rand() - 0.5) * 16),
          s: r2(0.8 + rand() * 0.55), rot: r2(rand() * 72), t: rand(),
        });
      }
    }

    // 果
    if (cfg.fruit && out.tips.length) {
      const shuffled = out.tips.slice().sort(() => rand() - 0.5);
      const n = Math.min(shuffled.length, Math.round(cfg.fruit * (opts.lite ? 0.5 : 1)) + 1);
      for (let i = 0; i < n; i++) {
        const tp = shuffled[i % shuffled.length];
        out.fruits.push({ x: r2(tp.x + (rand() - 0.5) * 16), y: r2(tp.y + (rand() - 0.5) * 14), r: r2(3.2 + rand() * 2), t: rand() });
      }
    }

    // 萤火
    if (cfg.glow) {
      for (let i = 0; i < cfg.glow; i++) {
        out.fireflies.push({
          x: r2(80 + rand() * 240), y: r2(140 + rand() * 200), r: r2(1.2 + rand() * 1.6),
          d: r2(rand() * 4), dur: r2(4 + rand() * 3),
        });
      }
    }

    if (out.bbox.x0 === 1e9) out.bbox = { x0: 165, y0: 300, x1: 235, y1: 380 };
    out.bbox.x0 = Math.min(out.bbox.x0, bx - 46);
    out.bbox.x1 = Math.max(out.bbox.x1, bx + 46);
    out.bbox.y0 = Math.min(out.bbox.y0, by - 90);
    out.bbox.y1 = Math.max(out.bbox.y1, by + 8);
    out.stage = stage;
    out.stageIndex = stageIndex;
    out.cfg = cfg;
    return out;
  }

  const leavesSVG = (leaves) => leaves
    .map((l) => `<g transform="translate(${l.x} ${l.y}) rotate(${l.a}) scale(${l.s})" style="--t:${r2(l.t)}"><path d="${LEAF_SHAPE}" fill="${l.c}" opacity=".94"/></g>`)
    .join('');

  const flowersSVG = (flowers) => flowers
    .map((f) => {
      let petals = '';
      for (let i = 0; i < 5; i++) {
        petals += `<ellipse cx="0" cy="-3.2" rx="1.9" ry="3.1" transform="rotate(${i * 72})" fill="#FDF5EE" stroke="#E7BCB2" stroke-width=".45" opacity=".97"/>`;
      }
      return `<g transform="translate(${f.x} ${f.y}) rotate(${f.rot}) scale(${f.s})" style="--t:${r2(f.t)}"><g class="bloom-in">${petals}<circle r="1.3" fill="#DFAC55"/></g></g>`;
    })
    .join('');

  const fruitsSVG = (fruits) => fruits
    .map((f) => `<g transform="translate(${f.x} ${f.y}) scale(${f.r / 4})" style="--t:${r2(f.t)}"><circle r="4" fill="#C05539"/><circle cx="-1.2" cy="-1.5" r="1.25" fill="#EBA189" opacity=".9"/></g>`)
    .join('');

  function ground(isSeed) {
    if (isSeed) {
      return `
      <ellipse cx="200" cy="378" rx="120" ry="12" fill="url(#gShadow)"/>
      <ellipse cx="200" cy="381" rx="120" ry="24" fill="url(#gSoil)"/>
      <g fill="#6E5C44" opacity=".35">
        <ellipse cx="152" cy="377" rx="5" ry="2.4"/><ellipse cx="248" cy="383" rx="6" ry="2.4"/>
        <ellipse cx="198" cy="388" rx="4" ry="1.8"/><ellipse cx="276" cy="374" rx="4" ry="2"/>
      </g>
      <g stroke="#5E7A52" stroke-width="1.5" stroke-linecap="round" opacity=".55">
        <path d="M84 371c2-7 5-10 7-13M94 373c1-6 3-9 5-10M316 369c-1-7-3-10-5-12M306 372c-2-5-4-8-6-10"/>
      </g>`;
    }
    return `
      <ellipse cx="200" cy="378" rx="132" ry="11" fill="url(#gShadow)"/>
      <path d="M56 380c50-22 96-28 144-28s94 6 144 28c-30 11-94 17-144 17s-114-6-144-17Z" fill="url(#gMound)"/>
      <path d="M56 380c50-22 96-28 144-28s94 6 144 28" fill="none" stroke="#7E8F68" stroke-opacity=".35" stroke-width="1"/>
      <g stroke="#4F6B49" stroke-width="1.4" stroke-linecap="round" opacity=".5">
        <path d="M92 374c2-7 4-10 6-13M100 376c1-6 3-9 5-11M306 373c-1-7-3-11-5-14M314 375c0-6-2-9-4-12"/>
      </g>
      <g fill="#8C8468" opacity=".3"><ellipse cx="128" cy="383" rx="5" ry="2.2"/><ellipse cx="272" cy="385" rx="7" ry="2.6"/></g>`;
  }

  function seedArt() {
    return `
      <g class="seed-art">
        <ellipse cx="200" cy="352" rx="10" ry="13.5" fill="#8A6A4B" transform="rotate(-14 200 352)"/>
        <ellipse cx="197" cy="347" rx="2.6" ry="4.5" fill="#B4926F" transform="rotate(-14 197 347)" opacity=".8"/>
        <g class="seed-breath" fill="#C9A24B" opacity=".85">
          <circle cx="219" cy="325" r="1.9"/><circle cx="230" cy="312" r="1.2"/><circle cx="216" cy="306" r="1"/>
        </g>
        <path d="M166 340c9-15 22-23 34-25" stroke="#B9A98C" stroke-width="1.1" fill="none" stroke-dasharray="2 5" opacity=".65"/>
      </g>`;
  }

  const DEFS = `<defs>
    <linearGradient id="gTrunk" x1="0" y1="1" x2="0" y2="0">
      <stop offset="0" stop-color="#543D2C"/><stop offset=".5" stop-color="#75573E"/><stop offset="1" stop-color="#8B6C4D"/>
    </linearGradient>
    <radialGradient id="gShadow" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#5D5544" stop-opacity=".22"/><stop offset="1" stop-color="#5D5544" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="gMound" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#A0AD80"/><stop offset="1" stop-color="#7C8D66"/>
    </linearGradient>
    <linearGradient id="gSoil" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#A08C6C"/><stop offset="1" stop-color="#7B674D"/>
    </linearGradient>
    <radialGradient id="gGlow" cx=".5" cy=".5" r=".5">
      <stop offset="0" stop-color="#F2D189" stop-opacity=".55"/><stop offset=".55" stop-color="#F2D189" stop-opacity=".2"/><stop offset="1" stop-color="#F2D189" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="cg1"><stop offset="0" stop-color="#3E6B47" stop-opacity=".55"/><stop offset=".55" stop-color="#3E6B47" stop-opacity=".3"/><stop offset="1" stop-color="#3E6B47" stop-opacity="0"/></radialGradient>
    <radialGradient id="cg2"><stop offset="0" stop-color="#557F4E" stop-opacity=".5"/><stop offset=".6" stop-color="#557F4E" stop-opacity=".26"/><stop offset="1" stop-color="#557F4E" stop-opacity="0"/></radialGradient>
    <radialGradient id="cg3"><stop offset="0" stop-color="#7BA268" stop-opacity=".48"/><stop offset=".62" stop-color="#7BA268" stop-opacity=".22"/><stop offset="1" stop-color="#7BA268" stop-opacity="0"/></radialGradient>
    <radialGradient id="cg4"><stop offset="0" stop-color="#A6BC7A" stop-opacity=".4"/><stop offset=".65" stop-color="#A6BC7A" stop-opacity=".18"/><stop offset="1" stop-color="#A6BC7A" stop-opacity="0"/></radialGradient>
  </defs>`;

  function trunkSVG(t) {
    return t.branches
      .map((x) => `<line x1="${x.x1}" y1="${x.y1}" x2="${x.x2}" y2="${x.y2}" stroke="url(#gTrunk)" stroke-width="${x.w}" stroke-linecap="round"/>`)
      .join('');
  }
  function twigsSVG(t) {
    return t.twigs
      .map((x) => `<line x1="${x.x1}" y1="${x.y1}" x2="${x.x2}" y2="${x.y2}" stroke="#7A5B41" stroke-width=".8" stroke-linecap="round" opacity=".8"/>`)
      .join('');
  }
  function blobsSVG(t) {
    return t.blobs
      .map((x) => `<circle cx="${x.x}" cy="${x.y}" r="${x.r}" fill="url(#${x.g})" opacity="${x.o}"/>`)
      .join('');
  }

  function treeBody(t) {
    const isSeed = t.stage.key === 'seed';
    if (isSeed) return seedArt();
    return `
      ${t.stage.key === 'glow' ? '<circle cx="200" cy="250" r="150" fill="url(#gGlow)"/>' : ''}
      <g class="tree-sway">${t.cfg.depth >= 3 ? '<path d="M192.5 376C193.5 356 206.5 356 207.5 376Z" fill="#5A4230"/>' : ''}${trunkSVG(t)}${twigsSVG(t)}</g>
      <g class="tree-canopy">${blobsSVG(t)}${leavesSVG(t.leaves)}${flowersSVG(t.flowers)}${fruitsSVG(t.fruits)}</g>
      ${t.fireflies.length ? `<g class="fireflies">${t.fireflies.map((f) => `<circle cx="${f.x}" cy="${f.y}" r="${f.r}" fill="#F4D98F" style="--d:${f.d}s;--dur:${f.dur}s"/>`).join('')}</g>` : ''}`;
  }

  function artTop(t) {
    let top = 374;
    t.tips.forEach((x) => { if (x.y < top) top = x.y; });
    t.leaves.forEach((x) => { if (x.y < top) top = x.y; });
    if (t.stage.key === 'seed') top = 336;
    return Math.min(374, top);
  }

  const Tree = (App.tree = {
    build,

    svg(seed, stageIndex, opts) {
      opts = opts || {};
      const t = build(seed, stageIndex, opts);
      const isSeed = t.stage.key === 'seed';
      const b = t.bbox;

      let vb = '0 0 400 440';
      let scale = CAMERA[t.stage.key] || 1;
      const w = b.x1 - b.x0, h = b.y1 - b.y0;
      if (!opts.mini) {
        scale = Math.min(scale, 330 / w, 300 / h);
      } else {
        scale = 1;
        const padX = isSeed ? 52 : 10;
        const size = Math.max(w + padX * 2, h + 18, 88);
        vb = isSeed
          ? '148 284 104 104'
          : `${r2((b.x0 + b.x1) / 2 - size / 2)} ${r2(b.y1 + 10 - size)} ${r2(size)} ${r2(size)}`;
      }

      const scene = `
        ${opts.mini
          ? (isSeed
              ? '<ellipse cx="200" cy="370" rx="44" ry="9" fill="url(#gMound)"/><ellipse cx="200" cy="374" rx="44" ry="5" fill="url(#gShadow)" opacity=".6"/>'
              : '<ellipse cx="200" cy="376" rx="38" ry="5.5" fill="url(#gShadow)"/>')
          : ground(isSeed)}
        ${treeBody(t)}`;

      return `
<svg class="tree-svg${opts.mini ? ' tree-svg--mini' : ''}" viewBox="${vb}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="树，当前阶段：${t.stage.name}">
  ${DEFS}
  <g class="tree-scene" transform="${scale !== 1 ? `translate(200 374) scale(${r2(scale)}) translate(-200 -374)` : ''}">${scene}</g>
</svg>`;
    },

    /**
     * 一片树林：每人一棵，按成长值定高度，站在同一条地平线上。
     * list: [{ seed, stage, growth, name, avatar, mine }]
     */
    grove(list, o) {
      o = o || {};
      const items = (list && list.length) ? list : [{ seed: 1, stage: 0, growth: 0, name: '', avatar: '🌿' }];
      const n = items.length;
      const compact = !!o.compact;
      const slot = o.slot || (compact ? 132 : Math.max(230, Math.min(300, 980 / n)));
      const padX = compact ? 20 : 64;
      const W = slot * n + padX * 2;
      const baseY = compact ? 150 : 196;
      const tags = o.tags !== false && !compact;
      const H = baseY + (tags ? 92 : compact ? 40 : 50);
      const maxTreeH = baseY - (compact ? 44 : 34);
      const minTreeH = compact ? 22 : 30;

      const trees = items.map((m, i) => {
        // 有分就有芽，别让人第一天只看到一颗种子
        const gStage = (m.growth || 0) > 0 ? Math.max(1, m.stage) : 0;
        const t = build(m.seed, gStage, { lite: compact });
        const top = artTop(t);
        const artH = Math.max(24, 374 - top);
        const artW = Math.max(60, t.bbox.x1 - t.bbox.x0);
        const grow = Math.pow(Math.min(1, (m.growth || 0) / 1400), 0.5);
        const target = minTreeH + (maxTreeH - minTreeH) * grow;
        const s = Math.max(0.12, Math.min(target / artH, (slot * (compact ? 0.92 : 0.96)) / artW));
        const x = padX + slot * (i + 0.5);
        return {
          m, x, s,
          shadow: `<ellipse cx="${r2(x)}" cy="${baseY + 2}" rx="${r2(Math.min(slot * 0.32, 40 + 44 * grow))}" ry="${r2(4 + 4 * grow)}" fill="url(#gShadow)"/>`,
          markup: `<g transform="translate(${r2(x)} ${baseY}) scale(${r2(s)}) translate(-200 -374)">${treeBody(t)}</g>`,
        };
      });

      const groundBand = `
        <path d="M0 ${baseY + 20} C ${r2(W * 0.22)} ${baseY - 6}, ${r2(W * 0.42)} ${baseY - 14}, ${r2(W / 2)} ${baseY - 12}
                 S ${r2(W * 0.82)} ${baseY - 4}, ${W} ${baseY + 14} L ${W} ${H} L 0 ${H} Z" fill="url(#groveGround)"/>
        <path d="M0 ${baseY + 20} C ${r2(W * 0.22)} ${baseY - 6}, ${r2(W * 0.42)} ${baseY - 14}, ${r2(W / 2)} ${baseY - 12}
                 S ${r2(W * 0.82)} ${baseY - 4}, ${W} ${baseY + 14}" fill="none" stroke="#7E8F68" stroke-opacity=".4" stroke-width="1.2"/>`;

      const grass = compact ? '' : Array.from({ length: 16 }, (_, i) => {
        const x = 26 + (W - 52) * (i / 15) + ((i % 3) - 1) * 9;
        const h = 5 + (i % 4) * 2;
        return `<path d="M${r2(x)} ${baseY + 8} c 1 ${-h} 2 ${-h - 2} 3 ${-h - 3}" stroke="#5E7A52" stroke-width="1.2" fill="none" stroke-linecap="round" opacity=".45"/>`;
      }).join('');

      const tagMarkup = tags
        ? items.map((m, i) => {
            const x = padX + slot * (i + 0.5);
            const label = (m.avatar ? m.avatar + ' ' : '') + (m.name || '');
            const wLabel = Math.max(48, label.length * 14 + 20);
            return `<g class="grove-tag" transform="translate(${r2(x)} ${baseY + 44})">
              <rect x="${r2(-wLabel / 2)}" y="-15" width="${r2(wLabel)}" height="28" rx="14" fill="${m.mine ? '#F3E7CB' : '#FFFDF7'}" stroke="${m.mine ? '#D9BE84' : 'rgba(35,42,34,.12)'}" stroke-width="1"/>
              <text x="0" y="4" text-anchor="middle" font-size="13" fill="${m.mine ? '#8A6726' : '#3A4238'}">${label}</text>
            </g>`;
          }).join('')
        : '';

      return `
<svg class="grove-svg" viewBox="0 0 ${r2(W)} ${r2(H)}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="小屋的树林">
  ${DEFS}
  <defs>
    <linearGradient id="groveGround" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#B7C69B"/><stop offset=".3" stop-color="#9FB088"/><stop offset="1" stop-color="#7F936C"/>
    </linearGradient>
  </defs>
  ${trees.map((t) => t.shadow).join('')}
  ${groundBand}
  ${grass}
  ${trees.map((t) => t.markup).join('')}
  ${tagMarkup}
</svg>`;
    },

    lastStage: new WeakMap(),
    stageChanged(el, stageIndex) {
      const prev = Tree.lastStage.get(el);
      Tree.lastStage.set(el, stageIndex);
      return prev !== undefined && stageIndex > prev;
    },
  });
})();
