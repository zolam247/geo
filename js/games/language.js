// Language quiz: a language appears; name any country where it is an official language.
// The more niche your answer — the smaller the country among those that speak it — the more points. 10 rounds, no clock.
import { G, $, esc, name, shuffle, num } from '../state.js';
import { ctxRef } from './ctx.js';

const ROUNDS = 10;
const ctx = () => ctxRef.ctx;
let rounds = [], i = -1, cur = null, log = [], total = 0, answered = false;

// Points depend on the language: its smallest country is worth 100, its biggest the least.
// e.g. Spanish — Equatorial Guinea 100 … Mexico 5; a two-country language gives 100 and 50.
export function nichePoints(c, ids) {
  const order = ids.slice().sort((a, b) => (G.byId[a].pop || 0) - (G.byId[b].pop || 0));
  const k = order.indexOf(c.id);
  return Math.max(5, Math.round(100 * (order.length - k) / order.length));
}

function langs() { // languages shared by 2+ countries first, then single-country ones to fill all the rounds
  const by = {};
  for (const c of G.pool) for (const l of c.lang) (by[l] = by[l] || []).push(c.id);
  const all = Object.entries(by).filter(([l, ids]) => ids.length <= 40 && l.length < 30);
  const shared = shuffle(all.filter(([, ids]) => ids.length >= 2), G.rng), single = shuffle(all.filter(([, ids]) => ids.length === 1), G.rng);
  return [...shared, ...single].slice(0, ROUNDS);
}
function show() {
  if (!cur) return ctx().prompt('');
  ctx().prompt(`<div class="letter wide">Aa</div><span>Name a country where <em>${esc(cur[0])}</em> is an official language<small>Round ${i + 1} of ${rounds.length} · ${cur[1].length} ${cur[1].length === 1 ? 'country fits' : 'countries fit'} — the more niche your answer, the better</small></span>`);
}
function next() {
  i++; cur = rounds[i] || null; answered = false; $('#q').value = ''; $('#q').disabled = false;
  if (!cur) { ctx().finish('done'); return; }
  show(); ctx().stats(); drawLog();
}
function drawLog() {
  ctx().list.innerHTML = `<h2>Rounds <small>${total} points</small></h2>` + log.slice().reverse().map(r => `<div class="round"><b>${esc(r.l)} <small>${r.ok ? `✓ ${esc(name(G.byId[r.ok]))} · +${r.p}` : '✗ skipped'}</small></b>
    <div class="chips">${r.all.map(id => { const c = G.byId[id]; return `<span class="chip ${c.id === r.ok ? 'ok' : ''}">${esc(name(c))}&nbsp;<small class="pts">${nichePoints(c, r.all)}</small></span>`; }).join('')}</div></div>`).join('')
    + '<p class="note">The more niche the better: for each language, its least populous country scores 100 and the biggest scores the least. After each round you see every country that fits and its points.</p>';
}
function close(c, skipped = false) {
  answered = true; $('#q').disabled = true;
  const p = c ? nichePoints(c, cur[1]) : 0; total += p;
  log.push({ l: cur[0], ok: c ? c.id : null, p, all: cur[1].slice().sort((a, b) => G.byId[a].pop - G.byId[b].pop) });
  drawLog(); ctx().stats();
  if (skipped) { next(); return; }
  ctx().waitNext(next, i + 1 >= rounds.length ? 'See results →' : 'Next language →');
}

const game = {
  map: false, noClock: true, title: 'Language quiz', placeholder: 'Type a country…', input: true, skipBtn: true, skipLabel: 'Skip', autoStart: false, pausable: false,
  score: () => `<b>${total}</b> pts`,
  bestText: b => `${b.v} pts`,
  setup() { rounds = langs(); i = -1; cur = null; log = []; total = 0; answered = false; drawLog(); },
  start() { next(); },
  input(v, raw, el) {
    if (answered) return;
    const c = G.lookup[v]; if (!c || !cur || !cur[1].includes(c.id)) return;
    el.value = ''; const p = nichePoints(c, cur[1]);
    ctx().say(`✓ ${name(c)} (${num(c.pop)} people) — +${p} points`); ctx().hit(c); close(c);
  },
  enter() { if (!answered) { ctx().say('Not a country where it’s official — try another.'); ctx().shake(); } },
  skip() { if (!cur || answered) return; G.streak = 0; ctx().say(`Skipped ${cur[0]} — its countries are listed below.`); close(null, true); },
  end() { cur = null; ctx().prompt(''); },
  result() {
    const n = rounds.length, right = log.filter(r => r.ok).length;
    return { v: total, n: n * 100, frac: total / (n * 100 || 1), headline: `${total} points · ${right}/${n} languages`, title: 'Quiz over',
      rank: total >= 1500 ? 'Polyglot' : total >= 1000 ? 'Linguist' : total >= 500 ? 'Phrasebook' : 'Tourist', right,
      stats: [[String(total), 'Points'], [`${right}/${n}`, 'Languages'], [String(log.filter(r => r.p >= 80).length), 'Niche picks']] };
  },
};
export default game;
