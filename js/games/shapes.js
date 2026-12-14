// Outline quiz: a country's shape appears, type its name. Up to 3 hints per shape.
import { G, $, esc, name, flag, shuffle } from '../state.js';
import { ctxRef } from './ctx.js';

const ctx = () => ctxRef.ctx;
const ROUNDS = 10;
let queue = [], cur = null, tries = 0, hints = 0, hintsUsed = 0, total = 0;
const HINTS = [
  c => `It’s in <b>${esc(c.ct)}</b>.`,
  c => `Its capital is <b>${esc(c.cap || '—')}</b>.`,
  c => `It starts with <b>${esc(name(c)[0])}</b> and has ${name(c).replace(/[^\p{L}]/gu, '').length} letters.`,
];

function show() {
  if (!cur) return ctx().prompt('');
  const svg = ctx().map.silhouette(cur, 320, 240, 'sil huge');
  ctx().prompt(`<div class="shapebox">${svg || '<div class="sil huge wait">Loading shape…</div>'}</div>
    <div class="shapeside"><span class="q">Which country has this shape?</span><small>Shape ${G.found.size + G.missed.size + 1} of ${total}</small>
      <ol class="hints">${HINTS.slice(0, hints).map(h => `<li>${h(cur)}</li>`).join('')}</ol>
      <button id="hintBtn" ${hints >= 3 ? 'disabled' : ''}>💡 Hint (${3 - hints} left)</button></div>`, 'shape');
  $('#hintBtn').onclick = () => { if (hints < 3) { hints++; hintsUsed++; show(); $('#q').focus(); } };
  if (!svg) setTimeout(() => { if (G.impl === game && cur) show(); }, 400);
}
function next() {
  cur = queue.shift() || null; tries = 0; hints = 0; $('#q').value = '';
  show();
  if (!cur) ctx().finish('done');
}
function drawList() {
  const done = [...G.found].map(id => ({ id, ok: true })).concat([...G.missed].map(id => ({ id, ok: false })));
  ctx().list.innerHTML = `<h2>Your shapes <small>${G.found.size} right · ${G.missed.size} missed · ${hintsUsed} hints used</small></h2><div class="shapes">${done.slice(-48).reverse().map(r => {
    const c = G.byId[r.id], f = flag(c);
    return `<div class="shp ${r.ok ? 'ok' : 'miss'}">${ctx().map.silhouette(c, 100, 75, 'mini')}<span>${f ? `<img src="${f}" alt="">` : ''}${esc(name(c))}</span></div>`;
  }).join('')}${Array.from({ length: Math.max(0, 12 - done.length) }, () => '<div class="shp empty"><i>?</i><span>&nbsp;</span></div>').join('')}</div>
    <p class="note">Every shape you name or miss collects here with its flag. Hints: continent, then capital, then first letter.</p>`;
}

const game = {
  map: false, title: 'Outline quiz', placeholder: 'Type the country…', input: true, skipBtn: true, autoStart: false, rate: true, revealAll: false,
  noClock: true, // 10 shapes, no timer
  score: () => `<b>${G.found.size}</b> / ${total}`,
  setup() { queue = []; cur = null; hintsUsed = 0; total = Math.min(ROUNDS, G.pool.filter(c => !c.dot).length); drawList(); },
  start() { queue = shuffle(G.pool.filter(c => !c.dot), G.rng).slice(0, ROUNDS); next(); },
  input(v, raw, el) {
    if (!cur || G.lookup[v] !== cur) return;
    el.value = ''; ctx().say(`✓ ${name(cur)}${hints ? ` (with ${hints} ${hints === 1 ? 'hint' : 'hints'})` : ''}`); ctx().hit(cur); drawList(); next();
  },
  enter() {
    if (!cur) return; $('#q').value = ''; tries++; G.streak = 0; ctx().shake(); ctx().stats();
    if (tries >= 3) { ctx().say(`It was ${name(cur)}.`); ctx().miss(cur); drawList(); next(); }
    else ctx().say(`Not quite — ${3 - tries} ${3 - tries === 1 ? 'try' : 'tries'} left.${hints < 3 ? ' Stuck? Use a hint.' : ''}`);
  },
  skip() { if (!cur) return; ctx().say(`It was ${name(cur)}.`); ctx().miss(cur); drawList(); next(); },
  end() { if (cur && !G.found.has(cur.id)) G.missed.add(cur.id); cur = null; ctx().prompt(''); drawList(); },
  result(why) {
    const f = G.found.size;
    return { v: f, n: total, frac: f / total, headline: `${f}/${total} shapes`, title: why === 'timeup' ? 'Time’s up!' : why === 'gaveup' ? 'You gave up.' : 'All shapes done!',
      stats: [[`${f}/${total}`, 'Shapes'], [String(G.missed.size), 'Missed'], [String(hintsUsed), 'Hints used'], [String(G.bestStreak), 'Longest streak']],
      listTitle: `Missed (${G.missed.size})`, list: [...G.missed].map(id => name(G.byId[id])).sort() };
  },
};
export default game;
