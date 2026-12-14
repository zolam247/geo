// Higher or lower: which of two countries has more people, or more land?
import { G, $, esc, name, flag, pick, num, LOC } from '../state.js';
import { ctxRef } from './ctx.js';

const ctx = () => ctxRef.ctx;
const ROUNDS = 10;
let a = null, b = null, metric = 'pop', answered = false, streak = 0, wait = 0, seen = [];
const val = (c, m = metric) => m === 'pop' ? c.pop : c.area;
const fmtVal = (c, m = metric) => m === 'pop' ? num(c.pop) + ' people' : Math.round(c.area).toLocaleString(LOC()) + ' km²';
const Q = { pop: 'Which has more people?', area: 'Which is bigger by area?' };

function draw() {
  const card = (c, k) => `<button class="hlc ${answered ? (val(c) >= val(k ? a : b) ? 'win' : 'lose') : ''}" data-side="${k}">
    ${flag(c) ? `<img src="${flag(c)}" alt="">` : ''}<b>${esc(name(c))}</b><span>${answered ? esc(fmtVal(c)) : '?'}</span><small>${k ? 'Right · → or 2' : 'Left · ← or 1'}</small></button>`;
  ctx().prompt(`<div class="hlq">${Q[metric]}</div><div class="hl">${card(a, 0)}<div class="vs">vs</div>${card(b, 1)}</div>`, 'hlwrap');
  document.querySelectorAll('.hlc').forEach(el => el.onclick = () => choose(+el.dataset.side));
}
function newPair(keepRight) {
  const usable = G.pool.filter(c => c.pop && c.area >= 1);
  metric = G.rng() < .5 ? 'pop' : 'area';
  a = keepRight && b ? b : pick(usable, G.rng);
  do { b = pick(usable, G.rng); } while (b === a || val(a) === val(b) || (seen.includes(b.id) && seen.length < usable.length - 2));
  seen.push(b.id); answered = false;
  draw(); ctx().map.paint(); ctx().map.fit([a.id, b.id], 6);
}
function choose(side) {
  if (answered || G.state !== 'run') return;
  answered = true;
  const pickC = side ? b : a, other = side ? a : b, right = val(pickC) >= val(other);
  draw();
  if (right) {
    streak++; G.streak = streak; G.bestStreak = streak; G.found.add(pickC.id); ctx().good(); ctx().stats();
    ctx().say(`✓ ${name(pickC)}: ${fmtVal(pickC)} vs ${fmtVal(other)}`);
    if (streak >= ROUNDS) ctx().waitNext(() => ctx().finish('complete'), 'See results →');
    else ctx().waitNext(() => newPair(true));
  } else {
    G.missed.add(pickC.id); ctx().shake();
    ctx().say(`✗ ${name(other)} has ${fmtVal(other)}; ${name(pickC)} has ${fmtVal(pickC)}.`);
    ctx().waitNext(() => ctx().finish('wrong'), 'See results →');
  }
}

const game = {
  map: false, // not needed to play
  title: 'Higher or lower', noClock: true, input: false, autoStart: false, pausable: false, streak: false, timed: false,
  score: () => `<b>${streak}</b> / ${ROUNDS}`,
  bestText: b => `${b.v} / ${ROUNDS}`,
  globeTotal: () => streak + 1,
  setup() { clearTimeout(wait); a = b = null; streak = 0; seen = []; answered = false; ctx().list.innerHTML = '<p class="note">Populations are World Bank figures for 2018.</p>'; },
  start() { newPair(false); },
  focus() { if (a && b) ctx().map.fit([a.id, b.id], 6); else ctx().map.fit(); },
  key(e) { if (e.key === 'ArrowLeft' || e.key === '1') choose(0); else if (e.key === 'ArrowRight' || e.key === '2') choose(1); },
  cls: id => a && id === a.id ? 'cur' : b && id === b.id ? 'alt' : 'np',
  known: id => (a && id === a.id) || (b && id === b.id),
  labels: () => a && b ? [a.id, b.id] : [],
  end() { clearTimeout(wait); },
  result() {
    return { v: streak, n: ROUNDS, frac: streak / ROUNDS, headline: `${streak} / ${ROUNDS}`, title: streak >= ROUNDS ? 'Perfect — 10 out of 10!' : streak ? `${streak} in a row!` : 'Unlucky!',
      rank: streak >= 10 ? 'Statistician' : streak >= 7 ? 'Analyst' : streak >= 5 ? 'Good instincts' : 'Coin flipper',
      stats: [[String(streak), 'Streak']] };
  },
};
export default game;
