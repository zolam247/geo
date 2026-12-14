// Language quiz: a language appears; name any country where it is an official language. 10 rounds.
import { G, $, esc, name, shuffle } from '../state.js';
import { ctxRef } from './ctx.js';

const ROUNDS = 10, SECS = 20;
const ctx = () => ctxRef.ctx;
let rounds = [], i = -1, cur = null, roundStart = 0, log = [];

function langs() { // languages that are official in 1 to 30 of the countries in play
  const by = {};
  for (const c of G.pool) for (const l of c.lang) (by[l] = by[l] || []).push(c.id);
  return Object.entries(by).filter(([l, ids]) => ids.length >= 2 && ids.length <= 30 && l.length < 30);
}
function show() {
  if (!cur) return ctx().prompt('');
  ctx().prompt(`<div class="letter wide">🗣️</div><span>Name a country where <em>${esc(cur[0])}</em> is an official language<small>Round ${i + 1} of ${rounds.length} · ${cur[1].length} ${cur[1].length === 1 ? 'country fits' : 'countries fit'}</small></span>`);
}
function next() {
  i++; cur = rounds[i] || null; $('#q').value = ''; roundStart = ctx().now();
  if (!cur) { ctx().finish('done'); return; }
  show(); ctx().stats();
}
function drawLog() {
  ctx().list.innerHTML = `<h2>Rounds <small>${G.found.size} right</small></h2>` + log.map(r => `<div class="round"><b>${esc(r.l)} <small>${r.ok ? '✓ ' + esc(r.ok) : '✗ missed'}</small></b><div class="chips">${r.all.map(id => `<span class="chip ${G.byId[id].n === r.ok ? 'ok' : ''}">${esc(name(G.byId[id]))}</span>`).join('')}</div></div>`).reverse().join('');
}
function close(okName) {
  log.push({ l: cur[0], ok: okName, all: cur[1] }); drawLog(); next();
}

const game = {
  map: false, title: 'Language quiz', placeholder: 'Type a country…', input: true, skipBtn: true, autoStart: false, pausable: false,
  intro: `Press Start: for each language, name one country where it is official. ${SECS} seconds per language.`,
  score: () => `<b>${G.found.size}</b> / ${rounds.length || ROUNDS}`,
  clock(s) { if (G.state !== 'run' || !cur) return { text: SECS + 's' }; const r = Math.max(0, SECS - (s - roundStart)); return { text: Math.ceil(r) + 's', low: r <= 5 }; },
  tick(s) { if (cur && s - roundStart >= SECS) { G.streak = 0; ctx().say(`Time! ${cur[0]} is official in ${cur[1].slice(0, 3).map(id => name(G.byId[id])).join(', ')}${cur[1].length > 3 ? '…' : ''}`); close(null); } },
  setup() { rounds = shuffle(langs()).slice(0, ROUNDS); i = -1; cur = null; log = []; drawLog(); },
  start() { next(); },
  input(v, raw, el) {
    const c = G.lookup[v]; if (!c || !cur || !cur[1].includes(c.id)) return;
    el.value = ''; ctx().say(`✓ ${name(c)} speaks ${cur[0]}`); ctx().hit(c); close(c.n);
  },
  enter(raw) { ctx().say('Not a country where it’s official — try another.'); ctx().shake(); },
  skip() { if (!cur) return; G.streak = 0; ctx().say(`${cur[0]} is official in ${cur[1].slice(0, 3).map(id => name(G.byId[id])).join(', ')}${cur[1].length > 3 ? '…' : ''}`); close(null); },
  end() { cur = null; ctx().prompt(''); },
  result() {
    const f = G.found.size, n = rounds.length;
    return { v: f, n, frac: n ? f / n : 0, headline: `${f}/${n} languages`, title: 'Quiz over', rank: f === n ? 'Polyglot' : f >= 7 ? 'Linguist' : f >= 4 ? 'Phrasebook' : 'Tourist',
      stats: [[`${f}/${n}`, 'Right'], [String(G.bestStreak), 'Longest streak']] };
  },
};
export default game;
