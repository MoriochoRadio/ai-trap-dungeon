// 화면 뒤에서 도는 연습장. 새 도전자를 브라우저가 직접 가르칩니다.
TD_PART(function (root) {
  const TD = root.TD; if (typeof root.document !== 'undefined' || typeof root.postMessage !== 'function') return;
  let core = null, on = false, solo = false, runs = 0, deaths = 0, clears = 0, steps = 0, iter = 0, lastExam = 0, map = null, pace = 0, exams = 0;
  const LANE = 7, exam = (maps, tries, flags) => { core.x.exam(-1, 710000000 + (iter % 7) * 1000, maps, tries, flags); return Array.from(core.io.subarray(0, tries)).map(v => v / maps); };
  const send = kind => { const w = core.brain(-1).slice(), f = new Float32Array(core.buf, core.x.learnFell(), TD.NC), fell = solo ? f.slice() : null; for (let i = 0; i < f.length; i++) f[i] *= 0.6; root.postMessage({ kind, w, fell, runs, deaths, clears, steps }, [w.buffer]); };
  function loop() {
    if (!on) return; core.x.learnCollect(); steps += 48 * 128; iter++; let kl = 0; for (let e = 0; e < 3 && kl < 0.03; e++) kl = core.x.learnEpoch();
    core.x.learnTally(); const o = core.io, n = o[0], c = o[1]; runs += n; clears += c; deaths += n - c; const msg = { kind: 'iter', runs, deaths, clears, steps, n, c };
    const now = Date.now(); if (now - lastExam > (exams < 12 ? 900 : 4000) || iter < 3) { lastExam = now; exams++; if (map) { core.setMap(map); const a = exam(24, 5, 256); msg.here = a.reduce((x, y) => x + y) / a.length; } const b = exam(40, 5, 0); msg.away = b.reduce((x, y) => x + y) / b.length; }
    root.postMessage(msg); if (pace || iter % 3 === 0) send('brain'); setTimeout(loop, pace);
  }
  root.onmessage = e => {
    const d = e.data; if (!core) core = new TD.Core();
    if (d.do === 'start') { map = d.map; solo = d.solo; if (d.w) core.brain(-1).set(d.w); core.x.learnInit(d.seed >>> 0, d.w ? 1 : 0); if (map) core.setMap(map); core.x.learnSolo(solo ? 1 : 0, solo ? 12 : 8); pace = d.ms || 0; runs = d.runs || 0; deaths = d.deaths || 0; clears = steps = iter = 0; lastExam = exams = 0; on = true; send('brain'); loop(); }
    else if (d.do === 'pace') pace = d.ms; else if (d.do === 'pause') { on = false; send('brain'); } else if (d.do === 'go') { if (!on) { on = true; loop(); } }
  };
});
