// 화면 전체를 잇는 곳: 단추, 네 가지 놀이, 그리기 박자.
(function () {
  'use strict';
  const TD = window.TD, $ = id => document.getElementById(id), D = TD.draw, el = (t, a, ...k) => { const e = document.createElement(t); for (const n in a || {}) if (n === 'on') for (const v in a.on) e.addEventListener(v, a.on[v]); else if (n === 'html') e.innerHTML = a.html; else if (a[n] !== undefined && a[n] !== null) e.setAttribute(n, a[n]); for (const c of k) if (c !== null && c !== undefined) e.append(c); return e; };
  const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } } };
  let core; try { core = new TD.Core(); } catch (e) { $('lead').textContent = '이 브라우저는 던전을 돌리는 데 필요한 기능(WebAssembly SIMD)이 없어요. 최신 크롬, 엣지, 사파리, 파이어폭스로 열어 주세요.'; $('stage').hidden = $('pickBox').hidden = true; return; }
  const num = n => n >= 10000 ? (Math.floor(n / 1000) / 10).toLocaleString('ko') + '만' : Math.round(n).toLocaleString('ko');
  // 도전자들: 훈련 단계마다 뇌 하나. 11번은 내가 키운 도전자, 12번은 지금 키우는 중
  const stages = TD.STAGES.map((s, i) => { core.brain(i).set(TD.unpack(s.w)); return { net: i, deaths: s.deaths, tint: i }; }), MINE = 11, NOW = 12;
  const TINT = [{ color: '#f2b631', dark: '#c98a16', light: '#ffe08a' }, { color: '#f7faf8', dark: '#3a59a6', light: '#ffffff' }, { color: '#e06a4a', dark: '#97351d', light: '#ffb59c' }]; const look = i => Object.assign({ dents: Math.min(4, i) }, TINT[0]);
  const loadMine = () => { const j = store.get('td-raised'); if (!j) return; try { const o = JSON.parse(j), w = TD.unpack(o.w); if (w.length !== core.nw) return; core.brain(MINE).set(w); const old = stages.findIndex(s => s.mine); if (old >= 0) stages.splice(old, 1); stages.push({ net: MINE, deaths: o.deaths, mine: true, tint: 1 }); } catch (e) {} };
  const trained = TD.STAGES.length - 1; loadMine(); const stageName = s => s.mine ? `내가 키운 도전자, ${num(s.deaths)}번 죽어 봄` : s.deaths ? `${num(s.deaths)}번 죽어 본 도전자` : '한 번도 안 죽어 본 도전자';
  const S = { mode: 'watch', map: TD.parse(TD.MAPS[0]), stage: Math.min(trained, 3), speed: 4, playing: true, lanes: [], seed: 1 + (Math.random() * 1e9 | 0) }; S.map.tip = TD.MAPS[0].tip;
  let toastT = 0; const toast = t => { const q = $('toast'); q.textContent = t; q.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => q.classList.remove('on'), 2600); };
  const icon = (size, f) => { const c = el('canvas', { 'aria-hidden': 'true' }), d = Math.min(2, window.devicePixelRatio || 1); c.width = c.height = size * d; const g = c.getContext('2d'); g.scale(d, d); f(g, size); return c; };
  const LEAD = {
    watch: '냄비를 쓴 도전자들이 부엌 밑 던전에서 황금 국자를 찾아요. 죽으면 냄비와 수첩이 남고, 다음 도전자가 그걸 읽고 들어가요.',
    duel: '경험이 다른 세 도전자가 똑같은 던전에 들어가요. 누가 먼저 국자를 찾는지, 어디서 막히는지 견줘 보세요.',
    shop: '이번엔 던전 주인이에요. 함정을 놓고 문을 열면 도전자 열두 명이 들어와요. 닷새 동안 손님은 날마다 노련해져요. 냄비가 많을수록 좋지만, 아무도 못 깨면 문을 닫아요.',
    raise: '갓 온 도전자를 이 브라우저가 직접 가르쳐요. 한 던전만 파게 할 수도, 여러 던전을 떠돌게 할 수도 있어요.'
  };

  /* 판 만들기 */
  function makeLanes(n, caps) {
    S.lanes = []; const box = $('boards'); box.textContent = ''; box.className = 'boards' + (n > 1 ? ' three' : '');
    for (let i = 0; i < n; i++) { const c = el('canvas', { role: 'img', 'aria-label': '던전 판' }), w = el('div', {}, c), cap = caps ? el('div', { class: 'lanecap' }) : null; if (cap) w.append(cap); box.append(w); const l = new TD.Lane(core, i, c); l.cap = cap; S.lanes.push(l); }
    fit(); return S.lanes;
  }
  const fit = () => { for (const l of S.lanes) { const w = l.board.c.parentElement.clientWidth; if (w) l.board.fit(w); } };
  const opts = () => { for (const l of S.lanes) { l.board.opt.eyes = $('eyes').checked && S.mode !== 'shop'; l.board.opt.heat = $('heat').checked; l.speed = S.speed; l.playing = S.playing; } };
  const PACE = { 1: 700, 4: 150, 24: 0 };
  const setPlay = v => { S.playing = v; $('play').textContent = v ? '멈추기' : '계속하기'; opts(); };
  function shelf(runs) {
    const box = $('shelf'), max = Math.max(4, Math.floor(box.clientWidth / 36) - 1), key = runs.length + ':' + max + S.mode; if (box.dataset.key === key) return; box.dataset.key = key; box.textContent = ''; if (!runs.length) { box.append(el('span', { class: 'none' }, '도전이 끝날 때마다 냄비가 하나씩 올라가요. 국자는 성공이에요.')); return; }
    runs.slice(-max).forEach(r => { const c = icon(44, (g) => { g.translate(0, 6); if (r.over === 5) D.ladle(g, 17, 18, 38, 0); else { D.pot(g, 17, 14, 34, { up: 1 }); g.save(); g.translate(17, 30); if (r.over === 1) { g.scale(17, 17); D.EFF[0](g, 1); } else if (r.over === 2) D.jelly(g, 0, -2, 17, 4, 0); else if (r.over === 3) { g.scale(15, 15); g.beginPath(); g.arc(0, 0, 0.36, 0, 7); g.lineWidth = 0.1; g.strokeStyle = '#1d2f5e'; g.stroke(); } g.restore(); } }); c.setAttribute('title', `${r.n}번째: ${TD.deathText(r)}, ${r.t}걸음`); box.append(c); });
  }

  /* 옆 칸 */
  const gauge = (name, color, max) => { const b = el('b', { style: `background:${color}` }), v = el('span'), e = el('div', { class: 'gauge' }, el('span', {}, name), el('i', {}, b), v); return { e, set(x, txt) { b.style.width = Math.max(0, Math.min(100, x / max * 100)) + '%'; v.textContent = txt === undefined ? Math.round(x) : txt; } }; };
  function stageSlider(on) { const r = el('input', { type: 'range', min: 0, max: stages.length - 1, step: 1, 'aria-label': '도전자의 경험' }), t = el('p', { class: 'hint' }); r.value = S.stage; const put = () => { t.textContent = stageName(stages[S.stage]); }; r.addEventListener('input', () => { S.stage = +r.value; put(); on(); }); put(); return el('div', { class: 'stageSel' }, el('h3', {}, '도전자의 경험'), r, t); }
  function vitals() {
    const hp = gauge('체력', '#ee5f87', 100), food = gauge('배', '#4f8a5b', 200), oil = gauge('불', '#f2b631', 150), bag = el('div', { class: 'bag' }), cs = [0, 1, 2].map(() => icon(46, () => {})), warn = el('p', { class: 'hint warn' }); bag.append(el('span', { style: 'font-weight:600;font-size:15px;width:42px' }, '가방'), ...cs); let key = '';
    return { e: el('div', {}, hp.e, food.e, oil.e, bag, warn), set(s) { hp.set(s.hp); food.set(s.food); oil.set(s.oil); warn.textContent = !s.lamp ? '등불이 꺼져서 수첩을 못 읽어요' : s.food === 0 ? '배가 비어서 체력이 줄어요' : ''; const list = []; s.bag.forEach((n, i) => { for (let k = 0; k < n; k++) list.push(i); }); const nk = list.join(); if (nk === key) return; key = nk; cs.forEach((c, i) => { const g = c.getContext('2d'); g.clearRect(0, 0, 46, 46); if (list[i] !== undefined) D.item(g, list[i], 23, 23, 40); }); } };
  }
  function mind() { const why = el('p'), rows = [0, 1, 2].map(() => gauge('', '#3a59a6', 1)); let last = 0; return { e: el('div', { class: 'mind' }, why, ...rows.map(r => r.e)), set(l, now) { if (now - last < 0.16) return; last = now; if (S.speed > 4 || !l.probs) { why.textContent = l.probs || S.speed > 4 ? '빠르게 돌리는 동안은 속마음을 쉬어요' : ''; rows.forEach(r => { r.e.style.visibility = 'hidden'; }); return; } why.textContent = TD.motive(l); const o = l.probs.map((p, i) => [p, i]).sort((a, b) => b[0] - a[0]); rows.forEach((r, i) => { r.e.style.visibility = ''; r.e.firstChild.textContent = TD.ACT[o[i][1]]; r.set(o[i][0], Math.round(o[i][0] * 100) + '%'); }); } }; }

  const side = $('side'), plate = (a, b) => { $('mapName').textContent = a; $('mapTip').textContent = b; };
  let frame = () => {};
  const MODES = {
    watch() {
      const [l] = makeLanes(1); plate(S.map.name, S.map.tip || ''); side.textContent = ''; const base = stages.filter(s => !s.mine);
      const n = el('p', { class: 'big' }), sub = el('p', { class: 'sub' }), v = vitals(), m = mind(), k1 = gauge('지도', '#1d2f5e', 1), k2 = gauge('함정', '#1d2f5e', 1), who = el('div'), PER = 4; let gen = 0, book = base.map(() => []), rows = [];
      const load = () => { l.look = look(S.follow ? gen : S.stage); l.open(S.map, (S.follow ? base[gen] : stages[S.stage]).net, S.seed++); };
      const setup = () => {
        who.textContent = ''; who.append(el('div', { class: 'seg', role: 'group', 'aria-label': '보는 방법', style: 'width:100%' }, ...[['세대 따라가기', true], ['한 도전자만', false]].map(([t, q]) => el('button', { 'aria-pressed': String(!!S.follow === q), on: { click() { if (!!S.follow === q) return; S.follow = q; gen = 0; book = base.map(() => []); setup(); load(); } } }, t)))); l.limit = S.follow ? PER : 0; rows = [];
        if (S.follow) { const t = el('div', { class: 'gens' }); base.forEach((s, i) => { const bar = el('b'), w = el('span'), r = el('button', { class: 'gen', title: '이 세대부터 보기', on: { click() { gen = i; for (let k = i; k < book.length; k++) book[k] = []; load(); } } }, el('span', {}, s.deaths ? num(s.deaths) + '번' : '갓 옴'), el('i', {}, bar), w); t.append(r); rows.push([r, bar, w]); }); who.append(el('p', { class: 'hint', style: 'margin-top:8px' }, `죽어 본 수가 늘 때마다 ${PER}명씩, 백지 수첩으로 들어가요. 막대는 국자에 가장 가까이 간 만큼이에요.`), t); }
        else who.append(stageSlider(() => { l.setNet(stages[S.stage].net); l.look = look(S.stage); }));
      };
      l.onDone = () => { if (!S.follow) return; if (gen < base.length - 1) gen++; else { gen = 0; book = base.map(() => []); toast('처음 세대부터 다시 봐요'); } load(); }; l.onEnd = r => { if (S.follow) book[gen].push(r); };
      const skip = el('button', { class: 'btn', on: { click() { if (S.follow) { const had = l.runs.length; l.rush(PER - had); l.runs.slice(had).forEach(r => { if (!book[gen].includes(r)) book[gen].push(r); }); } else l.rush(20); } } });
      side.append(n, sub, el('div', { style: 'height:10px' }), who, el('div', { class: 'row' }, skip), el('h3', {}, '지금 몸 상태'), v.e, el('h3', {}, '속마음'), m.e, el('h3', {}, '물려받은 수첩'), k1.e, k2.e); if (S.follow === undefined) S.follow = true; setup(); load();
      frame = now => { const s = l.view.snap, wins = l.runs.filter(r => r.over === 5).length, first = l.runs.find(r => r.over === 5); skip.textContent = S.follow ? '다음 세대로' : '20번 건너뛰기';
        n.textContent = S.follow ? (base[gen].deaths ? `${num(base[gen].deaths)}번 죽어 본 세대` : '갓 온 첫 세대') : `${s.tries}번째 도전`; sub.textContent = S.follow ? `${PER}명 가운데 ${Math.min(PER, l.runs.length + (l.view.dead ? 0 : 1))}번째` : `냄비 ${l.runs.length - wins}개, 성공 ${wins}번` + (first ? `. 첫 성공은 ${first.n}번째` : '');
        if (S.follow) rows.forEach(([r, bar, w], i) => { const a = book[i], best = a.reduce((x, y) => Math.max(x, y.went || 0), 0), c = a.filter(y => y.over === 5).length; r.classList.toggle('now', i === gen); bar.style.width = best * 100 + '%'; bar.className = c ? 'won' : ''; w.textContent = a.length ? (c ? `성공 ${c}` : Math.round(best * 100) + '%') : ''; });
        v.set(s); m.set(l, now); const k = l.known(); k1.set(k.map, Math.round(k.map * 100) + '%'); k2.set(k.total ? k.traps / k.total : 1, `${k.traps}/${k.total}`); shelf(l.runs); };
    },
    duel() {
      const ls = makeLanes(3, true), set = [0, Math.max(1, Math.round(trained / 3)), trained], seed = S.seed++; ls.forEach((l, i) => { l.look = look(set[i]); l.open(S.map, stages[set[i]].net, seed); }); plate(S.map.name, S.map.tip || ''); side.textContent = '';
      const table = el('table', { class: 'sales' }), rows = ls.map((l, i) => { const a = el('td'), b = el('td'), c = el('td'); table.append(el('tr', {}, el('td', {}, `${num(stages[set[i]].deaths)}번`), a, b, c)); return [a, b, c]; }); table.prepend(el('tr', {}, el('th', {}, '죽어 본 수'), el('th', {}, '도전'), el('th', {}, '성공'), el('th', {}, '첫 성공')));
      side.append(el('h3', {}, '지금까지'), table, el('p', { class: 'hint', style: 'margin-top:8px' }, '세 판 모두 앞사람의 수첩을 물려받아요. 차이는 쌓은 경험뿐이에요.'), el('div', { class: 'row' }, el('button', { class: 'btn go', on: { click() { ls.forEach(l => l.rush(30)); } } }, '30번씩 겨루기')));
      frame = () => { ls.forEach((l, i) => { const w = l.runs.filter(r => r.over === 5), s = l.view.snap; l.cap.textContent = ''; l.cap.append(el('b', {}, stages[set[i]].deaths ? `${num(stages[set[i]].deaths)}번 죽어 봄` : '갓 온 도전자'), `${s.tries}번째 도전, 성공 ${w.length}번`); rows[i][0].textContent = l.runs.length; rows[i][1].textContent = l.runs.length ? `${w.length} (${Math.round(w.length / l.runs.length * 100)}%)` : '0'; rows[i][2].textContent = w.length ? `${w[0].n}번째` : '아직'; }); shelf(ls[2].runs); };
    },
    shop() {
      if (!S.shop) S.shop = new TD.Shop(); const sh = S.shop; if (sh.base !== S.map) { sh.base = S.map; sh.start(S.map); } const [l] = makeLanes(1), T = { ...look(trained) }, HOME = 5, DEMO = 6; l.id = HOME; // 손님들의 수첩은 5번 줄에 남아 있어서 다른 놀이를 하고 와도 이어짐
      l.look = T; const cv = l.board.c; l.board.setMap(sh.map); l.view = null; $('boards').classList.add('edit'); let showing = false;
      const guest = () => sh.free ? trained : Math.max(0, Math.min(trained, trained - TD.shop.DAYS + sh.day)); const edit = () => sh.state === 'edit' && !showing; const panel = () => { side.textContent = ''; plate(sh.free ? `${S.map.name}, 마음대로 고치기` : `${S.map.name}, ${sh.day}일째`, edit() ? '판을 눌러 놓고, 놓은 것을 다시 누르면 집어 들어요.' : ''); l.board.opt.edit = !l.view || showing; const spot = sh.state === 'edit' && sh.day > 1 && sh.memo; l.board.opt.pile = spot && !showing ? sh.memo.pile : null; l.board.opt.spotted = spot && !showing ? sh.memo.spotted : null; $('bar').hidden = $('shelf').hidden = edit(); (sh.state === 'edit' ? editor : sh.state === 'open' ? opened : closed)(); };
      const seg = (list, val, on, label) => el('div', { class: 'seg', role: 'group', 'aria-label': label, style: 'width:100%' }, ...list.map(([t, v, tip]) => el('button', { 'aria-pressed': String(v === val), title: tip, on: { click() { on(v); panel(); } } }, t)));
      const kit = (list) => el('div', { class: 'kit' }, ...list.map(([t, v, f, tip]) => el('button', { 'aria-pressed': String(v), title: tip, on: { click: f.on } }, icon(44, f.draw), t)));
      function trapIcon(q) { return icon(56, (g, z) => { if (q.trig === 3) D.item(g, 0, z / 2, z / 2, z * 0.8); D.trap(g, q, z / 2, z / 2, z * 0.92, { hot: q.trig === 2, t: 0.3 }); }); }
      function editor() {
        const pk = sh.pick, c = TD.cost(pk); if (!sh.free) side.append(...[el('p', { class: 'big' }, `예산 ${sh.left()}`), el('p', { class: 'sub' }, `${sh.day}일째 준비. 지금까지 ${sh.score}점`), el('p', { class: 'hint' }, `오늘 손님은 ${num(stages[guest()].deaths)}번 죽어 본 도전자들이에요.`), sh.day > 1 ? el('p', { class: 'hint' }, '흰 쪽지가 붙은 함정은 손님들 수첩에 이미 적혔어요.') : null].filter(Boolean)); else side.append(el('p', { class: 'big' }, '마음대로'), el('p', { class: 'sub' }, '예산도 점수도 없어요.'));
        const tools = [['함정', 'trap'], ['벽', 'wall']]; if (sh.free) tools.push(['그 밖', 'more']); side.append(el('h3', {}, '무엇을 놓을까요'), seg(tools, sh.tool === 'trap' || sh.tool === 'wall' ? sh.tool : 'more', v => { sh.tool = v === 'more' ? 'door' : v; }, '놓을 것'));
        if (sh.tool === 'trap') {
          side.append(el('h3', {}, '무슨 일이 생기나요'), kit(TD.EFF.map((e, i) => [e.name, pk.eff === i, { on() { pk.eff = i; panel(); }, draw(g, z) { g.translate(z / 2, z / 2); g.scale(z * 0.95, z * 0.95); D.EFF[i](g, 0.8, 0.3); } }, e.what])), el('p', { class: 'hint' }, TD.EFF[pk.eff].what));
          side.append(el('h3', {}, '언제 터지나요'), seg([['밟으면', 0], ['다가오면', 1], ['박자', 2], ['미끼', 3]], pk.trig, v => { pk.trig = v; }, '발동'), el('p', { class: 'hint' }, TD.TRIG[pk.trig].what)); if (pk.trig === 2) side.append(seg([4, 5, 6, 7].map(v => [v + '박', v]), pk.period, v => { pk.period = v; }, '박자'));
          side.append(el('h3', {}, '얼마나 티 나나요'), seg(TD.LOOK.map((k, i) => [k.name, i]), pk.look, v => { pk.look = v; }, '티'), el('p', { class: 'hint' }, TD.LOOK[pk.look].what)); side.append(el('div', { class: 'price' }, trapIcon(pk), el('span', { class: 'num' }, `값 ${c}`)));
          const nm = el('input', { type: 'text', maxlength: 14, placeholder: '이름 붙여 담아 두기', 'aria-label': '함정 이름' }); side.append(el('div', { class: 'row', style: 'margin-top:0' }, nm, el('button', { class: 'btn', style: 'flex:none', on: { click() { if (!nm.value.trim()) { toast('이름을 적어 주세요'); nm.focus(); return; } sh.keepMine(nm.value.trim()); panel(); toast('내 함정에 담았어요'); } } }, '담기'))); if (sh.mine.length) side.append(el('h3', {}, '내 함정'), el('div', { class: 'mine' }, ...sh.mine.map(t => el('button', { title: `${TD.LOOK[t.look].name}, ${TD.TRIG[t.trig].name}, ${TD.EFF[t.eff].name}`, on: { click() { sh.pick = { trig: t.trig, eff: t.eff, look: t.look, period: t.period }; panel(); } } }, t.name))));
        } else if (sh.tool === 'wall') side.append(el('p', { class: 'hint', style: 'margin-top:8px' }, sh.free ? '바닥을 누르면 벽을 세우고, 벽을 누르면 허물어요.' : '바닥을 누르면 벽을 세우고, 벽을 누르면 허물어요. 한 칸에 1이에요.'));
        else side.append(el('div', { style: 'height:8px' }), kit([['문', 'door', (g, z) => { g.fillStyle = '#8a5a32'; g.fillRect(z * 0.2, z * 0.1, z * 0.6, z * 0.8); g.fillStyle = '#f2b631'; g.fillRect(z * 0.4, z * 0.45, z * 0.2, z * 0.18); }], ['묵이', 'mon', (g, z) => D.jelly(g, z / 2, z / 2, z * 0.9, 1, 0)], ['입구', 'start', (g, z) => { g.beginPath(); g.arc(z / 2, z / 2, z * 0.36, 0, 7); g.fillStyle = '#a9d0c4'; g.fill(); }], ['국자', 'goal', (g, z) => D.ladle(g, z / 2, z / 2, z * 0.9, 0)], ...TD.ITEM.map((t, i) => [t.name, 'item' + i, (g, z) => D.item(g, i, z / 2, z / 2, z * 0.95), t.what])].map(([t, v, draw, tip]) => [t, sh.tool === v, { draw, on() { sh.tool = v; panel(); } }, tip])));
        side.append(el('div', { class: 'row' }, el('button', { class: 'btn', on: { click: answer } }, '해답 보기'), el('button', { class: 'btn own', on: { click: openDoor } }, '문 열기'))); side.append(el('div', { class: 'row' }, el('button', { class: 'btn', on: { click() { sh.free = !sh.free; sh.tool = 'trap'; sh.start(S.map); l.board.setMap(sh.map); l.view = null; panel(); } } }, sh.free ? '닷새 장사로 돌아가기' : '예산 없이 고치기')));
      }
      function answer() { const w = sh.way(core); if (!w) { toast('이대로는 아무도 못 깨요. 길을 조금 열어 주세요'); return; } showing = true; l.script = w.acts; l.at = 0; l.id = DEMO; core.x.laneOpen(DEMO, w.seed, stages[trained].net); core.x.laneKnowAll(DEMO); l.map = sh.map; l.done = false; l.acc = 0; l.view = null; l.show(); l.board.opt.edit = true; setPlay(true); toast(`다 아는 사람은 ${w.acts.length}걸음에 깰 수 있어요`); }
      function openDoor() {
        if (!sh.map.traps.length && !sh.free) { toast('함정을 하나는 놓고 열어 주세요'); return; } if (!sh.way(core)) { toast('이대로는 아무도 못 깨요. 길을 조금 열어 주세요'); return; }
        l.script = null; l.id = HOME; showing = false; sh.state = 'open'; const map = TD.copyMap(sh.map); l.limit = TD.shop.GUESTS; l.look = look(guest()); if (sh.fresh || sh.free) { l.open(map, stages[guest()].net, S.seed++); sh.fresh = false; l.view.dead = 0; } else { l.map = sh.lastMap; l.view = null; l.setNet(stages[guest()].net); l.refit(map); l.runs = []; } sh.lastMap = map; l.onDone = () => { if (sh.free) { sh.state = 'edit'; sh.fresh = true; const w = l.runs.filter(r => r.over === 5).length; toast(`열두 명 가운데 ${w}명이 깼어요`); l.view = null; } else { const sn = l.view.snap, pile = []; for (let p = 0; p < TD.NC; p++) if (sn.cell[p] >> 8 & 255) pile.push([p, sn.cell[p] >> 8 & 255]); sh.memo = { pile, spotted: map.traps.filter((_, i) => sn.trap[i].book).map(q => q.pos) }; sh.result = sh.closeDay(l.runs); } panel(); }; setPlay(true); panel();
      }
      let v, n, sub, m; function opened() { v = vitals(); m = mind(); n = el('p', { class: 'big' }); sub = el('p', { class: 'sub' }); side.append(n, sub, el('h3', {}, '몸 상태'), v.e, el('h3', {}, '속마음'), m.e, el('div', { class: 'row' }, el('button', { class: 'btn go', on: { click() { l.rush(TD.shop.GUESTS - l.runs.length); } } }, '끝까지 건너뛰기'))); l.board.opt.edit = false; }
      function closed() {
        const d = sh.result, end = sh.state === 'end'; side.append(el('p', { class: 'big' }, d.wins ? `오늘 ${d.pt}점` : '오늘은 문을 닫았어요'), el('p', { class: 'sub' }, d.wins ? `냄비 ${d.pots}개, 국자를 찾은 손님 ${d.wins}명, 냄비가 된 까닭 ${d.kinds}가지` : '열두 명이 모두 냄비가 됐어요. 아무도 못 깨는 던전이라는 소문이 나서 장사가 끝났어요.'));
        const t = el('table', { class: 'sales' }, el('tr', {}, el('th', {}, '날'), el('th', {}, '냄비'), el('th', {}, '성공'), el('th', {}, '점수'))); sh.log.forEach(a => t.append(el('tr', {}, el('td', {}, a.day + '일째'), el('td', {}, String(a.pots)), el('td', {}, String(a.wins)), el('td', {}, String(a.pt))))); side.append(el('h3', {}, '장부'), t);
        if (end) side.append(el('p', { class: 'big', style: 'margin-top:14px' }, `모두 ${sh.score}점`), el('p', { class: 'sub' }, sh.record ? '지금까지 가장 좋은 기록이에요.' : `가장 좋은 기록은 ${sh.best}점이에요.`), el('button', { class: 'btn own wide', style: 'margin-top:12px', on: { click() { sh.start(S.map); l.board.setMap(sh.map); l.view = null; panel(); } } }, '새로 장사하기'));
        else side.append(el('p', { class: 'hint', style: 'margin-top:12px' }, '손님들은 오늘 수첩을 내일도 들고 와요. 들킨 함정은 옮기거나 바꿔 보세요. 옮기면 그 자리는 다시 모르는 자리가 돼요.'), el('button', { class: 'btn own wide', style: 'margin-top:12px', on: { click() { sh.day++; sh.state = 'edit'; l.board.setMap(sh.map); l.view = null; panel(); } } }, `${sh.day + 1}일째 준비하기`));
      }
      cv.addEventListener('pointermove', e => { if (!edit()) { l.board.opt.mark = -1; return; } const p = l.board.at(e); l.board.opt.mark = e.pointerType === 'mouse' ? p : -1; l.board.opt.markOk = p >= 0 && !sh.can(p); }); cv.addEventListener('pointerleave', () => { l.board.opt.mark = -1; });
      cv.addEventListener('click', e => { if (showing) { showing = false; l.script = null; l.id = HOME; l.view = null; l.board.setMap(sh.map); panel(); return; } if (sh.state !== 'edit') return; const p = e.pointerType === 'touch' ? l.board.near(e, q => !sh.can(q)) : l.board.at(e); if (p < 0) return; const no = sh.put(p); if (no) toast(no); l.board.setMap(sh.map); panel(); });
      frame = now => { if (showing) { if (l.done) { showing = false; l.script = null; l.id = HOME; l.view = null; panel(); } } else if (sh.state === 'open' && l.view) { n.textContent = `${Math.min(TD.shop.GUESTS, l.runs.length + (l.view.dead ? 0 : 1))}번째 손님`; const w = l.runs.filter(r => r.over === 5).length; sub.textContent = `냄비 ${l.runs.length - w}개, 성공 ${w}명`; v.set(l.view.snap); m.set(l, now); } shelf(sh.state === 'edit' ? [] : l.runs); };
      if (sh.state === 'open') { sh.state = 'edit'; } panel();
    },
    raise() {
      const [l] = makeLanes(1), R = S.raise = S.raise || { on: false, solo: true, hist: [], runs: 0, deaths: 0 }; core.brain(NOW).set(R.w || core.brain(0)); l.look = { ...TINT[1], dents: 0 }; l.open(S.map, NOW, S.seed++); plate(S.map.name, S.map.tip || ''); side.textContent = '';
      const n = el('p', { class: 'big' }), sub = el('p', { class: 'sub' }), cv = el('canvas', { class: 'graph', role: 'img', 'aria-label': '배우는 동안의 성공 비율' }), go = el('button', { class: 'btn go wide' }), pick = el('div'), keep = el('button', { class: 'btn', on: { click() { if (!R.w) { toast('먼저 조금 가르쳐 주세요'); return; } if (store.set('td-raised', JSON.stringify({ deaths: R.deaths, w: TD.pack(R.w) }))) { loadMine(); toast('구경하기의 경험 막대 맨 끝에 들어갔어요'); } else toast('이 브라우저가 저장을 막고 있어요'); } } }, '이 도전자 간직하기');
      const paint = () => { pick.textContent = ''; pick.append(el('div', { class: 'seg', role: 'group', 'aria-label': '배우는 곳', style: 'width:100%' }, ...[['이 던전만 파기', true], ['여러 던전 떠돌기', false]].map(([t, v]) => el('button', { 'aria-pressed': String(R.solo === v), on: { click() { if (R.solo === v) return; R.solo = v; stop(true); paint(); } } }, t))), el('p', { class: 'hint' }, R.solo ? '이 던전에서만 죽고 배워요. 빨리 늘지만 다른 던전에서는 헤맬 수 있어요. ‘휙휙’으로 두면 배우는 속도도 빨라져요.' : '날마다 다른 던전에 떨어져요. 느리지만 처음 보는 곳에서도 버티는 법을 배워요.')); go.textContent = R.on ? '쉬게 하기' : R.w ? '이어서 가르치기' : '가르치기 시작'; };
      const stop = reset => { if (R.worker) { if (reset) { R.worker.terminate(); R.worker = null; } else R.worker.postMessage({ do: 'pause' }); } R.on = false; if (reset) { R.w = null; R.fell = null; l.board.opt.fell = null; R.hist = []; R.deaths = R.runs = 0; core.brain(NOW).set(core.brain(0)); l.open(S.map, NOW, S.seed++); } };
      if (R.map && R.map !== S.map) stop(true); R.map = S.map; R.lane = l; l.board.opt.fell = R.fell || null;
      const start = () => {
        if (!R.worker) { try { R.worker = new Worker(URL.createObjectURL(new Blob([TD.workerSource()], { type: 'text/javascript' }))); } catch (e) { toast('이 브라우저에서는 뒤에서 가르칠 수 없어요'); return; } R.worker.onerror = () => { toast('가르치다가 멈췄어요. 다시 시작해 주세요'); stop(true); paint(); };
          R.worker.onmessage = e => { const d = e.data; R.runs = d.runs; R.deaths = d.deaths; if (d.kind === 'brain') { R.w = d.w; core.brain(NOW).set(d.w); R.fell = d.fell; if (R.lane) R.lane.board.opt.fell = d.fell; } else if (d.here !== undefined) R.hist.push({ x: d.deaths, here: d.here, away: d.away }); };
          R.worker.postMessage({ do: 'start', map: S.map, solo: R.solo, seed: S.seed++, ms: PACE[S.speed], w: null }); } else { R.worker.postMessage({ do: 'pace', ms: PACE[S.speed] }); R.worker.postMessage({ do: 'go' }); } R.on = true; paint(); };
      go.addEventListener('click', () => { if (R.on) stop(false); else start(); paint(); });
      const key = (c, t) => el('span', {}, el('i', { style: 'background:' + c }), t); side.append(n, sub, el('h3', {}, '어디서 배울까요'), pick, el('div', { style: 'height:10px' }), go, el('h3', {}, '깨는 비율'), cv, el('div', { class: 'key' }, key('#ee5f87', '이 던전'), key('#3a59a6', '처음 보는 던전')), el('div', { class: 'row' }, keep, el('button', { class: 'btn', on: { click() { stop(true); paint(); } } }, '새로 시작'))); paint();
      frame = () => { n.textContent = R.deaths ? `${num(R.deaths)}번 죽었어요` : '아직 안 죽어 봤어요'; sub.textContent = R.runs ? `지금까지 ${num(R.runs)}번 들어갔어요. 판에는 지금 실력이 보여요.` + (R.solo ? ' 분홍 자국은 요즘 많이 죽는 자리예요.' : '') : '판에서는 아무것도 모르는 도전자가 헤매고 있어요.'; graph(cv, R.hist); shelf(l.runs); };
    }
  };
  function graph(cv, h) {
    const d = Math.min(2, window.devicePixelRatio || 1), w = Math.round(cv.clientWidth * d), H = Math.round(170 * d), key = w + ':' + h.length; if (!w || cv.dataset.key === key) return; cv.dataset.key = key; cv.width = w; cv.height = H; const g = cv.getContext('2d'), L = 40 * d, B = 24 * d, T = 8 * d, x1 = Math.max(1, h.length ? h[h.length - 1].x : 1), X = v => L + (w - L - 8 * d) * v / x1, Y = v => T + (H - T - B) * (1 - v); g.font = `${13 * d}px "Gothic A1", sans-serif`; g.fillStyle = '#54648c'; g.strokeStyle = '#d6e0e2'; g.lineWidth = d;
    for (const v of [0, 0.5, 1]) { g.beginPath(); g.moveTo(L, Y(v)); g.lineTo(w, Y(v)); g.stroke(); g.fillText(v * 100 + '%', 0, Y(v) + 4 * d); } g.textAlign = 'right'; g.fillText(h.length ? `${num(x1)}번 죽음` : '가르치면 여기에 그려져요', w - 4 * d, H - 4 * d); g.lineJoin = 'round'; g.lineWidth = 3 * d;
    for (const [k, c] of [['away', '#3a59a6'], ['here', '#ee5f87']]) { const p = h.filter(a => a[k] !== undefined); g.strokeStyle = g.fillStyle = c; g.beginPath(); p.forEach((a, i) => i ? g.lineTo(X(a.x), Y(a[k])) : g.moveTo(X(a.x), Y(a[k]))); g.stroke(); if (p.length) { const a = p[p.length - 1]; g.beginPath(); g.arc(X(a.x), Y(a[k]), 4.5 * d, 0, 7); g.fill(); } }
  }

  /* 던전 고르기 */
  function thumb(map) { const c = el('canvas'), b = new TD.Board(c); b.setMap(map); b.s = 9; c.width = 9 * TD.W; c.height = 9 * TD.H; b.opt.edit = true; b.draw(null, 0.1); return c; }
  function maps() {
    const box = $('maps'); box.textContent = ''; for (const d of TD.MAPS) { const m = TD.parse(d); m.tip = d.tip; box.append(el('button', { 'data-id': d.id, on: { click() { choose(m); } } }, thumb(m), el('b', {}, d.name), el('span', {}, d.need))); }
    const rnd = core.make(S.seed + 5, 0.7); box.append(el('button', { 'data-id': 'new', on: { click() { const m = core.make((Math.random() * 4e9) >>> 0, 0.6 + Math.random() * 0.4); m.id = 'new'; m.name = '처음 보는 던전'; m.tip = '방금 지었어요. 누를 때마다 달라지고, 깰 길이 있는지 확인된 것만 나와요.'; choose(m); } } }, thumb(rnd), el('b', {}, '처음 보는 던전'), el('span', {}, '누를 때마다 새로'))); mark();
  }
  const mark = () => { for (const b of $('maps').children) b.setAttribute('aria-pressed', String(b.dataset.id === S.map.id)); };
  function choose(m) { S.map = m; mark(); enter(S.mode); if ($('stage').getBoundingClientRect().top < 0) $('stage').scrollIntoView({ block: 'start' }); }
  function enter(mode) {
    if (S.raise && S.raise.on && mode !== 'raise') { S.raise.worker.postMessage({ do: 'pause' }); S.raise.on = false; } S.mode = mode; for (const b of document.querySelectorAll('.tabs button')) b.setAttribute('aria-selected', String(b.dataset.mode === mode)); $('lead').textContent = LEAD[mode]; $('wipe').hidden = mode === 'shop'; $('bar').hidden = $('shelf').hidden = false; $('eyes').parentElement.hidden = mode === 'shop'; $('shelf').dataset.key = ''; MODES[mode](); setPlay(true);
  }
  for (const b of document.querySelectorAll('.tabs button')) b.addEventListener('click', () => enter(b.dataset.mode));
  $('play').addEventListener('click', () => setPlay(!S.playing)); $('eyes').addEventListener('change', opts); $('heat').addEventListener('change', opts); $('wipe').addEventListener('click', () => { S.lanes.forEach(l => l.open(S.map, l.net, S.seed)); S.seed++; $('shelf').dataset.key = ''; toast('수첩을 비웠어요. 첫 도전자부터 다시예요'); });
  const speeds = () => { for (const b of $('speeds').children) b.setAttribute('aria-pressed', String(+b.dataset.v === S.speed)); }; for (const b of $('speeds').children) b.addEventListener('click', () => { S.speed = +b.dataset.v; speeds(); opts(); if (S.raise && S.raise.worker) S.raise.worker.postMessage({ do: 'pace', ms: PACE[S.speed] }); }); speeds();
  window.addEventListener('resize', () => { fit(); $('shelf').dataset.key = ''; });
  if (window.ResizeObserver) new ResizeObserver(fit).observe($('boards'));
  maps(); enter('watch'); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { $('shelf').dataset.key = ''; });
  let last = 0; function loop(ms) { const now = ms / 1000, dt = Math.min(0.1, now - last); last = now; opts(); for (const l of S.lanes) { if (l.view) l.tick(dt); } for (const l of S.lanes) l.draw(now); frame(now); requestAnimationFrame(loop); } requestAnimationFrame(loop);
  TD.app = { S, core, enter, choose, stages };
})();
