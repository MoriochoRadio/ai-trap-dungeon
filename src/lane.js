// 도전자 한 줄: 같은 던전에 이어서 들어가는 도전자들을 걸리고 그립니다.
TD_PART(function (root) {
  'use strict';
  const TD = root.TD; if (!TD.Board) return;
  const SAY = ['포크!', '하수구로 쏙', '훅, 불이 꺼졌다', '가방 털림', '엿에 붙었다', '챙! 다 깼다', '고기 냄새…'];
  TD.deathText = (r, map) => r.over === 5 ? '국자다!' : r.over === 1 ? '포크에 콕' : r.over === 2 ? '묵이에게 쿵' : r.over === 3 ? '배고파…' : '길을 잃었다';
  class Lane {
    constructor(core, id, canvas) { this.core = core; this.id = id; this.board = new TD.Board(canvas); this.runs = []; this.speed = 1; this.playing = true; this.acc = 0; this.view = null; this.limit = 0; this.look = {}; }
    open(map, net, seed) { if (this.map !== map || !this.far) this.far = TD.distances(map); this.map = map; this.net = net; this.board.setMap(map); this.core.setMap(map); this.core.x.laneOpen(this.id, seed >>> 0, net); this.runs = []; this.done = false; this.show(); }
    // 주인이 고친 던전으로 이어 가기. 그대로인 함정의 기록은 수첩에 남음
    refit(map) { this.far = TD.distances(map); const old = this.map, same = map.traps.map(q => old.traps.findIndex(a => ['pos', 'trig', 'eff', 'look', 'period', 'phase'].every(k => a[k] === q[k]))); this.map = map; this.board.setMap(map); this.core.setMap(map); same.forEach((v, i) => { this.core.io[4096 + i] = v; }); this.core.x.laneRefit(this.id); this.done = false; this.show(); }
    setNet(net) { this.net = net; this.core.x.laneNetSet(this.id, net); }
    show() { const s = this.core.snap(this.id, this.map); this.view = { snap: s, from: s.pos, k: 1, face: this.view ? this.view.face : 1, look: this.look }; this.path = null; }
    step(fast) {
      const c = this.core, v = this.view, was = v.snap, a = this.script ? this.script[this.at++] : c.x.laneThink(this.id); if (!fast && !this.script) this.probs = c.probs(); if (a === undefined) { this.done = true; return true; }
      const over = c.x.laneDo(this.id, a); if (fast && !over) return false; const s = c.snap(this.id, this.map);
      v.mfrom = was.mons.map(m => m.pos); v.from = was.pos; v.snap = s; v.walk = s.pos !== was.pos; v.k = 0; v.hit = s.evE === 0 ? s.evT : -1; const dx = s.pos % TD.W - was.pos % TD.W; if (dx && Math.abs(dx) === 1) v.face = dx; if (a === 1) v.face = 1; if (a === 3) v.face = -1;
      if (!fast) { if (s.evE >= 0) this.board.pop(s.pos, SAY[s.evE], '#ffc2d2'); else if (s.evM) this.board.pop(s.pos, '말캉!', '#ffd9b0'); else if (a === 4) this.board.pop(s.pos, '냠'); else if (a === 5) this.board.pop(s.pos, '옜다 먹어라'); else if (a === 6) this.board.pop(s.pos, '기름 콸콸'); else if (a === 7) this.board.pop(s.pos, '캬, 식혜'); else if (a === 8) this.board.pop(s.pos, '밀대 뚝!'); else if (a === 9 && s.nbag > was.nbag) this.board.pop(s.pos, '챙겼다'); }
      if (over) this.end(s); return !!over;
    }
    end(s) { const r = { over: s.over, t: s.t, pos: s.pos, killer: s.killer, springs: s.springs, fired: s.fired, n: s.tries, went: this.went(s) }; if (!this.script) this.runs.push(r); this.view.dead = 0.01; this.view.won = r.over === 5; this.board.pop(s.pos, TD.deathText(r), r.over === 5 ? '#ffe08a' : '#fff'); if (this.onEnd) this.onEnd(r); }
    next() { this.view.dead = 0; if (this.script) { this.done = true; return; } if (this.limit && this.runs.length >= this.limit) { this.done = true; if (this.onDone) this.onDone(); return; } this.core.x.laneBegin(this.id); this.show(); }
    tick(dt) {
      if (!this.playing || this.done || !this.view) return; const v = this.view, sp = this.speed;
      if (v.dead) { v.dead += dt * (sp > 8 ? 9 : sp > 2 ? 2.6 : v.won ? 0.7 : 1); if (v.dead >= 1) this.next(); return; }
      this.acc += dt * 6 * sp; if (sp <= 4) { v.k = Math.min(1, v.k + dt * 6 * sp); if (this.acc >= 1) { this.acc = 0; v.k = 1; this.step(false); } return; }
      let n = Math.min(60, Math.floor(this.acc)); this.acc -= n; while (n-- > 0) if (this.step(true)) return; const c = this.core.snap(this.id, this.map); v.from = c.pos; v.snap = c; v.k = 1; v.mfrom = null;
    }
    draw(now) { this.view && (this.view.look = this.look); this.board.draw(this.view, now); }
    // 이번 도전에서 국자에 얼마나 가까이 갔는지 0~1
    went(s) { const f = this.far; let best = f[this.map.start]; for (let p = 0; p < TD.NC; p++) if (s.cell[p] >> 16 & 255 && f[p] >= 0 && f[p] < best) best = f[p]; return s.over === 5 ? 1 : 1 - best / Math.max(1, f[this.map.start]); }
    // 남은 도전을 한꺼번에
    rush(n) { if (this.view.dead) this.next(); if (this.done || n <= 0) return; const r = this.core.rush(this.id, n), base = this.runs.length; r.runs.forEach((a, i) => { const f = this.far; a.n = base + i + 1; a.went = a.over === 5 ? 1 : Math.max(0, 1 - Math.max(0, f[a.pos]) / Math.max(1, f[this.map.start])); this.runs.push(a); }); const s = this.core.snap(this.id, this.map); this.view = { snap: s, from: s.pos, k: 1, face: 1, dead: 0.6, won: s.over === 5 }; }
    known() { const s = this.view.snap; let a = 0, b = 0; for (let p = 0; p < TD.NC; p++) if (this.map.ter[p]) { b++; a += s.cell[p] >> 4 & 1; } return { map: a / b, traps: s.trap.filter(t => t.book === 2).length, total: this.map.traps.length }; }
  }
  TD.Lane = Lane;
  TD.distances = m => { const d = new Int16Array(TD.NC).fill(-1), q = [m.goal]; d[m.goal] = 0; for (let h = 0; h < q.length; h++) for (const k of [1, -1, TD.W, -TD.W]) { const p = q[h] + k; if (m.ter[p] && d[p] < 0) { d[p] = d[q[h]] + 1; q.push(p); } } return d; };
  // 어디로 가는지 말로: 고른 걸음과 방향이 같은 가장 가까운 것
  const AIM = ['황금 국자', '안 가 본 쪽', '잠긴 문', '주먹밥', '기름병', '식혜', '열쇠', '밀대'];
  TD.motive = lane => {
    const s = lane.view.snap, a = lane.core.aim(lane.id), p = lane.probs; if (!p) return ''; let best = 0; for (let i = 1; i < 12; i++) if (p[i] > p[best]) best = i; if (best === 10) return s.stuck ? '엿에 붙어서 버티는 중' : '멈춰서 둘레를 살펴요'; if (best >= 4) return TD.ACT[best] + '를 하려 해요'.replace('를', /기$/.test(TD.ACT[best]) ? '를' : '을');
    const order = [0, 6, 3, 4, 5, 7, 2, 1], hit = order.filter(i => a[i].dir === best && a[i].at >= 0).sort((x, y) => dist(a[x].at) - dist(a[y].at)); function dist(q) { return Math.abs(q % TD.W - s.pos % TD.W) + Math.abs((q / TD.W | 0) - (s.pos / TD.W | 0)); }
    if (a[0].dir === best && a[0].at >= 0) return '황금 국자 쪽으로 가요'; if (hit.length) return hit[0] === 1 ? '안 가 본 쪽으로 가요' : AIM[hit[0]] + ' 쪽으로 가요'; const risky = order.filter(i => a[i].bdir === best && a[i].bold >= 0); if (risky.length) return '함정을 알면서도 ' + AIM[risky[0]] + ' 쪽으로 가요'; return '어디로 갈지 망설여요';
  };
});
