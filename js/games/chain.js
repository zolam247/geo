// Country chain: each country must start with the last letter of the one before.
import { G, $, esc, name, firstLetter, lastLetter, store } from '../state.js';
import { ctxRef } from './ctx.js';

const turn = () => store.get('chainSecs', 20); // seconds per link
const ctx = () => ctxRef.ctx;
let chain = [], need = null, turnStart = 0;
const left = () => G.pool.filter(c => !chain.includes(c.id) && (!need || firstLetter(c) === need));

function show() {
  ctx().prompt(need ? `<div class="letter">${need.toUpperCase()}</div><span>Name a country starting with <em>${need.toUpperCase()}</em><small>${left().length} unused countries start with this letter</small></span>`
    : `<span>Name any country to start the chain<small>Then each country must start with the last letter of the one before — ${turn()} seconds per link.</small></span>`);
}
function drawChain() {
  ctx().list.innerHTML = `<h2>Your chain <small>${chain.length} ${chain.length === 1 ? 'country' : 'countries'}</small></h2><div class="chain">${chain.map((id, k) => {
    const n = name(G.byId[id]);
    return `${k ? '<i>→</i>' : ''}<span class="chip ok">${esc(n.slice(0, -1))}<u>${esc(n.slice(-1))}</u></span>`;
  }).join('') || '<span class="note">Nothing yet.</span>'}</div>`;
}

const game = {
  map: false, // not needed to play
  title: 'Country chain', placeholder: 'Type a country…', input: true, autoStart: true, pausable: false, streak: false,
  time: { label: 'Per link', options: [[10, '10 seconds'], [20, '20 seconds'], [30, '30 seconds'], [60, '1 minute']], get: () => turn(), set: v => store.set('chainSecs', +v) },
  score: () => `<b>${chain.length}</b> linked`,
  bestText: b => `${b.v} linked`,
  clock(s) { if (G.state !== 'run') return { text: turn() + 's' }; const r = Math.max(0, turn() - (s - turnStart)); return { text: Math.ceil(r) + 's', low: r <= 5 }; },
  tick(s) { if (s - turnStart >= turn()) ctx().finish('timeup'); },
  globeTotal: () => chain.length,
  setup() { chain = []; need = null; turnStart = 0; show(); drawChain(); },
  start() { turnStart = ctx().now(); },
  cls: id => chain[chain.length - 1] === id ? 'cur' : chain.includes(id) ? 'ok' : null,
  labels: () => chain,
  input(v, raw, el) {
    const c = G.lookup[v]; if (!c || !G.pool.includes(c)) return;
    if (chain.includes(c.id)) { ctx().say(`${name(c)} is already in your chain.`); return; }
    if (need && firstLetter(c) !== need) { ctx().say(`${name(c)} doesn’t start with ${need.toUpperCase()}.`); return; }
    el.value = ''; chain.push(c.id); ctx().hit(c, { streak: false });
    need = lastLetter(c); turnStart = ctx().now();
    ctx().say(`✓ ${name(c)} — now ${need.toUpperCase()}`);
    show(); drawChain();
    if (!left().length) ctx().finish('complete');
  },
  enter() { ctx().say('No match — check the spelling.'); ctx().shake(); },
  end() { show(); },
  result(why) {
    const n = chain.length;
    return { v: n, n: 0, frac: Math.min(1, n / 25), headline: `${n} countries linked`,
      title: why === 'complete' ? `No countries left starting with ${need.toUpperCase()} — chain complete!` : why === 'timeup' ? 'Out of time!' : 'Chain ended',
      rank: n >= 30 ? 'Chain master' : n >= 15 ? 'Linguist' : n >= 8 ? 'Linker' : 'Beginner',
      stats: [[String(n), 'Chain length'], [n ? name(G.byId[chain[n - 1]]) : '—', 'Last country']] };
  },
};
export default game;
