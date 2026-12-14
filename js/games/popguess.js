// Population guess: slide to how many people live in a country. Points for how close you get.
import { G, $, esc, name, flag, shuffle, num } from '../state.js';
import { ctxRef } from './ctx.js';

const ROUNDS = 10, MAXP = 1000, LO = 3, HI = 9.2; // slider covers 10^3 … 10^9.2 people
const ctx = () => ctxRef.ctx;
let list = [], i = -1, cur = null, total = 0, log = [], answered = false, wait = 0;
const pts = (g, a) => Math.max(0, Math.round(MAXP * (1 - Math.abs(Math.log10(g / a)))));
const val = x => Math.round(10 ** x);

function show() {
  if (!cur) return ctx().prompt('');
  const f = flag(cur);
  ctx().prompt(`<div class="pg">${f ? `<img src="${f}" alt="">` : ''}<b>${esc(name(cur))}</b><small>How many people live here? · Round ${i + 1} of ${ROUNDS}</small>
    <output id="pgOut">${num(val(6))}</output>
    <input id="pgSlide" type="range" min="${LO}" max="${HI}" step="0.01" value="6" aria-label="Your population guess">
    <div class="pgscale"><span>1 thousand</span><span>1 million</span><span>1 billion</span></div>
    <button id="pgGo" class="primary">Lock in guess</button></div>`, 'popg');
  const s = $('#pgSlide'); s.oninput = () => { $('#pgOut').textContent = num(val(+s.value)); };
  $('#pgGo').onclick = lock; s.focus();
}
function lock() {
  if (answered || !cur || G.state !== 'run') return;
  answered = true;
  const g = val(+$('#pgSlide').value), p = pts(g, cur.pop);
  total += p; log.push({ id: cur.id, g, p });
  if (p >= 800) { ctx().hit(cur, { streak: true }); } else { G.missed.add(cur.id); ctx().shake(); }
  ctx().say(`${name(cur)}: ${num(cur.pop)} people — you said ${num(g)}. +${p}`);
  $('#pgGo').disabled = true; $('#pgOut').innerHTML = `${esc(num(g))} <small>→ actual ${esc(num(cur.pop))}</small>`;
  drawLog(); ctx().stats();
  wait = setTimeout(() => { if (G.impl === game && G.state === 'run') next(); }, 2200);
}
function next() { clearTimeout(wait); i++; cur = list[i] || null; answered = false; if (!cur) { ctx().finish('done'); return; } show(); }
function drawLog() {
  ctx().list.innerHTML = `<h2>Rounds <small>${total.toLocaleString('en')} points</small></h2><div class="guesses">${log.map(r =>
    `<div class="grow ${r.p >= 900 ? 'win' : ''}"><span class="gn">${esc(name(G.byId[r.id]))}</span><span>${esc(num(G.byId[r.id].pop))}</span><span class="ar">${r.p >= 900 ? '🎯' : ''}</span><span class="pc"><i style="width:${100 * r.p / MAXP}%"></i><b>${r.p}</b></span></div>`).join('')}</div>
    <p class="note">Populations are World Bank figures for 2018. A guess 10 times too high or low scores nothing.</p>`;
}

const game = {
  map: false, title: 'Population guess', input: false, autoStart: false, pausable: false, streak: false,
  intro: 'Press Start: slide to how many people live in each country. 10 rounds.',
  score: () => `<b>${total.toLocaleString('en')}</b> pts`,
  bestText: b => `${b.v.toLocaleString('en')} pts`,
  globeTotal: () => ROUNDS,
  key(e) { if (e.key === 'Enter') lock(); },
  setup() { clearTimeout(wait); list = shuffle(G.pool.filter(c => c.pop)).slice(0, ROUNDS); i = -1; cur = null; total = 0; log = []; answered = false; drawLog(); },
  start() { next(); },
  end() { clearTimeout(wait); cur = null; ctx().prompt(''); },
  result() {
    return { v: total, n: ROUNDS * MAXP, frac: total / (ROUNDS * MAXP), headline: `${total.toLocaleString('en')} / ${(ROUNDS * MAXP).toLocaleString('en')} points`,
      title: 'Final score', rank: total >= 8000 ? 'Census taker' : total >= 6000 ? 'Demographer' : total >= 4000 ? 'Good estimator' : 'Wild guesser',
      stats: [[total.toLocaleString('en'), 'Points'], [String(log.filter(r => r.p >= 900).length), 'Near-perfect']] };
  },
};
export default game;
