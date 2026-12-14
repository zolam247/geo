// Explore: no score, no clock. Every country is labelled; click one or search to see its fact card.
import { G, $, esc, name, flag } from '../state.js';
import { ctxRef } from './ctx.js';

const ctx = () => ctxRef.ctx;
let sel = null;

function card() {
  if (!sel) { ctx().list.innerHTML = '<p class="note">Click any country on the map, or type a name above, to see its fact card.</p>'; return; }
  const c = sel, nb = c.nb.map(id => G.byId[id]).filter(Boolean);
  ctx().list.innerHTML = `<div class="panel xcard">${ctx().map.silhouette(c, 160, 120, 'sil xs')}<div>${ctx().map.factCard(c)}
    ${nb.length ? `<p class="note">Neighbours:</p><div class="chips">${nb.map(n => `<button class="chip" data-go="${n.id}">${esc(name(n))}</button>`).join('')}</div>` : '<p class="note">No land borders.</p>'}</div></div>`;
  ctx().list.querySelectorAll('[data-go]').forEach(b => b.onclick = () => choose(G.byId[b.dataset.go]));
}
function choose(c) { sel = c; ctx().map.paint(); ctx().map.fit([c.id, ...c.nb], 8); card(); ctx().say(`${name(c)} — capital ${c.cap || '—'}`); }

const game = {
  title: 'Explore the map', placeholder: 'Search a country…', input: true, autoStart: true, pausable: false, streak: false, noGive: true, noScore: true, denseLabels: true,
  intro: 'Look around: every country is labelled. Click one, or search, for its fact card.',
  score: () => `<b>${G.pool.length}</b> countries`,
  clock: () => ({ text: '' }),
  setup() { sel = null; card(); },
  cls: id => sel && id === sel.id ? 'cur' : sel && sel.nb.includes(id) ? 'alt' : G.pool.some(c => c.id === id) ? 'pl' : 'np',
  known: () => true,
  labels: () => G.pool.map(c => c.id),
  input(v, raw, el) { const c = G.lookup[v]; if (c) { el.value = ''; choose(c); } },
  pick(c) { choose(c); },
  result: () => ({ v: 0, n: 0, frac: 0, headline: '', title: 'Done exploring', stats: [] }),
};
export default game;
