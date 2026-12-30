// 주인 되기: 함정을 만들고 놓고, 닷새 동안 손님(도전자)을 받습니다.
(function (root) {
  'use strict';
  const TD = root.TD, DAYS = 5, GUESTS = 12, cap = day => 22 + 8 * (day - 1);
  // 냄비 하나의 값. 같은 까닭이 되풀이되면 줄고, 여러 효과가 거들면 늘어남
  function points(runs) {
    const seen = {}; let sum = 0; for (const r of runs) { if (r.over === 5) continue; const why = r.over + ':' + (r.over === 1 ? r.killer : ''), n = seen[why] = (seen[why] || 0) + 1; r.pt = Math.max(2, 12 - 2 * n); for (let i = 1; i < 7; i++) if (r.fired >> i & 1) r.pt += 2; sum += r.pt; } return sum;
  }
  class Shop {
    constructor(api) { this.api = api; this.pick = { trig: 0, eff: 0, look: 1, period: 5 }; this.tool = 'trap'; this.free = false; try { this.mine = JSON.parse(root.localStorage.getItem('td-mine') || '[]'); } catch (e) { this.mine = []; } }
    // 고른 던전의 뼈대만 빌려 옴. 함정은 주인이 놓음
    start(map) { const m = TD.copyMap(map); m.traps = []; m.name = map.name; this.plan0 = Uint8Array.from(m.ter); this.map = m; this.day = 1; this.score = 0; this.log = []; this.state = 'edit'; this.lane = null; this.fresh = true; this.why = ''; }
    used() { let u = this.map.traps.reduce((a, t) => a + TD.cost(t), 0); for (let p = 0; p < TD.NC; p++) u += this.map.ter[p] !== this.plan0[p]; return u; }
    left() { return cap(this.day) - this.used(); }
    can(p) {
      const m = this.map, x = p % TD.W, y = p / TD.W | 0, edge = x === 0 || y === 0 || x === TD.W - 1 || y === TD.H - 1, it = m.items.some(a => a.pos === p), tr = m.traps.findIndex(a => a.pos === p), taken = p === m.start || p === m.goal || m.mons.includes(p);
      if (this.tool === 'trap') { if (tr >= 0) return ''; if (m.ter[p] !== 1 || p === m.start || p === m.goal) return '바닥에만 놓을 수 있어요'; if (this.pick.trig === 3 && !it) return '이 함정은 물건 밑에만 숨길 수 있어요'; if (this.pick.trig !== 3 && it) return '물건이 있는 칸이에요'; if (this.pick.trig !== 3 && Math.abs(x - m.start % TD.W) + Math.abs(y - (m.start / TD.W | 0)) < 2) return '입구 바로 앞은 비워 두세요'; if (m.traps.length >= 32) return '함정은 32개까지예요'; if (!this.free && TD.cost(this.pick) > this.left()) return '예산이 모자라요'; return ''; }
      if (edge) return '바깥벽은 그대로 두어야 해요'; if (this.tool === 'wall') { if (taken || it || tr >= 0 || m.ter[p] === 2) return '비어 있는 바닥이나 벽만 바꿀 수 있어요'; if (!this.free && this.left() < 1 && m.ter[p] === this.plan0[p]) return '예산이 모자라요'; return ''; }
      if (this.tool === 'start' || this.tool === 'goal') return m.ter[p] === 1 && !it && tr < 0 && !taken ? '' : '빈 바닥에 놓아 주세요'; if (this.tool === 'door') return m.ter[p] === 2 || (!taken && !it && tr < 0) ? '' : '빈 칸에 놓아 주세요'; if (this.tool === 'mon') return m.mons.includes(p) || (m.ter[p] === 1 && !taken && !it && tr < 0 && m.mons.length < 6) ? '' : '묵이는 빈 바닥에 여섯까지예요'; if (this.tool.startsWith('item')) return it || (m.ter[p] === 1 && !taken && tr < 0 && m.items.length < 24) ? '' : '빈 바닥에 놓아 주세요'; return '';
    }
    put(p) {
      const no = this.can(p); if (no) return no; const m = this.map, tr = m.traps.findIndex(a => a.pos === p);
      if (this.tool === 'trap') { if (tr >= 0) { const q = m.traps[tr]; this.pick = { trig: q.trig, eff: q.eff, look: q.look, period: q.period }; m.traps.splice(tr, 1); } else m.traps.push({ pos: p, trig: this.pick.trig, eff: this.pick.eff, look: this.pick.look, period: this.pick.period, phase: 0 }); }
      else if (this.tool === 'wall') m.ter[p] = m.ter[p] ? 0 : 1; else if (this.tool === 'door') m.ter[p] = m.ter[p] === 2 ? 1 : 2; else if (this.tool === 'start') m.start = p; else if (this.tool === 'goal') m.goal = p;
      else if (this.tool === 'mon') { const i = m.mons.indexOf(p); if (i >= 0) m.mons.splice(i, 1); else m.mons.push(p); } else { const k = +this.tool.slice(4), i = m.items.findIndex(a => a.pos === p); if (i >= 0) { m.items.splice(i, 1); const t = m.traps.findIndex(a => a.pos === p && a.trig === 3); if (t >= 0) m.traps.splice(t, 1); } else m.items.push({ pos: p, type: k }); }
      this.dirty = true; return '';
    }
    // 길이 있는지. 묵이가 제멋대로라 씨앗 셋으로 봄
    way(core) { core.setMap(this.map); for (const s of [1, 2, 3]) { const a = core.check(s); if (a) return { acts: a, seed: s }; } return null; }
    closeDay(runs) {
      const wins = runs.filter(r => r.over === 5).length, pots = runs.length - wins, pt = points(runs), kinds = new Set(runs.filter(r => r.over !== 5).map(r => r.over + ':' + (r.over === 1 ? r.killer : ''))).size, d = { day: this.day, wins, pots, pt: wins ? pt : 0, kinds }; this.log.push(d); if (wins) this.score += pt;
      if (!wins || this.day === DAYS) { this.state = 'end'; this.failed = !wins; try { const b = +(root.localStorage.getItem('td-best') || 0); this.best = Math.max(b, this.score); this.record = this.score > b; root.localStorage.setItem('td-best', this.best); } catch (e) { this.best = this.score; } } else this.state = 'night'; return d;
    }
    keepMine(name) { const t = Object.assign({ name: name.slice(0, 14) }, this.pick); this.mine = [t].concat(this.mine.filter(a => a.name !== t.name)).slice(0, 12); try { root.localStorage.setItem('td-mine', JSON.stringify(this.mine)); } catch (e) {} }
  }
  TD.Shop = Shop; TD.shop = { DAYS, GUESTS, cap, points };
})(typeof globalThis !== 'undefined' ? globalThis : self);
