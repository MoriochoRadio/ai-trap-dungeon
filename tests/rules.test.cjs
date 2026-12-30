// 규칙: 함정, 물건, 등불, 수첩, 길 확인
const test = require('node:test'), assert = require('node:assert'), TD = require('../tools/load.cjs'); const c = new TD.Core();
const N = 0, E = 1, S_ = 2, W_ = 3, EAT = 4, TOSS = 5, OIL = 6, DRINK = 7, PIN = 8, TAKE = 9, LOOK = 10, LAMP = 11;
// 한 줄 복도: 입구 (1,1)에서 오른쪽 끝 국자까지
const hall = (row, extra) => { const rows = ['#'.repeat(26), row.padEnd(26, '#')]; while (rows.length < 16) rows.push('#'.repeat(26)); return TD.parse(Object.assign({ id: 't', name: 't', food: 100, oil: 100, rows }, extra)); };
const open = m => { c.setMap(m); c.x.laneOpen(0, 7, 0); return { m, go(...a) { let o; for (const k of a) o = c.x.laneDo(0, k); return o; }, see: () => c.snap(0, m), can: a => !!(c.x.laneLegal(0) >>> a & 1) }; };
const trap = (eff, more) => ({ key: { a: Object.assign({ eff }, more) } });

test('국자에 닿으면 성공', () => { const g = open(hall('#@..*#')); assert.equal(g.go(E, E, E), 5); assert.equal(g.see().clears, 1); });
test('포크 세 번이면 냄비가 됨', () => { const g = open(hall('#@.aaa.*#', trap(0))); g.go(E, E); assert.equal(g.see().hp, 55); g.go(E); assert.equal(g.see().hp, 10); assert.equal(g.go(E), 1); assert.equal(g.see().cell[26 + 5] >> 8 & 255, 1); });
test('하수구는 입구로, 선풍기는 불을, 엿은 발을, 냄새는 배를', () => {
  let g = open(hall('#@.a..*#', trap(1))); g.go(E, E); assert.equal(g.see().pos, 27); g = open(hall('#@.a..*#', trap(2))); g.go(E, E); assert.equal(g.see().lamp, 0); assert.equal(g.see().oil, 39);
  g = open(hall('#@.a..*#', trap(4))); g.go(E, E); const p = g.see().pos; assert.equal(g.can(E), false); g.go(E); assert.equal(g.see().pos, p); g = open(hall('#@.a..*#', trap(6))); g.go(E, E); assert.equal(g.see().food, 48);
});
test('고무장갑은 가방에서 하나', () => { const g = open(hall('#@Ra..*#', trap(3))); g.go(E, TAKE); assert.equal(g.see().nbag, 1); g.go(E); assert.equal(g.see().nbag, 0); });
test('다가오면 함정은 옆 칸에서 터지고 쉬었다가 다시', () => { const g = open(hall('#@..a..*#', trap(0, { trig: 1 }))); g.go(E); assert.equal(g.see().hp, 100); g.go(E); assert.equal(g.see().hp, 55); g.go(E); assert.equal(g.see().hp, 55); });
test('박자 함정은 켜진 때만', () => { const m = hall('#@.a..*#', trap(0, { trig: 2, period: 5, phase: 0 })); let g = open(m); g.go(E, E); assert.equal(g.see().hp, 100); g = open(m); g.go(LOOK, LOOK, LOOK, E, E); assert.equal(g.see().hp, 55); });
test('미끼는 집어야 터짐', () => { const m = hall('#@.a..*#', trap(0, { trig: 3, item: 0 })); const g = open(m); g.go(E, E); assert.equal(g.see().hp, 100); g.go(TAKE); assert.equal(g.see().hp, 55); assert.equal(g.see().bag[0], 1); });
test('가방은 세 칸, 열쇠와 밀대로 문 열기', () => { let g = open(hall('#@RRRR.*#')); g.go(E, TAKE, E, TAKE, E, TAKE, E); assert.equal(g.can(TAKE), false); g.go(EAT); assert.equal(g.can(TAKE), true); g = open(hall('#@K+.*#')); g.go(E); assert.equal(g.can(E), false); g.go(TAKE); assert.equal(g.can(E), true); g.go(E, E); assert.equal(g.see().bag[3], 0); assert.equal(g.see().pos, 26 + 3); g = open(hall('#@P+.*#')); g.go(E, TAKE, PIN, E); assert.equal(g.see().pos, 26 + 3); });
test('밀대는 알아챈 함정을 막음', () => { const g = open(hall('#@P.a.*#', trap(0))); g.go(E, TAKE, PIN, E, E); assert.equal(g.see().hp, 100); });
test('굶으면 체력이 줄고 끝내 죽음', () => { const g = open(hall('#@..*#', { food: 2 })); g.go(LOOK, LOOK); assert.equal(g.see().hp, 100); g.go(LOOK); assert.equal(g.see().hp, 97); let o = 0; for (let i = 0; i < 40 && !o; i++) o = g.go(LOOK); assert.equal(o, 3); });
test('먹고 마시고 불 채우기', () => { const g = open(hall('#@ROSa.*#', Object.assign(trap(0), { oil: 40 }))); g.go(E, TAKE, E, TAKE, E, TAKE, E); const s = g.see(); assert.equal(s.hp, 55); g.go(EAT, OIL, DRINK); const t = g.see(); assert.equal(t.hp, 100); assert.ok(t.food > s.food + 70); assert.ok(t.oil > s.oil + 60); });
test('감쪽같은 함정은 살펴야 보이고, 티 나는 함정은 수상하다고만', () => { let g = open(hall('#@.a..*#', trap(0, { look: 2 }))); assert.equal(g.see().trap[0].now, 0); g.go(LOOK); assert.equal(g.see().trap[0].now, 2); g = open(hall('#@.a..*#', trap(0, { look: 1 }))); assert.equal(g.see().trap[0].now, 1); g = open(hall('#@.a..*#', trap(0))); assert.equal(g.see().trap[0].now, 2); });
test('수첩은 다음 도전자에게 이어지고, 불이 꺼지면 못 읽음', () => { const g = open(hall('#@...a...*#', trap(0, { look: 2 }))); g.go(E, E, E, E); assert.equal(g.see().hp, 55); c.x.laneBegin(0); let s = g.see(); assert.equal(s.hp, 100); assert.equal(s.tries, 2); assert.equal(s.trap[0].now, 2); g.go(LAMP); s = g.see(); assert.equal(s.lamp, 0); assert.equal(s.trap[0].now, 0); assert.equal(s.trap[0].book, 2); });
test('새 던전에서는 수첩이 백지', () => { const g = open(hall('#@.a..*#', trap(0))); g.go(E); c.x.laneOpen(0, 9, 0); assert.equal(g.see().tries, 1); });
test('묵이는 던져 준 주먹밥을 먹느라 멈춤', () => { const g = open(hall('#@R..M...*#')); g.go(E, TAKE); assert.equal(g.can(TOSS), true); g.go(TOSS); assert.equal(g.see().mons[0].st, 3); });
test('주인이 고친 자리만 수첩에서 지워짐', () => { const m = hall('#@.a...b..*#', { key: { a: { eff: 0 }, b: { eff: 1 } } }); const g = open(m); assert.equal(g.see().trap[0].book, 2); const L = { map: m }; const m2 = TD.copyMap(m); m2.traps[0].pos++; c.setMap(m2); c.io[4096] = -1; c.io[4097] = 1; const know = g.see().trap[1].book; c.x.laneRefit(0); const s = c.snap(0, m2); assert.equal(s.trap[1].book, know); assert.equal(s.tries, 2); });
test('손으로 그린 던전은 모두 깰 길이 있음', () => { for (const d of TD.MAPS) { assert.equal(d.rows.length, 16); for (const r of d.rows) assert.equal(r.length, 26, d.id); const m = TD.parse(d); assert.ok(m.start > 0 && m.goal > 0); c.setMap(m); const a = c.check(1); assert.ok(a, d.name); } });
test('해답을 그대로 걸으면 정말 깸', () => { for (let s = 0; s < 150; s++) { const m = c.make(5000 + s), a = c.check(m.seed); assert.ok(a); c.x.laneOpen(1, m.seed, 0); c.x.laneKnowAll(1); let o = 0; for (const k of a) o = c.x.laneDo(1, k); if (o !== 5) assert.fail('씨앗 ' + m.seed); } });
test('길이 없으면 없다고 함', () => { c.setMap(hall('#@.#.*#')); assert.equal(c.check(1), null); c.setMap(hall('#@.aaa.*#', trap(0))); assert.equal(c.check(1), null); c.setMap(hall('#@.+.*#')); assert.equal(c.check(1), null); });
test('던전을 넣었다 꺼내도 그대로', () => { const m = c.make(77); c.setMap(m); const k = c.getMap(); assert.deepEqual(k.traps, m.traps); assert.deepEqual(k.items, m.items); assert.deepEqual(Array.from(k.ter), Array.from(m.ter)); });
