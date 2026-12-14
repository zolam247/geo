// Outline quiz: a country's shape appears, type its name. Three tries each.
import { G, $, esc, name, shuffle } from '../state.js';
import { ctxRef } from './ctx.js';

const ctx = () => ctxRef.ctx;
let queue = [], cur = null, tries = 0;

function show() {
  if (!cur) return ctx().prompt('');
  const svg = ctx().map.silhouette(cur, 200, 150, 'sil big');
  ctx().prompt(`${svg || '<div class="sil wait">Loading shape…</div>'}<span>Which country has this shape?<small>${G.found.size + G.missed.size + 1} of ${G.pool.length ? queue.length + G.found.size + G.missed.size + 1 : 0}</small></span>`, 'shape');
  if (!svg) setTimeout(() => { if (G.impl === game && cur) show(); }, 500);
}
function next() {
  cur = queue.shift() || null; tries = 0; $('#q').value = '';
  show(); ctx().map.paint();
  if (!cur) ctx().finish('done');
}
function drawList() {
  const done = [...G.found].map(id => ({ id, ok: true })).concat([...G.missed].map(id => ({ id, ok: false })));
  ctx().list.innerHTML = `<h2>Shapes <small>${G.found.size} right · ${G.missed.size} missed</small></h2><div class="shapes">${done.slice(-40).reverse().map(r => {
    const c = G.byId[r.id]; return `<div class="shp ${r.ok ? 'ok' : 'miss'}">${ctx().map.silhouette(c, 80, 60, 'mini')}<span>${esc(name(c))}</span></div>`;
  }).join('') || '<p class="note">Shapes you name will collect here.</p>'}</div>`;
}

const game = {
  title: 'Outline quiz', placeholder: 'Type the country…', input: true, skipBtn: true, autoStart: false, rate: true, revealAll: false,
  intro: 'Press Start: name each country from its outline. Islands far from the mainland are left out.',
  limit: () => G.timer * 60,
  score: () => `<b>${G.found.size}</b> / ${G.pool.filter(c => !c.dot).length}`,
  setup() { queue = []; cur = null; drawList(); },
  start() { queue = shuffle(G.pool.filter(c => !c.dot)); next(); },
  input(v, raw, el) {
    if (!cur || G.lookup[v] !== cur) return;
    el.value = ''; ctx().say('✓ ' + name(cur)); ctx().hit(cur); drawList(); next();
  },
  enter() {
    if (!cur) return; $('#q').value = ''; tries++; G.streak = 0; ctx().shake(); ctx().stats();
    if (tries >= 3) { ctx().say(`It was ${name(cur)}.`); ctx().miss(cur); drawList(); next(); }
    else ctx().say(`Not quite — ${3 - tries} ${3 - tries === 1 ? 'try' : 'tries'} left.`);
  },
  skip() { if (!cur) return; ctx().say(`It was ${name(cur)}.`); ctx().miss(cur); drawList(); next(); },
  end() { if (cur && !G.found.has(cur.id)) G.missed.add(cur.id); cur = null; ctx().prompt(''); drawList(); },
  result(why) {
    const n = G.pool.filter(c => !c.dot).length, f = G.found.size;
    return { v: f, n, frac: f / n, headline: `${f}/${n} shapes`, title: why === 'timeup' ? 'Time’s up!' : why === 'gaveup' ? 'You gave up.' : 'All shapes done!',
      stats: [[`${f}/${n}`, 'Shapes'], [String(G.missed.size), 'Missed'], [String(G.bestStreak), 'Longest streak']],
      listTitle: `Missed (${G.missed.size})`, list: [...G.missed].map(id => name(G.byId[id])).sort() };
  },
};
export default game;
