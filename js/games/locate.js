// Pin it: click where a country is. Points for how close you get. 10 rounds, one click each.
import { G, $, esc, name, flag, shuffle, distance } from '../state.js';
import { ctxRef } from './ctx.js';

const ROUNDS = 10, MAXP = 1000;
const ctx = () => ctxRef.ctx;
let queue = [], cur = null, i = 0, total = 0, rounds = [], wait = 0, clicked = null;
const points = d => d <= 0 ? MAXP : Math.max(0, Math.round(MAXP * (1 - d / 3000)));

function show() {
  if (!cur) return ctx().prompt('');
  ctx().prompt(`${flag(cur) ? `<img src="${flag(cur)}" alt="">` : ''}<span>Click on <em>${esc(name(cur))}</em><small>Round ${i + 1} of ${ROUNDS} · up to ${MAXP} points — closer is better</small></span>`);
}
function drawLog() {
  ctx().list.innerHTML = `<h2>Rounds <small>${total.toLocaleString('en')} points</small></h2><div class="guesses">${rounds.map(r =>
    `<div class="grow ${r.p === MAXP ? 'win' : ''}"><span class="gn">${esc(name(G.byId[r.id]))}</span><span>${r.d ? Math.round(r.d).toLocaleString('en') + ' km off' : 'Bullseye!'}</span><span class="ar">${r.p === MAXP ? '🎯' : ''}</span><span class="pc"><i style="width:${100 * r.p / MAXP}%"></i><b>${r.p}</b></span></div>`).join('')}</div>`;
}
function next() {
  clearTimeout(wait); clicked = null;
  cur = i < ROUNDS ? queue[i] : null;
  if (!cur) { ctx().finish('done'); return; }
  show(); ctx().map.paint(); ctx().map.fit();
}

const game = {
  title: 'Pin it', quietTip: true, input: false, autoStart: false, pausable: false, streak: false, revealAll: false, allDots: true,
  intro: 'Press Start, then click where each country is. 10 rounds, one click each.',
  score: () => `<b>${total.toLocaleString('en')}</b> pts`,
  bestText: b => `${b.v.toLocaleString('en')} pts`,
  globeTotal: () => ROUNDS,
  setup() { clearTimeout(wait); queue = shuffle(G.pool).slice(0, ROUNDS); cur = null; i = 0; total = 0; rounds = []; clicked = null; drawLog(); },
  start() { next(); },
  cls(id) {
    if (clicked && cur && id === cur.id) return 'ok';
    if (clicked && id === clicked.id) return 'miss';
    return G.byId[id] && G.pool.some(c => c.id === id) ? 'pl' : 'np';
  },
  known: id => clicked && (id === cur?.id || id === clicked.id),
  labels: () => clicked && cur ? [cur.id, clicked.id] : [],
  pick(c) {
    if (!cur || clicked) return;
    clicked = c;
    const d = c === cur ? 0 : distance(c.ll, cur.ll), p = points(d);
    total += p; rounds.push({ id: cur.id, d, p });
    if (p >= MAXP * .8) G.found.add(cur.id); else G.missed.add(cur.id);
    ctx().say(c === cur ? `🎯 Bullseye! +${p}` : `That’s ${name(c)}, ${Math.round(d).toLocaleString('en')} km away. +${p}`);
    if (c === cur) ctx().good(); else ctx().shake();
    ctx().map.paint(); ctx().map.fit([cur.id, c.id], 6); drawLog(); ctx().stats();
    i++; wait = setTimeout(() => { if (G.impl === game && G.state === 'run') next(); }, 1800);
  },
  end() { clearTimeout(wait); },
  result() {
    const best = rounds.filter(r => r.p === MAXP).length;
    return { v: total, n: ROUNDS * MAXP, frac: total / (ROUNDS * MAXP), headline: `${total.toLocaleString('en')} / ${(ROUNDS * MAXP).toLocaleString('en')} points`,
      title: 'Final score', stats: [[total.toLocaleString('en'), 'Points'], [String(best), 'Bullseyes'], [rounds.length ? Math.round(rounds.reduce((s, r) => s + r.d, 0) / rounds.length).toLocaleString('en') + ' km' : '—', 'Average miss']] };
  },
};
export default game;
