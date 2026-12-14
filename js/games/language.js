// Language quiz: a language appears; name any country where it is an official language.
// The less populous (more niche) the country you name, the more points you get. 10 rounds, no clock.
import { G, $, esc, name, shuffle, num } from '../state.js';
import { ctxRef } from './ctx.js';

const ROUNDS = 10;
const ctx = () => ctxRef.ctx;
let rounds = [], i = -1, cur = null, log = [], total = 0, answered = false;

// 10 points for the most populous country, up to 100 for the tiniest
export const nichePoints = c => Math.max(10, Math.min(100, Math.round(10 + 90 * (9.2 - Math.log10(c.pop || 1e6)) / 6.3)));

function langs() { // languages official in 2 to 30 of the countries in play
  const by = {};
  for (const c of G.pool) for (const l of c.lang) (by[l] = by[l] || []).push(c.id);
  return Object.entries(by).filter(([l, ids]) => ids.length >= 2 && ids.length <= 30 && l.length < 30);
}
function show() {
  if (!cur) return ctx().prompt('');
  ctx().prompt(`<div class="letter wide">🗣️</div><span>Name a country where <em>${esc(cur[0])}</em> is an official language<small>Round ${i + 1} of ${rounds.length} · ${cur[1].length} countries fit — the smaller the country, the more points</small></span>`);
}
function next() {
  i++; cur = rounds[i] || null; answered = false; $('#q').value = ''; $('#q').disabled = false;
  if (!cur) { ctx().finish('done'); return; }
  show(); ctx().stats(); drawLog();
}
function drawLog() {
  ctx().list.innerHTML = `<h2>Rounds <small>${total} points</small></h2>` + log.slice().reverse().map(r => `<div class="round"><b>${esc(r.l)} <small>${r.ok ? `✓ ${esc(r.ok)} · +${r.p}` : '✗ skipped'}</small></b>
    <div class="chips">${r.all.map(id => { const c = G.byId[id]; return `<span class="chip ${c.n === r.ok ? 'ok' : ''}">${esc(name(c))}&nbsp;<small class="pts">${nichePoints(c)}</small></span>`; }).join('')}</div></div>`).join('')
    + '<p class="note">After each round you see every country that fits and what it was worth: the smallest countries score up to 100, the most populous 10.</p>';
}
function close(c) {
  answered = true; $('#q').disabled = true;
  const p = c ? nichePoints(c) : 0; total += p;
  log.push({ l: cur[0], ok: c ? c.n : null, p, all: cur[1].slice().sort((a, b) => G.byId[a].pop - G.byId[b].pop) });
  drawLog(); ctx().stats();
  ctx().waitNext(next, i + 1 >= rounds.length ? 'See results →' : 'Next language →');
}

const game = {
  map: false, noClock: true, title: 'Language quiz', placeholder: 'Type a country…', input: true, skipBtn: true, skipLabel: 'Show answers', autoStart: false, pausable: false,
  score: () => `<b>${total}</b> pts`,
  bestText: b => `${b.v} pts`,
  setup() { rounds = shuffle(langs()).slice(0, ROUNDS); i = -1; cur = null; log = []; total = 0; answered = false; drawLog(); },
  start() { next(); },
  input(v, raw, el) {
    if (answered) return;
    const c = G.lookup[v]; if (!c || !cur || !cur[1].includes(c.id)) return;
    el.value = ''; const p = nichePoints(c);
    ctx().say(`✓ ${name(c)} (${num(c.pop)} people) — +${p} points`); ctx().hit(c); close(c);
  },
  enter() { if (!answered) { ctx().say('Not a country where it’s official — try another.'); ctx().shake(); } },
  skip() { if (!cur || answered) return; G.streak = 0; ctx().say(`${cur[0]} is official in ${cur[1].length} countries — see them below.`); close(null); },
  end() { cur = null; ctx().prompt(''); },
  result() {
    const n = rounds.length, right = log.filter(r => r.ok).length;
    return { v: total, n: n * 100, frac: total / (n * 100 || 1), headline: `${total} points · ${right}/${n} languages`, title: 'Quiz over',
      rank: total >= 700 ? 'Polyglot' : total >= 450 ? 'Linguist' : total >= 250 ? 'Phrasebook' : 'Tourist', right,
      stats: [[String(total), 'Points'], [`${right}/${n}`, 'Languages'], [String(log.filter(r => r.p >= 80).length), 'Niche picks']] };
  },
};
export default game;
