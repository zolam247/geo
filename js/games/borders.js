// Borders quiz: a country lights up, name all of its land neighbours.
import { G, $, esc, name, flag, shuffle } from '../state.js';
import { ctxRef } from './ctx.js';

const ROUNDS = 10;
let rounds = [], i = -1, target = null, nb = [], got = new Set(), log = [], timer = 0;
const ctx = () => ctxRef.ctx;
const possible = () => log.reduce((s, r) => s + r.total, 0) + (target ? nb.length : 0);

function show() {
  if (!target) return ctx().prompt('');
  const f = flag(target);
  ctx().prompt(`${f ? `<img src="${f}" alt="">` : ''}<span>Name every neighbour of <em>${esc(name(target))}</em><small>Round ${i + 1} of ${rounds.length} · ${got.size} / ${nb.length} found</small></span>`);
}
function drawLog() {
  const rows = [...log, ...(target ? [{ id: target.id, total: nb.length, got: [...got], open: !roundDone }] : [])].reverse();
  ctx().list.innerHTML = `<h2>Rounds <small>${G.found.size} / ${possible()} neighbours</small></h2>` + rows.map(r => {
    const c = G.byId[r.id], all = c.nb;
    return `<div class="round"><b>${esc(name(c))} <small>${r.got.length}/${r.total}</small></b><div class="chips">${all.map(id => {
      const ok = r.got.includes(id), show = ok || !r.open;
      return `<span class="chip ${ok ? 'ok' : show ? 'miss' : ''}">${show ? esc(name(G.byId[id])) : '?'}</span>`;
    }).join('')}</div></div>`;
  }).join('');
}
function closeRound() {
  if (!target) return;
  for (const id of nb) if (!got.has(id)) G.missed.add(id);
  log.push({ id: target.id, total: nb.length, got: [...got] });
}
// round over: show every neighbour on the map, then wait for the player
let roundDone = false;
function finishRound() {
  roundDone = true; for (const id of nb) if (!got.has(id)) G.missed.add(id);
  ctx().map.paint(); drawLogDone(); $('#skip').disabled = true;
  ctx().waitNext(() => { closeRound(); next(); }, i + 1 >= rounds.length ? 'See results →' : 'Next country →');
}
function drawLogDone() { const keep = target; drawLog(); }
function next() {
  clearTimeout(timer); roundDone = false; $('#skip').disabled = false;
  i++; target = rounds[i] || null; got = new Set(); nb = target ? target.nb.slice() : [];
  $('#q').value = '';
  show(); drawLog(); ctx().map.paint(); ctx().stats();
  if (!target) { ctx().finish('done'); return; }
  game.focus();
}

const game = {
  map: false, // not needed to play
  title: 'Borders quiz', placeholder: 'Type a neighbouring country…', input: true, skip: true, skipLabel: 'Next country', autoStart: false,
  noClock: true, revealAll: false,
  score: () => `<b>${G.found.size}</b> / ${possible()}`,
  globeTotal: () => possible(),
  setup() {
    rounds = shuffle(G.pool.filter(c => c.nb.length >= 2), G.rng).slice(0, ROUNDS);
    i = -1; target = null; nb = []; got = new Set(); log = []; clearTimeout(timer);
    drawLog();
  },
  start() { next(); },
  focus() { if (target) ctx().map.fit([target.id, ...nb], 10); else ctx().map.fit(); },
  cls(id) {
    if (!target) return null;
    if (id === target.id) return 'cur';
    if (nb.includes(id)) return got.has(id) ? 'ok' : (G.state === 'done' || roundDone) ? 'miss' : 'pl';
    return 'np';
  },
  known: id => target && (id === target.id || got.has(id) || (G.state === 'done' && nb.includes(id))),
  labels: () => target ? [target.id, ...got, ...(G.state === 'done' || roundDone ? nb : [])] : [],
  input(v, raw, el) {
    const c = G.lookup[v]; if (!c || !target || roundDone) return;
    if (!nb.includes(c.id)) return; // may still be typing a longer name
    if (got.has(c.id)) { ctx().say(`${name(c)} is already found.`); return; }
    el.value = ''; got.add(c.id); ctx().hit(c); show(); drawLog();
    ctx().say(`✓ ${name(c)}`);
    if (got.size === nb.length) { ctx().say(`All ${nb.length} neighbours of ${name(target)}!`); finishRound(); }
  },
  enter(raw) {
    if (!target) return;
    const c = G.lookup[normLocal(raw)];
    ctx().say(c ? `${name(c)} doesn’t share a land border with ${name(target)}.` : 'No match — check the spelling.'); ctx().shake();
  },
  skip() { if (!target || roundDone) return; ctx().say(`Missed: ${nb.filter(id => !got.has(id)).map(id => name(G.byId[id])).join(', ') || 'none'}`); finishRound(); },
  end() { clearTimeout(timer); if (target) { closeRound(); } drawLog(); },
  result(why) {
    const n = possible(), f = G.found.size;
    return { v: f, n, frac: n ? f / n : 0, headline: `${f}/${n} neighbours`, title: why === 'timeup' ? 'Time’s up!' : why === 'gaveup' ? 'You gave up.' : 'All rounds done!',
      stats: [[`${f}/${n}`, 'Neighbours named'], [String(log.length), 'Rounds'], [String(log.filter(r => r.got.length === r.total).length), 'Perfect rounds']],
      perfectBig: log.some(r => r.got.length === r.total && r.total >= 6) };
  },
};
import { norm as normLocal } from '../state.js';
export default game;
