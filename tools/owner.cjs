// 주인 되기가 할 만한지: 솜씨가 다른 가짜 주인들이 닷새를 열어 보고 냄비 수와 점수를 적음
// node tools/owner.cjs [되풀이 수] [던전 id]
const TD = require('./load.cjs'); require('../data/brains.js'); require('../src/shop.js');
const core = new TD.Core(), NC = TD.NC, W = TD.W, REP = +(process.argv[2] || 6), only = process.argv[3];
const nets = TD.STAGES.map(s => TD.unpack(s.w)), last = nets.length - 1, guest = d => Math.min(last, last - 4 + (d - 1));
const R = TD.rng(7), pick = a => a[Math.floor(R() * a.length)];
function path(sh) { const w = sh.way(core); if (!w) return null; let p = sh.map.start; core.x.laneOpen(6, w.seed, 0); core.x.laneKnowAll(6); const seen = []; for (const a of w.acts) { core.x.laneDo(6, a); const s = core.snap(6, sh.map); if (s.pos !== p) { p = s.pos; seen.push(p); } } return seen; }
const styles = {
  // 아무 바닥에 아무 함정
  random(sh) { for (let k = 0; k < 60 && sh.left() > 1; k++) { sh.pick = { trig: pick([0, 0, 1, 2]), eff: Math.floor(R() * 7), look: Math.floor(R() * 3), period: 5 }; sh.put(Math.floor(R() * NC)); } },
  // 사람들이 다닐 길목에 포크 위주로. 날마다 새 자리로 옮김
  road(sh) { sh.map.traps = []; const way = path(sh); for (let k = 0; k < 80 && sh.left() > 3; k++) { sh.pick = { trig: pick([0, 0, 2, 1]), eff: pick([0, 0, 0, 2, 4, 6, 3]), look: pick([1, 2, 2]), period: 5 }; const p = pick(way); if (sh.map.traps.some(t => t.pos === p)) continue; if (sh.put(p) === '' && !sh.way(core)) { const i = sh.map.traps.findIndex(t => t.pos === p); if (i >= 0) sh.map.traps.splice(i, 1); } } },
  // 여섯 가지를 그려 보고 제일 나은 것을 고르는 솜씨 좋은 주인(수첩은 못 봄)
  careful(sh) { let best = null, top = -1; for (let k = 0; k < 6; k++) { styles.road(sh); if (!sh.way(core)) continue; core.setMap(sh.map); core.brain(1).set(nets[guest(sh.day)]); let pt = 0; for (let j = 0; j < 3; j++) { core.x.laneOpen(4, 77 + j * 13, 1); const r = core.rush(4, 12).runs, w = r.filter(a => a.over === 5).length; pt += w > 1 ? TD.shop.points(r) : 0; } if (pt > top) { top = pt; best = sh.map.traps.slice(); } } sh.map.traps = best || []; },
};
for (const def of TD.MAPS) { const m = TD.parse(def); if (only && m.id !== only) continue; for (const k in styles) {
  let sum = 0, fail = 0; const pots = [0, 0, 0, 0, 0], days = [0, 0, 0, 0, 0]; for (let r = 0; r < REP; r++) {
    const sh = new TD.Shop({}); sh.start(m); while (sh.state !== 'end') {
      sh.dirty = true; const keep = sh.map.traps.slice(); styles[k](sh); if (!sh.way(core)) { sh.map.traps = keep; if (!sh.way(core)) sh.map.traps = []; }
      const map = TD.copyMap(sh.map), g = guest(sh.day); core.brain(0).set(nets[g]); core.setMap(map);
      if (sh.day === 1) core.x.laneOpen(5, 1000 + r * 31, 0); else { map.traps.forEach((q, i) => { core.io[4096 + i] = sh.old.traps.findIndex(a => ['pos', 'trig', 'eff', 'look', 'period', 'phase'].every(z => a[z] === q[z])); }); core.x.laneRefit(5); }
      sh.old = map; const res = core.rush(5, 12).runs, d = sh.closeDay(res); pots[d.day - 1] += d.pots; days[d.day - 1]++; if (sh.state === 'night') { sh.day++; sh.state = 'edit'; }
    } sum += sh.score; fail += sh.failed ? 1 : 0; }
  console.log(m.id.padEnd(10), k.padEnd(7), '점수', (sum / REP).toFixed(0).padStart(4), ' 문닫음', fail + '/' + REP, ' 날마다 냄비', pots.map((a, i) => days[i] ? (a / days[i]).toFixed(1) : '-').join(' ')); } }
